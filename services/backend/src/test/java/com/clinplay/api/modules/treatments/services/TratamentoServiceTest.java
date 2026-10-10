package com.clinplay.api.modules.treatments.services;

import static com.clinplay.api.modules.clinics.services.Fixtures.*;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.EnumSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.clinplay.api.modules.clinics.models.ClinPaciente;
import com.clinplay.api.modules.clinics.models.ClinProfissional;
import com.clinplay.api.modules.clinics.models.Clinica;
import com.clinplay.api.modules.clinics.models.Permissoes;
import com.clinplay.api.modules.clinics.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinics.repositories.ClinPacienteRepository;
import com.clinplay.api.modules.clinics.repositories.ClinProfissionalRepository;
import com.clinplay.api.modules.clinics.services.AcessoClinica;
import com.clinplay.api.modules.clinics.services.HistoricoService;
import com.clinplay.api.modules.exercises.dtos.ConfigDto;
import com.clinplay.api.modules.exercises.models.Exercicio;
import com.clinplay.api.modules.exercises.models.RegiaoCorporal;
import com.clinplay.api.modules.exercises.repositories.ExercicioRepository;
import com.clinplay.api.modules.profiles.models.Paciente;
import com.clinplay.api.modules.shared.errors.ApiException;
import com.clinplay.api.modules.treatments.dtos.PrescricaoRequest;
import com.clinplay.api.modules.treatments.dtos.TratamentoRequest;
import com.clinplay.api.modules.treatments.dtos.TratamentoResponse;
import com.clinplay.api.modules.treatments.models.Prescricao;
import com.clinplay.api.modules.treatments.models.Tratamento;
import com.clinplay.api.modules.treatments.repositories.TratamentoRepository;

/** As duas regras do {@link TratamentoService}: mesma clínica, e cada um cuida dos seus. */
@ExtendWith(MockitoExtension.class)
class TratamentoServiceTest {

    @Mock private TratamentoRepository tratamentos;
    @Mock private ExercicioRepository exercicios;
    @Mock private ClinPacienteRepository pacientes;
    @Mock private ClinProfissionalRepository profissionais;
    @Mock private AcessoClinica acesso;
    @Mock private HistoricoService historico;
    @InjectMocks private TratamentoService servico;

    private final Clinica clinica = clinica();
    private final Paciente paciente = paciente("Paula");

    private ClinProfissional quem(Permissoes permissoes) {
        ClinProfissional cp = vinculo(clinica, fisio("Ana"), permissoes);
        when(acesso.profissional(clinica.getId(), cp.getProfissional().getId())).thenReturn(cp);
        return cp;
    }

    private void pacienteNaClinica() {
        when(pacientes.buscar(clinica.getId(), paciente.getId()))
                .thenReturn(Optional.of(new ClinPaciente(clinica, paciente)));
    }

    private Exercicio exercicioPublicado() {
        Exercicio e = new Exercicio();
        e.setId(UUID.randomUUID());
        e.setClinica(clinica);
        e.setNome("Ponte glútea");
        e.setRegiao(RegiaoCorporal.QUADRIL);
        e.setSituacao(Exercicio.Situacao.PUBLICADO);
        return e;
    }

    private TratamentoRequest pedido(Tratamento.Status status, PrescricaoRequest... plano) {
        return new TratamentoRequest(paciente.getId(), null, "Ombro direito, pós-cirúrgico", "Recuperar amplitude",
                null, LocalDate.now(), LocalDate.now().plusWeeks(8), null, status, List.of(plano));
    }

    private static PrescricaoRequest item(UUID id, UUID exercicioId) {
        return new PrescricaoRequest(id, exercicioId, new ConfigDto(3, 12, null, null, 30),
                EnumSet.of(DayOfWeek.MONDAY, DayOfWeek.WEDNESDAY, DayOfWeek.FRIDAY), null);
    }

    private Tratamento tratamentoDe(ClinProfissional dono) {
        Tratamento t = new Tratamento();
        t.setId(UUID.randomUUID());
        t.setClinica(clinica);
        t.setPaciente(paciente);
        t.setProfissional(dono.getProfissional());
        t.setNome("Joelho");
        t.setInicio(LocalDate.now());
        when(tratamentos.daClinica(clinica.getId(), t.getId())).thenReturn(Optional.of(t));
        return t;
    }

    @Test
    @DisplayName("paciente de fora da clínica não recebe tratamento")
    void pacienteDeFora() {
        ClinProfissional cp = quem(Permissoes.nenhuma());
        when(pacientes.buscar(clinica.getId(), paciente.getId())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> servico.criar(clinica.getId(), cp.getProfissional().getId(), pedido(Tratamento.Status.ATIVO)))
                .isInstanceOf(ApiException.class).hasFieldOrPropertyWithValue("codigo", "PACIENTE_FORA_DA_CLINICA");
        verify(tratamentos, never()).save(any());
    }

    @Test
    @DisplayName("exercício que não está publicado nesta clínica recusa o plano inteiro")
    void exercicioIndisponivel() {
        ClinProfissional cp = quem(Permissoes.nenhuma());
        pacienteNaClinica();
        when(exercicios.findByClinicaIdAndSituacaoAndIdIn(eq(clinica.getId()), eq(Exercicio.Situacao.PUBLICADO), anyCollection()))
                .thenReturn(List.of());

        assertThatThrownBy(() -> servico.criar(clinica.getId(), cp.getProfissional().getId(),
                pedido(Tratamento.Status.ATIVO, item(null, UUID.randomUUID()))))
                .isInstanceOf(ApiException.class).hasFieldOrPropertyWithValue("codigo", "EXERCICIO_INDISPONIVEL");
    }

    @Test
    @DisplayName("criar põe quem criou como responsável e copia a configuração e os dias")
    void criaComPlano() {
        ClinProfissional cp = quem(Permissoes.nenhuma());
        pacienteNaClinica();
        Exercicio ponte = exercicioPublicado();
        when(exercicios.findByClinicaIdAndSituacaoAndIdIn(eq(clinica.getId()), eq(Exercicio.Situacao.PUBLICADO), anyCollection()))
                .thenReturn(List.of(ponte));

        TratamentoResponse r = servico.criar(clinica.getId(), cp.getProfissional().getId(),
                pedido(Tratamento.Status.ATIVO, item(null, ponte.getId())));

        assertThat(r.profissional().id()).isEqualTo(cp.getProfissional().getId());
        assertThat(r.prescricoes()).hasSize(1);
        assertThat(r.prescricoes().getFirst().dias())
                .containsExactlyInAnyOrder(DayOfWeek.MONDAY, DayOfWeek.WEDNESDAY, DayOfWeek.FRIDAY);
        assertThat(r.prescricoes().getFirst().config().repeticoes()).isEqualTo(12);
    }

    @Test
    @DisplayName("o tratamento de outro profissional não existe para quem não tem a permissão")
    void tratamentoAlheio() {
        ClinProfissional cp = quem(Permissoes.nenhuma());
        Tratamento alheio = tratamentoDe(vinculo(clinica, fisio("Bruno"), Permissoes.nenhuma()));

        assertThatThrownBy(() -> servico.detalhar(clinica.getId(), cp.getProfissional().getId(), alheio.getId()))
                .isInstanceOf(ApiException.class).hasFieldOrPropertyWithValue("codigo", "TRATAMENTO_NAO_ENCONTRADO");
        assertThatThrownBy(() -> servico.excluir(clinica.getId(), cp.getProfissional().getId(), alheio.getId()))
                .isInstanceOf(ApiException.class).hasFieldOrPropertyWithValue("codigo", "TRATAMENTO_NAO_ENCONTRADO");
        verify(tratamentos, never()).delete(any(Tratamento.class));
    }

    @Test
    @DisplayName("com a permissão de tratamentos, o de outro profissional é legível")
    void tratamentoAlheioComPermissao() {
        ClinProfissional cp = quem(so(Permissao.TRATAMENTOS));
        Tratamento alheio = tratamentoDe(vinculo(clinica, fisio("Bruno"), Permissoes.nenhuma()));

        assertThat(servico.detalhar(clinica.getId(), cp.getProfissional().getId(), alheio.getId()).id())
                .isEqualTo(alheio.getId());
    }

    @Test
    @DisplayName("passar o tratamento a outra pessoa exige a permissão")
    void trocarResponsavel() {
        ClinProfissional cp = quem(Permissoes.nenhuma());
        TratamentoRequest r = new TratamentoRequest(paciente.getId(), UUID.randomUUID(), "Joelho", null, null,
                LocalDate.now(), null, null, Tratamento.Status.ATIVO, List.of());

        assertThatThrownBy(() -> servico.criar(clinica.getId(), cp.getProfissional().getId(), r))
                .isInstanceOf(ApiException.class).hasFieldOrPropertyWithValue("codigo", "SEM_PERMISSAO");
    }

    @Test
    @DisplayName("paciente que saiu: o tratamento ainda pode ser CONCLUÍDO, mas não reativado")
    void concluirQuemSaiu() {
        ClinProfissional cp = quem(Permissoes.nenhuma());
        Tratamento t = tratamentoDe(cp);

        servico.atualizar(clinica.getId(), cp.getProfissional().getId(), t.getId(), pedido(Tratamento.Status.CONCLUIDO));
        assertThat(t.getStatus()).isEqualTo(Tratamento.Status.CONCLUIDO);

        when(pacientes.buscar(clinica.getId(), paciente.getId())).thenReturn(Optional.empty());
        assertThatThrownBy(() -> servico.atualizar(clinica.getId(), cp.getProfissional().getId(), t.getId(),
                pedido(Tratamento.Status.ATIVO)))
                .isInstanceOf(ApiException.class).hasFieldOrPropertyWithValue("codigo", "PACIENTE_FORA_DA_CLINICA");
    }

    @Test
    @DisplayName("editar o plano preserva a identidade das prescrições que continuam nele")
    void preservaPrescricao() {
        ClinProfissional cp = quem(Permissoes.nenhuma());
        pacienteNaClinica();
        Tratamento t = tratamentoDe(cp);
        Exercicio ponte = exercicioPublicado();
        Prescricao existente = new Prescricao();
        existente.setId(UUID.randomUUID());
        existente.setTratamento(t);
        existente.setExercicio(ponte);
        t.getPrescricoes().add(existente);
        when(exercicios.findByClinicaIdAndSituacaoAndIdIn(eq(clinica.getId()), eq(Exercicio.Situacao.PUBLICADO), anyCollection()))
                .thenReturn(List.of(ponte));

        servico.atualizar(clinica.getId(), cp.getProfissional().getId(), t.getId(),
                pedido(Tratamento.Status.ATIVO, item(existente.getId(), ponte.getId())));

        assertThat(t.getPrescricoes()).containsExactly(existente);
        assertThat(existente.getConfig().getSeries()).isEqualTo(3);
    }

    @Test
    @DisplayName("os dias da semana vão e voltam da máscara sem perder nenhum")
    void diasDaSemana() {
        Prescricao p = new Prescricao();
        Set<DayOfWeek> dias = EnumSet.of(DayOfWeek.MONDAY, DayOfWeek.SATURDAY, DayOfWeek.SUNDAY);
        p.setDias(dias);

        assertThat(p.getDiasSemana()).isEqualTo(0b1100001);
        assertThat(p.getDias()).isEqualTo(dias);
    }

}
