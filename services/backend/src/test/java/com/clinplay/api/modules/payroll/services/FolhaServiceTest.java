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
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.YearMonth;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.clinplay.api.modules.clinics.models.ClinProfissional;
import com.clinplay.api.modules.clinics.models.Clinica;
import com.clinplay.api.modules.clinics.models.EventoHistorico.TipoEvento;
import com.clinplay.api.modules.clinics.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinics.services.AcessoClinica;
import com.clinplay.api.modules.payroll.dtos.AbrirFolhaRequest;
import com.clinplay.api.modules.payroll.dtos.ContrachequeResponse;
import com.clinplay.api.modules.payroll.dtos.FolhaResponse;
import com.clinplay.api.modules.payroll.models.Contracheque;
import com.clinplay.api.modules.payroll.models.ContratoTrabalho;
import com.clinplay.api.modules.payroll.models.FolhaPagamento;
import com.clinplay.api.modules.payroll.models.enums.CategoriaLancamento;
import com.clinplay.api.modules.payroll.models.enums.TipoLancamento;
import com.clinplay.api.modules.payroll.repositories.ContrachequeRepository;
import com.clinplay.api.modules.payroll.repositories.ContratoTrabalhoRepository;
import com.clinplay.api.modules.payroll.repositories.FolhaPagamentoRepository;
import com.clinplay.api.modules.payroll.repositories.LancamentoFolhaRepository;
import com.clinplay.api.modules.shared.errors.ApiException;

/** Abrir e ler a folha: quem entra nela, e o que acontece quando ela já existe. */
@ExtendWith(MockitoExtension.class)
class FolhaServiceTest {

    @Mock private AcessoClinica acesso;
    @Mock private FolhaPagamentoRepository folhas;
    @Mock private ContratoTrabalhoRepository contratos;
    @Mock private ContrachequeRepository contracheques;
    @Mock private LancamentoFolhaRepository lancamentos;
    @Mock private HistoricoDaFolha historico;
    @InjectMocks private FolhaService servico;

    private final Clinica clinica = clinica();
    private final UUID usuario = UUID.randomUUID();
    private final ClinProfissional gerente = gerente(clinica);
    private final YearMonth atual = YearMonth.now(ZoneId.of("America/Sao_Paulo"));
    private final List<Contracheque> gravados = new ArrayList<>();

    @BeforeEach
    void gerenteDaFolha() {
        when(acesso.exigir(clinica.getId(), usuario, Permissao.FOLHA)).thenReturn(gerente);
    }

    private static String codigo(Throwable erro) {
        return ((ApiException) erro).getCodigo();
    }

    private void gravaContracheques(FolhaPagamento folha) {
        when(contracheques.save(any(Contracheque.class))).thenAnswer(i -> {
            gravados.add(i.getArgument(0));
            return i.getArgument(0);
        });
        when(contracheques.daFolha(folha.getId())).thenAnswer(i -> List.copyOf(gravados));
    }

    @Test
    @DisplayName("abrir cria um contracheque para cada contrato que vigora no mês, e só para eles")
    void abre() {
        ContratoTrabalho ativo = contrato(clinica, "Ana", "3000.00");
        ContratoTrabalho futuro = contrato(clinica, "Bia", "2500.00");
        futuro.setAdmissao(atual.plusMonths(1).atDay(1));
        ContratoTrabalho desligado = contrato(clinica, "Caio", "2800.00");
        desligado.setDemissao(atual.minusMonths(1).atEndOfMonth());
        when(contratos.daClinica(clinica.getId())).thenReturn(List.of(ativo, futuro, desligado));
        when(folhas.findByClinicaIdAndCompetencia(clinica.getId(), atual)).thenReturn(Optional.empty());
        FolhaPagamento nova = folha(clinica, atual);
        when(folhas.save(any(FolhaPagamento.class))).thenReturn(nova);
        gravaContracheques(nova);

        FolhaService.Abertura abertura = servico.abrir(clinica.getId(), usuario, new AbrirFolhaRequest(atual.toString()));

        assertThat(abertura.criada()).isTrue();
        assertThat(abertura.folha().contracheques()).singleElement().satisfies(c -> {
            assertThat(c.funcionario().nome()).isEqualTo("Ana");
            assertThat(c.totalProventos()).as("o salário entra como provento").isEqualByComparingTo("3000.00");
            assertThat(c.valorLiquido()).isEqualByComparingTo("3000.00");
            assertThat(c.lancamentos()).isEmpty();
        });
        verify(historico).folha(eq(gerente), eq(TipoEvento.CRIOU), any(String.class));
    }

    @Test
    @DisplayName("abrir de novo uma folha aberta inclui só quem faltava, e não mexe no que já estava")
    void completa() {
        FolhaPagamento existente = folha(clinica, atual);
        ContratoTrabalho antigo = contrato(clinica, "Ana", "3000.00");
        ContratoTrabalho novo = contrato(clinica, "Bia", "2500.00");
        gravados.add(contracheque(existente, antigo));
        when(folhas.findByClinicaIdAndCompetencia(clinica.getId(), atual)).thenReturn(Optional.of(existente));
        when(contratos.daClinica(clinica.getId())).thenReturn(List.of(antigo, novo));
        gravaContracheques(existente);

        FolhaService.Abertura abertura = servico.abrir(clinica.getId(), usuario, new AbrirFolhaRequest(atual.toString()));

        assertThat(abertura.criada()).isFalse();
        assertThat(gravados).extracting(c -> c.getContrato().getId()).containsExactly(antigo.getId(), novo.getId());
        verify(contracheques).save(any(Contracheque.class));
        verify(folhas, never()).save(any());
        verify(historico).folha(eq(gerente), eq(TipoEvento.EDITOU), any(String.class));
    }

    @Test
    @DisplayName("folha fechada não reabre")
    void fechada() {
        FolhaPagamento fechada = folha(clinica, atual);
        fechada.setFechada(true);
        when(folhas.findByClinicaIdAndCompetencia(clinica.getId(), atual)).thenReturn(Optional.of(fechada));

        assertThatThrownBy(() -> servico.abrir(clinica.getId(), usuario, new AbrirFolhaRequest(atual.toString())))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("FOLHA_FECHADA"));
        verify(contracheques, never()).save(any());
    }

    @Test
    @DisplayName("sem contrato vigente, a folha não nasce vazia")
    void semContratos() {
        when(folhas.findByClinicaIdAndCompetencia(clinica.getId(), atual)).thenReturn(Optional.empty());
        when(contratos.daClinica(clinica.getId())).thenReturn(List.of());

        assertThatThrownBy(() -> servico.abrir(clinica.getId(), usuario, new AbrirFolhaRequest(atual.toString())))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("SEM_CONTRATOS"));
        verify(folhas, never()).save(any());
    }

    @ParameterizedTest
    @ValueSource(strings = {"2026-13", "2026-00", "1999-12", "2999-01"})
    @DisplayName("competência fora de 2000 até o mês que vem é recusada")
    void competenciaInvalida(String competencia) {
        assertThatThrownBy(() -> servico.abrir(clinica.getId(), usuario, new AbrirFolhaRequest(competencia)))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("COMPETENCIA_INVALIDA"));
    }

    @Test
    @DisplayName("o mês que vem ainda pode ser aberto: a folha costuma ser preparada antes")
    void mesQueVem() {
        YearMonth proximo = atual.plusMonths(1);
        when(folhas.findByClinicaIdAndCompetencia(clinica.getId(), proximo)).thenReturn(Optional.empty());
        when(contratos.daClinica(clinica.getId())).thenReturn(List.of(contrato(clinica, "Ana", "3000.00")));
        FolhaPagamento nova = folha(clinica, proximo);
        when(folhas.save(any(FolhaPagamento.class))).thenReturn(nova);
        gravaContracheques(nova);

        assertThat(servico.abrir(clinica.getId(), usuario, new AbrirFolhaRequest(proximo.toString())).criada()).isTrue();
    }

    @Test
    @DisplayName("folha de outra clínica responde como inexistente")
    void detalharDeOutraClinica() {
        UUID folhaId = UUID.randomUUID();
        when(folhas.findByIdAndClinicaId(folhaId, clinica.getId())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> servico.detalhar(clinica.getId(), usuario, folhaId))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("FOLHA_NAO_ENCONTRADA"));
    }

    @Test
    @DisplayName("o detalhe distribui os lançamentos por contracheque, e quem não tem nenhum aparece vazio")
    void detalha() {
        FolhaPagamento folha = folha(clinica, atual);
        Contracheque daAna = contracheque(folha, contrato(clinica, "Ana", "3000.00"));
        Contracheque daBia = contracheque(folha, contrato(clinica, "Bia", "2000.00"));
        when(folhas.findByIdAndClinicaId(folha.getId(), clinica.getId())).thenReturn(Optional.of(folha));
        when(contracheques.daFolha(folha.getId())).thenReturn(List.of(daAna, daBia));
        when(lancamentos.findByContrachequeFolhaId(folha.getId())).thenReturn(List.of(
                salvo(daAna, CategoriaLancamento.ATRASO, TipoLancamento.PERCENTUAL, "100", "2")));

        FolhaResponse resposta = servico.detalhar(clinica.getId(), usuario, folha.getId());

        assertThat(resposta.contracheques()).extracting(c -> c.lancamentos().size()).containsExactly(1, 0);
        ContrachequeResponse.LancamentoResponse atraso = resposta.contracheques().get(0).lancamentos().get(0);
        /* 2 horas de 3000/220 = 27,27. */
        assertThat(atraso.total()).isEqualByComparingTo("27.27");
    }

}
