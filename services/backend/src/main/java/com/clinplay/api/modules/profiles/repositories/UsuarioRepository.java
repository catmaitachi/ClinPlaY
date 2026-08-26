package com.clinplay.api.modules.profiles.repositories;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.clinplay.api.modules.profiles.models.Usuario;

public interface UsuarioRepository extends JpaRepository<Usuario, UUID> {

}
