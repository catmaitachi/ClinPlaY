package com.clinplay.api.modules.pagamentos.services;

import java.time.Clock;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.clinicas.errors.ClinicaErros;
import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.EventoHistorico.Tipo;
import com.clinplay.api.modules.clinicas.services.AcessoClinica;
import com.clinplay.api.modules.clinicas.services.HistoricoService;
import com.clinplay.api.modules.pagamentos.dtos.AutorizacaoResponse;
import com.clinplay.api.modules.pagamentos.dtos.ConexaoResponse;
import com.clinplay.api.modules.pagamentos.dtos.ContaResponse;
import com.clinplay.api.modules.pagamentos.errors.PagamentoErros;
import com.clinplay.api.modules.pagamentos.gateway.GatewayDePagamento;
import com.clinplay.api.modules.pagamentos.gateway.GatewayDePagamento.CredencialRecusada;
import com.clinplay.api.modules.pagamentos.gateway.GatewayDePagamento.Credenciais;
import com.clinplay.api.modules.pagamentos.gateway.GatewayDePagamento.GatewayIndisponivel;
import com.clinplay.api.modules.pagamentos.models.ContaDeRecebimento;
import com.clinplay.api.modules.pagamentos.models.SituacaoConta;
import com.clinplay.api.modules.pagamentos.repositories.ContaDeRecebimentoRepository;
import com.clinplay.api.modules.pagamentos.repositories.PagamentoRepository;
import com.clinplay.api.modules.pagamentos.services.EstadoDaAutorizacao.Origem;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * Conectar, ver e desconectar a conta do Mercado Pago em que a clínica recebe (PAG-Q4).
 *
 * <p><b>Só o responsável</b> (o vínculo com {@code dono}) conecta e desconecta, mesmo que
 * outra pessoa tenha todas as permissões ligadas: é o dinheiro da clínica, e a spec dá o
 * recebimento e o reembolso ao responsável. Os demais da equipe veem só se há conta, que é
 * o que o formulário de acompanhamento precisa saber.
 *
 * <p>A conexão tem duas metades, com o Mercado Pago no meio:
 * <ol>
 *   <li>{@link #iniciar}: emite o estado e devolve a URL de autorização;</li>
 *   <li>{@link #concluir}: recebe o código e o estado, confere os dois e troca o código pela
 *       credencial.</li>
 * </ol>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ContaDeRecebimentoService {

    private final ContaDeRecebimentoRepository contas;
    private final PagamentoRepository pagamentos;
    private final CredenciaisDaConta credenciais;
    private final GatewayDePagamento gateway;
    private final EstadoDaAutorizacao estados;
    private final AcessoClinica acesso;
    private final HistoricoService historico;
    private final Clock relogio;

    @Transactional(readOnly = true)
    public ContaResponse situacao(UUID clinicaId, UUID usuarioId) {
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);
        return resposta(clinicaId, quem.getPermissoes().isDono());
    }

    public AutorizacaoResponse iniciar(UUID clinicaId, UUID usuarioId) {
        responsavel(clinicaId, usuarioId);
        credenciais.exigirDisponiveis();
        return new AutorizacaoResponse(gateway.urlDeAutorizacao(estados.emitir(clinicaId, usuarioId)));
    }

    /**
     * Conclui a conexão. Três conferências, e todas precisam passar: o estado é legítimo e
     * está no prazo; foi emitido para QUEM está concluindo; e essa pessoa ainda é
     * responsável pela clínica do estado. A última é refeita aqui, e não herdada do início,
     * porque a posse pode ter sido retirada nos minutos em que ela estava no Mercado Pago.
     *
     * <p>Reconectar a MESMA conta do Mercado Pago só renova a credencial, e pode ser feito
     * com cobrança aberta: é o caminho de quem teve a credencial revogada. Trocar por OUTRA
     * conta espera as cobranças abertas acabarem, porque elas pagam para a conta antiga e
     * só a credencial dela as acompanha.
     */
    @Transactional
    public ConexaoResponse concluir(UUID usuarioId, String codigo, String estado) {
        credenciais.exigirDisponiveis();
        Origem origem = estados.verificar(estado).filter(o -> o.usuarioId().equals(usuarioId))
                .orElseThrow(PagamentoErros::autorizacaoInvalida);
        UUID clinicaId = origem.clinicaId();
        ClinProfissional quem = responsavel(clinicaId, usuarioId);

        Credenciais novas;
        try {
            novas = gateway.trocarCodigo(codigo);
        } catch (CredencialRecusada e) {
            throw PagamentoErros.autorizacaoInvalida();
        } catch (GatewayIndisponivel e) {
            throw PagamentoErros.gatewayIndisponivel();
        }

        Instant agora = relogio.instant();
        Optional<ContaDeRecebimento> atual = contas.aprovadaDa(clinicaId);
        if (atual.isPresent() && atual.get().getIdNoGateway() == novas.idUsuario()) {
            ContaDeRecebimento mesma = atual.get();
            credenciais.aplicar(mesma, novas);
            mesma.setConectadaPor(usuarioId);
            historico.registrar(quem.getClinica(), quem, Tipo.CLINICA_EDITADA, "reconectou a conta do Mercado Pago");
            return new ConexaoResponse(clinicaId, resposta(clinicaId, true));
        }
        if (atual.isPresent()) {
            if (pagamentos.temPendenteNaConta(atual.get().getId())) {
                throw PagamentoErros.cobrancaPendente();
            }
            atual.get().encerrar(SituacaoConta.DESCONECTADA, agora);
        }

        ContaDeRecebimento nova = new ContaDeRecebimento();
        nova.setClinica(quem.getClinica());
        nova.setSituacao(SituacaoConta.APROVADA);
        nova.setIdNoGateway(novas.idUsuario());
        nova.setConectadaPor(usuarioId);
        nova.setConectadaEm(agora);
        credenciais.aplicar(nova, novas);
        contas.save(nova);
        log.info("Clínica {} conectou a conta {} do Mercado Pago (teste: {}).", clinicaId, nova.getIdNoGateway(),
                nova.isModoTeste());
        historico.registrar(quem.getClinica(), quem, Tipo.CLINICA_EDITADA,
                atual.isPresent() ? "trocou a conta do Mercado Pago (os próximos pagamentos caem na nova)"
                        : "conectou a conta do Mercado Pago para receber pagamentos");
        return new ConexaoResponse(clinicaId, resposta(clinicaId, true));
    }

    /** Desconectar sem conta conectada não é erro: o estado pedido já é o atual. */
    @Transactional
    public ContaResponse desconectar(UUID clinicaId, UUID usuarioId) {
        ClinProfissional quem = responsavel(clinicaId, usuarioId);
        Optional<ContaDeRecebimento> atual = contas.aprovadaDa(clinicaId);
        if (atual.isPresent()) {
            if (pagamentos.temPendenteNaConta(atual.get().getId())) {
                throw PagamentoErros.cobrancaPendente();
            }
            atual.get().encerrar(SituacaoConta.DESCONECTADA, relogio.instant());
            historico.registrar(quem.getClinica(), quem, Tipo.CLINICA_EDITADA,
                    "desconectou a conta do Mercado Pago (acompanhamento com preço fica indisponível até outra ser conectada)");
        }
        return resposta(clinicaId, true);
    }

    private ContaResponse resposta(UUID clinicaId, boolean responsavel) {
        return ContaResponse.de(credenciais.disponiveis(), contas.aprovadaDa(clinicaId),
                contas.findFirstByClinicaIdOrderByConectadaEmDesc(clinicaId), responsavel);
    }

    /** O dono, e só ele: {@code permite} liberaria quem tem todas as permissões sem ser dono. */
    private ClinProfissional responsavel(UUID clinicaId, UUID usuarioId) {
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);
        if (!quem.getPermissoes().isDono()) {
            throw ClinicaErros.semPermissao();
        }
        return quem;
    }

}
