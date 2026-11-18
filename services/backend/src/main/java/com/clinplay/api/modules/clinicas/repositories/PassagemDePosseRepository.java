package com.clinplay.api.modules.clinicas.repositories;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.clinplay.api.modules.clinicas.models.PassagemDePosse;
import com.clinplay.api.modules.clinicas.models.PassagemDePosse.Situacao;

public interface PassagemDePosseRepository extends JpaRepository<PassagemDePosse, UUID> {

    /** A pendente da clínica, se houver: o índice parcial da V13 garante no máximo uma. */
    Optional<PassagemDePosse> findByClinicaIdAndSituacao(UUID clinicaId, Situacao situacao);

    /** As que esperam a resposta desta pessoa, das mais antigas para as mais novas. */
    List<PassagemDePosse> findByParaProfissionalIdAndSituacaoOrderByPropostaEm(UUID profissionalId, Situacao situacao);

}
