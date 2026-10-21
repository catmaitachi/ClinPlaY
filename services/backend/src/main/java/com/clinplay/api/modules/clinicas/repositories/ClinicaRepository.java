package com.clinplay.api.modules.clinicas.repositories;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.clinplay.api.modules.clinicas.models.Clinica;

public interface ClinicaRepository extends JpaRepository<Clinica, UUID> {

    Optional<Clinica> findByTag(String tag);

    boolean existsByTag(String tag);

    boolean existsByTagAndIdNot(String tag, UUID id);

    boolean existsByCnpj(String cnpj);

    boolean existsByCnpjAndIdNot(String cnpj, UUID id);

    List<Clinica> findByPublicaTrueOrderByNome();

}
