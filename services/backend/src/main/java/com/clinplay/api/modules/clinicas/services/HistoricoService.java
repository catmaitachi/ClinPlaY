package com.clinplay.api.modules.clinicas.services;

import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.Clinica;
import com.clinplay.api.modules.clinicas.models.EventoHistorico;
import com.clinplay.api.modules.clinicas.models.EventoHistorico.Tipo;
import com.clinplay.api.modules.clinicas.models.EventoHistorico.TipoDeAlvo;
import com.clinplay.api.modules.clinicas.repositories.EventoHistoricoRepository;

import lombok.RequiredArgsConstructor;

/**
 * O histórico da clínica. {@link #registrar} participa da transação de quem chama: o evento e
 * a mudança que ele descreve são gravados juntos ou não são gravados.
 */
@Service
@RequiredArgsConstructor
public class HistoricoService {

    /** Quantos eventos o painel traz: a tela mostra os recentes, não um arquivo. */
    public static final int LIMITE_DO_PAINEL = 100;

    private final EventoHistoricoRepository eventos;

    /** O alvo do evento; {@code id} nulo deixa o nome como texto, sem levar a lugar nenhum. */
    public record Alvo(TipoDeAlvo tipo, UUID id, String nome) {
    }

    /** "[autor] [ação] [alvo]". {@code autor} nulo: a própria pessoa agiu sem vínculo de equipe. */
    public void registrar(Clinica clinica, ClinProfissional autor, Tipo tipo, String acao, Alvo alvo) {
        gravar(clinica, autor, autor == null ? null : autor.getProfissional().getNome(), tipo, acao, alvo);
    }

    public void registrar(Clinica clinica, ClinProfissional autor, Tipo tipo, String acao) {
        registrar(clinica, autor, tipo, acao, null);
    }

    /**
     * Quem agiu não tem vínculo de equipe, mas tem nome: o paciente (aceitar, recusar), o
     * Mercado Pago (pagamento confirmado) ou o próprio ClinPlaY (cobrança vencida).
     */
    public void registrarSemEquipe(Clinica clinica, String autor, Tipo tipo, String acao, Alvo alvo) {
        gravar(clinica, null, autor, tipo, acao, alvo);
    }

    private void gravar(Clinica clinica, ClinProfissional autor, String autorNome, Tipo tipo, String acao, Alvo alvo) {
        EventoHistorico evento = new EventoHistorico();
        evento.setClinica(clinica);
        evento.setAutor(autor);
        evento.setAutorNome(autorNome);
        evento.setTipo(tipo);
        evento.setAcao(acao.length() > EventoHistorico.ACAO_TAMANHO_MAXIMO
                ? acao.substring(0, EventoHistorico.ACAO_TAMANHO_MAXIMO) : acao);
        if (alvo != null) {
            evento.setAlvoTipo(alvo.tipo());
            evento.setAlvoId(alvo.id());
            evento.setAlvoNome(alvo.nome());
        }
        eventos.save(evento);
    }

    /** Os mais recentes primeiro; quem pode ler decide o painel. */
    public List<EventoHistorico> recentes(UUID clinicaId) {
        return eventos.findByClinicaIdOrderByQuandoDesc(clinicaId, PageRequest.of(0, LIMITE_DO_PAINEL)).getContent();
    }

}
