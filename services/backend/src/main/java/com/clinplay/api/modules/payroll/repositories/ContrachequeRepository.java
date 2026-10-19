package com.clinplay.api.modules.payroll.repositories;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import com.clinplay.api.modules.payroll.models.Contracheque;

import jakarta.persistence.LockModeType;

public interface ContrachequeRepository extends JpaRepository<Contracheque, UUID> {

    /**
     * Os contracheques de uma folha, com o funcionário já carregado e em ordem de nome.
     *
     * <p>Os três {@code join fetch} trocam uma consulta por contracheque (contrato), mais uma
     * por contrato (vínculo), mais uma por vínculo (pessoa) por uma consulta só.
     */
    @Query("""
            select c from Contracheque c
              join fetch c.contrato ct join fetch ct.clinProfissional v join fetch v.profissional p
            where c.folha.id = :folhaId
            order by lower(p.nome)
            """)
    List<Contracheque> daFolha(UUID folhaId);

    /**
     * O contracheque que vai receber uma escrita, TRAVADO até o fim da transação.
     *
     * <p>A trava existe pelos totais: eles são somados a partir das linhas e regravados a
     * cada lançamento. Sem ela, duas pessoas lançando ao mesmo tempo leriam as mesmas linhas,
     * cada uma somaria só o próprio lançamento, e quem gravasse por último apagaria o total
     * da outra, sem erro nenhum aparecer.
     *
     * <p>O {@code clinicaId} na condição é a segunda metade da autorização: o serviço já
     * conferiu que a pessoa administra a folha DAQUELA clínica, e esta consulta garante que o
     * contracheque é dela.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select c from Contracheque c
            where c.id = :id and c.folha.clinica.id = :clinicaId
            """)
    Optional<Contracheque> paraEscrita(UUID id, UUID clinicaId);

    /** Os contracheques de folhas ABERTAS de um contrato, travados: o salário dele vai mudar. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select c from Contracheque c
            where c.contrato.id = :contratoId and c.folha.fechada = false
            """)
    List<Contracheque> abertosDoContratoParaEscrita(UUID contratoId);

    boolean existsByContratoId(UUID contratoId);

    /**
     * Os contracheques de uma folha que vai fechar (RF28), travados: o mesmo cadeado que um
     * lançamento pega antes de escrever. Quem lança espera o fechamento terminar e então lê a
     * folha fechada; quem fecha espera o lançamento terminar e o soma junto.
     *
     * <p>Sem {@code join fetch}: no Postgres a trava se estenderia às linhas juntadas (o
     * contrato, o vínculo, a pessoa), e não há motivo para travar o perfil de ninguém.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select c from Contracheque c
            where c.folha.id = :folhaId
            """)
    List<Contracheque> daFolhaParaEscrita(UUID folhaId);

    /**
     * Um contracheque com tudo o que o comprovante em PDF mostra (RF29): a folha e a clínica,
     * o contrato e a pessoa. Pelo par, como toda leitura da folha.
     */
    @Query("""
            select c from Contracheque c
              join fetch c.folha f join fetch f.clinica
              join fetch c.contrato ct join fetch ct.clinProfissional v join fetch v.profissional
            where c.id = :id and f.clinica.id = :clinicaId
            """)
    Optional<Contracheque> paraDocumento(UUID id, UUID clinicaId);

    /** Os contracheques de folhas FECHADAS de um contrato: o que já foi pago a essa pessoa. */
    @Query("""
            select c from Contracheque c join fetch c.folha f
            where c.contrato.id = :contratoId and f.fechada = true
            """)
    List<Contracheque> fechadosDoContrato(UUID contratoId);

}
