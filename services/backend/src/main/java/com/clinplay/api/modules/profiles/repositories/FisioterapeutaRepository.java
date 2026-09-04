package com.clinplay.api.modules.profiles.repositories;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.clinplay.api.modules.profiles.models.Fisioterapeuta;

public interface FisioterapeutaRepository extends JpaRepository<Fisioterapeuta, UUID> {

    boolean existsByRegistro(String registro);

    /**
     * O mesmo teste de unicidade da criação, mas ignorando o próprio dono.
     *
     * <p>Sem o {@code IdNot}, salvar o perfil sem mexer no registro acusaria conflito com
     * a própria linha, e o profissional ficaria impedido de corrigir a especialidade.
     */
    boolean existsByRegistroAndIdNot(String registro, UUID id);

}
