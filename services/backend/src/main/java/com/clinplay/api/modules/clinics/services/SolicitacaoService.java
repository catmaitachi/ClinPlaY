package com.clinplay.api.modules.clinics.services;

import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.clinics.dtos.SolicitacaoResponse;
import com.clinplay.api.modules.clinics.dtos.SolicitarVinculoRequest;
import com.clinplay.api.modules.clinics.errors.ClinicaErros;
import com.clinplay.api.modules.clinics.models.ClinProfissional;
import com.clinplay.api.modules.clinics.models.Clinica;
import com.clinplay.api.modules.clinics.models.EventoHistorico.Acao;
import com.clinplay.api.modules.clinics.models.EventoHistorico.Entidade;
import com.clinplay.api.modules.clinics.models.Solicitacao;
import com.clinplay.api.modules.clinics.models.SolicitacaoPaciente;
import com.clinplay.api.modules.clinics.models.SolicitacaoProfissional;
import com.clinplay.api.modules.clinics.models.TipoVinculo;
import com.clinplay.api.modules.clinics.repositories.ClinicaRepository;
import com.clinplay.api.modules.clinics.repositories.SolicitacaoRepository;
import com.clinplay.api.modules.profiles.models.Usuario;

import lombok.RequiredArgsConstructor;

/**
 * Pedidos de vínculo (RF06) e a fila de aprovação da clínica (RF15, RF16 e as propostas
 * de exercício do RF14).
 */
@Service
@RequiredArgsConstructor
public class SolicitacaoService {

    private static final Set<Solicitacao.Tipo> DE_VINCULO =
            EnumSet.of(Solicitacao.Tipo.PACIENTE, Solicitacao.Tipo.PROFISSIONAL);

    private final SolicitacaoRepository solicitacoes;
    private final ClinicaRepository clinicas;
    private final AcessoClinica acesso;
    private final Vinculador vinculador;
    private final HistoricoService historico;
    private final List<ResponsavelPorSolicitacao> responsaveis;

    /**
     * Tag que não existe responde 404 como qualquer outra clínica inexistente. Não há o
     * que esconder (a tag é o endereço público da clínica), mas também não há motivo para
     * a resposta variar.
     */
    @Transactional
    public SolicitacaoResponse solicitarVinculo(UUID usuarioId, SolicitarVinculoRequest requisicao) {
        Usuario usuario = acesso.usuario(usuarioId);
        TipoVinculo tipo = TipoVinculo.de(usuario.getPapel());
        if (tipo == null) {
            throw ClinicaErros.papelSemClinica();
        }
        Clinica clinica = clinicas.findByTag(requisicao.tag()).orElseThrow(ClinicaErros::clinicaNaoEncontrada);
        if (vinculador.jaVinculado(clinica.getId(), usuario)) {
            throw ClinicaErros.jaVinculado();
        }
        if (solicitacoes.existePendente(clinica.getId(), usuarioId, DE_VINCULO)) {
            throw ClinicaErros.solicitacaoPendente();
        }

        Solicitacao pedido = tipo == TipoVinculo.PACIENTE ? new SolicitacaoPaciente() : new SolicitacaoProfissional();
        pedido.setClinica(clinica);
        pedido.setSolicitante(usuario);
        pedido.setMensagem(requisicao.mensagem());
        solicitacoes.save(pedido);

        historico.registrar(clinica, usuario, Acao.SOLICITOU,
                tipo == TipoVinculo.PACIENTE ? Entidade.PACIENTE : Entidade.PROFISSIONAL, usuarioId,
                usuario.getNome() + " pediu para entrar na clínica.");
        return SolicitacaoResponse.de(pedido);
    }

    @Transactional(readOnly = true)
    public List<SolicitacaoResponse> meusPedidosDeVinculo(UUID usuarioId) {
        return solicitacoes.doSolicitante(usuarioId, DE_VINCULO).stream().map(SolicitacaoResponse::de).toList();
    }

    /** Desistir de um pedido ainda aberto. Só o próprio autor, e só enquanto pendente. */
    @Transactional
    public void cancelar(UUID usuarioId, UUID solicitacaoId) {
        Solicitacao pedido = solicitacoes.findById(solicitacaoId)
                .filter(s -> s.getSolicitante().getId().equals(usuarioId))
                .orElseThrow(ClinicaErros::solicitacaoNaoEncontrada);
        if (!pedido.isPendente()) {
            throw ClinicaErros.solicitacaoJaRespondida();
        }
        solicitacoes.delete(pedido);
    }

    /**
     * A fila de quem aprova, recortada pelas permissões: cada tipo só aparece para quem
     * pode respondê-lo. Sem nenhuma, a fila volta vazia, e não 403, porque "não há nada
     * para você aqui" é exatamente a resposta certa para essa pessoa.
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
        Solicitacao pedido = solicitacoes.daClinica(clinicaId, solicitacaoId)
                .orElseThrow(ClinicaErros::solicitacaoNaoEncontrada);
        ResponsavelPorSolicitacao responsavel = responsavelDe(pedido.getTipo())
                .orElseThrow(ClinicaErros::solicitacaoNaoEncontrada);
        ClinProfissional quem = acesso.exigir(clinicaId, usuarioId, responsavel.permissao(pedido.getTipo()));
        if (!pedido.isPendente()) {
            throw ClinicaErros.solicitacaoJaRespondida();
        }

        pedido.responder(aprovar ? Solicitacao.Situacao.APROVADA : Solicitacao.Situacao.RECUSADA,
                resposta, quem.getProfissional());
        if (aprovar) {
            responsavel.aprovar(pedido, quem);
        } else {
            responsavel.recusar(pedido, quem);
        }

        String sobre = pedido.getAlvoNome() != null ? pedido.getAlvoNome() : pedido.getSolicitante().getNome();
        historico.registrar(quem.getClinica(), quem.getProfissional(), aprovar ? Acao.APROVOU : Acao.RECUSOU,
                entidadeDo(pedido.getTipo()), pedido.getAlvoId() != null ? pedido.getAlvoId() : pedido.getSolicitante().getId(),
                (aprovar ? "Aprovou" : "Recusou") + " o pedido de " + pedido.getSolicitante().getNome()
                        + (pedido.getAlvoNome() != null ? " sobre " + sobre : "") + ".");
        return SolicitacaoResponse.de(pedido);
    }

    private java.util.Optional<ResponsavelPorSolicitacao> responsavelDe(Solicitacao.Tipo tipo) {
        return responsaveis.stream().filter(r -> r.atende(tipo)).findFirst();
    }

    private static Entidade entidadeDo(Solicitacao.Tipo tipo) {
        return switch (tipo) {
            case PACIENTE -> Entidade.PACIENTE;
            case PROFISSIONAL -> Entidade.PROFISSIONAL;
            case EXERCICIO -> Entidade.EXERCICIO;
        };
    }

}
