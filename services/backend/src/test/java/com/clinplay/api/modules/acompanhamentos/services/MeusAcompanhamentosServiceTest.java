package com.clinplay.api.modules.acompanhamentos.services;

import static com.clinplay.api.modules.clinicas.services.Fixtures.clinica;
import static com.clinplay.api.modules.clinicas.services.Fixtures.fisio;
import static com.clinplay.api.modules.clinicas.services.Fixtures.paciente;
import static com.clinplay.api.modules.clinicas.services.Fixtures.vinculo;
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

import com.clinplay.api.modules.clinicas.models.ClinPaciente;
import com.clinplay.api.modules.clinicas.models.Clinica;
import com.clinplay.api.modules.clinicas.models.Permissoes;
import com.clinplay.api.modules.clinicas.repositories.ClinPacienteRepository;
import com.clinplay.api.modules.exercicios.models.Exercicio;
import com.clinplay.api.modules.exercicios.models.Jogo;
import com.clinplay.api.modules.profiles.models.Paciente;
import com.clinplay.api.modules.shared.errors.ApiException;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDoPacienteResponse;
import com.clinplay.api.modules.acompanhamentos.models.Prescricao;
import com.clinplay.api.modules.acompanhamentos.models.Acompanhamento;
import com.clinplay.api.modules.acompanhamentos.repositories.MeusAcompanhamentosRepository;

/** O paciente vê os próprios acompanhamentos (RF07), e só os próprios. */
@ExtendWith(MockitoExtension.class)
class MeusAcompanhamentosServiceTest {

    @Mock private ClinPacienteRepository pacientes;
    @Mock private MeusAcompanhamentosRepository acompanhamentos;
    @InjectMocks private MeusAcompanhamentosService servico;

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

    private Acompanhamento acompanhamento(String... exercicios) {
        Acompanhamento t = new Acompanhamento();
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
            p.setAcompanhamento(t);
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
        verifyNoInteractions(acompanhamentos);
    }

    @Test
    @DisplayName("a lista é a do vínculo, com o fisioterapeuta responsável e quantos exercícios")
    void lista() {
        when(pacientes.buscar(clinica.getId(), paula.getId())).thenReturn(Optional.of(vinculo));
        when(acompanhamentos.doVinculo(vinculo.getId())).thenReturn(List.of(acompanhamento("Ponte", "Prancha")));

        List<AcompanhamentoDoPacienteResponse.Resumo> lista = servico.listar(clinica.getId(), paula.getId());

        assertThat(lista).singleElement().satisfies(r -> {
            assertThat(r.profissional().nome()).isEqualTo("Ana");
            assertThat(r.profissional().especialidade()).isEqualTo("Ortopedia");
            assertThat(r.exercicios()).isEqualTo(2);
        });
    }

    @Test
    @DisplayName("o detalhe traz os exercícios em ordem de nome, com instruções e o nome do jogo")
    void detalhe() {
        Acompanhamento t = acompanhamento("Prancha", "Abdução");
        when(pacientes.buscar(clinica.getId(), paula.getId())).thenReturn(Optional.of(vinculo));
        when(acompanhamentos.doVinculo(vinculo.getId(), t.getId())).thenReturn(Optional.of(t));

        AcompanhamentoDoPacienteResponse r = servico.detalhar(clinica.getId(), paula.getId(), t.getId());

        assertThat(r.exercicios()).extracting(AcompanhamentoDoPacienteResponse.ExercicioPrescrito::nome)
                .containsExactly("Abdução", "Prancha");
        assertThat(r.exercicios().get(0).instrucoes()).isEqualTo("Instruções de Abdução");
        assertThat(r.exercicios().get(0).jogo().nome()).isEqualTo("Pêndulo");
    }

    @Test
    @DisplayName("acompanhamento de outra pessoa responde como inexistente")
    void deOutraPessoa() {
        UUID alheio = UUID.randomUUID();
        when(pacientes.buscar(clinica.getId(), paula.getId())).thenReturn(Optional.of(vinculo));
        when(acompanhamentos.doVinculo(vinculo.getId(), alheio)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> servico.detalhar(clinica.getId(), paula.getId(), alheio))
                .satisfies(e -> assertThat(codigo(e)).isEqualTo("ACOMPANHAMENTO_NAO_ENCONTRADO"));
    }

}
