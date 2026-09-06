package com.clinplay.api.modules.profiles.repositories;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.clinplay.api.modules.profiles.models.Fisioterapeuta;

public interface FisioterapeutaRepository extends JpaRepository<Fisioterapeuta, UUID> {

    /** Colisão no cadastro, onde ainda não existe linha própria para excluir da busca. */
    boolean existsByRegistro(String registro);

    /**
     * Colisão na EDIÇÃO, e o {@code AndIdNot} é o ponto: sem excluir a própria linha,
     * reenviar o mesmo registro acusaria conflito consigo mesmo. Isso travaria justamente
     * o caso que precisa continuar funcionando na conta já verificada — trocar só a
     * especialidade, mandando registro e conselho inalterados.
     */
    boolean existsByRegistroAndIdNot(String registro, UUID id);

}
