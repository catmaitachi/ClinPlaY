package com.clinplay.api.modules.profiles.repositories;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.clinplay.api.modules.profiles.models.Usuario;

public interface UsuarioRepository extends JpaRepository<Usuario, UUID> {

    /**
     * Existe OUTRA linha com este e-mail?
     *
     * <p>A coluna é única, e a reconciliação com o claim do token precisa saber disso
     * ANTES de escrever: deixar a violação estourar no flush marcaria a transação como
     * rollback-only e transformaria um GET em 409, tirando a pessoa do aplicativo por
     * causa de uma linha órfã que nem é dela.
     */
    boolean existsByEmailIgnoreCaseAndIdNot(String email, UUID id);

}
