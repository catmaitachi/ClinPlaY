package com.clinplay.api.modules.payroll.services;

import static com.clinplay.api.modules.clinics.services.Fixtures.clinica;
import static com.clinplay.api.modules.payroll.services.FolhaFixtures.contracheque;
import static com.clinplay.api.modules.payroll.services.FolhaFixtures.contrato;
import static com.clinplay.api.modules.payroll.services.FolhaFixtures.folha;
import static com.clinplay.api.modules.payroll.services.FolhaFixtures.gerente;
import static com.clinplay.api.modules.payroll.services.FolhaFixtures.pedido;
import static com.clinplay.api.modules.payroll.services.FolhaFixtures.salvo;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.clinplay.api.modules.clinics.errors.ClinicaErros;
import com.clinplay.api.modules.clinics.models.ClinProfissional;
import com.clinplay.api.modules.clinics.models.Clinica;
import com.clinplay.api.modules.clinics.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinics.services.AcessoClinica;
import com.clinplay.api.modules.payroll.dtos.ContrachequeResponse;
import com.clinplay.api.modules.payroll.models.Contracheque;
import com.clinplay.api.modules.payroll.models.ContratoTrabalho;
import com.clinplay.api.modules.payroll.models.FolhaPagamento;
import com.clinplay.api.modules.payroll.models.LancamentoFolha;
import com.clinplay.api.modules.payroll.models.enums.CategoriaLancamento;
import com.clinplay.api.modules.payroll.models.enums.NaturezaLancamento;
import com.clinplay.api.modules.payroll.models.enums.TipoLancamento;
import com.clinplay.api.modules.payroll.repositories.ContrachequeRepository;
import com.clinplay.api.modules.payroll.repositories.LancamentoFolhaRepository;
import com.clinplay.api.modules.shared.errors.ApiException;

/** As quatro portas do {@link LancamentoService}, com os descontos do RF25 e os proventos do RF24. */
@ExtendWith(MockitoExtension.class)
class LancamentoServiceTest {

    private static final NaturezaLancamento DESCONTO = NaturezaLancamento.DESCONTO;

    @Mock private AcessoClinica acesso;
    @Mock private ContrachequeRepository contracheques;
    @Mock private LancamentoFolhaRepository lancamentos;
    @Mock private HistoricoDaFolha historico;
    @InjectMocks private LancamentoService servico;

    private final Clinica clinica = clinica();
    private final UUID usuario = UUID.randomUUID();
    private final ClinProfissional gerente = gerente(clinica);
    private final FolhaPagamento folha = folha(clinica, YearMonth.of(2026, 10));
    private final ContratoTrabalho contrato = contrato(clinica, "Bruno", "3000.00");
    private final Contracheque contracheque = contracheque(folha, contrato);

    @BeforeEach
    void gerenteDaFolha() {
        lenient().when(acesso.exigir(clinica.getId(), usuario, Permissao.FOLHA)).thenReturn(gerente);
    }

    private void aberto() {
        when(contracheques.paraEscrita(contracheque.getId(), clinica.getId())).thenReturn(Optional.of(contracheque));
    }

    private void contrachequeAberto(LancamentoFolha... existentes) {
        aberto();
        when(lancamentos.findByContrachequeId(contracheque.getId())).thenReturn(new ArrayList<>(List.of(existentes)));
    }

    private static String codigo(Throwable erro) {
        return ((ApiException) erro).getCodigo();
    }

    @Test
    @DisplayName("lançar uma falta soma o desconto, refaz o INSS, devolve o contracheque somado e registra no histórico")
    void criaFalta() {
        contrachequeAberto();

        ContrachequeResponse resposta = servico.criar(clinica.getId(), usuario, contracheque.getId(), DESCONTO,
                pedido(CategoriaLancamento.FALTA_INJUSTIFICADA, " dia 12 ", TipoLancamento.PERCENTUAL, "100", "2"));

        /* 200 de faltas, e o INSS cai para o de 2.800: 2.800 × 9% − 24,32 = 227,68. */
        assertThat(resposta.calculo().descontosLancados()).isEqualByComparingTo("200.00");
        assertThat(resposta.calculo().inss().valor()).isEqualByComparingTo("227.68");
        assertThat(resposta.totalDescontos()).isEqualByComparingTo("427.68");
        assertThat(resposta.valorLiquido()).isEqualByComparingTo("2572.32");
        assertThat(resposta.lancamentos()).singleElement().satisfies(l -> {
            assertThat(l.descricao()).as("aparada").isEqualTo("dia 12");
            assertThat(l.natureza()).isEqualTo(DESCONTO);
            assertThat(l.total()).isEqualByComparingTo("200.00");
        });
        verify(lancamentos).save(any(LancamentoFolha.class));
        verify(historico).contracheque(gerente, folha.getCompetencia(), "Bruno");
    }

    @Test
    @DisplayName("sem a permissão de folha, nada é lido: a recusa vem antes de qualquer consulta")
    void semPermissao() {
        when(acesso.exigir(clinica.getId(), usuario, Permissao.FOLHA)).thenThrow(ClinicaErros.semPermissao());

        assertThatThrownBy(() -> servico.criar(clinica.getId(), usuario, contracheque.getId(), DESCONTO,
                pedido(CategoriaLancamento.ATRASO, null, TipoLancamento.PERCENTUAL, "100", "1")))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("SEM_PERMISSAO"));
        verifyNoInteractions(contracheques, lancamentos, historico);
    }

    @Test
    @DisplayName("contracheque de outra clínica responde como inexistente")
    void contrachequeDeOutraClinica() {
        when(contracheques.paraEscrita(contracheque.getId(), clinica.getId())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> servico.criar(clinica.getId(), usuario, contracheque.getId(), DESCONTO,
                pedido(CategoriaLancamento.ATRASO, null, TipoLancamento.PERCENTUAL, "100", "1")))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("CONTRACHEQUE_NAO_ENCONTRADO"));
        verify(lancamentos, never()).save(any());
    }

    @Test
    @DisplayName("folha fechada não aceita lançamento, nem do dono")
    void folhaFechada() {
        folha.setFechada(true);
        when(contracheques.paraEscrita(contracheque.getId(), clinica.getId())).thenReturn(Optional.of(contracheque));

        assertThatThrownBy(() -> servico.criar(clinica.getId(), usuario, contracheque.getId(), DESCONTO,
                pedido(CategoriaLancamento.ATRASO, null, TipoLancamento.PERCENTUAL, "100", "1")))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("FOLHA_FECHADA"));
        verify(lancamentos, never()).save(any());
    }

    @Test
    @DisplayName("categoria de desconto não entra pelo caminho de proventos")
    void categoriaDeOutraNatureza() {
        aberto();

        assertThatThrownBy(() -> servico.criar(clinica.getId(), usuario, contracheque.getId(), NaturezaLancamento.PROVENTO,
                pedido(CategoriaLancamento.ADIANTAMENTO_SALARIAL, null, TipoLancamento.FIXO, "100", "1")))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("CATEGORIA_INVALIDA"));
        verify(lancamentos, never()).save(any());
    }

    @Test
    @DisplayName("\"outro desconto\" sem descrição é recusado; as categorias nomeadas dispensam")
    void outroPedeDescricao() {
        contrachequeAberto();

        assertThatThrownBy(() -> servico.criar(clinica.getId(), usuario, contracheque.getId(), DESCONTO,
                pedido(CategoriaLancamento.OUTRO_DESCONTO, "   ", TipoLancamento.FIXO, "50", "1")))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("DESCRICAO_OBRIGATORIA"));

        ContrachequeResponse resposta = servico.criar(clinica.getId(), usuario, contracheque.getId(), DESCONTO,
                pedido(CategoriaLancamento.ADIANTAMENTO_SALARIAL, "", TipoLancamento.FIXO, "50", "1"));
        assertThat(resposta.lancamentos()).singleElement().satisfies(l -> assertThat(l.descricao()).isNull());
    }

    @Test
    @DisplayName("desconto percentual acima de 100% é recusado")
    void percentualAcimaDoTeto() {
        aberto();

        assertThatThrownBy(() -> servico.criar(clinica.getId(), usuario, contracheque.getId(), DESCONTO,
                pedido(CategoriaLancamento.PENSAO_ALIMENTICIA, null, TipoLancamento.PERCENTUAL, "100.01", "1")))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("PERCENTUAL_INVALIDO"));
    }

    @Test
    @DisplayName("desconto que deixaria o líquido negativo é recusado, e a mensagem diz quanto cabe depois do INSS")
    void liquidoNegativo() {
        contrachequeAberto(salvo(contracheque, CategoriaLancamento.ADIANTAMENTO_SALARIAL, TipoLancamento.FIXO, "2500", "1"));

        assertThatThrownBy(() -> servico.criar(clinica.getId(), usuario, contracheque.getId(), DESCONTO,
                pedido(CategoriaLancamento.PENSAO_ALIMENTICIA, null, TipoLancamento.FIXO, "600", "1")))
                .satisfies(e -> {
                    assertThat(codigo(e)).isEqualTo("DESCONTO_EXCEDE_PROVENTOS");
                    /* 3.000 − 2.500 − 248,60 de INSS. */
                    assertThat(e.getMessage()).contains("251,40");
                });
        verify(lancamentos, never()).save(any());
        verifyNoInteractions(historico);
    }

    @Test
    @DisplayName("editar refaz a soma com o valor novo")
    void atualiza() {
        LancamentoFolha atraso = salvo(contracheque, CategoriaLancamento.ATRASO, TipoLancamento.PERCENTUAL, "100", "1");
        contrachequeAberto(atraso);
        when(lancamentos.findByIdAndContrachequeIdAndNatureza(atraso.getId(), contracheque.getId(), DESCONTO))
                .thenReturn(Optional.of(atraso));

        ContrachequeResponse resposta = servico.atualizar(clinica.getId(), usuario, contracheque.getId(), atraso.getId(),
                DESCONTO, pedido(CategoriaLancamento.ATRASO, null, TipoLancamento.PERCENTUAL, "100", "264"));

        /* 264 minutos (4,4 horas) de 3000/220 = 60,00; o INSS de 2.940 é 352,80 − 111,40 = 241,40. */
        assertThat(resposta.calculo().descontosLancados()).isEqualByComparingTo("60.00");
        assertThat(resposta.totalDescontos()).isEqualByComparingTo("301.40");
        assertThat(resposta.valorLiquido()).isEqualByComparingTo("2698.60");
    }

    @Test
    @DisplayName("um provento não é alcançado pelo caminho de descontos")
    void naturezaNoBuscar() {
        UUID provento = UUID.randomUUID();
        when(contracheques.paraEscrita(contracheque.getId(), clinica.getId())).thenReturn(Optional.of(contracheque));
        when(lancamentos.findByIdAndContrachequeIdAndNatureza(provento, contracheque.getId(), DESCONTO))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> servico.excluir(clinica.getId(), usuario, contracheque.getId(), provento, DESCONTO))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("LANCAMENTO_NAO_ENCONTRADO"));
        verify(lancamentos, never()).delete(any());
    }

    @Test
    @DisplayName("excluir tira a linha da soma e devolve o contracheque sem ela")
    void exclui() {
        LancamentoFolha adiantamento = salvo(contracheque, CategoriaLancamento.ADIANTAMENTO_SALARIAL, TipoLancamento.FIXO, "400", "1");
        LancamentoFolha falta = salvo(contracheque, CategoriaLancamento.FALTA_INJUSTIFICADA, TipoLancamento.PERCENTUAL, "100", "1");
        contrachequeAberto(adiantamento, falta);
        when(lancamentos.findByIdAndContrachequeIdAndNatureza(adiantamento.getId(), contracheque.getId(), DESCONTO))
                .thenReturn(Optional.of(adiantamento));

        ContrachequeResponse resposta = servico.excluir(clinica.getId(), usuario, contracheque.getId(), adiantamento.getId(),
                DESCONTO);

        assertThat(resposta.calculo().descontosLancados()).isEqualByComparingTo("100.00");
        assertThat(resposta.lancamentos()).extracting(ContrachequeResponse.LancamentoResponse::id).containsExactly(falta.getId());
        verify(lancamentos).delete(adiantamento);
    }

    // ---------------------------------------------------------------- RF24, proventos

    @Test
    @DisplayName("lançar hora extra soma do lado dos proventos, sobre a hora normal")
    void criaHoraExtra() {
        contrachequeAberto();

        ContrachequeResponse resposta = servico.criar(clinica.getId(), usuario, contracheque.getId(),
                NaturezaLancamento.PROVENTO, pedido(CategoriaLancamento.HORA_EXTRA, null, TipoLancamento.PERCENTUAL, "150", "10"));

        /* 10 horas a 150% de 3000/220 = 204,545... */
        assertThat(resposta.totalProventos()).isEqualByComparingTo("3204.55");
        assertThat(resposta.calculo().descontosLancados()).isEqualByComparingTo("0.00");
        assertThat(resposta.calculo().remuneracao()).as("a hora extra é salário").isEqualByComparingTo("3204.55");
        assertThat(resposta.lancamentos()).singleElement()
                .satisfies(l -> assertThat(l.natureza()).isEqualTo(NaturezaLancamento.PROVENTO));
    }

    @Test
    @DisplayName("provento percentual vai até 300% da base; acima disso é recusado")
    void tetoDoProvento() {
        aberto();

        assertThatThrownBy(() -> servico.criar(clinica.getId(), usuario, contracheque.getId(), NaturezaLancamento.PROVENTO,
                pedido(CategoriaLancamento.HORA_EXTRA, null, TipoLancamento.PERCENTUAL, "300.01", "1")))
                .satisfies(e -> {
                    assertThat(codigo(e)).isEqualTo("PERCENTUAL_INVALIDO");
                    assertThat(e.getMessage()).contains("300%");
                });
    }

    @Test
    @DisplayName("benefício pelo caminho de descontos é recusado")
    void beneficioPeloCaminhoErrado() {
        aberto();

        assertThatThrownBy(() -> servico.criar(clinica.getId(), usuario, contracheque.getId(), DESCONTO,
                pedido(CategoriaLancamento.VALE_TRANSPORTE, null, TipoLancamento.FIXO, "200", "1")))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("CATEGORIA_INVALIDA"));
    }

    @Test
    @DisplayName("tirar o provento que sustentava os descontos é recusado, e a linha fica")
    void removerProventoQueSustenta() {
        LancamentoFolha comissao = salvo(contracheque, CategoriaLancamento.COMISSAO, TipoLancamento.FIXO, "1000", "1");
        LancamentoFolha adiantamento = salvo(contracheque, CategoriaLancamento.ADIANTAMENTO_SALARIAL, TipoLancamento.FIXO, "3500", "1");
        contrachequeAberto(comissao, adiantamento);
        when(lancamentos.findByIdAndContrachequeIdAndNatureza(comissao.getId(), contracheque.getId(), NaturezaLancamento.PROVENTO))
                .thenReturn(Optional.of(comissao));

        assertThatThrownBy(() -> servico.excluir(clinica.getId(), usuario, contracheque.getId(), comissao.getId(),
                NaturezaLancamento.PROVENTO))
                .satisfies(e -> {
                    assertThat(codigo(e)).isEqualTo("LIQUIDO_NEGATIVO");
                    assertThat(e.getMessage()).contains("outubro de 2026");
                });
        verify(lancamentos, never()).delete(any());
    }

}
