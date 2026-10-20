package com.clinplay.api.modules.clinicas.services;

import java.util.UUID;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.clinicas.dtos.EventoResponse;
import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.Clinica;
import com.clinplay.api.modules.clinicas.models.EventoHistorico;
import com.clinplay.api.modules.clinicas.models.EventoHistorico.TipoEvento;
import com.clinplay.api.modules.clinicas.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinicas.repositories.EventoHistoricoRepository;
import com.clinplay.api.modules.shared.dtos.Pagina;
import com.clinplay.api.modules.shared.errors.ApiException;

import lombok.RequiredArgsConstructor;

/**
 * O histórico da clínica (RF13, RF14, RF18).
 *
 * <p>{@link #registrar} participa da transação de quem chama: o evento e a mudança que ele
 * descreve são gravados juntos ou não são gravados.
 */
@Service
@RequiredArgsConstructor
public class HistoricoService {

    private final EventoHistoricoRepository eventos;
    private final AcessoClinica acesso;

    /** {@code autor} nulo: o evento foi causado por um paciente (ver {@link EventoHistorico}). */
    public void registrar(Clinica clinica, ClinProfissional autor, TipoEvento tipo, String entidade, String descricao) {
        EventoHistorico evento = new EventoHistorico();
        evento.setClinica(clinica);
        evento.setAutor(autor);
        evento.setTipo(tipo);
        evento.setEntidade(entidade);
        evento.setDescricao(descricao.length() > 300 ? descricao.substring(0, 300) : descricao);
        eventos.save(evento);
    }

    /** O histórico é dado de gestão: exige a permissão de administrar a clínica. */
    @Transactional(readOnly = true)
    public Pagina<EventoResponse> daClinica(UUID clinicaId, UUID usuarioId, int pagina, int porPagina) {
        if (pagina < 0 || porPagina < 1 || porPagina > 100) {
            throw ApiException.dadosInvalidos("Confira a paginação.");
        }
        acesso.exigir(clinicaId, usuarioId, Permissao.CLINICA);
        return Pagina.de(eventos.findByClinicaIdOrderByQuandoDesc(clinicaId,
                PageRequest.of(pagina, porPagina)).map(EventoResponse::de), pagina, porPagina);
    }

}
