package com.clinplay.api.modules.clinicas.dtos;

import java.util.List;

import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDtos.AdesaoRecente;
import com.clinplay.api.modules.agenda.dtos.AgendaDtos.ConsultaDto;
import com.clinplay.api.modules.acompanhamentos.models.SituacaoDoAcompanhamento;
import com.clinplay.api.modules.clinicas.models.EventoHistorico;
import com.clinplay.api.modules.clinicas.models.Permissoes.Permissao;
import com.clinplay.api.modules.minijogos.Minijogo;
import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * O contrato das respostas da área clínica do profissional, campo a campo como
 * {@code services/frontend/src/features/clinicas/types.ts}. A API de demonstração
 * ({@code lib/demo/servidor.ts}) responde nestes mesmos formatos; mudar um lado sem o outro
 * quebra a tela sem erro de compilação.
 *
 * <p>Datas saem como {@code AAAA-MM-DD}; data e hora da clínica, como
 * {@code AAAA-MM-DDTHH:MM:SS} sem fuso, porque é a hora da clínica que a tela mostra.
 */
public final class PainelDtos {

    private PainelDtos() {
    }

    /** {@code responsavel} é o dono, que tem todas as permissões. */
    public record Cargo(boolean responsavel, List<Permissao> permissoes) {
    }

    public record Atencao(int feedbacksNaoVistos, int solicitacoesPendentes, int consultasPorMarcar) {
    }

    public record MinhaClinica(String id, String nome, String especialidade, String cidade, String uf, Cargo cargo,
            Atencao atencao) {
    }

    public record FeedbackNovo(String id, String exercicio, String dia, int dificuldade, String observacao) {
    }

    public record PacienteDoAcompanhamento(String id, String nome, String avatar, String vinculoId) {
    }

    public record Pessoa(String id, String nome, String avatar) {
    }

    /** {@code observacao} nula sem observação ou com o modo seguro (IDE-18). */
    public record UltimoFeedback(String dia, int dificuldade, String exercicio, String observacao) {
    }

    public record AcompanhamentoNaClinica(String id, String titulo, SituacaoDoAcompanhamento situacao,
            PacienteDoAcompanhamento paciente, Pessoa profissional, AdesaoRecente adesao, UltimoFeedback ultimoFeedback,
            List<FeedbackNovo> feedbacksNovos, String proximaConsulta, boolean faltaMarcarConsulta) {
    }

    public record MembroDaEquipe(String id, String vinculoId, String nome, Cargo cargo, boolean ativo, String desde,
            int tratamentosAtivos) {
    }

    /**
     * Um paciente na lista da clínica, com ou sem conta (CLI-L1).
     *
     * @param id      o id da conta; nulo enquanto ele não tem conta
     * @param convite sem conta: ENVIADO, NAO_ENVIADO (o envio falhou ou não há canal), EXPIRADO,
     *                ou nulo sem convite; com conta, sempre nulo
     */
    public record PacienteDaClinica(String vinculoId, String id, String nome, String avatar, boolean ativo,
            String desde, int tratamentosAtivos, boolean semConta, String convite) {
    }

    public record TratamentoDoPaciente(String id, String titulo, SituacaoDoAcompanhamento situacao, String profissional,
            boolean acessivel) {
    }

    /**
     * @param convite o convite pendente do paciente sem conta (o link, o envio); nulo com conta
     *                ou sem convite
     */
    public record DetalheDoPaciente(String vinculoId, String id, String nome, String avatar, boolean ativo,
            String desde, int tratamentosAtivos, String email, String telefone, String nascimento,
            List<TratamentoDoPaciente> tratamentos, boolean podeGerir, boolean semConta,
            com.clinplay.api.modules.clinicas.dtos.ConviteDtos.ConviteDto convite) {
    }

    public record TratamentoDoProfissional(String id, String titulo, SituacaoDoAcompanhamento situacao,
            String paciente, boolean acessivel) {
    }

    /**
     * {@code podePassarPosse}: quem lê é o responsável e o alvo é outro profissional ativo
     * (CLI-Q2). {@code posse}: a passagem que espera resposta nesta clínica, para qualquer
     * pessoa da equipe; só vem para o responsável.
     */
    public record DetalheDoProfissional(String id, String vinculoId, String nome, Cargo cargo, boolean ativo,
            String desde, int tratamentosAtivos, String email, List<TratamentoDoProfissional> tratamentos,
            boolean podeEditar, boolean podeDarProfissionais, boolean podePassarPosse, PossePendente posse) {
    }

    /** A passagem de posse que espera o aceite, vista por quem a propôs. */
    public record PossePendente(String id, String paraVinculoId, String para, String em) {
    }

    /** A passagem de posse que espera a resposta de quem lê ({@code GET /api/me/posses}). */
    public record PosseRecebida(String id, String clinicaId, String clinica, String de, String em) {
    }

    public record SolicitacaoDeVinculo(String id, String nome, String tipo, String em) {
    }

    public record AutorDoEvento(String nome, String vinculoId) {
    }

    public record AlvoDoEvento(EventoHistorico.TipoDeAlvo tipo, String id, String nome) {
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record EventoDoHistorico(String id, String quando, EventoHistorico.Tipo tipo, AutorDoEvento autor,
            String acao, AlvoDoEvento alvo) {
    }

    public record Tempos(int series, int repeticoes, int ida, int volta, int descanso) {
    }

    public record Acoes(String ida, String volta) {
    }

    /** Deitado, sentado, em pé ou o nome que a clínica escrever, com o ícone (Material Symbols). */
    public record Posicao(String nome, String icone) {
    }

    public record ExercicioDaBiblioteca(String id, String nome, Minijogo minijogo, int prescricoesAtivas,
            Tempos tempos, Acoes acoes, int intervaloDias, Posicao posicao) {
    }

    public record DificuldadeDaSemana(String semana, Double media) {
    }

    public record DetalheDoExercicio(String id, String nome, Minijogo minijogo, int prescricoesAtivas, Tempos tempos,
            Acoes acoes, int intervaloDias, Posicao posicao, String instrucoes, String cuidados, String video, boolean podeEditar,
            List<DificuldadeDaSemana> dificuldadePorSemana) {
    }

    public record Contagens(int profissionais, int pacientes, int exercicios, int tratamentosAtivos) {
    }

    public record DadosDaClinica(String cnpj, String tag, boolean publica, String fuso, String responsavel,
            Contagens contagens) {
    }

    public record SecaoDaFolha(int pessoasSemContrato) {
    }

    /** Cada seção só vem quando o cargo a libera; ausente (e não vazia) quando não. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record PainelDaClinica(MinhaClinica clinica, List<AcompanhamentoNaClinica> meusAcompanhamentos,
            List<AcompanhamentoNaClinica> acompanhamentosDaEquipe, List<ConsultaDto> minhaAgenda,
            List<MembroDaEquipe> equipe, List<PacienteDaClinica> pacientes, List<ExercicioDaBiblioteca> exercicios,
            List<ConsultaDto> agendaDaEquipe, List<EventoDoHistorico> historico, DadosDaClinica dados,
            SecaoDaFolha folha) {
    }

    public record EventoAoVivo(String id, String quando, String tipo, String paciente, String acompanhamentoId,
            String exercicio, Integer dificuldade) {
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record AoVivoDaClinica(List<SolicitacaoDeVinculo> solicitacoes, List<EventoAoVivo> eventos,
            List<ConsultaDto> consultasDeHoje) {
    }

    public record ClinicaPublica(String id, String nome, String tag, String cidade, String uf, String especialidade,
            boolean pedidoEnviado) {
    }

    public record ClinicaDoPedido(String id, String nome, String cidade, String uf) {
    }

    public record MeuPedido(String id, ClinicaDoPedido clinica, String em) {
    }

    /** Para escolher a quem acompanhar: com ou sem conta (CLI-L1). */
    public record PacienteParaAcompanhar(String vinculoId, String nome, boolean semConta) {
    }

    /**
     * Para escolher quem conduz, ao criar em nome de outro ou ao passar o acompanhamento
     * (ACO-Q5, ACO-Q10): a equipe ativa da clínica. {@code id} é a conta, para a tela marcar
     * quem já conduz; {@code vinculoId} é o que vai no pedido.
     */
    public record ProfissionalParaAcompanhar(String vinculoId, String id, String nome, String avatar) {
    }
}
