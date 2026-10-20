package com.clinplay.api.modules.acompanhamentos.services;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.clinicas.errors.ClinicaErros;
import com.clinplay.api.modules.clinicas.models.ClinPaciente;
import com.clinplay.api.modules.clinicas.repositories.ClinPacienteRepository;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDoPacienteResponse;
import com.clinplay.api.modules.acompanhamentos.repositories.MeusAcompanhamentosRepository;

import lombok.RequiredArgsConstructor;

/**
 * O paciente vê os acompanhamentos dele em cada clínica (RF07).
 *
 * <p><b>Só leitura, e só os próprios.</b> O vínculo é buscado pelo par (clínica da URL,
 * pessoa do token), e todo acompanhamento é buscado DENTRO desse vínculo. Quem não é paciente
 * da clínica recebe o mesmo 404 de quem não é de lugar nenhum ({@code CLINICA_NAO_ENCONTRADA}),
 * como no resto da área clínica: 403 confirmaria que o id existe.
 *
 * <p>O acompanhamento finalizado continua na lista: é o histórico de quem se tratou ali, e é a
 * pergunta que o paciente faz ("o que eu fiz naquela clínica?").
 */
@Service
@RequiredArgsConstructor
public class MeusAcompanhamentosService {

    private final ClinPacienteRepository pacientes;
    private final MeusAcompanhamentosRepository acompanhamentos;

    @Transactional(readOnly = true)
    public List<AcompanhamentoDoPacienteResponse.Resumo> listar(UUID clinicaId, UUID usuarioId) {
        ClinPaciente vinculo = vinculo(clinicaId, usuarioId);
        return acompanhamentos.doVinculo(vinculo.getId()).stream().map(AcompanhamentoDoPacienteResponse.Resumo::de).toList();
    }

    @Transactional(readOnly = true)
    public AcompanhamentoDoPacienteResponse detalhar(UUID clinicaId, UUID usuarioId, UUID acompanhamentoId) {
        ClinPaciente vinculo = vinculo(clinicaId, usuarioId);
        return acompanhamentos.doVinculo(vinculo.getId(), acompanhamentoId)
                .map(AcompanhamentoDoPacienteResponse::de)
                .orElseThrow(ClinicaErros::acompanhamentoNaoEncontrado);
    }

    private ClinPaciente vinculo(UUID clinicaId, UUID usuarioId) {
        return pacientes.buscar(clinicaId, usuarioId).orElseThrow(ClinicaErros::clinicaNaoEncontrada);
    }

}
