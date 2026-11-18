package com.clinplay.api.modules.acompanhamentos.dtos;

import java.math.BigDecimal;
import java.util.List;

import com.clinplay.api.modules.acompanhamentos.models.SituacaoDoAcompanhamento;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.Acoes;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.Posicao;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.Tempos;
import com.clinplay.api.modules.minijogos.Minijogo;

/**
 * O contrato das respostas de acompanhamentos e engajamento, campo a campo como
 * {@code services/frontend/src/features/acompanhamentos/types.ts}. Datas em
 * {@code AAAA-MM-DD}; a próxima consulta em {@code AAAA-MM-DDTHH:MM:SS}, na hora da clínica.
 */
public final class AcompanhamentoDtos {

    private AcompanhamentoDtos() {
    }

    /** O que o servidor decidiu sobre a prescrição hoje (ACO, "Como o intervalo funciona"). */
    public record EstadoDaPrescricaoDto(boolean disponivel, String liberadaEm, String prazoAte,
            String proximaLiberacao, boolean feedbackPendente) {
    }

    public record ExercicioDaPrescricao(String id, String nome, String instrucoes, String cuidados, String video) {
    }

    public record PrescricaoDto(String id, ExercicioDaPrescricao exercicio, Minijogo minijogo, String desde,
            Tempos config, Acoes acoes, int intervaloDias, Posicao posicao, String objetivo, EstadoDaPrescricaoDto estado,
            String ultimaExecucao) {
    }

    /**
     * A adesão dos últimos 7 dias completos ({@code spec/modulos/engajamento.md}, ENG-L1), que
     * substituiu a barra até a consulta em 21/10/2026. {@code percentual} nulo quando não há
     * execução prevista: a tela diz que não há dado.
     */
    public record AdesaoRecente(int feitas, int previstas, Integer percentual) {
    }

    public record PessoaResumo(String id, String nome) {
    }

    public record ClinicaResumo(String id, String nome, String especialidade) {
    }

    /** {@code preco} é o valor em reais (PAG-01), nulo sem preço. */
    public record ResumoDoAcompanhamento(String id, String titulo, SituacaoDoAcompanhamento situacao,
            ClinicaResumo clinica, PessoaResumo profissional, PessoaResumo paciente, String proximaConsulta,
            String proximaConsultaId, Integer proximaConsultaDuracao, boolean proximaConsultaConfirmada, AdesaoRecente adesao,
            List<PrescricaoDto> prescricoes, BigDecimal preco) {
    }

    public record ExecucaoDto(String id, String prescricaoId, String exercicio, String dia, Integer dificuldade,
            String observacao, boolean vistoPeloProfissional) {
    }

    public record AcompanhamentoDto(String id, String titulo, SituacaoDoAcompanhamento situacao,
            ClinicaResumo clinica, PessoaResumo profissional, PessoaResumo paciente, String proximaConsulta,
            String proximaConsultaId, Integer proximaConsultaDuracao, boolean proximaConsultaConfirmada, AdesaoRecente adesao,
            List<PrescricaoDto> prescricoes, BigDecimal preco, String inicio,
            List<ExecucaoDto> execucoes, boolean podeEditar, boolean meu, String pacienteVinculoId,
            com.clinplay.api.modules.clinicas.dtos.ConviteDtos.ConviteDto convite, boolean podeTrocarProfissional) {

        /**
         * O mesmo acompanhamento com o convite pendente do paciente sem conta, para quem o
         * conduz ver "esperando entrar", reenviar e copiar o link (ACO-L1).
         */
        public AcompanhamentoDto comConvite(com.clinplay.api.modules.clinicas.dtos.ConviteDtos.ConviteDto c) {
            return new AcompanhamentoDto(id, titulo, situacao, clinica, profissional, paciente, proximaConsulta,
                    proximaConsultaId, proximaConsultaDuracao, proximaConsultaConfirmada, adesao, prescricoes, preco, inicio,
                    execucoes, podeEditar, meu, pacienteVinculoId, c, podeTrocarProfissional);
        }
    }

    public record DiaDaSequencia(String dia, String estado) {
    }

    public record StreakDto(int atual, int recorde, List<DiaDaSequencia> dias) {
    }

    public record AdesaoDaSemana(String semana, Integer percentual) {
    }

    public record PontoDeDificuldade(String semana, Double media) {
    }

    public record DificuldadeDaPrescricao(String prescricaoId, String exercicio, List<PontoDeDificuldade> pontos) {
    }

    public record GraficosDto(List<AdesaoDaSemana> adesaoPorSemana, List<DificuldadeDaPrescricao> dificuldadePorSemana) {
    }

    public record InicioDeExecucaoDto(String execucaoId, Minijogo minijogo, Tempos config, Acoes acoes) {
    }

    public record ExecucaoConcluida(String execucaoId) {
    }
}
