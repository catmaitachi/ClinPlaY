package com.clinplay.api.modules.clinics.services;

import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.clinics.dtos.EventoResponse;
import com.clinplay.api.modules.clinics.models.Clinica;
import com.clinplay.api.modules.clinics.models.EventoHistorico;
import com.clinplay.api.modules.clinics.models.EventoHistorico.Acao;
import com.clinplay.api.modules.clinics.models.EventoHistorico.Entidade;
import com.clinplay.api.modules.clinics.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinics.repositories.EventoHistoricoRepository;
import com.clinplay.api.modules.profiles.models.Usuario;
import com.clinplay.api.modules.shared.dtos.Pagina;
import com.clinplay.api.modules.shared.errors.ApiException;

import lombok.RequiredArgsConstructor;

/**
 * O histórico da clínica (RF13, RF14, RF18).
 *
 * <p>{@link #registrar} participa da transação de quem chama, e é o ponto: o evento e a
 * mudança que ele descreve são gravados juntos ou não são gravados. Um histórico gravado
 * à parte poderia dizer "excluiu o exercício" sobre uma exclusão que voltou atrás.
 */
@Service
@RequiredArgsConstructor
public class HistoricoService {

    private final EventoHistoricoRepository eventos;
    private final AcessoClinica acesso;

    public void registrar(Clinica clinica, Usuario autor, Acao acao, Entidade entidade,
            UUID entidadeId, String descricao) {
        EventoHistorico evento = new EventoHistorico();
        evento.setClinica(clinica);
        evento.setAutor(autor);
        evento.setAutorNome(autor.getNome());
        evento.setAcao(acao);
        evento.setEntidade(entidade);
        evento.setEntidadeId(entidadeId);
        evento.setDescricao(descricao.length() > 300 ? descricao.substring(0, 300) : descricao);
        eventos.save(evento);
    }

    /** O histórico inteiro é dado de gestão: exige a permissão de administrar a clínica. */
    @Transactional(readOnly = true)
    public Pagina<EventoResponse> daClinica(UUID clinicaId, UUID usuarioId, int pagina, int porPagina) {
        if (pagina < 0 || porPagina < 1 || porPagina > 100) {
            throw ApiException.dadosInvalidos("Confira a paginação.");
        }
        acesso.exigir(clinicaId, usuarioId, Permissao.CLINICA);
        return Pagina.de(eventos.findByClinicaIdOrderByQuandoDesc(clinicaId,
                PageRequest.of(pagina, porPagina)).map(EventoResponse::de), pagina, porPagina);
    }

    /**
     * A linha do tempo de UM item, para o cartão "Histórico" das telas de edição. Qualquer
     * pessoa da equipe lê: é o "criado por" e "última edição" do que ela está editando.
     */
    @Transactional(readOnly = true)
    public List<EventoResponse> daEntidade(UUID clinicaId, UUID entidadeId, UUID usuarioId) {
        acesso.profissional(clinicaId, usuarioId);
        return eventos.findByClinicaIdAndEntidadeIdOrderByQuandoAsc(clinicaId, entidadeId).stream()
                .map(EventoResponse::de)
                .toList();
    }

}
