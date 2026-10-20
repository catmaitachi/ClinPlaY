package com.clinplay.api.modules.admin;

import com.clinplay.api.apoio.BancoDeTesteIT;

import static org.assertj.core.api.Assertions.*;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import com.clinplay.api.modules.admin.services.*;
import com.clinplay.api.modules.admin.dtos.UsuarioAdminRequest;
import com.clinplay.api.modules.councils.models.Conselho;
import com.clinplay.api.modules.councils.repositories.ConselhoRepository;
import com.clinplay.api.modules.coupons.dtos.CupomRequest;
import com.clinplay.api.modules.coupons.models.Cupom;
import com.clinplay.api.modules.coupons.services.CupomAdminService;
import com.clinplay.api.modules.profiles.dtos.CriarPerfilRequest;
import com.clinplay.api.modules.profiles.models.Paciente;
import com.clinplay.api.modules.profiles.models.enums.*;
import com.clinplay.api.modules.profiles.repositories.UsuarioRepository;
import com.clinplay.api.modules.profiles.services.PerfilService;
import com.clinplay.api.modules.shared.errors.ApiException;
import jakarta.persistence.EntityManager;

/** Postgres real, rollback em cada teste; não envia e-mail nem modifica credenciais. */
@SpringBootTest @AutoConfigureMockMvc @Transactional
class AdministracaoIT extends BancoDeTesteIT {
    @Autowired UsuarioAdminService admin;
    @Autowired EstatisticasAdminService estatisticas;
    @Autowired CupomAdminService cupons;
    @Autowired UsuarioRepository usuarios;
    @Autowired PerfilService perfis;
    @Autowired ConselhoRepository conselhos;
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager em;
    @Autowired MockMvc mvc;
    @MockitoBean CredenciaisAdminService credenciais;

    private UUID credencialLivre() {
        List<UUID> livres = jdbc.query("select a.id from auth.users a where not exists (select 1 from clinplay.usuarios u where u.id=a.id) limit 1", (rs,n) -> rs.getObject(1, UUID.class));
        assertTrue(!livres.isEmpty(), "Requer uma credencial sem perfil para testar a FK sem escrever em auth.users");
        return livres.getFirst();
    }
    private UUID criarPaciente() {
        UUID id = credencialLivre();
        usuarios.saveAndFlush(Paciente.builder().id(id).email("teste-admin-" + id + "@exemplo.invalid")
                .nome("Pessoa de Teste Admin").telefone("11999999999").nascimento(LocalDate.of(1990,1,1)).status(StatusConta.ATIVO).build());
        return id;
    }
    private CriarPerfilRequest dados(Role papel) {
        return new CriarPerfilRequest(papel, "Pessoa de Teste Admin", "11999999999", LocalDate.of(1990,1,1), null, null, null, null);
    }

    @Test void pacienteNaoAlcancaNenhumaAreaAdministrativa() throws Exception {
        for (String rota : new String[]{"usuarios", "cupons", "estatisticas"}) {
            mvc.perform(get("/api/admin/" + rota).with(jwt().authorities(new SimpleGrantedAuthority("ROLE_PACIENTE"))))
                    .andExpect(status().isForbidden());
        }
        mvc.perform(get("/api/admin/usuarios")).andExpect(status().isUnauthorized());
    }

    @Test void buscaPaginacaoEEstatisticasUsamDadosReais() {
        UUID id = criarPaciente();
        var lista = admin.listar("Pessoa de Teste Admin", Role.PACIENTE, UsuarioAdminService.Situacao.ATIVO, 0, 1);
        assertThat(lista.itens()).hasSize(1);
        assertThat(lista.itens().getFirst().get("id")).isEqualTo(id);
        assertThat(admin.listar("%", null, null, 0, 20).itens()).noneMatch(u -> u.get("id").equals(id));
        var stats = estatisticas.consultar(null, null);
        assertThat(((Number)stats.totais().get("total")).longValue()).isEqualTo(usuarios.count());
        assertThat(stats.cadastros()).hasSize(12);
        assertThatThrownBy(() -> estatisticas.consultar(LocalDate.now(), LocalDate.now().minusDays(1))).isInstanceOf(ApiException.class);
    }

    @Test void bloqueioNaoPodeSerDesfeitoPeloDonoEExclusaoNaoPodeReprovisionar() {
        UUID id = criarPaciente();
        perfis.desabilitar(id, UUID.randomUUID());
        admin.alterarStatus(id, StatusConta.BLOQUEADO);
        assertThatThrownBy(() -> perfis.reativar(id)).isInstanceOf(ApiException.class);
        admin.alterarStatus(id, StatusConta.ATIVO);
        assertThat(admin.consultar(id).desabilitadoEm()).isNull();
        admin.excluir(id); em.flush(); em.clear();
        assertThat(usuarios.findById(id)).isEmpty();
        assertThatThrownBy(() -> perfis.criar(id, "teste@exemplo.invalid", dados(Role.PACIENTE)))
                .isInstanceOf(ApiException.class).hasMessage("Esta conta foi excluída.");
    }

    @Test void promocaoCriaFilhaJoinedETornaTodosOsCaminhosSomenteLeitura() throws Exception {
        UUID id = criarPaciente();
        perfis.desabilitar(id, UUID.randomUUID());
        admin.alterarStatus(id, StatusConta.BLOQUEADO);
        assertThat(admin.atualizar(id, dados(Role.ADMINISTRADOR)).papel()).isEqualTo(Role.ADMINISTRADOR);
        em.flush(); em.clear();
        assertThat(usuarios.findById(id).orElseThrow().getPapel()).isEqualTo(Role.ADMINISTRADOR);
        assertThat(admin.consultar(id).status()).isEqualTo(StatusConta.ATIVO);
        assertThat(admin.consultar(id).desabilitadoEm()).isNull();
        assertThat(jdbc.queryForObject("select count(*) from clinplay.pacientes where id=?", Long.class, id)).isZero();
        assertThat(jdbc.queryForObject("select count(*) from clinplay.administradores where id=?", Long.class, id)).isEqualTo(1);
        assertThatThrownBy(() -> admin.atualizar(id, dados(Role.PACIENTE))).isInstanceOf(ApiException.class);
        assertThatThrownBy(() -> admin.alterarStatus(id, StatusConta.BLOQUEADO)).isInstanceOf(ApiException.class);
        assertThatThrownBy(() -> admin.excluir(id)).isInstanceOf(ApiException.class);
        assertThatThrownBy(() -> admin.recuperarSenha(id)).isInstanceOf(ApiException.class);
        verifyNoInteractions(credenciais);
        mvc.perform(delete("/api/admin/usuarios/" + id).with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMINISTRADOR"))))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.codigo").value("ADMINISTRADOR_SOMENTE_LEITURA"));
    }

    @Test void conviteAdministrativoCriaContaAtivaSemPermitirGestaoPosterior() {
        UUID id = credencialLivre();
        when(credenciais.convidar(eq("novo-admin@exemplo.invalid"), anyMap())).thenReturn(id);
        var criado = admin.criar(new UsuarioAdminRequest("NOVO-ADMIN@exemplo.invalid", dados(Role.ADMINISTRADOR)));
        em.flush(); em.clear();
        assertThat(criado.id()).isEqualTo(id);
        assertThat(criado.status()).isEqualTo(StatusConta.ATIVO);
        assertThat(admin.consultar(id).papel()).isEqualTo(Role.ADMINISTRADOR);
        assertThatThrownBy(() -> admin.excluir(id)).isInstanceOf(ApiException.class);
        verify(credenciais).convidar(eq("novo-admin@exemplo.invalid"), argThat(m -> m.get("tipo") == Role.ADMINISTRADOR));
    }

    @Test void trocaDePapelMantemCadastroECriaERemoveCredencialProfissional() {
        UUID id = criarPaciente();
        Conselho conselho = conselhos.saveAndFlush(new Conselho(null, "CONSELHO TESTE", UUID.randomUUID().toString(), "SP"));
        var dados = new CriarPerfilRequest(Role.FISIOTERAPEUTA, "Nome corrigido", "21999999999", LocalDate.of(1991,2,3),
                null, "REG-" + id.toString().substring(0,8), "Neurologia", conselho.getId());
        var profissional = admin.atualizar(id, dados);
        em.flush(); em.clear();
        assertThat(profissional.nome()).isEqualTo("Nome corrigido");
        assertThat(profissional.dadosProfissionais().especialidade()).isEqualTo("Neurologia");
        assertThat(admin.consultar(id).papel()).isEqualTo(Role.FISIOTERAPEUTA);
        assertThat(admin.atualizar(id, dados(Role.PACIENTE)).papel()).isEqualTo(Role.PACIENTE);
        em.flush(); em.clear();
        assertThat(jdbc.queryForObject("select count(*) from clinplay.fisioterapeutas where id=?", Long.class, id)).isZero();
        assertThat(admin.consultar(id).dadosProfissionais()).isNull();
    }

    @Test void cuponsPersistemRegrasESaoNegadosAoNavegador() {
        String codigo = "TESTE_" + UUID.randomUUID().toString().substring(0,8).toUpperCase(java.util.Locale.ROOT);
        var request = new CupomRequest(codigo.toLowerCase(), "Cupom de teste", Cupom.Tipo.PERCENTUAL,
                new BigDecimal("12.50"), null, null, 100, 2, true, List.of("Plano teste"));
        var criado = cupons.criar(request);
        assertThat(criado.codigo()).isEqualTo(codigo);
        em.clear();
        assertThat(cupons.listar(codigo,0,20).getContent()).singleElement().satisfies(c -> {
            assertThat(c.planos()).containsExactly("Plano teste");
            assertThat(c.desconto()).isEqualByComparingTo("12.50"); assertThat(c.situacao()).isEqualTo("ATIVO");
        });
        cupons.atualizar(criado.id(), new CupomRequest(codigo, "Desativado", Cupom.Tipo.VALOR_FIXO,
                new BigDecimal("5.25"), null, null, null, null, false, List.of()));
        em.flush(); em.clear();
        assertThat(cupons.listar(codigo,0,20).getContent().getFirst().situacao()).isEqualTo("DESATIVADO");
        for (String tabela : new String[]{"cupons", "cupom_planos"}) {
            var protecao = jdbc.queryForMap("select relrowsecurity, relforcerowsecurity from pg_class where oid=?::regclass", "clinplay." + tabela);
            assertThat(protecao.values()).containsOnly(true);
            assertThat(jdbc.queryForObject("select has_table_privilege('authenticated', ?, 'SELECT')", Boolean.class, "clinplay." + tabela)).isFalse();
        }
        cupons.excluir(criado.id()); em.flush();
        assertThat(cupons.listar(codigo,0,20).getContent()).isEmpty();
    }
}
