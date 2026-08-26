package com.clinplay.api.modules.councils.repositories;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.clinplay.api.modules.councils.models.Conselho;

public interface ConselhoRepository extends JpaRepository<Conselho, UUID> {

    List<Conselho> findAllByOrderByNomeAscUfAsc();

}
