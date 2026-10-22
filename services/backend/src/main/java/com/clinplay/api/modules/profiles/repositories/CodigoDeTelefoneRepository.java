package com.clinplay.api.modules.profiles.repositories;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.clinplay.api.modules.profiles.models.CodigoDeTelefone;

public interface CodigoDeTelefoneRepository extends JpaRepository<CodigoDeTelefone, UUID> {
}
