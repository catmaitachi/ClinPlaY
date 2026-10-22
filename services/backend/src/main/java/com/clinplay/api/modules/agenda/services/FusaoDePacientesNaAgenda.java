package com.clinplay.api.modules.agenda.services;

import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import com.clinplay.api.modules.agenda.repositories.ConsultaRepository;
import com.clinplay.api.modules.clinicas.publico.PacientesFundidos;

import lombok.RequiredArgsConstructor;

/** As consultas do paciente sem conta passam à ficha que fica, antes de ele ser apagado (CLI-A17). */
@Component
@RequiredArgsConstructor
class FusaoDePacientesNaAgenda {

    private final ConsultaRepository consultas;

    @EventListener
    void aoFundir(PacientesFundidos evento) {
        consultas.moverPaciente(evento.deId(), evento.paraId());
    }
}
