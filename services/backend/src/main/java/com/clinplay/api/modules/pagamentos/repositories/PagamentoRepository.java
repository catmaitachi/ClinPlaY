package com.clinplay.api.modules.pagamentos.repositories;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.clinplay.api.modules.pagamentos.models.Pagamento;

/**
 * Toda TRANSIÇÃO de um pagamento trava a linha antes de ler o status (o
 * {@code PagamentoService} faz isso por {@code find} + {@code refresh} com lock, que relê o
 * estado). O aviso do gateway, o expirador, o "recebido por fora" e o reembolso podem chegar
 * ao mesmo tempo, e cada um precisa ler o status que o anterior deixou. Sem o lock, um aviso
 * de "pago" e a expiração poderiam, os dois, ler PENDENTE.
 */
public interface PagamentoRepository extends JpaRepository<Pagamento, UUID> {

    /** O pagamento de um acompanhamento. Na prática há um só: o acompanhamento cancelado não volta, e outra proposta é outro acompanhamento. */
    Optional<Pagamento> findFirstByAcompanhamentoIdOrderByCriadoEmDesc(UUID acompanhamentoId);

    /**
     * Só o ID, para quem vai TRAVAR o pagamento em seguida. Carregar a entidade antes do lock
     * a deixaria na sessão com o estado lido antes da espera, e o lock não a recarrega.
     */
    @Query("select p.id from Pagamento p where p.acompanhamento.id = :acompanhamentoId order by p.criadoEm desc")
    List<UUID> idsDoAcompanhamento(UUID acompanhamentoId);

    @Query("""
            select count(p) > 0 from Pagamento p
            where p.acompanhamento.id = :acompanhamentoId
              and (p.status in ('PENDENTE', 'PAGO', 'REEMBOLSADO') or p.idExterno is not null)
            """)
    boolean impedeExclusao(UUID acompanhamentoId);

    /** Ids, e não entidades: cada um é expirado na própria transação, com o próprio lock. */
    @Query("select p.id from Pagamento p where p.status = 'PENDENTE' and p.expiraEm <= :agora")
    List<UUID> pendentesVencidos(Instant agora);

    @Query("select count(p) > 0 from Pagamento p where p.conta.id = :contaId and p.status = 'PENDENTE'")
    boolean temPendenteNaConta(UUID contaId);

    @Query(value = """
            select p from Pagamento p
              join fetch p.acompanhamento t
              join fetch t.clinPaciente cpa join fetch cpa.paciente
              join fetch t.clinProfissional cpf join fetch cpf.profissional
            where p.clinica.id = :clinicaId
            """, countQuery = "select count(p) from Pagamento p where p.clinica.id = :clinicaId")
    Page<Pagamento> daClinica(UUID clinicaId, Pageable pagina);

    /** Os pagamentos de uma pessoa, em todas as clínicas: "meus pagamentos". */
    @Query("""
            select p from Pagamento p
              join fetch p.acompanhamento t join fetch t.clinPaciente cpa
              join fetch p.clinica
            where cpa.paciente.id = :usuarioId
            order by p.criadoEm desc
            """)
    List<Pagamento> doPaciente(UUID usuarioId);

}
