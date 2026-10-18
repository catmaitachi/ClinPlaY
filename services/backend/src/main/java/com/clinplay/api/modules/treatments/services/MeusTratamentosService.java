package com.clinplay.api.modules.treatments.services;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.clinics.errors.ClinicaErros;
import com.clinplay.api.modules.clinics.models.ClinPaciente;
import com.clinplay.api.modules.clinics.repositories.ClinPacienteRepository;
import com.clinplay.api.modules.treatments.dtos.TratamentoDoPacienteResponse;
import com.clinplay.api.modules.treatments.repositories.MeusTratamentosRepository;

import lombok.RequiredArgsConstructor;

/**
 * O paciente vê os tratamentos dele em cada clínica (RF07).
 *
 * <p><b>Só leitura, e só os próprios.</b> O vínculo é buscado pelo par (clínica da URL,
 * pessoa do token), e todo tratamento é buscado DENTRO desse vínculo. Quem não é paciente
 * da clínica recebe o mesmo 404 de quem não é de lugar nenhum ({@code CLINICA_NAO_ENCONTRADA}),
 * como no resto da área clínica: 403 confirmaria que o id existe.
 *
 * <p>O tratamento finalizado continua na lista: é o histórico de quem se tratou ali, e é a
 * pergunta que o paciente faz ("o que eu fiz naquela clínica?").
 */
@Service
@RequiredArgsConstructor
public class MeusTratamentosService {

    private final ClinPacienteRepository pacientes;
    private final MeusTratamentosRepository tratamentos;

    @Transactional(readOnly = true)
    public List<TratamentoDoPacienteResponse.Resumo> listar(UUID clinicaId, UUID usuarioId) {
        ClinPaciente vinculo = vinculo(clinicaId, usuarioId);
        return tratamentos.doVinculo(vinculo.getId()).stream().map(TratamentoDoPacienteResponse.Resumo::de).toList();
    }

    @Transactional(readOnly = true)
    public TratamentoDoPacienteResponse detalhar(UUID clinicaId, UUID usuarioId, UUID tratamentoId) {
        ClinPaciente vinculo = vinculo(clinicaId, usuarioId);
        return tratamentos.doVinculo(vinculo.getId(), tratamentoId)
                .map(TratamentoDoPacienteResponse::de)
                .orElseThrow(ClinicaErros::tratamentoNaoEncontrado);
    }

    private ClinPaciente vinculo(UUID clinicaId, UUID usuarioId) {
        return pacientes.buscar(clinicaId, usuarioId).orElseThrow(ClinicaErros::clinicaNaoEncontrada);
    }

}
