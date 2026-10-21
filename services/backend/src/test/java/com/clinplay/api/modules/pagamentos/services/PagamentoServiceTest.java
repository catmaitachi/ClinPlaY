package com.clinplay.api.modules.pagamentos.services;

import static com.clinplay.api.modules.clinicas.services.Fixtures.clinica;
import static com.clinplay.api.modules.clinicas.services.Fixtures.fisio;
import static com.clinplay.api.modules.clinicas.services.Fixtures.paciente;
import static com.clinplay.api.modules.clinicas.services.Fixtures.vinculo;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import com.clinplay.api.modules.clinicas.models.ClinPaciente;
import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.Clinica;
import com.clinplay.api.modules.clinicas.models.EventoHistorico.Tipo;
import com.clinplay.api.modules.pagamentos.dtos.MeuPagamentoResponse;
import com.clinplay.api.modules.clinicas.models.Permissoes;
import com.clinplay.api.modules.clinicas.services.AcessoClinica;
import com.clinplay.api.modules.clinicas.services.HistoricoService;
import com.clinplay.api.modules.pagamentos.dtos.PagamentoResponse;
import com.clinplay.api.modules.pagamentos.gateway.GatewayDePagamento;
import com.clinplay.api.modules.pagamentos.gateway.GatewayDePagamento.GatewayIndisponivel;
import com.clinplay.api.modules.pagamentos.gateway.GatewayDePagamento.PagamentoNoGateway;
import com.clinplay.api.modules.pagamentos.gateway.GatewayDePagamento.PedidoDeCobranca;
import com.clinplay.api.modules.pagamentos.gateway.GatewayDePagamento.Preferencia;
import com.clinplay.api.modules.pagamentos.models.ContaDeRecebimento;
import com.clinplay.api.modules.pagamentos.models.MetodoPagamento;
import com.clinplay.api.modules.pagamentos.models.Pagamento;
import com.clinplay.api.modules.pagamentos.models.SituacaoConta;
import com.clinplay.api.modules.pagamentos.models.StatusPagamento;
import com.clinplay.api.modules.pagamentos.repositories.ContaDeRecebimentoRepository;
import com.clinplay.api.modules.pagamentos.repositories.PagamentoRepository;
import com.clinplay.api.modules.profiles.models.Paciente;
import com.clinplay.api.modules.shared.errors.ApiException;
import com.clinplay.api.modules.acompanhamentos.models.SituacaoDoAcompanhamento;
import com.clinplay.api.modules.acompanhamentos.models.Acompanhamento;
import com.clinplay.api.modules.acompanhamentos.repositories.AcompanhamentoRepository;

import jakarta.persistence.EntityManager;

/**
 * A cobrança do acompanhamento ({@code spec/modulos/pagamentos.md}). Cada teste que cobre um
 * critério de aceite da spec cita o id dele no nome.
 *
 * <p>O gateway é um dublê: o que se testa aqui são as REGRAS (o que muda, quando, e o que
 * nunca muda), e não o Mercado Pago. O formato das chamadas a ele é do
 * {@code MercadoPagoGatewayTest}.
 */
class PagamentoServiceTest {

    private static final Instant AGORA = Instant.parse("2026-10-20T12:00:00Z");
    private static final long CONTA_MP = 123456789L;

    private final PagamentoRepository pagamentos = mock(PagamentoRepository.class);
    private final ContaDeRecebimentoRepository contas = mock(ContaDeRecebimentoRepository.class);
    private final AcompanhamentoRepository acompanhamentos = mock(AcompanhamentoRepository.class);
    private final CredenciaisDaConta credenciais = mock(CredenciaisDaConta.class);
    private final GatewayDePagamento gateway = mock(GatewayDePagamento.class);
    private final AcessoClinica acesso = mock(AcessoClinica.class);
    private final HistoricoService historico = mock(HistoricoService.class);
    private final EntityManager entidades = mock(EntityManager.class);
    private final EnderecosDePagamento enderecos = new EnderecosDePagamento("https://api.clinplay.test", "https://clinplay.test");

    private final Clinica clinica = clinica();
    private final Paciente paula = paciente("Paula");
    private final ClinProfissional ana = vinculo(clinica, fisio("Ana"), Permissoes.nenhuma());
    private final ContaDeRecebimento conta = conta(CONTA_MP);

    private PagamentoService servico;

    @BeforeEach
    void montar() {
        servico = servicoEm(AGORA);
        lenient().when(credenciais.disponiveis()).thenReturn(true);
        lenient().when(credenciais.accessToken(conta)).thenReturn(Optional.of("token-da-clinica"));
        lenient().when(contas.aprovadaDa(clinica.getId())).thenReturn(Optional.of(conta));
    }

    private PagamentoService servicoEm(Instant agora) {
        return new PagamentoService(pagamentos, contas, acompanhamentos, credenciais, gateway, enderecos, acesso,
                historico, entidades, Clock.fixed(agora, ZoneOffset.UTC));
    }

    private ContaDeRecebimento conta(long idNoGateway) {
        ContaDeRecebimento c = new ContaDeRecebimento();
        c.setId(UUID.randomUUID());
        c.setClinica(clinica);
        c.setSituacao(SituacaoConta.APROVADA);
        c.setIdNoGateway(idNoGateway);
        c.setModoTeste(true);
        return c;
    }

    private Acompanhamento acompanhamento(SituacaoDoAcompanhamento situacao) {
        Acompanhamento t = new Acompanhamento();
        t.setId(UUID.randomUUID());
        t.setClinProfissional(ana);
        ClinPaciente vinculoDaPaula = new ClinPaciente(clinica, paula);
        vinculoDaPaula.setId(UUID.randomUUID());
        t.setClinPaciente(vinculoDaPaula);
        t.setInicio(LocalDate.of(2026, 10, 20));
        t.setValor(new BigDecimal("150.00"));
        t.setSituacao(situacao);
        lenient().when(acompanhamentos.porId(t.getId())).thenReturn(Optional.of(t));
        return t;
    }

    /** Um pagamento já gravado, que o serviço vai travar ({@code find} + {@code refresh}). */
    private Pagamento pagamento(Acompanhamento t, StatusPagamento status) {
        Pagamento p = Pagamento.pendente(t, conta, AGORA);
        p.setId(UUID.randomUUID());
        p.setStatus(status);
        lenient().when(entidades.find(Pagamento.class, p.getId())).thenReturn(p);
        lenient().when(pagamentos.idsDoAcompanhamento(t.getId())).thenReturn(List.of(p.getId()));
        return p;
    }

    private PagamentoNoGateway noGateway(Pagamento p, String id, String status, String valor, long recebedor) {
        return new PagamentoNoGateway(id, status, p.getId().toString(), new BigDecimal(valor), recebedor, "bank_transfer",
                "pix", AGORA.plusSeconds(60));
    }

    private static Optional<MeuPagamentoResponse> meu(Optional<Object> visto) {
        return visto.map(MeuPagamentoResponse.class::cast);
    }

    private static String codigo(Throwable erro) {
        return ((ApiException) erro).getCodigo();
    }

    /* ---- Criação ---- */

    @Test
    @DisplayName("PAG-02: a cobrança nasce pendente, com prazo de 7 dias, na conta da clínica, e a referência é o id dela")
    void iniciar() {
        Acompanhamento t = acompanhamento(SituacaoDoAcompanhamento.AGUARDANDO_PAGAMENTO);
        when(pagamentos.save(any())).thenAnswer(inv -> {
            Pagamento p = inv.getArgument(0);
            p.setId(UUID.randomUUID());
            return p;
        });
        when(gateway.criarPreferencia(eq("token-da-clinica"), any()))
                .thenReturn(new Preferencia("pref-1", "https://sandbox.mercadopago.com/checkout?pref=pref-1"));

        servico.iniciar(t);

        ArgumentCaptor<Pagamento> gravado = ArgumentCaptor.forClass(Pagamento.class);
        verify(pagamentos).save(gravado.capture());
        Pagamento p = gravado.getValue();
        assertThat(p.getStatus()).isEqualTo(StatusPagamento.PENDENTE);
        assertThat(p.getExpiraEm()).isEqualTo(AGORA.plus(Duration.ofDays(7)));
        assertThat(p.getConta()).isSameAs(conta);
        assertThat(p.getValor()).isEqualByComparingTo("150.00");
        assertThat(p.getLinkDePagamento()).contains("pref-1");

        ArgumentCaptor<PedidoDeCobranca> pedido = ArgumentCaptor.forClass(PedidoDeCobranca.class);
        verify(gateway).criarPreferencia(eq("token-da-clinica"), pedido.capture());
        assertThat(pedido.getValue().referencia()).isEqualTo(p.getId().toString());
        assertThat(pedido.getValue().urlNotificacao()).isEqualTo("https://api.clinplay.test/api/webhooks/mercadopago?pagamento=" + p.getId());
        assertThat(pedido.getValue().expiraEm()).isEqualTo(p.getExpiraEm());
    }

    @Test
    @DisplayName("PAG-A02: sem conta aprovada, a cobrança é recusada antes de falar com o gateway")
    void iniciarSemConta() {
        Acompanhamento t = acompanhamento(SituacaoDoAcompanhamento.AGUARDANDO_PAGAMENTO);
        when(contas.aprovadaDa(clinica.getId())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> servico.iniciar(t)).satisfies(e -> assertThat(codigo(e)).isEqualTo("CONTA_DE_RECEBIMENTO_AUSENTE"));
        assertThat(servico.clinicaRecebe(clinica.getId())).isFalse();
        verify(gateway, never()).criarPreferencia(anyString(), any());
    }

    @Test
    @DisplayName("gateway fora do ar na criação vira 502, para o aceite voltar inteiro")
    void iniciarComGatewayFora() {
        Acompanhamento t = acompanhamento(SituacaoDoAcompanhamento.AGUARDANDO_PAGAMENTO);
        when(pagamentos.save(any())).thenAnswer(inv -> {
            Pagamento p = inv.getArgument(0);
            p.setId(UUID.randomUUID());
            return p;
        });
        when(gateway.criarPreferencia(anyString(), any())).thenThrow(new GatewayIndisponivel("fora", null));

        assertThatThrownBy(() -> servico.iniciar(t)).satisfies(e -> assertThat(codigo(e)).isEqualTo("GATEWAY_INDISPONIVEL"));
    }

    /* ---- Conciliação ---- */

    @Test
    @DisplayName("PAG-A04: o aviso de pago confirmado no gateway ativa o acompanhamento e registra o método")
    void pagoAtiva() {
        Acompanhamento t = acompanhamento(SituacaoDoAcompanhamento.AGUARDANDO_PAGAMENTO);
        Pagamento p = pagamento(t, StatusPagamento.PENDENTE);
        when(gateway.consultar("token-da-clinica", "9001")).thenReturn(noGateway(p, "9001", "approved", "150", CONTA_MP));

        assertThat(servico.conciliarPeloAviso(p.getId(), "9001")).contains(StatusPagamento.PAGO);

        assertThat(p.getMetodo()).isEqualTo(MetodoPagamento.PIX);
        assertThat(p.getIdExterno()).isEqualTo("9001");
        assertThat(p.getPagoEm()).isEqualTo(AGORA.plusSeconds(60));
        assertThat(t.getSituacao()).isEqualTo(SituacaoDoAcompanhamento.ATIVO);
    }

    @Test
    @DisplayName("PAG-A05: o mesmo aviso duas vezes não ativa nem registra duas vezes")
    void avisoRepetido() {
        Acompanhamento t = acompanhamento(SituacaoDoAcompanhamento.AGUARDANDO_PAGAMENTO);
        Pagamento p = pagamento(t, StatusPagamento.PENDENTE);
        when(gateway.consultar("token-da-clinica", "9001")).thenReturn(noGateway(p, "9001", "approved", "150", CONTA_MP));

        servico.conciliarPeloAviso(p.getId(), "9001");
        servico.conciliarPeloAviso(p.getId(), "9001");

        verify(historico, times(1)).registrarSemEquipe(any(), eq("Mercado Pago"), eq(Tipo.TRATAMENTO_INICIADO), any(), any());
        assertThat(p.getStatus()).isEqualTo(StatusPagamento.PAGO);
    }

    @Test
    @DisplayName("PAG-A03: pendente, recusado ou cancelado no gateway não ativam nada")
    void soAprovadoAtiva() {
        Acompanhamento t = acompanhamento(SituacaoDoAcompanhamento.AGUARDANDO_PAGAMENTO);
        Pagamento p = pagamento(t, StatusPagamento.PENDENTE);
        for (String status : List.of("pending", "in_process", "rejected", "cancelled")) {
            when(gateway.consultar("token-da-clinica", status)).thenReturn(noGateway(p, status, status, "150", CONTA_MP));
            servico.conciliarPeloAviso(p.getId(), status);
        }

        assertThat(p.getStatus()).isEqualTo(StatusPagamento.PENDENTE);
        assertThat(t.getSituacao()).isEqualTo(SituacaoDoAcompanhamento.AGUARDANDO_PAGAMENTO);
    }

    @Test
    @DisplayName("PAG-A06: pagamento recebido por outra conta não ativa o acompanhamento desta cobrança")
    void outraConta() {
        Acompanhamento t = acompanhamento(SituacaoDoAcompanhamento.AGUARDANDO_PAGAMENTO);
        Pagamento p = pagamento(t, StatusPagamento.PENDENTE);
        when(gateway.consultar("token-da-clinica", "9001")).thenReturn(noGateway(p, "9001", "approved", "150", 555L));

        servico.conciliarPeloAviso(p.getId(), "9001");

        assertThat(p.getStatus()).isEqualTo(StatusPagamento.PENDENTE);
        assertThat(t.getSituacao()).isEqualTo(SituacaoDoAcompanhamento.AGUARDANDO_PAGAMENTO);
    }

    @Test
    @DisplayName("PAG-A06: a cobrança guarda a conta da criação; trocar a conta depois não muda o destino conferido")
    void contaDaCriacao() {
        Acompanhamento t = acompanhamento(SituacaoDoAcompanhamento.AGUARDANDO_PAGAMENTO);
        Pagamento p = pagamento(t, StatusPagamento.PENDENTE);
        ContaDeRecebimento nova = conta(777L);
        when(contas.aprovadaDa(clinica.getId())).thenReturn(Optional.of(nova));
        when(gateway.consultar("token-da-clinica", "9001")).thenReturn(noGateway(p, "9001", "approved", "150", 777L));

        servico.conciliarPeloAviso(p.getId(), "9001");

        assertThat(p.getStatus()).isEqualTo(StatusPagamento.PENDENTE);
    }

    @Test
    @DisplayName("valor diferente do cobrado não ativa nada")
    void valorDiferente() {
        Acompanhamento t = acompanhamento(SituacaoDoAcompanhamento.AGUARDANDO_PAGAMENTO);
        Pagamento p = pagamento(t, StatusPagamento.PENDENTE);
        when(gateway.consultar("token-da-clinica", "9001")).thenReturn(noGateway(p, "9001", "approved", "1.50", CONTA_MP));

        servico.conciliarPeloAviso(p.getId(), "9001");

        assertThat(p.getStatus()).isEqualTo(StatusPagamento.PENDENTE);
    }

    @Test
    @DisplayName("aviso de um pagamento com a referência de outra cobrança é ignorado")
    void referenciaDeOutraCobranca() {
        Acompanhamento t = acompanhamento(SituacaoDoAcompanhamento.AGUARDANDO_PAGAMENTO);
        Pagamento p = pagamento(t, StatusPagamento.PENDENTE);
        when(gateway.consultar("token-da-clinica", "9001")).thenReturn(new PagamentoNoGateway("9001", "approved",
                UUID.randomUUID().toString(), new BigDecimal("150"), CONTA_MP, "bank_transfer", "pix", AGORA));

        servico.conciliarPeloAviso(p.getId(), "9001");

        assertThat(p.getStatus()).isEqualTo(StatusPagamento.PENDENTE);
    }

    @Test
    @DisplayName("pago depois da expiração: o acompanhamento não volta à vida, mas o dinheiro fica registrado e reembolsável")
    void pagoDepoisDeExpirar() {
        Acompanhamento t = acompanhamento(SituacaoDoAcompanhamento.CANCELADO);
        Pagamento p = pagamento(t, StatusPagamento.EXPIRADO);
        when(gateway.consultar("token-da-clinica", "9001")).thenReturn(noGateway(p, "9001", "approved", "150", CONTA_MP));

        servico.conciliarPeloAviso(p.getId(), "9001");
        servico.conciliarPeloAviso(p.getId(), "9001");

        assertThat(p.getStatus()).isEqualTo(StatusPagamento.EXPIRADO);
        assertThat(t.getSituacao()).isEqualTo(SituacaoDoAcompanhamento.CANCELADO);
        assertThat(p.isRecebidoForaDoFluxo()).isTrue();
        assertThat(p.temDinheiroNoGateway()).isTrue();
        verify(historico, times(1)).registrarSemEquipe(any(), any(), eq(Tipo.TRATAMENTO_EDITADO), any(), any());
    }

    @Test
    @DisplayName("PAG-A10: o reembolso confirmado no gateway finaliza o acompanhamento; repetido, não faz nada")
    void reembolsadoFinaliza() {
        Acompanhamento t = acompanhamento(SituacaoDoAcompanhamento.ATIVO);
        Pagamento p = pagamento(t, StatusPagamento.PAGO);
        p.setIdExterno("9001");
        when(gateway.consultar("token-da-clinica", "9001")).thenReturn(noGateway(p, "9001", "refunded", "150", CONTA_MP));

        servico.conciliarPeloAviso(p.getId(), "9001");
        servico.conciliarPeloAviso(p.getId(), "9001");

        assertThat(p.getStatus()).isEqualTo(StatusPagamento.REEMBOLSADO);
        assertThat(t.isFinalizado()).isTrue();
        verify(historico, times(1)).registrarSemEquipe(any(), eq("Mercado Pago"), eq(Tipo.TRATAMENTO_FINALIZADO), any(), any());
    }

    @Test
    @DisplayName("reembolsado antes de qualquer pago registrado é ignorado")
    void reembolsadoAntesDePago() {
        Acompanhamento t = acompanhamento(SituacaoDoAcompanhamento.AGUARDANDO_PAGAMENTO);
        Pagamento p = pagamento(t, StatusPagamento.PENDENTE);
        when(gateway.consultar("token-da-clinica", "9001")).thenReturn(noGateway(p, "9001", "refunded", "150", CONTA_MP));

        servico.conciliarPeloAviso(p.getId(), "9001");

        assertThat(p.getStatus()).isEqualTo(StatusPagamento.PENDENTE);
        assertThat(t.isFinalizado()).isFalse();
    }

    /* ---- Recebido por fora ---- */

    @Test
    @DisplayName("PAG-A08: marcar como recebido por fora ativa o acompanhamento, fecha a página e entra no histórico com quem marcou")
    void recebidoPorFora() {
        Acompanhamento t = acompanhamento(SituacaoDoAcompanhamento.AGUARDANDO_PAGAMENTO);
        Pagamento p = pagamento(t, StatusPagamento.PENDENTE);
        p.setPreferenciaId("pref-1");
        when(acesso.profissional(clinica.getId(), ana.getProfissional().getId())).thenReturn(ana);

        servico.recebidoPorFora(ana.getProfissional().getId(), t.getId());

        assertThat(p.getStatus()).isEqualTo(StatusPagamento.PAGO);
        assertThat(p.getMetodo()).isEqualTo(MetodoPagamento.FORA_DA_PLATAFORMA);
        assertThat(t.getSituacao()).isEqualTo(SituacaoDoAcompanhamento.ATIVO);
        verify(historico).registrar(eq(clinica), eq(ana), eq(Tipo.TRATAMENTO_INICIADO), any(), any());
        verify(gateway).encerrarPreferencia("token-da-clinica", "pref-1");

        assertThatThrownBy(() -> servico.recebidoPorFora(ana.getProfissional().getId(), t.getId()))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("SEM_COBRANCA_PENDENTE"));
        verify(historico, times(1)).registrar(any(), any(), eq(Tipo.TRATAMENTO_INICIADO), any(), any());
    }

    @Test
    @DisplayName("recebido por fora com a página já fora do ar ainda vale: o gateway não desfaz o que foi decidido")
    void recebidoPorForaComGatewayFora() {
        Acompanhamento t = acompanhamento(SituacaoDoAcompanhamento.AGUARDANDO_PAGAMENTO);
        Pagamento p = pagamento(t, StatusPagamento.PENDENTE);
        p.setPreferenciaId("pref-1");
        when(acesso.profissional(clinica.getId(), ana.getProfissional().getId())).thenReturn(ana);
        org.mockito.Mockito.doThrow(new GatewayIndisponivel("fora", null)).when(gateway).encerrarPreferencia(anyString(), anyString());

        servico.recebidoPorFora(ana.getProfissional().getId(), t.getId());

        assertThat(p.getStatus()).isEqualTo(StatusPagamento.PAGO);
    }

    /* ---- Reembolso ---- */

    private ClinProfissional comTodasAsPermissoesMenosDono() {
        ClinProfissional quase = vinculo(clinica, fisio("Bia"), new Permissoes(false, true, true, true, true, true, true, true));
        when(acesso.profissional(clinica.getId(), quase.getProfissional().getId())).thenReturn(quase);
        return quase;
    }

    private ClinProfissional dono() {
        ClinProfissional dono = vinculo(clinica, fisio("Dora"), Permissoes.deDono());
        when(acesso.profissional(clinica.getId(), dono.getProfissional().getId())).thenReturn(dono);
        return dono;
    }

    @Test
    @DisplayName("PAG-A09: quem não é o responsável recebe 403 ao reembolsar, mesmo com todas as outras permissões")
    void soResponsavelReembolsa() {
        Acompanhamento t = acompanhamento(SituacaoDoAcompanhamento.ATIVO);
        Pagamento p = pagamento(t, StatusPagamento.PAGO);
        p.setIdExterno("9001");
        ClinProfissional quase = comTodasAsPermissoesMenosDono();

        assertThatThrownBy(() -> servico.reembolsar(quase.getProfissional().getId(), t.getId()))
                .satisfies(e -> {
                    assertThat(codigo(e)).isEqualTo("SEM_PERMISSAO");
                    assertThat(((ApiException) e).getStatus().value()).isEqualTo(403);
                });
        verify(gateway, never()).reembolsar(anyString(), anyString(), anyString());
    }

    @Test
    @DisplayName("PAG-A10: o responsável reembolsa o valor inteiro, com chave de idempotência, e o acompanhamento finaliza")
    void reembolsar() {
        Acompanhamento t = acompanhamento(SituacaoDoAcompanhamento.ATIVO);
        Pagamento p = pagamento(t, StatusPagamento.PAGO);
        p.setIdExterno("9001");
        ClinProfissional dono = dono();
        when(gateway.consultar("token-da-clinica", "9001")).thenReturn(noGateway(p, "9001", "refunded", "150", CONTA_MP));

        servico.reembolsar(dono.getProfissional().getId(), t.getId());

        verify(gateway).reembolsar("token-da-clinica", "9001", "clinplay-reembolso-" + p.getId());
        assertThat(p.getStatus()).isEqualTo(StatusPagamento.REEMBOLSADO);
        assertThat(t.isFinalizado()).isTrue();

        assertThatThrownBy(() -> servico.reembolsar(dono.getProfissional().getId(), t.getId()))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("PAGAMENTO_JA_REEMBOLSADO"));
        verify(gateway, times(1)).reembolsar(anyString(), anyString(), anyString());
    }

    @Test
    @DisplayName("o clique de reembolso não muda o status sozinho: sem a confirmação do gateway, continua pago")
    void cliqueNaoEscreveEstado() {
        Acompanhamento t = acompanhamento(SituacaoDoAcompanhamento.ATIVO);
        Pagamento p = pagamento(t, StatusPagamento.PAGO);
        p.setIdExterno("9001");
        ClinProfissional dono = dono();
        when(gateway.consultar("token-da-clinica", "9001")).thenReturn(noGateway(p, "9001", "approved", "150", CONTA_MP));

        servico.reembolsar(dono.getProfissional().getId(), t.getId());

        assertThat(p.getStatus()).isEqualTo(StatusPagamento.PAGO);
        assertThat(p.getReembolsoSolicitadoEm()).isEqualTo(AGORA);
        assertThat(t.isFinalizado()).isFalse();
    }

    @Test
    @DisplayName("pagamento recebido por fora não tem reembolso pela plataforma")
    void semReembolsoDoQueFoiPorFora() {
        Acompanhamento t = acompanhamento(SituacaoDoAcompanhamento.ATIVO);
        Pagamento p = pagamento(t, StatusPagamento.PAGO);
        p.setMetodo(MetodoPagamento.FORA_DA_PLATAFORMA);
        ClinProfissional dono = dono();

        assertThatThrownBy(() -> servico.reembolsar(dono.getProfissional().getId(), t.getId()))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("SEM_REEMBOLSO_PELA_PLATAFORMA"));
    }

    @Test
    @DisplayName("o dinheiro numa conta desconectada só volta pelo painel dela")
    void contaDesconectada() {
        Acompanhamento t = acompanhamento(SituacaoDoAcompanhamento.ATIVO);
        Pagamento p = pagamento(t, StatusPagamento.PAGO);
        p.setIdExterno("9001");
        conta.encerrar(SituacaoConta.DESCONECTADA, AGORA);
        when(contas.aprovadaDa(clinica.getId())).thenReturn(Optional.of(conta(777L)));
        ClinProfissional dono = dono();

        assertThatThrownBy(() -> servico.reembolsar(dono.getProfissional().getId(), t.getId()))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("CONTA_DESCONECTADA"));
    }

    /* ---- Expiração ---- */

    @Test
    @DisplayName("PAG-A07: no dia 6 a cobrança segue pendente; no dia 7 expira e o acompanhamento é cancelado")
    void expiraNoSetimoDia() {
        Acompanhamento t = acompanhamento(SituacaoDoAcompanhamento.AGUARDANDO_PAGAMENTO);
        Pagamento p = pagamento(t, StatusPagamento.PENDENTE);
        p.setPreferenciaId("pref-1");
        when(gateway.pagamentosDaReferencia("token-da-clinica", p.getId().toString())).thenReturn(List.of());

        servicoEm(AGORA.plus(Duration.ofDays(6))).expirarSeVencido(p.getId());
        assertThat(p.getStatus()).isEqualTo(StatusPagamento.PENDENTE);

        servicoEm(AGORA.plus(Duration.ofDays(7))).expirarSeVencido(p.getId());
        assertThat(p.getStatus()).isEqualTo(StatusPagamento.EXPIRADO);
        assertThat(t.getSituacao()).isEqualTo(SituacaoDoAcompanhamento.CANCELADO);
        verify(gateway).encerrarPreferencia("token-da-clinica", "pref-1");

        /* A segunda passagem encontra o trabalho feito. */
        servicoEm(AGORA.plus(Duration.ofDays(8))).expirarSeVencido(p.getId());
        verify(historico, times(1)).registrarSemEquipe(any(), any(), eq(Tipo.TRATAMENTO_EDITADO), any(), any());
    }

    @Test
    @DisplayName("antes de expirar, pergunta ao gateway: o pago cujo aviso se perdeu é ativado, e não cancelado")
    void avisoPerdido() {
        Acompanhamento t = acompanhamento(SituacaoDoAcompanhamento.AGUARDANDO_PAGAMENTO);
        Pagamento p = pagamento(t, StatusPagamento.PENDENTE);
        when(gateway.pagamentosDaReferencia("token-da-clinica", p.getId().toString()))
                .thenReturn(List.of(noGateway(p, "9001", "approved", "150", CONTA_MP)));

        servicoEm(AGORA.plus(Duration.ofDays(7))).expirarSeVencido(p.getId());

        assertThat(p.getStatus()).isEqualTo(StatusPagamento.PAGO);
        assertThat(t.getSituacao()).isEqualTo(SituacaoDoAcompanhamento.ATIVO);
    }

    @Test
    @DisplayName("gateway fora do ar adia a expiração, até a tolerância de um dia")
    void gatewayForaAdia() {
        Acompanhamento t = acompanhamento(SituacaoDoAcompanhamento.AGUARDANDO_PAGAMENTO);
        Pagamento p = pagamento(t, StatusPagamento.PENDENTE);
        when(gateway.pagamentosDaReferencia(anyString(), anyString())).thenThrow(new GatewayIndisponivel("fora", null));

        servicoEm(AGORA.plus(Duration.ofDays(7))).expirarSeVencido(p.getId());
        assertThat(p.getStatus()).isEqualTo(StatusPagamento.PENDENTE);

        servicoEm(AGORA.plus(Duration.ofDays(8))).expirarSeVencido(p.getId());
        assertThat(p.getStatus()).isEqualTo(StatusPagamento.EXPIRADO);
    }

    /* ---- Leituras ---- */

    @Test
    @DisplayName("o paciente só vê o link enquanto a cobrança está pendente e no prazo")
    void linkSoNoPrazo() {
        Acompanhamento t = acompanhamento(SituacaoDoAcompanhamento.AGUARDANDO_PAGAMENTO);
        Pagamento p = pagamento(t, StatusPagamento.PENDENTE);
        p.setLinkDePagamento("https://sandbox.mercadopago.com/x");
        when(pagamentos.findFirstByAcompanhamentoIdOrderByCriadoEmDesc(t.getId())).thenReturn(Optional.of(p));

        assertThat(meu(servico.doAcompanhamento(paula.getId(), t.getId())))
                .hasValueSatisfying(m -> assertThat(m.linkDePagamento()).isNotNull());
        assertThat(meu(servicoEm(AGORA.plus(Duration.ofDays(7))).doAcompanhamento(paula.getId(), t.getId())))
                .hasValueSatisfying(m -> assertThat(m.linkDePagamento()).isNull());
    }

    @Test
    @DisplayName("o pagamento de outra pessoa não existe para quem pergunta")
    void pagamentoDeOutraPessoa() {
        Acompanhamento t = acompanhamento(SituacaoDoAcompanhamento.AGUARDANDO_PAGAMENTO);
        Pagamento p = pagamento(t, StatusPagamento.PENDENTE);
        ClinPaciente outro = new ClinPaciente(clinica, paciente("Olga"));
        outro.setId(UUID.randomUUID());
        when(pagamentos.findFirstByAcompanhamentoIdOrderByCriadoEmDesc(t.getId())).thenReturn(Optional.of(p));

        // Quem não é o paciente nem da equipe da clínica não alcança o acompanhamento.
        when(acesso.profissional(clinica.getId(), outro.getPaciente().getId())).thenThrow(new ApiException(
                org.springframework.http.HttpStatus.NOT_FOUND, "CLINICA_NAO_ENCONTRADA", "Clínica não encontrada."));
        assertThatThrownBy(() -> servico.doAcompanhamento(outro.getPaciente().getId(), t.getId()))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("ACOMPANHAMENTO_NAO_ENCONTRADO"));
        assertThatThrownBy(() -> servico.conciliarNoRetorno(outro.getPaciente().getId(), p.getId()))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("PAGAMENTO_NAO_ENCONTRADO"));
    }

    /* ---- O que o primeiro teste de ponta a ponta revelou (20/10/2026) ---- */

    @Test
    @DisplayName("pago duas vezes: o primeiro aprovado ativa, o segundo vira excedente registrado uma vez só")
    void pagoDuasVezes() {
        Acompanhamento t = acompanhamento(SituacaoDoAcompanhamento.AGUARDANDO_PAGAMENTO);
        Pagamento p = pagamento(t, StatusPagamento.PENDENTE);
        when(gateway.pagamentosDaReferencia("token-da-clinica", p.getId().toString())).thenReturn(List.of(
                noGateway(p, "9001", "approved", "150", CONTA_MP), noGateway(p, "9002", "approved", "150", CONTA_MP)));

        servico.conciliarNoRetorno(paula.getId(), p.getId());

        assertThat(p.getStatus()).isEqualTo(StatusPagamento.PAGO);
        assertThat(p.getIdExterno()).isEqualTo("9001");
        assertThat(p.excedentes()).containsExactly("9002");
        assertThat(t.getSituacao()).isEqualTo(SituacaoDoAcompanhamento.ATIVO);
        assertThat(PagamentoResponse.de(p).pagamentosExcedentes()).isEqualTo(1);

        /* O aviso do segundo pagamento chegando depois (ou o "já paguei" de novo) não conta outra vez. */
        when(gateway.consultar("token-da-clinica", "9002")).thenReturn(noGateway(p, "9002", "approved", "150", CONTA_MP));
        servico.conciliarPeloAviso(p.getId(), "9002");
        assertThat(p.excedentes()).containsExactly("9002");
        verify(historico, times(1)).registrarSemEquipe(any(), any(), eq(Tipo.TRATAMENTO_EDITADO), any(), any());
    }

    @Test
    @DisplayName("pago, a página de pagamento fecha: ela aceitaria um segundo pagamento")
    void pagoFechaAPagina() {
        Acompanhamento t = acompanhamento(SituacaoDoAcompanhamento.AGUARDANDO_PAGAMENTO);
        Pagamento p = pagamento(t, StatusPagamento.PENDENTE);
        p.setPreferenciaId("pref-1");
        when(gateway.consultar("token-da-clinica", "9001")).thenReturn(noGateway(p, "9001", "approved", "150", CONTA_MP));

        servico.conciliarPeloAviso(p.getId(), "9001");

        verify(gateway).encerrarPreferencia("token-da-clinica", "pref-1");
    }

    @Test
    @DisplayName("o retorno do paciente confere TODOS os pagamentos da referência, e não só o primeiro da busca")
    void retornoConfereTodos() {
        Acompanhamento t = acompanhamento(SituacaoDoAcompanhamento.AGUARDANDO_PAGAMENTO);
        Pagamento p = pagamento(t, StatusPagamento.PENDENTE);
        when(gateway.pagamentosDaReferencia("token-da-clinica", p.getId().toString())).thenReturn(List.of(
                noGateway(p, "9001", "approved", "150", CONTA_MP), noGateway(p, "8000", "rejected", "150", CONTA_MP)));

        assertThat(servico.conciliarNoRetorno(paula.getId(), p.getId()).status()).isEqualTo(StatusPagamento.PAGO);
        assertThat(p.excedentes()).as("recusado não é dinheiro a devolver").isEmpty();
    }

}
