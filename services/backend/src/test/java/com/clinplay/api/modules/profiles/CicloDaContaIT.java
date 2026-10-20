package com.clinplay.api.modules.profiles;

import com.clinplay.api.apoio.BancoDeTesteIT;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.profiles.models.Paciente;
import com.clinplay.api.modules.profiles.models.Usuario;
import com.clinplay.api.modules.profiles.models.enums.StatusConta;
import com.clinplay.api.modules.profiles.models.enums.TamanhoFonte;
import com.clinplay.api.modules.profiles.repositories.UsuarioRepository;

import jakarta.persistence.EntityManager;

/**
 * O ciclo de duas etapas contra o Postgres de verdade, que é onde a premissa do desenho
 * pode ser confirmada: o {@code @SQLRestriction} só existe no SQL gerado, e teste de
 * unidade com repositório dublê nunca o exercita.
 *
 * <p><b>Não deixa rastro.</b> Tudo roda dentro de {@code @Transactional}, que o Spring
 * faz voltar atrás no fim de cada teste. A linha usa o id de uma credencial que existe em
 * {@code auth.users} e ainda não tem perfil — a FK {@code fk_usuarios_auth_users} recusa
 * qualquer UUID inventado, e criar credencial exige a {@code service_role} key.
 */
@SpringBootTest
@Transactional
class CicloDaContaIT extends BancoDeTesteIT {

    @Autowired
    private UsuarioRepository usuarios;

    @Autowired
    private EntityManager em;

    /** Uma credencial sem perfil, para o teste ter onde se apoiar sem tocar em conta real. */
    @SuppressWarnings("unchecked")
    private UUID credencialSemPerfil() {
        List<UUID> livres = em.createNativeQuery("""
                select a.id from auth.users a
                where not exists (select 1 from clinplay.usuarios u where u.id = a.id)
                limit 1
                """).getResultList();

        assertTrue(!livres.isEmpty(),
                "Precisa de uma credencial em auth.users sem perfil no clinplay");
        return livres.getFirst();
    }

    private Usuario criarConta(UUID id) {
        Usuario usuario = Paciente.builder()
                .id(id)
                .email("teste-ciclo-" + id + "@exemplo.invalido")
                .nome("Conta de Teste")
                .telefone("(31) 90000-0000")
                .nascimento(LocalDate.of(1990, 1, 1))
                .status(StatusConta.ATIVO)
                .build();

        /* O retorno do `save` é o que importa, e não a instância montada aqui: o PK
           destas entidades é ATRIBUÍDO (é o `sub` do JWT), então o Spring Data não a
           considera nova e chama `merge`, que devolve uma CÓPIA gerenciada e deixa a
           original destacada. Mutar a original não chega ao banco, e o teste falha
           dizendo que o valor não persistiu quando na verdade nunca foi escrito. */
        Usuario gerenciado = usuarios.save(usuario);
        em.flush();
        return gerenciado;
    }

    @Test
    @DisplayName("desabilitada, a conta CONTINUA encontrável: é o que faz a reativação existir")
    void desabilitadaContinuaLegivel() {
        UUID id = credencialSemPerfil();
        Usuario conta = criarConta(id);

        conta.setDesabilitadoEm(LocalDate.now());
        conta.setStatus(StatusConta.INATIVO);
        em.flush();
        em.clear();

        assertThat(usuarios.findById(id))
                .as("o findById que a tela de reativar e o UsuarioJwtConverter usam")
                .isPresent()
                .get()
                .satisfies(lida -> {
                    assertThat(lida.isDesabilitada()).isTrue();
                    assertThat(lida.getExclusaoPrevistaEm())
                            .isEqualTo(LocalDate.now().plus(Usuario.RETENCAO_APOS_DESABILITAR));
                });
    }

    @Test
    @DisplayName("apagada pelo coletor, a conta SOME de findById: a armadilha é real")
    void apagadaDesapareceDoJpa() {
        UUID id = credencialSemPerfil();
        Usuario conta = criarConta(id);

        conta.setDeletadoEm(LocalDate.now());
        em.flush();
        em.clear();

        /* Esta é a prova de que desabilitar NÃO podia escrever em deletadoEm: fosse
           assim, GET /api/me responderia 404, o converter cairia em ROLE_SEM_PERFIL e o
           ProtectedRoute mandaria a pessoa recriar um cadastro que ainda está na tabela. */
        assertThat(usuarios.findById(id)).isEmpty();

        Object aindaExiste = em.createNativeQuery(
                "select count(*) from clinplay.usuarios where id = :id")
                .setParameter("id", id)
                .getSingleResult();
        assertThat(((Number) aindaExiste).intValue())
                .as("a linha continua fisicamente lá, só invisível ao JPA")
                .isEqualTo(1);
    }

    @Test
    @DisplayName("a consulta do coletor acha o que venceu e ignora o que não venceu")
    void consultaDoColetor() {
        UUID id = credencialSemPerfil();
        Usuario conta = criarConta(id);

        conta.setDesabilitadoEm(LocalDate.now().minusDays(1));
        conta.setStatus(StatusConta.INATIVO);
        em.flush();

        LocalDate limite = LocalDate.now().minus(Usuario.RETENCAO_APOS_DESABILITAR);
        assertThat(usuarios.findByDesabilitadoEmLessThanEqual(limite))
                .as("desabilitada ontem, não pode estar vencida")
                .noneMatch(u -> u.getId().equals(id));

        conta.setDesabilitadoEm(limite.minusDays(1));
        em.flush();

        assertThat(usuarios.findByDesabilitadoEmLessThanEqual(limite))
                .as("desabilitada antes do limite, tem de aparecer")
                .anyMatch(u -> u.getId().equals(id));
    }

    @Test
    @DisplayName("as preferências fazem a volta pelo banco sem perder valor")
    void preferenciasPersistem() {
        UUID id = credencialSemPerfil();
        Usuario conta = criarConta(id);

        conta.getPreferencias().setTamanhoFonte(TamanhoFonte.MAIOR);
        conta.getPreferencias().setReduzirMovimento(true);
        em.flush();
        em.clear();

        Usuario lida = usuarios.findById(id).orElseThrow();
        assertThat(lida.getPreferencias().getTamanhoFonte()).isEqualTo(TamanhoFonte.MAIOR);
        assertThat(lida.getPreferencias().isReduzirMovimento()).isTrue();
        assertThat(lida.getPreferencias().isAltoContraste()).isFalse();
    }

    @Test
    @DisplayName("conta nova grava as preferências padrão, não nulos")
    void padraoGravaSemNulo() {
        UUID id = credencialSemPerfil();
        criarConta(id);
        em.clear();

        /* Lê pelas COLUNAS, e não pela entidade: é o que pega o dia em que o
           @Builder.Default sumir e o embutido chegar nulo ao insert. */
        Object[] colunas = (Object[]) em.createNativeQuery("""
                select pref_tamanho_fonte, pref_reduzir_movimento,
                       pref_alto_contraste, pref_reduzir_transparencia
                from clinplay.usuarios where id = :id
                """).setParameter("id", id).getSingleResult();

        assertThat(colunas[0]).isEqualTo("PADRAO");
        assertThat(colunas[1]).isEqualTo(false);
        assertThat(colunas[2]).isEqualTo(false);
        assertThat(colunas[3]).isEqualTo(false);
    }

}
