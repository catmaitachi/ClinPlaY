package com.clinplay.api.modules.treatments.dtos;

import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import com.clinplay.api.modules.exercises.dtos.ConfigDto;
import com.clinplay.api.modules.exercises.models.Exercicio;
import com.clinplay.api.modules.exercises.models.Jogo;
import com.clinplay.api.modules.exercises.models.RegiaoCorporal;
import com.clinplay.api.modules.profiles.models.Usuario;
import com.clinplay.api.modules.treatments.models.Prescricao;
import com.clinplay.api.modules.treatments.models.Tratamento;

/**
 * {@code pacienteVinculado} falso quer dizer que o paciente saiu da clínica: o tratamento
 * continua legível, mas só pode ser concluído (ver {@code TratamentoService}).
 */
public record TratamentoResponse(UUID id, Pessoa paciente, boolean pacienteVinculado, Pessoa profissional,
        String nome, String objetivo, String observacoes, LocalDate inicio, LocalDate terminoPrevisto,
        LocalTime lembreteDiario, Tratamento.Status status, List<PrescricaoResponse> prescricoes,
        Instant criadoEm, Instant atualizadoEm) {

    public record Pessoa(UUID id, String nome, String email, String avatar) {

        static Pessoa de(Usuario u) {
            return u == null ? null : new Pessoa(u.getId(), u.getNome(), u.getEmail(), u.getAvatar());
        }

    }

    public record ExercicioResumo(UUID id, String nome, RegiaoCorporal regiao, Jogo jogo, String urlVideo) {

        static ExercicioResumo de(Exercicio e) {
            return new ExercicioResumo(e.getId(), e.getNome(), e.getRegiao(), e.getJogo(), e.getUrlVideo());
        }

    }

    public record PrescricaoResponse(UUID id, ExercicioResumo exercicio, int ordem, ConfigDto config,
            Set<DayOfWeek> dias, String observacao) {

        static PrescricaoResponse de(Prescricao p) {
            return new PrescricaoResponse(p.getId(), ExercicioResumo.de(p.getExercicio()), p.getOrdem(),
                    ConfigDto.de(p.getConfig()), p.getDias(), p.getObservacao());
        }

    }

    public static TratamentoResponse de(Tratamento t, boolean pacienteVinculado) {
        return new TratamentoResponse(t.getId(), Pessoa.de(t.getPaciente()), pacienteVinculado,
                Pessoa.de(t.getProfissional()), t.getNome(), t.getObjetivo(), t.getObservacoes(), t.getInicio(),
                t.getTerminoPrevisto(), t.getLembreteDiario(), t.getStatus(),
                t.getPrescricoes().stream().map(PrescricaoResponse::de).toList(), t.getCriadoEm(),
                t.getAtualizadoEm());
    }

}
