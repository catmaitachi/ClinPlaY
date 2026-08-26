package com.clinplay.api.modules.profiles.repositories;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.clinplay.api.modules.profiles.models.Fisioterapeuta;

public interface FisioterapeutaRepository extends JpaRepository<Fisioterapeuta, UUID> {

    boolean existsByRegistro(String registro);

}
