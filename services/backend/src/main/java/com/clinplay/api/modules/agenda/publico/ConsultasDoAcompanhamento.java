package com.clinplay.api.modules.agenda.publico;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.stereotype.Component;

import com.clinplay.api.modules.agenda.models.Consulta;
import com.clinplay.api.modules.agenda.repositories.ConsultaRepository;

import lombok.RequiredArgsConstructor;

/**
 * A porta da agenda para o acompanhamento (plano mestre, "agenda.publico"): as consultas não
 * canceladas vinculadas a cada acompanhamento, de onde ele tira a próxima e a última
 * (AGE-Q1, AGE-L2). Uma consulta ao banco para a lista inteira.
 */
@Component
@RequiredArgsConstructor
public class ConsultasDoAcompanhamento {

    private final ConsultaRepository consultas;

    public Map<UUID, List<Consulta>> porAcompanhamento(Collection<UUID> acompanhamentoIds) {
        if (acompanhamentoIds.isEmpty()) {
            return Map.of();
        }
        return consultas.deAcompanhamentos(acompanhamentoIds).stream()
                .collect(Collectors.groupingBy(c -> c.getAcompanhamento().getId()));
    }
}
