package com.clinplay.api.modules.clinicas.services;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.clinicas.dtos.PainelDtos.PossePendente;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.PosseRecebida;
import com.clinplay.api.modules.clinicas.errors.ClinicaErros;
import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.EventoHistorico.Tipo;
import com.clinplay.api.modules.clinicas.models.EventoHistorico.TipoDeAlvo;
import com.clinplay.api.modules.clinicas.models.PassagemDePosse;
import com.clinplay.api.modules.clinicas.models.PassagemDePosse.Situacao;
import com.clinplay.api.modules.clinicas.models.Permissoes;
import com.clinplay.api.modules.clinicas.repositories.ClinProfissionalRepository;
import com.clinplay.api.modules.clinicas.repositories.PassagemDePosseRepository;
import com.clinplay.api.modules.shared.Formato;
import com.clinplay.api.modules.shared.errors.ApiException;

import lombok.RequiredArgsConstructor;

/**
 * A passagem de posse da clínica (RF35 da disciplina; CLI-Q2, CLI-A12 da spec).
 *
 * <p>Cada clínica tem um responsável, e só ele propõe passar a posse, para outro
 * profissional com vínculo ativo. A proposta não muda nada até o aceite: aceita, o destino
 * vira dono e o antigo responsável fica sem nenhuma permissão, numa transação, e o
 * histórico registra; recusada ou cancelada, tudo fica como estava. Uma pendente por
 * clínica (o índice parcial da V13 segura duas propostas simultâneas).
 */
@Service
@RequiredArgsConstructor
public class PosseService {

    private final AcessoClinica acesso;
    private final ClinProfissionalRepository profissionais;
    private final PassagemDePosseRepository posses;
    private final HistoricoService historico;
    private final Clock relogio;

    public record PedidoDePosse(String paraVinculoId) {
    }

    /** O responsável propõe; o destino é alguém ativo da equipe que não seja ele mesmo. */
    @Transactional
    public PossePendente propor(UUID clinicaId, UUID usuarioId, PedidoDePosse pedido) {
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);
        if (!quem.getPermissoes().isDono()) {
            throw ClinicaErros.semPermissao("Só o responsável passa a posse da clínica.");
        }
        UUID paraId = id(pedido == null ? null : pedido.paraVinculoId());
        ClinProfissional para = (paraId == null ? java.util.Optional.<ClinProfissional>empty()
                : profissionais.vinculoDaClinica(clinicaId, paraId))
                .filter(ClinProfissional::isAtivo)
                .filter(v -> !v.getId().equals(quem.getId()))
                .orElseThrow(() -> ApiException.campos(Map.of("paraVinculoId", "Escolha um profissional ativo da equipe.")));
        if (posses.findByClinicaIdAndSituacao(clinicaId, Situacao.PENDENTE).isPresent()) {
            throw ClinicaErros.possePendente();
        }
        PassagemDePosse p = posses.saveAndFlush(new PassagemDePosse(quem, para, Instant.now(relogio)));
        return new PossePendente(p.getId().toString(), para.getId().toString(), para.getProfissional().getNome(),
                Formato.data(p.getPropostaEm().atZone(quem.getClinica().zona()).toLocalDate()));
    }

    /** O responsável desiste da proposta que ainda espera resposta. */
    @Transactional
    public void cancelar(UUID clinicaId, UUID usuarioId) {
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);
        if (!quem.getPermissoes().isDono()) {
            throw ClinicaErros.semPermissao("Só o responsável passa a posse da clínica.");
        }
        PassagemDePosse p = posses.findByClinicaIdAndSituacao(clinicaId, Situacao.PENDENTE)
                .orElseThrow(ClinicaErros::posseNaoEncontrada);
        p.encerrar(Situacao.CANCELADA, Instant.now(relogio));
    }

    /** As propostas que esperam a resposta de quem chama, só nas clínicas em que ele está ativo. */
    @Transactional(readOnly = true)
    public List<PosseRecebida> recebidas(UUID usuarioId) {
        return posses.findByParaProfissionalIdAndSituacaoOrderByPropostaEm(usuarioId, Situacao.PENDENTE).stream()
                .filter(p -> p.getPara().isAtivo())
                .map(p -> new PosseRecebida(p.getId().toString(), p.getClinica().getId().toString(), p.getClinica().getNome(),
                        p.getDe().getProfissional().getNome(),
                        Formato.data(p.getPropostaEm().atZone(p.getClinica().zona()).toLocalDate())))
                .toList();
    }

    /**
     * O aceite é o único momento em que a posse muda (CLI-A12): o destino vira dono, e o
     * antigo responsável continua na equipe sem nenhuma permissão. Quem passou a ser
     * responsável devolve as que quiser depois, pelo editor de permissões.
     */
    @Transactional
    public void aceitar(UUID usuarioId, UUID posseId) {
        PassagemDePosse p = minha(usuarioId, posseId);
        ClinProfissional de = p.getDe();
        ClinProfissional para = p.getPara();
        if (!de.getPermissoes().isDono()) {
            // Só acontece se alguém mexeu no banco por fora: a proposta perdeu o sentido.
            p.encerrar(Situacao.CANCELADA, Instant.now(relogio));
            throw ClinicaErros.posseNaoEncontrada();
        }
        para.setPermissoes(Permissoes.deDono());
        de.setPermissoes(Permissoes.nenhuma());
        p.encerrar(Situacao.ACEITA, Instant.now(relogio));
        historico.registrar(p.getClinica(), para, Tipo.POSSE_PASSADA, "aceitou a posse da clínica, passada por",
                new HistoricoService.Alvo(TipoDeAlvo.PROFISSIONAL, de.getId(), de.getProfissional().getNome()));
        profissionais.flush();
    }

    /** Recusar deixa tudo como estava; o responsável pode propor de novo, a outra pessoa ou à mesma. */
    @Transactional
    public void recusar(UUID usuarioId, UUID posseId) {
        minha(usuarioId, posseId).encerrar(Situacao.RECUSADA, Instant.now(relogio));
    }

    /** Pendente, dirigida a quem chama e com o vínculo dele ativo; senão, para ele, ela não existe. */
    private PassagemDePosse minha(UUID usuarioId, UUID posseId) {
        return posses.findById(posseId)
                .filter(PassagemDePosse::isPendente)
                .filter(p -> p.getPara().getProfissional().getId().equals(usuarioId))
                .filter(p -> p.getPara().isAtivo())
                .orElseThrow(ClinicaErros::posseNaoEncontrada);
    }

    /** Ao desativar quem recebia a posse, a proposta perde o destino e se cancela. */
    @Transactional
    public void aoDesativar(ClinProfissional vinculo) {
        posses.findByClinicaIdAndSituacao(vinculo.getClinica().getId(), Situacao.PENDENTE)
                .filter(p -> p.getPara().getId().equals(vinculo.getId()))
                .ifPresent(p -> p.encerrar(Situacao.CANCELADA, Instant.now(relogio)));
    }

    private static UUID id(String texto) {
        try {
            return texto == null ? null : UUID.fromString(texto);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

}
