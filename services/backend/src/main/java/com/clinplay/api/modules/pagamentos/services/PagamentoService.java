package com.clinplay.api.modules.pagamentos.services;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.acompanhamentos.models.Acompanhamento;
import com.clinplay.api.modules.acompanhamentos.models.SituacaoDoAcompanhamento;
import com.clinplay.api.modules.acompanhamentos.repositories.AcompanhamentoRepository;
import com.clinplay.api.modules.clinicas.errors.ClinicaErros;
import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.EventoHistorico.Tipo;
import com.clinplay.api.modules.clinicas.models.EventoHistorico.TipoDeAlvo;
import com.clinplay.api.modules.clinicas.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinicas.services.AcessoClinica;
import com.clinplay.api.modules.clinicas.services.HistoricoService;
import com.clinplay.api.modules.pagamentos.dtos.MeuPagamentoResponse;
import com.clinplay.api.modules.pagamentos.dtos.PagamentoResponse;
import com.clinplay.api.modules.pagamentos.errors.PagamentoErros;
import com.clinplay.api.modules.pagamentos.gateway.GatewayDePagamento;
import com.clinplay.api.modules.pagamentos.gateway.GatewayDePagamento.CredencialRecusada;
import com.clinplay.api.modules.pagamentos.gateway.GatewayDePagamento.GatewayIndisponivel;
import com.clinplay.api.modules.pagamentos.gateway.GatewayDePagamento.PagamentoNoGateway;
import com.clinplay.api.modules.pagamentos.gateway.GatewayDePagamento.PedidoDeCobranca;
import com.clinplay.api.modules.pagamentos.gateway.GatewayDePagamento.Preferencia;
import com.clinplay.api.modules.pagamentos.models.ContaDeRecebimento;
import com.clinplay.api.modules.pagamentos.models.MetodoPagamento;
import com.clinplay.api.modules.pagamentos.models.Pagamento;
import com.clinplay.api.modules.pagamentos.models.StatusPagamento;
import com.clinplay.api.modules.pagamentos.repositories.ContaDeRecebimentoRepository;
import com.clinplay.api.modules.pagamentos.repositories.PagamentoRepository;
import com.clinplay.api.modules.shared.dtos.Pagina;
import com.clinplay.api.modules.shared.errors.ApiException;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * A cobrança do acompanhamento, do aceite ao reembolso ({@code spec/modulos/pagamentos.md}).
 * Portado do Isaias (commit {@code b1061f8} do repositório da disciplina): as regras são as
 * dele, e o que mudou foi o vocabulário (tratamento virou acompanhamento), as rotas (pelo
 * acompanhamento, sem a clínica no caminho) e o histórico ("[autor] [ação] [alvo]").
 *
 * <p>Quatro regras atravessam tudo aqui:
 *
 * <ol>
 *   <li><b>O clique não escreve o estado final.</b> "Pago" e "reembolsado" só valem quando o
 *       Mercado Pago confirma, numa consulta feita com a credencial da clínica (PAG-A03). Nem
 *       o aviso nem o retorno do paciente são fonte da verdade: os dois só disparam a
 *       consulta.</li>
 *   <li><b>Toda transição trava e RELÊ a linha</b> antes de olhar o status ({@link #travar}).
 *       Aviso, expirador, "recebido por fora" e reembolso podem coincidir.</li>
 *   <li><b>Repetir não tem efeito</b> (PAG-A05). O mesmo pagamento do gateway já registrado
 *       é ignorado; a transição só parte do status de onde ela faz sentido.</li>
 *   <li><b>O dinheiro vai para a conta da cobrança, e para nenhuma outra</b> (PAG-A06). O
 *       pagamento cujo recebedor não é a conta gravada na cobrança não ativa nada.</li>
 * </ol>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class PagamentoService {

    /**
     * Quanto o expirador espera o Mercado Pago voltar antes de expirar sem conseguir
     * conferir. Expirar às cegas arrisca cancelar um acompanhamento pago cujo aviso se perdeu;
     * esperar para sempre deixaria a cobrança aberta enquanto o gateway estiver fora. Um dia
     * depois do prazo, expira, e o pagamento que chegar depois cai no caminho do "fora do
     * fluxo", que registra o dinheiro e permite devolvê-lo.
     */
    static final Duration TOLERANCIA_DO_EXPIRADOR = Duration.ofDays(1);

    /** Quem aparece como autor no histórico quando quem agiu foi o gateway ou o próprio sistema. */
    static final String MERCADO_PAGO = "Mercado Pago";
    static final String CLINPLAY = "ClinPlaY";

    private final PagamentoRepository pagamentos;
    private final ContaDeRecebimentoRepository contas;
    private final AcompanhamentoRepository acompanhamentos;
    private final CredenciaisDaConta credenciais;
    private final GatewayDePagamento gateway;
    private final EnderecosDePagamento enderecos;
    private final AcessoClinica acesso;
    private final HistoricoService historico;
    private final EntityManager entidades;
    private final Clock relogio;

    /* ==================================================================================
       Criação: quando o paciente toca em "Pagar" (PAG-A11, revisto em 22/10/2026)
       ================================================================================== */

    /** PAG-A02: sem conta aprovada, preço não tem para onde ir. */
    public boolean clinicaRecebe(UUID clinicaId) {
        return credenciais.disponiveis() && contas.aprovadaDa(clinicaId).isPresent();
    }

    /**
     * "Pagar" (PAG-A11): a cobrança nasce aqui, e não ao criar o acompanhamento, para uma
     * falha do gateway nunca impedir o profissional de criar. Tocar de novo reaproveita a
     * cobrança aberta. A linha do acompanhamento fica travada: dois toques não criam duas.
     */
    @Transactional
    public MeuPagamentoResponse pagar(UUID usuarioId, UUID acompanhamentoId) {
        acompanhamentos.travar(acompanhamentoId).orElseThrow(ClinicaErros::acompanhamentoNaoEncontrado);
        Acompanhamento a = acompanhamentos.porId(acompanhamentoId).orElseThrow(ClinicaErros::acompanhamentoNaoEncontrado);
        if (!a.getClinPaciente().ehDaConta(usuarioId)) {
            throw ClinicaErros.acompanhamentoNaoEncontrado();
        }
        if (a.getSituacao() != SituacaoDoAcompanhamento.AGUARDANDO_PAGAMENTO) {
            throw ClinicaErros.situacaoInvalida("Este acompanhamento não espera pagamento.");
        }
        Instant agora = relogio.instant();
        Optional<Pagamento> aberto = pagamentos.findFirstByAcompanhamentoIdOrderByCriadoEmDesc(a.getId())
                .filter(p -> p.getStatus() == StatusPagamento.PENDENTE && !p.vencido(agora));
        if (aberto.isPresent()) {
            return MeuPagamentoResponse.de(aberto.get(), agora);
        }
        if (a.getAguardandoDesde() != null && !agora.isBefore(a.getAguardandoDesde().plus(Pagamento.PRAZO))) {
            throw ClinicaErros.situacaoInvalida("O prazo para pagar acabou.");
        }
        return MeuPagamentoResponse.de(iniciar(a), agora);
    }

    /**
     * A cobrança única do acompanhamento (PAG-02). O pagamento é gravado ANTES da
     * preferência, porque o id dele é a referência que volta em todo aviso; se o gateway
     * falhar, a transação inteira volta, e o pagamento some junto.
     */
    Pagamento iniciar(Acompanhamento acompanhamento) {
        UUID clinicaId = acompanhamento.getClinica().getId();
        ContaDeRecebimento conta = contas.aprovadaDa(clinicaId).orElseThrow(PagamentoErros::contaDeRecebimentoAusente);
        String token = credenciais.accessToken(conta).orElseThrow(PagamentoErros::contaDeRecebimentoAusente);

        Pagamento pagamento = Pagamento.pendente(acompanhamento, conta, relogio.instant());
        pagamentos.save(pagamento);

        Preferencia preferencia = noGateway(() -> gateway.criarPreferencia(token, new PedidoDeCobranca(
                pagamento.getId().toString(), acompanhamento.getTitulo() + " na clínica " + acompanhamento.getClinica().getNome(),
                pagamento.getValor(), pagamento.getExpiraEm(), enderecos.notificacao(pagamento.getId()),
                enderecos.retorno())), PagamentoErros::contaDeRecebimentoAusente);
        pagamento.setPreferenciaId(preferencia.id());
        pagamento.setLinkDePagamento(preferencia.link());
        return pagamento;
    }

    public boolean impedeExclusao(UUID acompanhamentoId) {
        return pagamentos.impedeExclusao(acompanhamentoId);
    }

    /* ==================================================================================
       Conciliação: o que o Mercado Pago diz é o que vale
       ================================================================================== */

    /**
     * O aviso disse que o pagamento {@code idNoGateway} mudou. Consulta e aplica. Vazio quando
     * não há o que fazer (pagamento nosso inexistente, conta sem credencial).
     */
    @Transactional
    public Optional<StatusPagamento> conciliarPeloAviso(UUID pagamentoId, String idNoGateway) {
        Optional<Pagamento> encontrado = travar(pagamentoId);
        if (encontrado.isEmpty()) {
            return Optional.empty();
        }
        Pagamento pagamento = encontrado.get();
        Optional<String> token = tokenPara(pagamento);
        if (token.isEmpty()) {
            log.warn("Aviso do pagamento {} sem conta com credencial para consultar; ignorado.", pagamentoId);
            return Optional.empty();
        }
        aplicar(pagamento, gateway.consultar(token.get(), idNoGateway));
        return Optional.of(pagamento.getStatus());
    }

    /**
     * O paciente voltou da página do Mercado Pago. O que veio na URL de retorno não é usado:
     * a consulta é pela referência, com a credencial da clínica. Só o próprio paciente pede.
     */
    @Transactional
    public MeuPagamentoResponse conciliarNoRetorno(UUID usuarioId, UUID pagamentoId) {
        Pagamento pagamento = travar(pagamentoId)
                .filter(p -> p.getAcompanhamento().getClinPaciente().ehDaConta(usuarioId))
                .orElseThrow(PagamentoErros::pagamentoNaoEncontrado);
        if (pagamento.getStatus() == StatusPagamento.PENDENTE) {
            tokenPara(pagamento).ifPresent(token -> noGateway(
                    () -> gateway.pagamentosDaReferencia(token, pagamento.getId().toString()),
                    PagamentoErros::gatewayIndisponivel).forEach(g -> aplicar(pagamento, g)));
        }
        return MeuPagamentoResponse.de(pagamento, relogio.instant());
    }

    /** O que o gateway diz, aplicado a um pagamento já travado. */
    void aplicar(Pagamento pagamento, PagamentoNoGateway noGateway) {
        if (!pagamento.getId().toString().equals(noGateway.referencia())) {
            log.warn("Pagamento {} do Mercado Pago tem referência {}, e não {}; ignorado.", noGateway.id(),
                    noGateway.referencia(), pagamento.getId());
            return;
        }
        if (noGateway.idRecebedor() != null && noGateway.idRecebedor() != pagamento.getConta().getIdNoGateway()) {
            log.error("Pagamento {} do Mercado Pago recebido pela conta {}, e a cobrança {} é da conta {}. Nada foi ativado.",
                    noGateway.id(), noGateway.idRecebedor(), pagamento.getId(), pagamento.getConta().getIdNoGateway());
            return;
        }
        switch (noGateway.status() == null ? "" : noGateway.status()) {
            case "approved" -> aprovado(pagamento, noGateway);
            case "refunded", "charged_back" -> devolvido(pagamento, noGateway);
            /* pending, in_process, rejected, cancelled...: nada muda. Recusado ou cancelado no
               gateway não é o fim da cobrança: dentro do prazo, o paciente tenta de novo. */
            default -> log.debug("Pagamento {} do Mercado Pago em '{}'; nada a fazer.", noGateway.id(), noGateway.status());
        }
    }

    private void aprovado(Pagamento pagamento, PagamentoNoGateway noGateway) {
        if (noGateway.id().equals(pagamento.getIdExterno())) {
            return;
        }
        Instant quando = noGateway.aprovadoEm() != null ? noGateway.aprovadoEm() : relogio.instant();
        MetodoPagamento metodo = MetodoPagamento.doMercadoPago(noGateway.tipo(), noGateway.metodo());
        Acompanhamento acompanhamento = pagamento.getAcompanhamento();

        if (pagamento.getStatus() == StatusPagamento.PENDENTE) {
            if (noGateway.valor() == null || noGateway.valor().compareTo(pagamento.getValor()) != 0) {
                log.error("Pagamento {} do Mercado Pago de {} para a cobrança {} de {}. Nada foi ativado.",
                        noGateway.id(), noGateway.valor(), pagamento.getId(), pagamento.getValor());
                return;
            }
            pagamento.setStatus(StatusPagamento.PAGO);
            pagamento.setMetodo(metodo);
            pagamento.setPagoEm(quando);
            pagamento.setIdExterno(noGateway.id());
            ativar(acompanhamento);
            registrarPor(MERCADO_PAGO, pagamento, Tipo.TRATAMENTO_INICIADO,
                    "confirmou o pagamento de " + reais(pagamento.getValor()) + ", e começou");
            /* Pago, a página fecha: ela aceitaria um segundo pagamento, e foi o que aconteceu
               no primeiro teste de ponta a ponta. */
            encerrarPagina(pagamento);
            return;
        }

        if (pagamento.getIdExterno() == null) {
            /* Expirada, ou marcada como recebida por fora: o sistema não esperava mais este
               dinheiro. O acompanhamento não volta à vida (Review Focus 1), mas o dinheiro
               existe e precisa ficar visível ao responsável, que pode devolvê-lo. */
            pagamento.setIdExterno(noGateway.id());
            pagamento.setRecebidoForaDoFluxo(true);
            if (pagamento.getMetodo() == null) {
                pagamento.setMetodo(metodo);
            }
            if (pagamento.getPagoEm() == null) {
                pagamento.setPagoEm(quando);
            }
            String porque = pagamento.getStatus() == StatusPagamento.EXPIRADO ? "depois de o prazo vencer"
                    : "depois de ser marcado como recebido por fora";
            log.warn("Pagamento {} do Mercado Pago chegou {} (cobrança {}).", noGateway.id(), porque, pagamento.getId());
            registrarPor(MERCADO_PAGO, pagamento, Tipo.TRATAMENTO_EDITADO, "recebeu " + reais(noGateway.valor()) + " "
                    + porque + " (devolva pelo reembolso) em");
            return;
        }

        /* Um pagamento A MAIS da mesma cobrança: o paciente pagou de novo. É dinheiro que a
           clínica precisa devolver, e por isso fica registrado e no histórico, e não só no log.
           `registrarExcedente` é o que torna a conciliação repetida inofensiva. */
        if (pagamento.registrarExcedente(noGateway.id())) {
            log.warn("Pagamento {} do Mercado Pago a mais na cobrança {}, que já registra o {}.", noGateway.id(),
                    pagamento.getId(), pagamento.getIdExterno());
            registrarPor(MERCADO_PAGO, pagamento, Tipo.TRATAMENTO_EDITADO, "recebeu um pagamento a mais de "
                    + reais(noGateway.valor()) + " (devolva pelo painel do Mercado Pago) em");
        }
    }

    private void devolvido(Pagamento pagamento, PagamentoNoGateway noGateway) {
        /* Devolução de outro pagamento, ou "reembolsado" antes de qualquer "pago" registrado:
           nada a desfazer aqui. */
        if (!noGateway.id().equals(pagamento.getIdExterno()) || pagamento.getReembolsadoEm() != null) {
            return;
        }
        pagamento.setReembolsadoEm(relogio.instant());
        Acompanhamento acompanhamento = pagamento.getAcompanhamento();
        if (pagamento.isRecebidoForaDoFluxo()) {
            registrarPor(MERCADO_PAGO, pagamento, Tipo.TRATAMENTO_EDITADO,
                    "devolveu " + reais(pagamento.getValor()) + " recebidos fora do prazo em");
            return;
        }
        pagamento.setStatus(StatusPagamento.REEMBOLSADO);
        if (!acompanhamento.isFinalizado()) {
            acompanhamento.finalizar();
        }
        registrarPor(MERCADO_PAGO, pagamento, Tipo.TRATAMENTO_FINALIZADO,
                "confirmou o reembolso de " + reais(pagamento.getValor()) + " e finalizou");
    }

    /* ==================================================================================
       Ações da clínica
       ================================================================================== */

    /**
     * PAG-Q8: o profissional recebeu por outro meio. Ativa o acompanhamento, fecha a página de
     * pagamento e entra no histórico com quem marcou. Só com a cobrança aberta: depois de
     * paga ou expirada, não há o que marcar (Review Focus 2).
     */
    @Transactional
    public PagamentoResponse recebidoPorFora(UUID usuarioId, UUID acompanhamentoId) {
        Visivel v = visivel(usuarioId, acompanhamentoId);
        Pagamento pagamento = travarDoAcompanhamento(v.a().getId())
                .filter(p -> p.getStatus() == StatusPagamento.PENDENTE)
                .orElseGet(() -> semCobrancaAinda(v.a()));

        pagamento.setStatus(StatusPagamento.PAGO);
        pagamento.setMetodo(MetodoPagamento.FORA_DA_PLATAFORMA);
        pagamento.setPagoEm(relogio.instant());
        ativar(v.a());
        historico.registrar(v.quem().getClinica(), v.quem(), Tipo.TRATAMENTO_INICIADO,
                "marcou como recebido por fora o pagamento de " + reais(pagamento.getValor()) + " de", alvo(v.a()));
        encerrarPagina(pagamento);
        return PagamentoResponse.de(pagamento);
    }

    /**
     * PAG-Q6: só o responsável, sempre o valor inteiro. O clique PEDE o reembolso ao gateway;
     * quem muda o status é a confirmação dele, lida em seguida e de novo pelo aviso. Pedir
     * duas vezes é inofensivo: a chave de idempotência faz o Mercado Pago devolver o mesmo
     * reembolso, e a confirmação só se aplica uma vez (Review Focus 4).
     */
    @Transactional
    public PagamentoResponse reembolsar(UUID usuarioId, UUID acompanhamentoId) {
        Acompanhamento a = acompanhamentos.porId(acompanhamentoId).orElseThrow(ClinicaErros::acompanhamentoNaoEncontrado);
        ClinProfissional quem = acesso.profissional(a.getClinica().getId(), usuarioId);
        if (!quem.getPermissoes().isDono()) {
            throw ClinicaErros.semPermissao("Só o responsável pela clínica reembolsa.");
        }
        Pagamento pagamento = travarDoAcompanhamento(a.getId())
                .orElseThrow(PagamentoErros::semPagamentoParaReembolsar);

        if (pagamento.getStatus() == StatusPagamento.REEMBOLSADO || pagamento.getReembolsadoEm() != null) {
            throw PagamentoErros.pagamentoJaReembolsado();
        }
        if (pagamento.getMetodo() == MetodoPagamento.FORA_DA_PLATAFORMA && pagamento.getIdExterno() == null) {
            throw PagamentoErros.semReembolsoPelaPlataforma();
        }
        if (!pagamento.temDinheiroNoGateway()) {
            throw PagamentoErros.semPagamentoParaReembolsar();
        }
        String token = tokenPara(pagamento).orElseThrow(PagamentoErros::contaDesconectada);

        noGateway(() -> {
            gateway.reembolsar(token, pagamento.getIdExterno(), "clinplay-reembolso-" + pagamento.getId());
            return Boolean.TRUE;
        }, PagamentoErros::contaDesconectada);
        pagamento.setReembolsoSolicitadoEm(relogio.instant());

        try {
            aplicar(pagamento, gateway.consultar(token, pagamento.getIdExterno()));
        } catch (GatewayIndisponivel | CredencialRecusada e) {
            /* O pedido foi aceito; a confirmação chega pelo aviso ou na próxima leitura. */
            log.warn("Reembolso da cobrança {} pedido, e a confirmação não pôde ser lida agora.", pagamento.getId());
        }
        return PagamentoResponse.de(pagamento);
    }

    /* ==================================================================================
       Expiração (PAG-Q9)
       ================================================================================== */

    public List<UUID> vencidos() {
        return pagamentos.pendentesVencidos(relogio.instant());
    }

    /** Os que esperam o pagamento há mais de 7 dias (PAG-A07), com ou sem cobrança criada. */
    public List<UUID> esperasVencidas() {
        return acompanhamentos.esperandoPagamentoDesdeAntes(SituacaoDoAcompanhamento.AGUARDANDO_PAGAMENTO,
                relogio.instant().minus(Pagamento.PRAZO));
    }

    /**
     * Cancela UM acompanhamento cuja espera pelo pagamento venceu sem cobrança aberta. Com
     * cobrança aberta, quem decide é {@link #expirarSeVencido}, que antes pergunta ao gateway.
     */
    @Transactional
    public void cancelarEsperaVencida(UUID acompanhamentoId) {
        Optional<Acompanhamento> travado = acompanhamentos.travar(acompanhamentoId);
        Instant agora = relogio.instant();
        if (travado.isEmpty()) {
            return;
        }
        Acompanhamento a = travado.get();
        boolean venceu = a.getSituacao() == SituacaoDoAcompanhamento.AGUARDANDO_PAGAMENTO && a.getAguardandoDesde() != null
                && !agora.isBefore(a.getAguardandoDesde().plus(Pagamento.PRAZO));
        boolean temCobrancaAberta = pagamentos.findFirstByAcompanhamentoIdOrderByCriadoEmDesc(a.getId())
                .filter(p -> p.getStatus() == StatusPagamento.PENDENTE).isPresent();
        if (!venceu || temCobrancaAberta) {
            return;
        }
        a.setSituacao(SituacaoDoAcompanhamento.CANCELADO);
        historico.registrarSemEquipe(a.getClinica(), CLINPLAY, Tipo.TRATAMENTO_EDITADO,
                "cancelou, por falta de pagamento em " + Pagamento.PRAZO.toDays() + " dias,", alvo(a));
    }

    /**
     * Expira UMA cobrança vencida, na própria transação. Antes de expirar, pergunta ao
     * Mercado Pago: o aviso pode ter se perdido, e cancelar um acompanhamento já pago seria o
     * pior erro possível aqui. Gateway fora do ar adia a expiração, até a tolerância.
     */
    @Transactional
    public void expirarSeVencido(UUID pagamentoId) {
        Optional<Pagamento> encontrado = travar(pagamentoId);
        Instant agora = relogio.instant();
        if (encontrado.isEmpty() || encontrado.get().getStatus() != StatusPagamento.PENDENTE
                || !encontrado.get().vencido(agora)) {
            return;
        }
        Pagamento pagamento = encontrado.get();
        Optional<String> token = credenciais.disponiveis() ? tokenPara(pagamento) : Optional.empty();
        if (token.isPresent()) {
            try {
                gateway.pagamentosDaReferencia(token.get(), pagamento.getId().toString())
                        .forEach(g -> aplicar(pagamento, g));
            } catch (GatewayIndisponivel | CredencialRecusada e) {
                if (agora.isBefore(pagamento.getExpiraEm().plus(TOLERANCIA_DO_EXPIRADOR))) {
                    log.warn("Cobrança {} vencida, e o Mercado Pago não respondeu; a expiração fica para a próxima passagem.",
                            pagamento.getId());
                    return;
                }
            }
            if (pagamento.getStatus() != StatusPagamento.PENDENTE) {
                return;
            }
        }

        pagamento.setStatus(StatusPagamento.EXPIRADO);
        Acompanhamento acompanhamento = pagamento.getAcompanhamento();
        if (acompanhamento.getSituacao() == SituacaoDoAcompanhamento.AGUARDANDO_PAGAMENTO) {
            acompanhamento.setSituacao(SituacaoDoAcompanhamento.CANCELADO);
        }
        registrarPor(CLINPLAY, pagamento, Tipo.TRATAMENTO_EDITADO, "cancelou, por falta de pagamento em "
                + Pagamento.PRAZO.toDays() + " dias,");
        token.ifPresent(t -> encerrarPagina(pagamento, t));
    }

    /* ==================================================================================
       Leituras
       ================================================================================== */

    /** O responsável vê os da clínica. Mais recentes primeiro. */
    @Transactional(readOnly = true)
    public Pagina<PagamentoResponse> daClinica(UUID clinicaId, UUID usuarioId, int pagina, int porPagina) {
        if (pagina < 0 || porPagina < 1 || porPagina > 100) {
            throw ApiException.dadosInvalidos("Confira a paginação.");
        }
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);
        if (!quem.getPermissoes().isDono()) {
            throw ClinicaErros.semPermissao("Só o responsável pela clínica vê os recebimentos.");
        }
        return Pagina.de(pagamentos.daClinica(clinicaId,
                PageRequest.of(pagina, porPagina, Sort.by(Sort.Direction.DESC, "criadoEm"))).map(PagamentoResponse::de),
                pagina, porPagina);
    }

    /**
     * O pagamento de um acompanhamento, visto por quem pede: o paciente dele recebe o seu
     * ({@link MeuPagamentoResponse}, com o link enquanto há o que pagar); o profissional que o
     * vê recebe o da clínica ({@link PagamentoResponse}). Vazio quando não há cobrança.
     */
    @Transactional(readOnly = true)
    public Optional<Object> doAcompanhamento(UUID usuarioId, UUID acompanhamentoId) {
        Acompanhamento a = acompanhamentos.porId(acompanhamentoId).orElseThrow(ClinicaErros::acompanhamentoNaoEncontrado);
        if (a.getClinPaciente().ehDaConta(usuarioId)) {
            return pagamentos.findFirstByAcompanhamentoIdOrderByCriadoEmDesc(a.getId())
                    .map(p -> MeuPagamentoResponse.de(p, relogio.instant()));
        }
        visivel(usuarioId, acompanhamentoId);
        return pagamentos.findFirstByAcompanhamentoIdOrderByCriadoEmDesc(a.getId()).map(PagamentoResponse::de);
    }

    @Transactional(readOnly = true)
    public List<MeuPagamentoResponse> meus(UUID usuarioId) {
        Instant agora = relogio.instant();
        return pagamentos.doPaciente(usuarioId).stream().map(p -> MeuPagamentoResponse.de(p, agora)).toList();
    }

    /* ==================================================================================
       Peças
       ================================================================================== */

    /**
     * Trava a linha E relê o estado: {@code find} põe a entidade na sessão, e o
     * {@code refresh} com lock espera quem a estiver alterando e traz o que essa pessoa
     * gravou. Um {@code select ... for update} sozinho devolveria a instância que já
     * estivesse na sessão, com o status de antes da espera.
     */
    private Optional<Pagamento> travar(UUID id) {
        Pagamento pagamento = entidades.find(Pagamento.class, id);
        if (pagamento == null) {
            return Optional.empty();
        }
        entidades.refresh(pagamento, LockModeType.PESSIMISTIC_WRITE);
        return Optional.of(pagamento);
    }

    /**
     * Recebido por fora antes de o paciente tocar em "Pagar" (PAG-A11): não há cobrança no
     * gateway, então o registro do pagamento nasce aqui, só para guardar o dinheiro na clínica.
     */
    private Pagamento semCobrancaAinda(Acompanhamento a) {
        if (a.getSituacao() != SituacaoDoAcompanhamento.AGUARDANDO_PAGAMENTO) {
            throw PagamentoErros.semCobrancaPendente();
        }
        acompanhamentos.travar(a.getId());
        ContaDeRecebimento conta = contas.aprovadaDa(a.getClinica().getId()).orElseThrow(PagamentoErros::semCobrancaPendente);
        return pagamentos.save(Pagamento.pendente(a, conta, relogio.instant()));
    }

    private Optional<Pagamento> travarDoAcompanhamento(UUID acompanhamentoId) {
        return pagamentos.idsDoAcompanhamento(acompanhamentoId).stream().findFirst().flatMap(this::travar);
    }

    /**
     * A credencial que alcança o dinheiro deste pagamento: a da conta da cobrança, ou a da
     * conta aprovada hoje se for a MESMA conta do Mercado Pago (reconectada depois de
     * revogada). Outra conta nunca: ela não enxerga o pagamento.
     */
    private Optional<String> tokenPara(Pagamento pagamento) {
        ContaDeRecebimento conta = pagamento.getConta();
        if (conta.isAprovada()) {
            return credenciais.accessToken(conta);
        }
        return contas.aprovadaDa(pagamento.getClinica().getId())
                .filter(atual -> atual.getIdNoGateway() == conta.getIdNoGateway())
                .flatMap(credenciais::accessToken);
    }

    private record Visivel(Acompanhamento a, ClinProfissional quem) {
    }

    /** A mesma regra dos acompanhamentos: o seu, ou qualquer um com a permissão de acompanhamentos. */
    private Visivel visivel(UUID usuarioId, UUID acompanhamentoId) {
        Acompanhamento a = acompanhamentos.porId(acompanhamentoId).orElseThrow(ClinicaErros::acompanhamentoNaoEncontrado);
        ClinProfissional quem;
        try {
            quem = acesso.profissional(a.getClinica().getId(), usuarioId);
        } catch (ApiException e) {
            throw ClinicaErros.acompanhamentoNaoEncontrado();
        }
        boolean dele = a.getClinProfissional().getId().equals(quem.getId());
        if (!dele && !quem.getPermissoes().permite(Permissao.ACOMPANHAMENTOS)) {
            throw ClinicaErros.acompanhamentoNaoEncontrado();
        }
        return new Visivel(a, quem);
    }

    /** Pago (pelo gateway ou por fora), o acompanhamento que esperava o pagamento começa hoje. */
    private void ativar(Acompanhamento a) {
        if (a.getSituacao() == SituacaoDoAcompanhamento.AGUARDANDO_PAGAMENTO) {
            a.ativar(LocalDate.now(relogio.withZone(a.getClinica().zona())));
        }
    }

    private void registrarPor(String autor, Pagamento pagamento, Tipo tipo, String acao) {
        historico.registrarSemEquipe(pagamento.getClinica(), autor, tipo, acao, alvo(pagamento.getAcompanhamento()));
    }

    private static HistoricoService.Alvo alvo(Acompanhamento a) {
        return new HistoricoService.Alvo(TipoDeAlvo.TRATAMENTO, a.getId(), a.getTitulo());
    }

    /** Fecha a página do Mercado Pago, sem deixar uma falha dele desfazer o que já foi decidido. */
    private void encerrarPagina(Pagamento pagamento) {
        try {
            tokenPara(pagamento).ifPresent(token -> encerrarPagina(pagamento, token));
        } catch (RuntimeException e) {
            log.warn("Não foi possível encerrar a página de pagamento da cobrança {}.", pagamento.getId());
        }
    }

    private void encerrarPagina(Pagamento pagamento, String token) {
        if (pagamento.getPreferenciaId() == null) {
            return;
        }
        try {
            gateway.encerrarPreferencia(token, pagamento.getPreferenciaId());
        } catch (GatewayIndisponivel | CredencialRecusada e) {
            log.warn("Não foi possível encerrar a página de pagamento da cobrança {}.", pagamento.getId());
        }
    }

    /**
     * Uma chamada ao gateway feita a pedido de alguém na tela. Indisponível vira 502; credencial
     * recusada vira o erro que faz sentido para quem pediu.
     */
    private <T> T noGateway(java.util.function.Supplier<T> chamada,
            java.util.function.Supplier<ApiException> seRecusada) {
        try {
            return chamada.get();
        } catch (GatewayIndisponivel e) {
            throw PagamentoErros.gatewayIndisponivel();
        } catch (CredencialRecusada e) {
            throw seRecusada.get();
        }
    }

    static String reais(BigDecimal valor) {
        return valor == null ? "valor desconhecido" : NumberFormat.getCurrencyInstance(Locale.of("pt", "BR")).format(valor);
    }

}
