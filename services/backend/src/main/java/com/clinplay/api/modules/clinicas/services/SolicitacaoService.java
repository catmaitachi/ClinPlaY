package com.clinplay.api.modules.clinicas.services;

import java.util.EnumSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Stream;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.clinicas.dtos.SolicitacaoResponse;
import com.clinplay.api.modules.clinicas.dtos.SolicitarVinculoRequest;
import com.clinplay.api.modules.clinicas.errors.ClinicaErros;
import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.Clinica;
import com.clinplay.api.modules.clinicas.models.EventoHistorico;
import com.clinplay.api.modules.clinicas.models.EventoHistorico.TipoEvento;
import com.clinplay.api.modules.clinicas.models.Solicitacao;
import com.clinplay.api.modules.clinicas.models.SolicitacaoPaciente;
import com.clinplay.api.modules.clinicas.models.SolicitacaoProfissional;
import com.clinplay.api.modules.clinicas.repositories.ClinicaRepository;
import com.clinplay.api.modules.clinicas.repositories.SolicitacaoPacienteRepository;
import com.clinplay.api.modules.clinicas.repositories.SolicitacaoProfissionalRepository;
import com.clinplay.api.modules.clinicas.repositories.SolicitacaoRepository;
import com.clinplay.api.modules.profiles.models.Fisioterapeuta;
import com.clinplay.api.modules.profiles.models.Paciente;
import com.clinplay.api.modules.profiles.models.Usuario;

import lombok.RequiredArgsConstructor;

/**
 * Pedidos de vínculo (RF06) e a fila de aprovação da clínica (RF15, RF16 e as propostas
 * de exercício do RF14).
 */
@Service
@RequiredArgsConstructor
public class SolicitacaoService {

    private final SolicitacaoRepository solicitacoes;
    private final SolicitacaoPacienteRepository pedidosDePaciente;
    private final SolicitacaoProfissionalRepository pedidosDeProfissional;
    private final ClinicaRepository clinicas;
    private final AcessoClinica acesso;
    private final Vinculador vinculador;
    private final HistoricoService historico;
    private final List<ResponsavelPorSolicitacao> responsaveis;

    /** O tipo do pedido sai do papel da conta: paciente pede para ser atendido, fisioterapeuta, para entrar na equipe. */
    @Transactional
    public SolicitacaoResponse solicitarVinculo(UUID usuarioId, SolicitarVinculoRequest requisicao) {
        Usuario usuario = acesso.usuario(usuarioId);
        Clinica clinica = clinicas.findByTag(requisicao.tag()).orElseThrow(ClinicaErros::clinicaNaoEncontrada);

        Solicitacao pedido;
        String entidade;
        if (usuario instanceof Paciente paciente) {
            garantirLivre(clinica, usuario, pedidosDePaciente.existsByClinicaIdAndPacienteIdAndSituacao(
                    clinica.getId(), usuarioId, Solicitacao.Situacao.PENDENTE));
            SolicitacaoPaciente p = new SolicitacaoPaciente();
            p.setPaciente(paciente);
            pedido = p;
            entidade = EventoHistorico.PACIENTE;
        } else if (usuario instanceof Fisioterapeuta profissional) {
            garantirLivre(clinica, usuario, pedidosDeProfissional.existsByClinicaIdAndProfissionalIdAndSituacao(
                    clinica.getId(), usuarioId, Solicitacao.Situacao.PENDENTE));
            SolicitacaoProfissional p = new SolicitacaoProfissional();
            p.setProfissional(profissional);
            pedido = p;
            entidade = EventoHistorico.PROFISSIONAL;
        } else {
            throw ClinicaErros.papelSemClinica();
        }

        pedido.setClinica(clinica);
        pedido.setMensagem(requisicao.mensagem());
        solicitacoes.save(pedido);
        historico.registrar(clinica, null, TipoEvento.SOLICITOU, entidade, usuario.getNome() + " pediu para entrar na clínica.");
        return SolicitacaoResponse.de(pedido);
    }

    @Transactional(readOnly = true)
    public List<SolicitacaoResponse> meusPedidosDeVinculo(UUID usuarioId) {
        return Stream.concat(
                        pedidosDePaciente.findByPacienteIdOrderBySolicitadoEmDesc(usuarioId).stream(),
                        pedidosDeProfissional.findByProfissionalIdOrderBySolicitadoEmDesc(usuarioId).stream())
                .filter(s -> s.getSituacao() != Solicitacao.Situacao.ARQUIVADA)
                .map(SolicitacaoResponse::de)
                .toList();
    }

    /** Desistir é o {@code arquivar()} do diagrama: sai da fila, o registro fica. Só o autor, e só enquanto pendente. */
    @Transactional
    public void cancelar(UUID usuarioId, UUID solicitacaoId) {
        Solicitacao pedido = solicitacoes.findById(solicitacaoId)
                .filter(s -> s.getSolicitante() != null && s.getSolicitante().getId().equals(usuarioId))
                .orElseThrow(ClinicaErros::solicitacaoNaoEncontrada);
        if (!pedido.isPendente()) {
            throw ClinicaErros.solicitacaoJaRespondida();
        }
        pedido.arquivar();
    }

    /**
     * A fila de quem aprova, recortada pelas permissões: cada tipo só aparece para quem pode
     * respondê-lo. Sem nenhuma, a fila volta vazia, e não 403.
     */
    @Transactional(readOnly = true)
    public List<SolicitacaoResponse> pendentes(UUID clinicaId, UUID usuarioId) {
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);
        Set<Solicitacao.Tipo> visiveis = EnumSet.noneOf(Solicitacao.Tipo.class);
        for (Solicitacao.Tipo tipo : Solicitacao.Tipo.values()) {
            responsavelDe(tipo).ifPresent(r -> {
                if (quem.getPermissoes().permite(r.permissao(tipo))) {
                    visiveis.add(tipo);
                }
            });
        }
        if (visiveis.isEmpty()) {
            return List.of();
        }
        return solicitacoes.pendentes(clinicaId, visiveis).stream().map(SolicitacaoResponse::de).toList();
    }

    @Transactional
    public SolicitacaoResponse responder(UUID clinicaId, UUID usuarioId, UUID solicitacaoId, boolean aprovar,
            String resposta) {
        Solicitacao pedido = solicitacoes.findByIdAndClinicaId(solicitacaoId, clinicaId)
                .orElseThrow(ClinicaErros::solicitacaoNaoEncontrada);
        ResponsavelPorSolicitacao responsavel = responsavelDe(pedido.getTipo())
                .orElseThrow(ClinicaErros::solicitacaoNaoEncontrada);
        ClinProfissional quem = acesso.exigir(clinicaId, usuarioId, responsavel.permissao(pedido.getTipo()));
        if (!pedido.isPendente()) {
            throw ClinicaErros.solicitacaoJaRespondida();
        }

        if (aprovar) {
            pedido.aprovar(resposta);
            responsavel.aprovar(pedido, quem);
        } else {
            pedido.recusar(resposta);
            responsavel.recusar(pedido, quem);
        }

        String sobre = pedido.getAlvoNome() != null ? " sobre " + pedido.getAlvoNome() : "";
        historico.registrar(quem.getClinica(), quem, aprovar ? TipoEvento.APROVOU : TipoEvento.RECUSOU, entidadeDo(pedido.getTipo()),
                (aprovar ? "Aprovou" : "Recusou") + " o pedido de " + pedido.getSolicitante().getNome() + sobre + ".");
        return SolicitacaoResponse.de(pedido);
    }

    private void garantirLivre(Clinica clinica, Usuario usuario, boolean temPendente) {
        if (vinculador.jaVinculado(clinica.getId(), usuario)) {
            throw ClinicaErros.jaVinculado();
        }
        if (temPendente) {
            throw ClinicaErros.solicitacaoPendente();
        }
    }

    private Optional<ResponsavelPorSolicitacao> responsavelDe(Solicitacao.Tipo tipo) {
        return responsaveis.stream().filter(r -> r.atende(tipo)).findFirst();
    }

    private static String entidadeDo(Solicitacao.Tipo tipo) {
        return switch (tipo) {
            case PACIENTE -> EventoHistorico.PACIENTE;
            case PROFISSIONAL -> EventoHistorico.PROFISSIONAL;
            case EXERCICIO -> EventoHistorico.EXERCICIO;
        };
    }

}
