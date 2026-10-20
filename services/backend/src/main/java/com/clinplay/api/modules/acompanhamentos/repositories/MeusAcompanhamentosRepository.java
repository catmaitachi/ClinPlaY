package com.clinplay.api.modules.acompanhamentos.repositories;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.clinplay.api.modules.acompanhamentos.models.Acompanhamento;

/**
 * Os acompanhamentos vistos do lado do PACIENTE (RF07). Separado do {@link AcompanhamentoRepository}
 * porque a chave é outra: lá é a clínica e quem conduz, aqui é o vínculo do paciente.
 *
 * <p>Sempre pelo vínculo, e o vínculo vem do token: não existe consulta "acompanhamento por id"
 * para o paciente, só "acompanhamento por id DENTRO do meu vínculo". Um id de acompanhamento de outra
 * pessoa responde como inexistente.
 */
public interface MeusAcompanhamentosRepository extends JpaRepository<Acompanhamento, UUID> {

    /** Mais recente primeiro. Sem paginação: são os acompanhamentos de UMA pessoa numa clínica. */
    @Query("""
            select t from Acompanhamento t
              join fetch t.clinProfissional cpf join fetch cpf.profissional
            where t.clinPaciente.id = :clinPacienteId
            order by t.inicio desc
            """)
    List<Acompanhamento> doVinculo(UUID clinPacienteId);

    @Query("""
            select t from Acompanhamento t
              join fetch t.clinProfissional cpf join fetch cpf.profissional
            where t.id = :id and t.clinPaciente.id = :clinPacienteId
            """)
    Optional<Acompanhamento> doVinculo(UUID clinPacienteId, UUID id);

}
