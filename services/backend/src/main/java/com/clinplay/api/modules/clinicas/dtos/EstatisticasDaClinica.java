package com.clinplay.api.modules.clinicas.dtos;

import java.math.BigDecimal;
import java.util.List;

/**
 * As estatísticas da clínica (RF22), no formato que a página de estatísticas lê
 * ({@code features/clinicas/types.ts}, {@code EstatisticasDaClinica}).
 *
 * <p>Veio do Lucas Aguiar (commit {@code 380d992} do repositório da disciplina), com o ciclo
 * do Isaias ("ativo" é a situação ativa) e duas trocas para o nosso modelo: a progressão
 * média virou a <b>adesão média</b> (a adesão dos últimos 7 dias, que é como o produto mede o
 * andamento desde 21/10/2026), e o retorno vencido virou <b>falta marcar consulta</b> (a consulta passou e
 * nenhuma outra foi marcada).
 *
 * <p>Contadas na hora, a cada pedido, e nunca guardadas numa coluna de total: número
 * guardado envelhece.
 *
 * @param referencia o dia (da clínica) em que foi contado
 * @param iniciadosPorMes doze meses, SEMPRE, do mais antigo ao atual, com zero onde não houve
 *     início: um mês que some do gráfico lê como dado faltando
 */
public record EstatisticasDaClinica(String referencia, Pacientes pacientes, Equipe equipe,
        Acompanhamentos acompanhamentos, Exercicios exercicios, List<PorProfissional> porProfissional,
        List<PorMes> iniciadosPorMes) {

    /**
     * @param pedidosPendentes nulo para quem não aprova pacientes: a contagem segue a mesma
     *     permissão da lista que ela conta
     */
    public record Pacientes(int total, int emAcompanhamento, Integer pedidosPendentes) {
    }

    public record Equipe(int total, int atendendo, Integer pedidosPendentes) {
    }

    /**
     * @param adesaoMedia a média da adesão de 7 dias dos ativos que têm execução prevista, de 0 a 100,
     *     com uma casa; nula sem nenhuma
     * @param valorEmAndamento a soma do preço dos ativos que têm preço
     */
    public record Acompanhamentos(int ativos, int finalizados, int iniciadosNoMes, int faltaMarcarConsulta,
            Double adesaoMedia, BigDecimal valorEmAndamento) {
    }

    public record Exercicios(int publicados) {
    }

    /** Toda a equipe ativa, inclusive quem não conduz nada: sumir da lista pareceria ter saído. */
    public record PorProfissional(String vinculoId, String nome, String avatar, int ativos, int finalizados) {
    }

    /** {@code mes} em {@code AAAA-MM}. */
    public record PorMes(String mes, int total) {
    }
}
