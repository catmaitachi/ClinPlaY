package com.clinplay.api.modules.acompanhamentos.dtos;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

import com.clinplay.api.modules.exercicios.dtos.ConfigDto;
import com.clinplay.api.modules.exercicios.models.Exercicio;
import com.clinplay.api.modules.exercicios.models.Jogo;
import com.clinplay.api.modules.profiles.models.Usuario;
import com.clinplay.api.modules.acompanhamentos.models.Prescricao;
import com.clinplay.api.modules.acompanhamentos.models.Acompanhamento;

public record AcompanhamentoResponse(UUID id, Pessoa paciente, Pessoa profissional, LocalDate inicio,
        double progressao, int sequencia, String descricao, LocalDate ultimaAcao, BigDecimal valor,
        LocalDate dataRetorno, boolean finalizado, LembreteDto lembrete, List<PrescricaoResponse> prescricoes) {

    public record Pessoa(UUID id, String nome, String email, String avatar) {

        static Pessoa de(Usuario u) {
            return new Pessoa(u.getId(), u.getNome(), u.getEmail(), u.getAvatar());
        }

    }

    public record ExercicioResumo(UUID id, String nome, Jogo jogo, String urlVideo) {

        static ExercicioResumo de(Exercicio e) {
            return new ExercicioResumo(e.getId(), e.getNome(), e.getJogo(), e.getUrlVideo());
        }

    }

    public record PrescricaoResponse(UUID id, ExercicioResumo exercicio, ConfigDto customizacao, String observacao) {

        static PrescricaoResponse de(Prescricao p) {
            return new PrescricaoResponse(p.getId(), ExercicioResumo.de(p.getExercicio()),
                    ConfigDto.de(p.getCustomizacao()), p.getObservacao());
        }

    }

    /** O diagrama não tem ordem na prescrição; a lista sai pelo nome do exercício, estável entre leituras. */
    public static AcompanhamentoResponse de(Acompanhamento t) {
        return new AcompanhamentoResponse(t.getId(), Pessoa.de(t.getClinPaciente().getPaciente()),
                Pessoa.de(t.getClinProfissional().getProfissional()), t.getInicio(), t.getProgressao(),
                t.getSequencia(), t.getDescricao(), t.getUltimaAcao(), t.getValor(), t.getDataRetorno(),
                t.isFinalizado(), LembreteDto.de(t.getLembrete()),
                t.getPrescricoes().stream().map(PrescricaoResponse::de)
                        .sorted(Comparator.comparing(p -> p.exercicio().nome().toLowerCase())).toList());
    }

}
