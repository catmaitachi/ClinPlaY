package com.clinplay.api.modules.payroll.repositories;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.clinplay.api.modules.payroll.models.LancamentoFolha;
import com.clinplay.api.modules.payroll.models.enums.NaturezaLancamento;

public interface LancamentoFolhaRepository extends JpaRepository<LancamentoFolha, UUID> {

    /** Todas as linhas do contracheque, dos dois lados: é a base da soma dos totais. */
    List<LancamentoFolha> findByContrachequeId(UUID contrachequeId);

    /**
     * Todos os lançamentos da folha numa consulta só. Quem distribui por contracheque é o
     * serviço: uma consulta por funcionário seria o N+1 que o {@code join fetch} dos
     * contracheques evita.
     */
    List<LancamentoFolha> findByContrachequeFolhaId(UUID folhaId);

    /** Os lançamentos de vários contracheques numa consulta só: os meses fechados de um contrato (RF27). */
    List<LancamentoFolha> findByContrachequeIdIn(Collection<UUID> contrachequeIds);

    /**
     * Pelo trio: o id, o contracheque e a natureza. O contracheque impede alcançar o
     * lançamento de outro funcionário trocando o UUID; a natureza impede que o endpoint de
     * descontos edite um provento.
     */
    Optional<LancamentoFolha> findByIdAndContrachequeIdAndNatureza(
            UUID id, UUID contrachequeId, NaturezaLancamento natureza);

}
