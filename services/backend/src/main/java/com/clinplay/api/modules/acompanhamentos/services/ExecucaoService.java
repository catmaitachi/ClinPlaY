package com.clinplay.api.modules.acompanhamentos.services;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import org.hibernate.Hibernate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDtos.EstadoDaPrescricaoDto;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDtos.ExecucaoConcluida;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDtos.InicioDeExecucaoDto;
import com.clinplay.api.modules.acompanhamentos.models.Acompanhamento;
import com.clinplay.api.modules.acompanhamentos.models.Execucao;
import com.clinplay.api.modules.acompanhamentos.models.Prescricao;
import com.clinplay.api.modules.acompanhamentos.repositories.AcompanhamentoRepository;
import com.clinplay.api.modules.acompanhamentos.repositories.ExecucaoRepository;
import com.clinplay.api.modules.acompanhamentos.repositories.PrescricaoRepository;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.Acoes;
import com.clinplay.api.modules.clinicas.errors.ClinicaErros;
import com.clinplay.api.modules.clinicas.services.AcessoClinica;
import com.clinplay.api.modules.clinicas.services.Leitor;
import com.clinplay.api.modules.profiles.models.Usuario;
import com.clinplay.api.modules.shared.errors.ApiException;

import lombok.RequiredArgsConstructor;

/**
 * O paciente fazendo o exercício: iniciar, concluir e contar como foi
 * ({@code spec/modulos/acompanhamentos.md}, "Execução e feedback"). O profissional marca o
 * feedback como visto.
 *
 * <p>Iniciar confere no servidor se a prescrição está liberada (ACO-A02) e se o feedback da
 * vez anterior já veio (ACO-A08); a tela só repete o que o servidor decidiu. Concluir duas
 * vezes vale uma (spec de minijogos, "Conexão").
 */
@Service
@RequiredArgsConstructor
public class ExecucaoService {

    private final PrescricaoRepository prescricoes;
    private final ExecucaoRepository execucoes;
    private final AcompanhamentoRepository acompanhamentos;
    private final LeituraDeAcompanhamentos leitura;
    private final AcessoClinica acesso;
    private final Clock relogio;

    public record PedidoDeConclusao(String execucaoId) {
    }

    public record Feedback(Number dificuldade, String observacao) {
    }

    @Transactional
    public InicioDeExecucaoDto iniciar(UUID usuarioId, UUID prescricaoId) {
        Prescricao p = prescricoes.porId(prescricaoId).orElseThrow(ClinicaErros::vinculoNaoEncontrado);
        Acompanhamento a = acompanhamentos.porId(p.getAcompanhamento().getId()).orElseThrow(ClinicaErros::vinculoNaoEncontrado);
        if (!LeituraDeAcompanhamentos.paciente(a).getId().equals(usuarioId)) {
            throw ClinicaErros.vinculoNaoEncontrado();
        }
        Leitor leitor = Leitor.de((Usuario) Hibernate.unproxy(acesso.usuario(usuarioId)));
        EstadoDaPrescricaoDto estado = leitura.contexto(leitor, List.of(a)).estado(a, p);
        if (estado.feedbackPendente()) {
            throw ClinicaErros.feedbackPendente();
        }
        if (!estado.disponivel()) {
            throw ClinicaErros.exercicioBloqueado();
        }
        Execucao e = execucoes.save(new Execucao(p, Instant.now(relogio)));
        return new InicioDeExecucaoDto(e.getId().toString(), p.getExercicio().getMinijogo(),
                LeituraDeAcompanhamentos.tempos(p.getTempos()), new Acoes(p.getAcaoIda(), p.getAcaoVolta()));
    }

    @Transactional
    public ExecucaoConcluida concluir(UUID usuarioId, PedidoDeConclusao pedido) {
        Execucao e = minha(usuarioId, pedido == null ? null : pedido.execucaoId());
        if (!e.isConcluida()) {
            Acompanhamento a = e.getPrescricao().getAcompanhamento();
            LocalDateTime agora = LocalDateTime.now(relogio.withZone(a.getClinica().zona()));
            e.setConcluidaEm(Instant.now(relogio));
            e.setDia(agora.toLocalDate());
            e.setHora(agora.toLocalTime().withSecond(0).withNano(0));
        }
        return new ExecucaoConcluida(e.getId().toString());
    }

    @Transactional
    public ExecucaoConcluida feedback(UUID usuarioId, UUID execucaoId, Feedback feedback) {
        Execucao e = minha(usuarioId, execucaoId.toString());
        if (!e.isConcluida()) {
            throw ClinicaErros.execucaoNaoEncontrada();
        }
        Number dificuldade = feedback == null ? null : feedback.dificuldade();
        if (dificuldade == null || dificuldade.doubleValue() != Math.rint(dificuldade.doubleValue())
                || dificuldade.intValue() < 0 || dificuldade.intValue() > 5) {
            throw ApiException.dadosInvalidos("Escolha a dificuldade, de 0 a 5.");
        }
        String observacao = feedback.observacao() == null || feedback.observacao().isBlank() ? null
                : feedback.observacao().trim();
        if (observacao != null && observacao.length() > Execucao.OBSERVACAO_MAXIMA) {
            observacao = observacao.substring(0, Execucao.OBSERVACAO_MAXIMA);
        }
        e.setDificuldade(dificuldade.intValue());
        e.setObservacao(observacao);
        return new ExecucaoConcluida(e.getId().toString());
    }

    /** Só o profissional do acompanhamento marca o feedback como visto. */
    @Transactional
    public void marcarVisto(UUID usuarioId, UUID execucaoId) {
        Execucao e = execucoes.porId(execucaoId).orElseThrow(ClinicaErros::execucaoNaoEncontrada);
        Acompanhamento a = e.getPrescricao().getAcompanhamento();
        if (!a.getClinProfissional().getProfissional().getId().equals(usuarioId)) {
            throw ClinicaErros.execucaoNaoEncontrada();
        }
        e.setVisto(true);
    }

    private Execucao minha(UUID usuarioId, String execucaoId) {
        UUID id;
        try {
            id = execucaoId == null ? null : UUID.fromString(execucaoId);
        } catch (IllegalArgumentException ex) {
            id = null;
        }
        if (id == null) {
            throw ClinicaErros.execucaoNaoEncontrada();
        }
        Execucao e = execucoes.porId(id).orElseThrow(ClinicaErros::execucaoNaoEncontrada);
        if (!e.getPrescricao().getAcompanhamento().getClinPaciente().getPaciente().getId().equals(usuarioId)) {
            throw ClinicaErros.execucaoNaoEncontrada();
        }
        return e;
    }
}
