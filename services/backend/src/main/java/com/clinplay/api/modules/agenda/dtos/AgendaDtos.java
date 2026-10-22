package com.clinplay.api.modules.agenda.dtos;

import java.util.List;

import com.clinplay.api.modules.agenda.models.SituacaoDaConsulta;

/**
 * O contrato da agenda ({@code features/agenda/types.ts} e a demo, {@code lib/demo/servidor.ts}).
 * Datas em ISO, sem fuso: são as da clínica.
 */
public final class AgendaDtos {

    private AgendaDtos() {
    }

    /* ---- O que a agenda mostra ---- */

    /**
     * O paciente da consulta. {@code vinculoId} nulo quer dizer sem cadastro: aí o nome e o
     * contato são os que a clínica digitou. Com o modo seguro, o nome sai abreviado e o
     * contato some.
     */
    public record PacienteDaConsulta(String vinculoId, String nome, String avatar, String telefone, String email,
            boolean semConta) {
    }

    public record ProfissionalDaConsulta(String vinculoId, String nome, String avatar) {
    }

    public record TratamentoDaConsulta(String id, String titulo) {
    }

    /**
     * Uma consulta na agenda da clínica. {@code quando} é o começo, {@code editavel} diz se
     * quem lê pode remarcar e cancelar (a própria consulta ou a permissão de agenda, e só
     * antes de começar).
     */
    public record ConsultaDto(String id, String quando, int duracaoMin, SituacaoDaConsulta situacao,
            PacienteDaConsulta paciente, ProfissionalDaConsulta profissional, TratamentoDaConsulta tratamento,
            boolean editavel) {
    }

    /** O que o paciente vê da própria consulta (AGE-07), de qualquer clínica. */
    public record MinhaConsulta(String id, String quando, int duracaoMin, SituacaoDaConsulta situacao,
            ClinicaDaConsulta clinica, String profissional, TratamentoDaConsulta tratamento,
            String confirmaAPartirDe, boolean podeConfirmar, boolean podeCancelar) {
    }

    public record ClinicaDaConsulta(String id, String nome) {
    }

    /**
     * Quem a busca do formulário oferece: os pacientes ativos da clínica, com ou sem conta
     * (CLI-L1), e os acompanhamentos de cada um que ainda valem (ativos ou esperando).
     */
    public record PacienteParaAgendar(String vinculoId, String nome, String avatar, List<TratamentoDaConsulta> acompanhamentos,
            boolean semConta) {
    }

    /** Para quem a pessoa pode marcar: ela mesma e, com a permissão de agenda, a equipe ativa. */
    public record ProfissionalParaAgendar(String vinculoId, String nome, String avatar, boolean eu) {
    }

    public record FaixaDto(String id, int diaSemana, String inicio, String fim, int duracaoMin) {
    }

    public record HorariosDoProfissional(String profissionalVinculoId, List<FaixaDto> faixas) {
    }

    /* ---- O que chega ---- */

    public record PacienteSemCadastro(String nome, String telefone, String email) {
    }

    /**
     * Marcar (AGE-02): o paciente é {@code pacienteVinculoId} OU {@code pacienteSemCadastro}
     * OU, sem os dois, o do acompanhamento ({@code acompanhamentoId}, pela tela dele);
     * {@code profissionalVinculoId} vazio é quem marca; {@code duracaoMin} vazio vem da faixa.
     */
    public record PedidoDeConsulta(String profissionalVinculoId, String pacienteVinculoId,
            PacienteSemCadastro pacienteSemCadastro, String acompanhamentoId, String data, String hora, Integer duracaoMin) {
    }

    public record Remarcacao(String data, String hora, Integer duracaoMin) {
    }

    public record FaixaPedida(Integer diaSemana, String inicio, String fim, Integer duracaoMin) {
    }

    public record PedidoDeHorarios(String profissionalVinculoId, List<FaixaPedida> faixas) {
    }
}
