package com.clinplay.api.modules.acompanhamentos.services;

import static com.clinplay.api.modules.clinicas.services.Fixtures.*;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.clinplay.api.modules.clinicas.models.ClinPaciente;
import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.Clinica;
import com.clinplay.api.modules.clinicas.models.EventoHistorico.TipoEvento;
import com.clinplay.api.modules.clinicas.models.Permissoes;
import com.clinplay.api.modules.clinicas.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinicas.repositories.ClinPacienteRepository;
import com.clinplay.api.modules.clinicas.repositories.ClinProfissionalRepository;
import com.clinplay.api.modules.clinicas.services.AcessoClinica;
import com.clinplay.api.modules.clinicas.services.HistoricoService;
import com.clinplay.api.modules.exercicios.dtos.ConfigDto;
import com.clinplay.api.modules.exercicios.models.Exercicio;
import com.clinplay.api.modules.exercicios.repositories.ExercicioRepository;
import com.clinplay.api.modules.profiles.models.Paciente;
import com.clinplay.api.modules.shared.errors.ApiException;
import com.clinplay.api.modules.acompanhamentos.dtos.LembreteDto;
import com.clinplay.api.modules.acompanhamentos.dtos.PrescricaoRequest;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoRequest;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoResponse;
import com.clinplay.api.modules.acompanhamentos.models.Prescricao;
import com.clinplay.api.modules.acompanhamentos.models.Acompanhamento;
import com.clinplay.api.modules.acompanhamentos.repositories.AcompanhamentoRepository;

/** As duas regras do {@link AcompanhamentoService}: mesma clínica, e cada um cuida dos seus. */
@ExtendWith(MockitoExtension.class)
class AcompanhamentoServiceTest {

    @Mock private AcompanhamentoRepository acompanhamentos;
    @Mock private ExercicioRepository exercicios;
    @Mock private ClinPacienteRepository pacientes;
    @Mock private ClinProfissionalRepository profissionais;
    @Mock private AcessoClinica acesso;
    @Mock private HistoricoService historico;
    @InjectMocks private AcompanhamentoService servico;

    private final Clinica clinica = clinica();
    private final Paciente paciente = paciente("Paula");
    private final ClinPaciente vinculoPaciente = new ClinPaciente(clinica, paciente);

    private ClinProfissional quem(Permissoes permissoes) {
        ClinProfissional cp = vinculo(clinica, fisio("Ana"), permissoes);
        when(acesso.profissional(clinica.getId(), cp.getProfissional().getId())).thenReturn(cp);
        return cp;
    }

    private void pacienteNaClinica() {
        when(pacientes.buscar(clinica.getId(), paciente.getId())).thenReturn(Optional.of(vinculoPaciente));
    }

    private Exercicio exercicioPublicado() {
        Exercicio e = new Exercicio();
        e.setId(UUID.randomUUID());
        e.setClinica(clinica);
        e.setNome("Ponte glútea");
        e.setSituacao(Exercicio.Situacao.PUBLICADO);
        return e;
    }

    private static ConfigDto config(int vezes) {
        return new ConfigDto(vezes, 12, 3.0, 2.0, 5.0, 30.0);
    }

    private AcompanhamentoRequest pedido(UUID profissionalId, PrescricaoRequest... plano) {
        return new AcompanhamentoRequest(paciente.getId(), profissionalId, LocalDate.now(), "Ombro direito, pós-cirúrgico",
                new BigDecimal("150.00"), LocalDate.now().plusWeeks(4), new LembreteDto(true, false), List.of(plano));
    }

    private static PrescricaoRequest item(UUID id, UUID exercicioId, int vezes) {
        return new PrescricaoRequest(id, exercicioId, config(vezes), null);
    }

    private Acompanhamento acompanhamentoDe(ClinProfissional conduz) {
        Acompanhamento t = new Acompanhamento();
        t.setId(UUID.randomUUID());
        t.setClinProfissional(conduz);
        t.setClinPaciente(vinculoPaciente);
        t.setInicio(LocalDate.now());
        when(acompanhamentos.daClinica(clinica.getId(), t.getId())).thenReturn(Optional.of(t));
        return t;
    }

    @Test
    @DisplayName("paciente de fora da clínica não recebe acompanhamento")
    void pacienteDeFora() {
        ClinProfissional cp = quem(Permissoes.nenhuma());
        when(pacientes.buscar(clinica.getId(), paciente.getId())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> servico.criar(clinica.getId(), cp.getProfissional().getId(), pedido(null)))
                .isInstanceOf(ApiException.class).hasFieldOrPropertyWithValue("codigo", "PACIENTE_FORA_DA_CLINICA");
        verify(acompanhamentos, never()).save(any());
    }

    @Test
    @DisplayName("exercício que não está publicado nesta clínica recusa o plano inteiro")
    void exercicioIndisponivel() {
        ClinProfissional cp = quem(Permissoes.nenhuma());
        pacienteNaClinica();
        when(exercicios.findByClinicaIdAndSituacaoAndIdIn(eq(clinica.getId()), eq(Exercicio.Situacao.PUBLICADO), anyCollection()))
                .thenReturn(List.of());

        assertThatThrownBy(() -> servico.criar(clinica.getId(), cp.getProfissional().getId(),
                pedido(null, item(null, UUID.randomUUID(), 3))))
                .isInstanceOf(ApiException.class).hasFieldOrPropertyWithValue("codigo", "EXERCICIO_INDISPONIVEL");
    }

    @Test
    @DisplayName("criar põe quem criou como responsável, copia a customização e nasce com progressão zero")
    void criaComPlano() {
        ClinProfissional cp = quem(Permissoes.nenhuma());
        pacienteNaClinica();
        Exercicio ponte = exercicioPublicado();
        when(exercicios.findByClinicaIdAndSituacaoAndIdIn(eq(clinica.getId()), eq(Exercicio.Situacao.PUBLICADO), anyCollection()))
                .thenReturn(List.of(ponte));

        AcompanhamentoResponse r = servico.criar(clinica.getId(), cp.getProfissional().getId(), pedido(null, item(null, ponte.getId(), 4)));

        assertThat(r.profissional().id()).isEqualTo(cp.getProfissional().getId());
        assertThat(r.progressao()).isZero();
        assertThat(r.finalizado()).isFalse();
        assertThat(r.lembrete()).isEqualTo(new LembreteDto(true, false));
        assertThat(r.prescricoes()).singleElement().satisfies(p -> {
            assertThat(p.customizacao().vezes()).isEqualTo(4);
            assertThat(p.customizacao().tempoIntervalo()).isEqualTo(30.0);
        });
    }

    @Test
    @DisplayName("o acompanhamento de outro profissional não existe para quem não tem a permissão")
    void acompanhamentoAlheio() {
        ClinProfissional cp = quem(Permissoes.nenhuma());
        Acompanhamento alheio = acompanhamentoDe(vinculo(clinica, fisio("Bruno"), Permissoes.nenhuma()));

        assertThatThrownBy(() -> servico.detalhar(clinica.getId(), cp.getProfissional().getId(), alheio.getId()))
                .isInstanceOf(ApiException.class).hasFieldOrPropertyWithValue("codigo", "ACOMPANHAMENTO_NAO_ENCONTRADO");
        assertThatThrownBy(() -> servico.finalizar(clinica.getId(), cp.getProfissional().getId(), alheio.getId()))
                .isInstanceOf(ApiException.class).hasFieldOrPropertyWithValue("codigo", "ACOMPANHAMENTO_NAO_ENCONTRADO");
        verify(acompanhamentos, never()).delete(any(Acompanhamento.class));
    }

    @Test
    @DisplayName("com a permissão de acompanhamentos, o de outro profissional é legível")
    void acompanhamentoAlheioComPermissao() {
        ClinProfissional cp = quem(so(Permissao.ACOMPANHAMENTOS));
        Acompanhamento alheio = acompanhamentoDe(vinculo(clinica, fisio("Bruno"), Permissoes.nenhuma()));

        assertThat(servico.detalhar(clinica.getId(), cp.getProfissional().getId(), alheio.getId()).id())
                .isEqualTo(alheio.getId());
    }

    @Test
    @DisplayName("passar o acompanhamento a outra pessoa exige a permissão")
    void trocarResponsavel() {
        ClinProfissional cp = quem(Permissoes.nenhuma());

        assertThatThrownBy(() -> servico.criar(clinica.getId(), cp.getProfissional().getId(), pedido(UUID.randomUUID())))
                .isInstanceOf(ApiException.class).hasFieldOrPropertyWithValue("codigo", "SEM_PERMISSAO");
    }

    @Test
    @DisplayName("finalizar leva a progressão a 100%, e finalizar de novo não registra outro evento")
    void finalizar() {
        ClinProfissional cp = quem(Permissoes.nenhuma());
        Acompanhamento t = acompanhamentoDe(cp);

        AcompanhamentoResponse r = servico.finalizar(clinica.getId(), cp.getProfissional().getId(), t.getId());
        servico.finalizar(clinica.getId(), cp.getProfissional().getId(), t.getId());

        assertThat(r.finalizado()).isTrue();
        assertThat(t.getProgressao()).isEqualTo(Acompanhamento.PROGRESSAO_FINAL);
        verify(historico, times(1)).registrar(any(), any(), eq(TipoEvento.FINALIZOU), anyString(), anyString());
    }

    @Test
    @DisplayName("editar o plano preserva a identidade das prescrições que continuam nele")
    void preservaPrescricao() {
        ClinProfissional cp = quem(Permissoes.nenhuma());
        Acompanhamento t = acompanhamentoDe(cp);
        Exercicio ponte = exercicioPublicado();
        Prescricao existente = new Prescricao();
        existente.setId(UUID.randomUUID());
        existente.setAcompanhamento(t);
        existente.setExercicio(ponte);
        t.getPrescricoes().add(existente);
        when(exercicios.findByClinicaIdAndSituacaoAndIdIn(eq(clinica.getId()), eq(Exercicio.Situacao.PUBLICADO), anyCollection()))
                .thenReturn(List.of(ponte));

        servico.atualizar(clinica.getId(), cp.getProfissional().getId(), t.getId(), pedido(null, item(existente.getId(), ponte.getId(), 5)));

        assertThat(t.getPrescricoes()).containsExactly(existente);
        assertThat(existente.getCustomizacao().getVezes()).isEqualTo(5);
        assertThat(t.getLembrete().isExercicios()).isFalse();
    }

}
