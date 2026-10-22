package com.clinplay.api.modules.acompanhamentos.services;

import java.time.Clock;

import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import com.clinplay.api.modules.acompanhamentos.models.Acompanhamento;
import com.clinplay.api.modules.acompanhamentos.models.SituacaoDoAcompanhamento;
import com.clinplay.api.modules.acompanhamentos.repositories.AcompanhamentoRepository;
import com.clinplay.api.modules.clinicas.models.EventoHistorico.Tipo;
import com.clinplay.api.modules.clinicas.models.EventoHistorico.TipoDeAlvo;
import com.clinplay.api.modules.clinicas.publico.ConviteAceito;
import com.clinplay.api.modules.clinicas.publico.PacientesFundidos;
import com.clinplay.api.modules.clinicas.services.HistoricoService;

import lombok.RequiredArgsConstructor;

/**
 * O que o convite da clínica muda no acompanhamento (ACO-L1), na mesma transação do aceite:
 * o que esperava o paciente começa, ou passa a esperar o pagamento; e, na fusão de duas
 * fichas, os acompanhamentos da ficha sem conta passam à que fica.
 */
@Component
@RequiredArgsConstructor
class ConviteNoAcompanhamento {

    private final AcompanhamentoRepository acompanhamentos;
    private final HistoricoService historico;
    private final LeituraDeAcompanhamentos leitura;
    private final Clock relogio;

    @EventListener
    void aoFundir(PacientesFundidos evento) {
        acompanhamentos.moverPaciente(evento.deId(), evento.paraId());
    }

    @EventListener
    void aoAceitar(ConviteAceito evento) {
        if (evento.clinPacienteId() == null) {
            return;
        }
        for (Acompanhamento a : acompanhamentos.doPacienteDaClinica(evento.clinPacienteId())) {
            if (a.getSituacao() != SituacaoDoAcompanhamento.AGUARDANDO_PACIENTE) {
                continue;
            }
            a.comecarOuEsperar(leitura.hoje(a.getClinica()), relogio.instant());
            boolean comecou = a.isAtivo();
            historico.registrarSemEquipe(a.getClinica(), a.getClinPaciente().nomeVisivel(),
                    comecou ? Tipo.TRATAMENTO_INICIADO : Tipo.TRATAMENTO_EDITADO,
                    comecou ? "entrou na clínica e começou" : "entrou na clínica e vai pagar",
                    new HistoricoService.Alvo(TipoDeAlvo.TRATAMENTO, a.getId(), a.getTitulo()));
        }
    }
}
