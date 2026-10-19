package com.clinplay.api.modules.treatments.repositories;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.clinplay.api.modules.treatments.models.Tratamento;

/**
 * Os tratamentos vistos do lado do PACIENTE (RF07). Separado do {@link TratamentoRepository}
 * porque a chave é outra: lá é a clínica e quem conduz, aqui é o vínculo do paciente.
 *
 * <p>Sempre pelo vínculo, e o vínculo vem do token: não existe consulta "tratamento por id"
 * para o paciente, só "tratamento por id DENTRO do meu vínculo". Um id de tratamento de outra
 * pessoa responde como inexistente.
 */
public interface MeusTratamentosRepository extends JpaRepository<Tratamento, UUID> {

    /** Mais recente primeiro. Sem paginação: são os tratamentos de UMA pessoa numa clínica. */
    @Query("""
            select t from Tratamento t
              join fetch t.clinProfissional cpf join fetch cpf.profissional
            where t.clinPaciente.id = :clinPacienteId
            order by t.inicio desc
            """)
    List<Tratamento> doVinculo(UUID clinPacienteId);

    @Query("""
            select t from Tratamento t
              join fetch t.clinProfissional cpf join fetch cpf.profissional
            where t.id = :id and t.clinPaciente.id = :clinPacienteId
            """)
    Optional<Tratamento> doVinculo(UUID clinPacienteId, UUID id);

}
