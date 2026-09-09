package com.clinplay.api.modules.profiles.repositories;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.clinplay.api.modules.profiles.dtos.ContagemPorConselho;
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

    /**
     * Contagem por conselho, numa consulta só.
     *
     * <p>A alternativa era um {@code countByConselhoId} por conselho, e ela funciona: com
     * uma dezena de conselhos são dez consultas triviais. Mas a lista de conselhos cresce
     * com o país, não com a tela, e essa é a diferença entre uma consulta e trinta.
     *
     * <p>Conselho SEM nenhum fisioterapeuta não aparece no resultado: o {@code group by}
     * só enxerga quem tem linha aqui. Quem cruza esta contagem com a lista completa de
     * conselhos é o serviço do admin, e é lá que o zero é inventado.
     */
    @Query("""
            select new com.clinplay.api.modules.profiles.dtos.ContagemPorConselho(
                f.conselho.id, count(f))
            from Fisioterapeuta f
            group by f.conselho.id
            """)
    List<ContagemPorConselho> contarPorConselho();

    /** Contagem de UM conselho, para as respostas de escrita e para a guarda da exclusão. */
    long countByConselhoId(UUID conselhoId);

}
