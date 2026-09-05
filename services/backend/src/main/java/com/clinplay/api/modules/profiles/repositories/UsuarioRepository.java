package com.clinplay.api.modules.profiles.repositories;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.clinplay.api.modules.profiles.models.Usuario;

public interface UsuarioRepository extends JpaRepository<Usuario, UUID> {

    /**
     * Contas desabilitadas há tempo suficiente para o coletor apagar.
     *
     * <p>O {@code @SQLRestriction} da entidade filtra as já apagadas sem que a consulta
     * peça, e é isso que torna o coletor idempotente de graça: rodar duas vezes, ou em
     * duas instâncias do backend ao mesmo tempo, não reencontra o que a primeira marcou.
     */
    List<Usuario> findByDesabilitadoEmLessThanEqual(LocalDate limite);

}
