package com.clinplay.api.modules.payroll.services;

import static com.clinplay.api.modules.clinics.services.Fixtures.clinica;
import static com.clinplay.api.modules.payroll.services.FolhaFixtures.contracheque;
import static com.clinplay.api.modules.payroll.services.FolhaFixtures.contrato;
import static com.clinplay.api.modules.payroll.services.FolhaFixtures.folha;
import static com.clinplay.api.modules.payroll.services.FolhaFixtures.gerente;
import static com.clinplay.api.modules.payroll.services.FolhaFixtures.salvo;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.clinplay.api.modules.clinics.models.ClinProfissional;
import com.clinplay.api.modules.clinics.models.Clinica;
import com.clinplay.api.modules.clinics.models.EventoHistorico.TipoEvento;
import com.clinplay.api.modules.clinics.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinics.repositories.ClinProfissionalRepository;
import com.clinplay.api.modules.clinics.services.AcessoClinica;
import com.clinplay.api.modules.payroll.dtos.RescisaoRequest;
import com.clinplay.api.modules.payroll.dtos.RescisaoResponse;
import com.clinplay.api.modules.payroll.models.Contracheque;
import com.clinplay.api.modules.payroll.models.ContratoTrabalho;
import com.clinplay.api.modules.payroll.models.Rescisao;
import com.clinplay.api.modules.payroll.models.enums.CategoriaLancamento;
import com.clinplay.api.modules.payroll.models.enums.MotivoRescisao;
import com.clinplay.api.modules.payroll.models.enums.TipoLancamento;
import com.clinplay.api.modules.payroll.repositories.ContrachequeRepository;
import com.clinplay.api.modules.payroll.repositories.ContratoTrabalhoRepository;
import com.clinplay.api.modules.payroll.repositories.LancamentoFolhaRepository;
import com.clinplay.api.modules.payroll.repositories.RescisaoRepository;
import com.clinplay.api.modules.shared.errors.ApiException;

/** Simular, registrar e desfazer a rescisão (RF27), e o que ela faz com o contrato e a folha. */
@ExtendWith(MockitoExtension.class)
class RescisaoServiceTest {

    @Mock private AcessoClinica acesso;
    @Mock private ClinProfissionalRepository profissionais;
    @Mock private ContratoTrabalhoRepository contratos;
    @Mock private RescisaoRepository rescisoes;
    @Mock private ContrachequeRepository contracheques;
    @Mock private LancamentoFolhaRepository lancamentos;
    @Mock private HistoricoDaFolha historico;
    @InjectMocks private RescisaoService servico;

    private final Clinica clinica = clinica();
    private final UUID usuario = UUID.randomUUID();
    private final ClinProfissional gerente = gerente(clinica);
    private final ContratoTrabalho contrato = contrato(clinica, "Ana", "3000.00");
    private final UUID vinculo = contrato.getClinProfissional().getId();
    private final LocalDate hoje = LocalDate.now(ZoneId.of("America/Sao_Paulo"));

    @BeforeEach
    void cenario() {
        lenient().when(acesso.exigir(clinica.getId(), usuario, Permissao.FOLHA)).thenReturn(gerente);
        lenient().when(profissionais.findById(vinculo)).thenReturn(Optional.of(contrato.getClinProfissional()));
        lenient().when(contratos.findByClinProfissionalId(vinculo)).thenReturn(Optional.of(contrato));
    }

    private static String codigo(Throwable erro) {
        return ((ApiException) erro).getCodigo();
    }

    private RescisaoRequest semJustaCausa(BigDecimal fgts) {
        return new RescisaoRequest(hoje, MotivoRescisao.SEM_JUSTA_CAUSA, true, fgts);
    }

    @Test
    @DisplayName("simular faz a conta e não grava nada, nem a demissão")
    void simula() {
        RescisaoResponse simulada = servico.simular(clinica.getId(), usuario, vinculo, semJustaCausa(new BigDecimal("6000")));

        assertThat(simulada.id()).isNull();
        assertThat(simulada.multaRescisoria()).isEqualByComparingTo("2400.00");
        assertThat(contrato.getDemissao()).isNull();
        verify(rescisoes, never()).save(any());
    }

    @Test
    @DisplayName("registrar encerra o contrato e tira da folha aberta o contracheque vazio do mês do desligamento")
    void registra() {
        Contracheque doMes = contracheque(folha(clinica, YearMonth.from(hoje)), contrato);
        Contracheque anterior = contracheque(folha(clinica, YearMonth.from(hoje).minusMonths(1)), contrato);
        when(rescisoes.findByContratoId(contrato.getId())).thenReturn(Optional.empty());
        when(contracheques.abertosDoContratoParaEscrita(contrato.getId())).thenReturn(List.of(anterior, doMes));
        when(lancamentos.findByContrachequeId(doMes.getId())).thenReturn(List.of());

        servico.salvar(clinica.getId(), usuario, vinculo, semJustaCausa(new BigDecimal("6000")));

        assertThat(contrato.getDemissao()).isEqualTo(hoje);
        verify(rescisoes).save(any(Rescisao.class));
        verify(contracheques).delete(doMes);
        verify(contracheques, never()).delete(anterior);
        verify(historico).rescisao(gerente, TipoEvento.CRIOU, "Ana");
    }

    @Test
    @DisplayName("contracheque do mês com lançamento não sai sozinho: a rescisão é recusada")
    void contrachequeComLancamento() {
        Contracheque doMes = contracheque(folha(clinica, YearMonth.from(hoje)), contrato);
        when(rescisoes.findByContratoId(contrato.getId())).thenReturn(Optional.empty());
        when(contracheques.abertosDoContratoParaEscrita(contrato.getId())).thenReturn(List.of(doMes));
        when(lancamentos.findByContrachequeId(doMes.getId())).thenReturn(List.of(
                salvo(doMes, CategoriaLancamento.ADIANTAMENTO_SALARIAL, TipoLancamento.FIXO, "500", "1")));

        assertThatThrownBy(() -> servico.salvar(clinica.getId(), usuario, vinculo, semJustaCausa(new BigDecimal("6000"))))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("CONTRACHEQUE_COM_LANCAMENTOS"));
        assertThat(contrato.getDemissao()).isNull();
        verify(contracheques, never()).delete(any());
    }

    @Test
    @DisplayName("sem o saldo do FGTS, ele é estimado, e o mês fechado entra com o FGTS do contracheque dele")
    void fgtsEstimado() {
        YearMonth mesPassado = YearMonth.from(hoje).minusMonths(1);
        var fechada = folha(clinica, mesPassado);
        fechada.setFechada(true);
        Contracheque pago = contracheque(fechada, contrato);
        when(contracheques.fechadosDoContrato(contrato.getId())).thenReturn(List.of(pago));
        when(lancamentos.findByContrachequeIdIn(List.of(pago.getId()))).thenReturn(List.of(
                salvo(pago, CategoriaLancamento.HORA_EXTRA, TipoLancamento.PERCENTUAL, "150", "10")));

        RescisaoResponse r = servico.simular(clinica.getId(), usuario, vinculo, semJustaCausa(null));

        /* 10 horas a 150% de 3000/220 = 204,55; 8% de 3.204,55 = 256,36 no mês fechado. */
        Rescisao referencia = new Rescisao(contrato);
        referencia.setDesligamentoEm(hoje);
        referencia.setMotivo(MotivoRescisao.SEM_JUSTA_CAUSA);
        referencia.setAvisoIndenizado(true);
        referencia.setSaldoFgtsEstimado(true);
        referencia.calcular(Map.of(mesPassado, new BigDecimal("256.36")));
        assertThat(r.saldoFgtsEstimado()).isTrue();
        assertThat(r.saldoFgts()).isEqualByComparingTo(referencia.getSaldoFgts());
        assertThat(r.multaRescisoria()).isEqualByComparingTo(referencia.getMultaRescisoria());
    }

    @Test
    @DisplayName("com o saldo do extrato, nada é estimado nem lido das folhas")
    void fgtsInformado() {
        RescisaoResponse r = servico.simular(clinica.getId(), usuario, vinculo, semJustaCausa(new BigDecimal("6000")));

        assertThat(r.saldoFgtsEstimado()).isFalse();
        assertThat(r.multaRescisoria()).isEqualByComparingTo("2400.00");
        verify(lancamentos, never()).findByContrachequeIdIn(any());
    }

    @Test
    @DisplayName("desligamento antes da admissão, ou a mais de 90 dias daqui, é recusado")
    void desligamentoInvalido() {
        assertThatThrownBy(() -> servico.simular(clinica.getId(), usuario, vinculo,
                new RescisaoRequest(LocalDate.of(2024, 2, 29), MotivoRescisao.JUSTA_CAUSA, false, null)))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("DESLIGAMENTO_INVALIDO"));
        assertThatThrownBy(() -> servico.simular(clinica.getId(), usuario, vinculo,
                new RescisaoRequest(hoje.plusDays(91), MotivoRescisao.JUSTA_CAUSA, false, null)))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("DESLIGAMENTO_INVALIDO"));
    }

    @Test
    @DisplayName("na justa causa, aviso indenizado e FGTS informados não entram nem ficam gravados")
    void justaCausaIgnoraOQueNaoUsa() {
        RescisaoResponse r = servico.simular(clinica.getId(), usuario, vinculo,
                new RescisaoRequest(hoje, MotivoRescisao.JUSTA_CAUSA, true, new BigDecimal("6000")));

        assertThat(r.avisoIndenizado()).isFalse();
        assertThat(r.saldoFgts()).isNull();
        assertThat(r.multaRescisoria()).isEqualByComparingTo("0.00");
    }

    @Test
    @DisplayName("sem contrato não há rescisão")
    void semContrato() {
        when(contratos.findByClinProfissionalId(vinculo)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> servico.simular(clinica.getId(), usuario, vinculo, semJustaCausa(BigDecimal.TEN)))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("CONTRATO_NAO_ENCONTRADO"));
    }

    @Test
    @DisplayName("desfazer devolve o contrato à vigência")
    void desfaz() {
        contrato.setDemissao(hoje);
        Rescisao registrada = new Rescisao(contrato);
        when(rescisoes.findByContratoId(contrato.getId())).thenReturn(Optional.of(registrada));

        servico.excluir(clinica.getId(), usuario, vinculo);

        assertThat(contrato.getDemissao()).isNull();
        verify(rescisoes).delete(registrada);
        verify(historico).rescisao(gerente, TipoEvento.EXCLUIU, "Ana");
    }

    @Test
    @DisplayName("desfazer o que não existe responde como inexistente")
    void desfazerSemRescisao() {
        when(rescisoes.findByContratoId(contrato.getId())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> servico.excluir(clinica.getId(), usuario, vinculo))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("RESCISAO_NAO_ENCONTRADA"));
    }

    // ---------------------------------------------------------------- RF28, folha fechada

    private void folhaFechadaEm(YearMonth competencia) {
        var fechada = folha(clinica, competencia);
        fechada.setFechada(true);
        when(contracheques.fechadosDoContrato(contrato.getId())).thenReturn(List.of(contracheque(fechada, contrato)));
    }

    @Test
    @DisplayName("desligar no mês de uma folha já fechada é recusado: o mês foi pago, e o saldo pagaria de novo")
    void desligamentoEmMesFechado() {
        folhaFechadaEm(YearMonth.from(hoje));

        assertThatThrownBy(() -> servico.salvar(clinica.getId(), usuario, vinculo, semJustaCausa(new BigDecimal("6000"))))
                .satisfies(e -> {
                    assertThat(codigo(e)).isEqualTo("DESLIGAMENTO_EM_FOLHA_FECHADA");
                    assertThat(e.getMessage()).contains(String.valueOf(hoje.getYear()));
                });
        assertThat(contrato.getDemissao()).isNull();
        verify(rescisoes, never()).save(any());
    }

    @Test
    @DisplayName("a simulação já avisa, antes de alguém preencher o resto")
    void simulacaoEmMesFechado() {
        folhaFechadaEm(YearMonth.from(hoje));

        assertThatThrownBy(() -> servico.simular(clinica.getId(), usuario, vinculo, semJustaCausa(new BigDecimal("6000"))))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("DESLIGAMENTO_EM_FOLHA_FECHADA"));
    }

    @Test
    @DisplayName("folha fechada de um mês ANTERIOR ao desligamento não impede: aquele mês foi pago e acabou")
    void mesFechadoAnterior() {
        folhaFechadaEm(YearMonth.from(hoje).minusMonths(1));

        RescisaoResponse simulada = servico.simular(clinica.getId(), usuario, vinculo, semJustaCausa(new BigDecimal("6000")));

        assertThat(simulada.multaRescisoria()).isEqualByComparingTo("2400.00");
    }

}
