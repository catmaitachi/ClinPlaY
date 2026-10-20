package com.clinplay.api.modules.treatments.services;

import static com.clinplay.api.modules.clinics.services.Fixtures.clinica;
import static com.clinplay.api.modules.clinics.services.Fixtures.fisio;
import static com.clinplay.api.modules.clinics.services.Fixtures.paciente;
import static com.clinplay.api.modules.clinics.services.Fixtures.vinculo;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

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

import com.clinplay.api.modules.clinics.models.ClinPaciente;
import com.clinplay.api.modules.clinics.models.Clinica;
import com.clinplay.api.modules.clinics.models.Permissoes;
import com.clinplay.api.modules.clinics.repositories.ClinPacienteRepository;
import com.clinplay.api.modules.exercises.models.Exercicio;
import com.clinplay.api.modules.exercises.models.Jogo;
import com.clinplay.api.modules.profiles.models.Paciente;
import com.clinplay.api.modules.shared.errors.ApiException;
import com.clinplay.api.modules.treatments.dtos.TratamentoDoPacienteResponse;
import com.clinplay.api.modules.treatments.models.Prescricao;
import com.clinplay.api.modules.treatments.models.Tratamento;
import com.clinplay.api.modules.treatments.repositories.MeusTratamentosRepository;

/** O paciente vê os próprios tratamentos (RF07), e só os próprios. */
@ExtendWith(MockitoExtension.class)
class MeusTratamentosServiceTest {

    @Mock private ClinPacienteRepository pacientes;
    @Mock private MeusTratamentosRepository tratamentos;
    @InjectMocks private MeusTratamentosService servico;

    private final Clinica clinica = clinica();
    private final Paciente paula = paciente("Paula");
    private final ClinPaciente vinculo = vinculoDaPaula();

    private ClinPaciente vinculoDaPaula() {
        ClinPaciente v = new ClinPaciente(clinica, paula);
        v.setId(UUID.randomUUID());
        return v;
    }

    private static String codigo(Throwable erro) {
        return ((ApiException) erro).getCodigo();
    }

    private Tratamento tratamento(String... exercicios) {
        Tratamento t = new Tratamento();
        t.setId(UUID.randomUUID());
        t.setClinPaciente(vinculo);
        t.setClinProfissional(vinculo(clinica, fisio("Ana"), Permissoes.nenhuma()));
        t.setInicio(LocalDate.of(2026, 10, 11));
        t.setDescricao("Ombro direito");
        for (String nome : exercicios) {
            Exercicio e = new Exercicio();
            e.setId(UUID.randomUUID());
            e.setNome(nome);
            e.setJogo(Jogo.PENDULO);
            e.setDescricao("Instruções de " + nome);
            Prescricao p = new Prescricao();
            p.setId(UUID.randomUUID());
            p.setTratamento(t);
            p.setExercicio(e);
            t.getPrescricoes().add(p);
        }
        return t;
    }

    @Test
    @DisplayName("quem não é paciente da clínica recebe o 404 da clínica, e nada mais é consultado")
    void foraDaClinica() {
        UUID estranho = UUID.randomUUID();
        when(pacientes.buscar(clinica.getId(), estranho)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> servico.listar(clinica.getId(), estranho))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("CLINICA_NAO_ENCONTRADA"));
        verifyNoInteractions(tratamentos);
    }

    @Test
    @DisplayName("a lista é a do vínculo, com o fisioterapeuta responsável e quantos exercícios")
    void lista() {
        when(pacientes.buscar(clinica.getId(), paula.getId())).thenReturn(Optional.of(vinculo));
        when(tratamentos.doVinculo(vinculo.getId())).thenReturn(List.of(tratamento("Ponte", "Prancha")));

        List<TratamentoDoPacienteResponse.Resumo> lista = servico.listar(clinica.getId(), paula.getId());

        assertThat(lista).singleElement().satisfies(r -> {
            assertThat(r.profissional().nome()).isEqualTo("Ana");
            assertThat(r.profissional().especialidade()).isEqualTo("Ortopedia");
            assertThat(r.exercicios()).isEqualTo(2);
        });
    }

    @Test
    @DisplayName("o detalhe traz os exercícios em ordem de nome, com instruções e o nome do jogo")
    void detalhe() {
        Tratamento t = tratamento("Prancha", "Abdução");
        when(pacientes.buscar(clinica.getId(), paula.getId())).thenReturn(Optional.of(vinculo));
        when(tratamentos.doVinculo(vinculo.getId(), t.getId())).thenReturn(Optional.of(t));

        TratamentoDoPacienteResponse r = servico.detalhar(clinica.getId(), paula.getId(), t.getId());

        assertThat(r.exercicios()).extracting(TratamentoDoPacienteResponse.ExercicioPrescrito::nome)
                .containsExactly("Abdução", "Prancha");
        assertThat(r.exercicios().get(0).instrucoes()).isEqualTo("Instruções de Abdução");
        assertThat(r.exercicios().get(0).jogo().nome()).isEqualTo("Pêndulo");
    }

    @Test
    @DisplayName("tratamento de outra pessoa responde como inexistente")
    void deOutraPessoa() {
        UUID alheio = UUID.randomUUID();
        when(pacientes.buscar(clinica.getId(), paula.getId())).thenReturn(Optional.of(vinculo));
        when(tratamentos.doVinculo(vinculo.getId(), alheio)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> servico.detalhar(clinica.getId(), paula.getId(), alheio))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("TRATAMENTO_NAO_ENCONTRADO"));
    }

}
