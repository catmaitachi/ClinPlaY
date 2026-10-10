package com.clinplay.api.modules.profiles.repositories;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.clinplay.api.modules.profiles.models.Usuario;

public interface UsuarioRepository extends JpaRepository<Usuario, UUID> {

    @org.springframework.data.jpa.repository.Query(value =
            "select exists(select 1 from clinplay.usuarios where id = :id and deletado_em is not null)",
            nativeQuery = true)
    boolean foiExcluido(UUID id);

    /**
     * Contas desabilitadas há tempo suficiente para o coletor apagar.
     *
     * <p>O {@code @SQLRestriction} da entidade filtra as já apagadas sem que a consulta
     * peça, e é isso que torna o coletor idempotente de graça: rodar duas vezes, ou em
     * duas instâncias do backend ao mesmo tempo, não reencontra o que a primeira marcou.
     */
    List<Usuario> findByDesabilitadoEmLessThanEqual(LocalDate limite);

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
