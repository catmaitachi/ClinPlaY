package com.clinplay.api.modules.acompanhamentos.dtos;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

import com.clinplay.api.modules.exercicios.dtos.ConfigDto;
import com.clinplay.api.modules.exercicios.models.Exercicio;
import com.clinplay.api.modules.exercicios.models.Jogo;
import com.clinplay.api.modules.profiles.models.Fisioterapeuta;
import com.clinplay.api.modules.acompanhamentos.models.Prescricao;
import com.clinplay.api.modules.acompanhamentos.models.Acompanhamento;

/**
 * Um acompanhamento como o PACIENTE o vê (RF07): progressão, exercícios e quem é o
 * fisioterapeuta responsável.
 *
 * <p><b>O recorte é outro que o do profissional, de propósito.</b> Do fisioterapeuta vão
 * nome, foto e especialidade: e-mail e telefone de quem atende são da clínica, não do
 * paciente. Do exercício vão as instruções e o vídeo, que o profissional vê na biblioteca e
 * o paciente só vê aqui. O lembrete (configuração interna do acompanhamento) não vai.
 */
public record AcompanhamentoDoPacienteResponse(UUID id, String descricao, LocalDate inicio, double progressao, int sequencia,
        LocalDate ultimaAcao, boolean finalizado, LocalDate dataRetorno, BigDecimal valor, Profissional profissional,
        List<ExercicioPrescrito> exercicios) {

    public record Profissional(String nome, String avatar, String especialidade) {

        static Profissional de(Fisioterapeuta f) {
            return new Profissional(f.getNome(), f.getAvatar(), f.getEspecialidade());
        }

    }

    /** O jogo pelo nome de quem joga, e não pelo código. */
    public record JogoDoExercicio(Jogo id, String nome, String movimento) {

        static JogoDoExercicio de(Jogo j) {
            return j == null ? null : new JogoDoExercicio(j, j.getNome(), j.getMovimento());
        }

    }

    /** A prescrição: o exercício com a configuração DESTE acompanhamento, e a observação do profissional. */
    public record ExercicioPrescrito(UUID id, String nome, String instrucoes, String urlVideo, JogoDoExercicio jogo,
            ConfigDto configuracao, String observacao) {

        static ExercicioPrescrito de(Prescricao p) {
            Exercicio e = p.getExercicio();
            return new ExercicioPrescrito(p.getId(), e.getNome(), e.getDescricao(), e.getUrlVideo(),
                    JogoDoExercicio.de(e.getJogo()), ConfigDto.de(p.getCustomizacao()), p.getObservacao());
        }

    }

    /** Sem ordem no diagrama: os exercícios saem pelo nome, estáveis entre leituras, como no lado do profissional. */
    public static AcompanhamentoDoPacienteResponse de(Acompanhamento t) {
        return new AcompanhamentoDoPacienteResponse(t.getId(), t.getDescricao(), t.getInicio(), t.getProgressao(),
                t.getSequencia(), t.getUltimaAcao(), t.isFinalizado(), t.getDataRetorno(), t.getValor(),
                Profissional.de(t.getClinProfissional().getProfissional()),
                t.getPrescricoes().stream().map(ExercicioPrescrito::de)
                        .sorted(Comparator.comparing(x -> x.nome().toLowerCase())).toList());
    }

    /** Linha da lista: o mesmo recorte, sem os exercícios (só quantos são). */
    public record Resumo(UUID id, String descricao, LocalDate inicio, double progressao, boolean finalizado,
            LocalDate dataRetorno, Profissional profissional, int exercicios) {

        public static Resumo de(Acompanhamento t) {
            return new Resumo(t.getId(), t.getDescricao(), t.getInicio(), t.getProgressao(), t.isFinalizado(),
                    t.getDataRetorno(), Profissional.de(t.getClinProfissional().getProfissional()),
                    t.getPrescricoes().size());
        }

    }

}
