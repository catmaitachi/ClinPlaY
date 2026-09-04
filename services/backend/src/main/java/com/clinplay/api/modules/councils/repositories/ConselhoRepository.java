package com.clinplay.api.modules.councils.repositories;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.clinplay.api.modules.councils.models.Conselho;

public interface ConselhoRepository extends JpaRepository<Conselho, UUID> {

    List<Conselho> findAllByOrderByNomeAscUfAsc();

    /* Nome + número é a identidade do conselho, e é a chave única da tabela. Sem
       `IgnoreCase`, "crefito" e "CREFITO" passariam pela checagem e só colidiriam no
       flush, com a mensagem genérica de integridade. */
    boolean existsByNomeIgnoreCaseAndNumeroIgnoreCase(String nome, String numero);

    /* A mesma, ignorando a própria linha: sem isso, salvar um conselho sem mexer no nome
       acusaria conflito consigo mesmo. */
    boolean existsByNomeIgnoreCaseAndNumeroIgnoreCaseAndIdNot(String nome, String numero, UUID id);

}
