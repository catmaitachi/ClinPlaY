package com.clinplay.api.modules.admin.services;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.clinplay.api.modules.admin.dtos.UsuarioAdminRequest;
import com.clinplay.api.modules.profiles.dtos.AtualizarPerfilRequest;
import com.clinplay.api.modules.profiles.dtos.CriarPerfilRequest;
import com.clinplay.api.modules.profiles.dtos.PerfilResponse;
import com.clinplay.api.modules.profiles.models.Usuario;
import com.clinplay.api.modules.profiles.models.enums.Role;
import com.clinplay.api.modules.profiles.models.enums.StatusConta;
import com.clinplay.api.modules.profiles.repositories.UsuarioRepository;
import com.clinplay.api.modules.profiles.services.PerfilService;
import com.clinplay.api.modules.shared.errors.ApiException;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class UsuarioAdminService {
    private final UsuarioRepository usuarios;
    private final PerfilService perfis;
    private final CredenciaisAdminService credenciais;
    private final JdbcTemplate jdbc;
    private final EntityManager entidades;

    public enum Situacao { ATIVO, INATIVO, BLOQUEADO, DESABILITADO }
    public record Pagina(List<Map<String, Object>> itens, long total, int pagina, int porPagina,
            boolean credenciaisConfiguradas) {}

    @Transactional(readOnly = true)
    public Pagina listar(String busca, Role papel, Situacao situacao, int pagina, int porPagina) {
        if (pagina < 0 || porPagina < 1 || porPagina > 100 || busca.length() > 100) {
            throw ApiException.dadosInvalidos("Confira a busca e a paginação.");
        }
        String filtro = " where u.deletado_em is null";
        List<Object> parametros = new ArrayList<>();
        if (!busca.isBlank()) {
            filtro += " and (u.nome ilike ? escape '\\' or u.email ilike ? escape '\\')";
            String termo = "%" + busca.trim().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
            parametros.add(termo); parametros.add(termo);
        }
        if (papel != null) { filtro += " and u.role = ?"; parametros.add(papel.name()); }
        if (situacao == Situacao.DESABILITADO) {
            filtro += " and u.desabilitado_em is not null and u.status <> 2";
        } else if (situacao != null) {
            filtro += " and u.status = ?";
            parametros.add(StatusConta.valueOf(situacao.name()).getCodigo());
            if (situacao != Situacao.BLOQUEADO) filtro += " and u.desabilitado_em is null";
        }
        long total = jdbc.queryForObject("select count(*) from clinplay.usuarios u" + filtro, Long.class, parametros.toArray());
        parametros.add(porPagina); parametros.add((long) pagina * porPagina);
        List<Map<String, Object>> itens = jdbc.query("""
                select u.id, u.nome, u.email, u.role, u.status, u.desabilitado_em, a.created_at
                from clinplay.usuarios u left join auth.users a on a.id = u.id
                """ + filtro + " order by lower(u.nome), u.id limit ? offset ?", (rs, n) -> {
                    Map<String, Object> item = new HashMap<>();
                    item.put("id", rs.getObject("id")); item.put("nome", rs.getString("nome"));
                    item.put("email", rs.getString("email")); item.put("papel", rs.getString("role"));
                    item.put("status", StatusConta.porCodigo(rs.getByte("status")));
                    item.put("desabilitadoEm", rs.getObject("desabilitado_em", LocalDate.class));
                    var criado = rs.getTimestamp("created_at");
                    item.put("criadoEm", criado == null ? null : criado.toInstant());
                    return item;
                }, parametros.toArray());
        return new Pagina(itens, total, pagina, porPagina, credenciais.configuradas());
    }

    @Transactional(readOnly = true)
    public PerfilResponse consultar(UUID id) {
        return PerfilResponse.de(usuarios.findById(id).orElseThrow(ApiException::perfilNaoEncontrado));
    }

    @Transactional
    public PerfilResponse criar(UsuarioAdminRequest requisicao) {
        String email = requisicao.email().trim().toLowerCase(java.util.Locale.ROOT);
        if (jdbc.queryForObject("select exists(select 1 from clinplay.usuarios where lower(email) = ?)", Boolean.class, email)) {
            throw ApiException.emailEmUso();
        }
        CriarPerfilRequest p = requisicao.perfil();
        perfis.validarCriacao(p);
        Map<String, Object> dados = new HashMap<>();
        dados.put("tipo", p.tipo()); dados.put("nome", p.nome()); dados.put("telefone", p.telefone());
        dados.put("nascimento", p.nascimento().toString());
        if (p.registro() != null) dados.put("registro", p.registro());
        if (p.especialidade() != null) dados.put("especialidade", p.especialidade());
        if (p.conselhoId() != null) dados.put("conselhoId", p.conselhoId().toString());
        UUID id = credenciais.convidar(email, dados);
        // Metadata permite retomar o provisionamento se a gravação falhar após o convite.
        perfis.criar(id, email, p);
        Usuario usuario = usuarios.findById(id).orElseThrow(ApiException::perfilNaoEncontrado);
        usuario.setStatus(StatusConta.ATIVO);
        return PerfilResponse.de(usuario);
    }

    @Transactional
    public PerfilResponse atualizar(UUID id, CriarPerfilRequest p) {
        Usuario usuario = gerenciavel(id);
        if (p.tipo() == Role.FISIOTERAPEUTA && (p.registro() == null || p.registro().isBlank()
                || p.especialidade() == null || p.especialidade().isBlank() || p.conselhoId() == null)) {
            throw ApiException.dadosInvalidos("Informe o registro, a especialidade e o conselho profissional.");
        }
        if (p.tipo() == usuario.getPapel()) {
            return perfis.atualizar(id, usuario.getEmail(), new AtualizarPerfilRequest(p.nome(), p.telefone(),
                    p.nascimento(), usuario.getAvatar(), p.tipo() == Role.FISIOTERAPEUTA
                            ? new AtualizarPerfilRequest.DadosProfissionaisRequest(p.registro(), p.especialidade(), p.conselhoId()) : null));
        }
        perfis.validarCriacao(p);
        usuario.setNome(p.nome()); usuario.setTelefone(p.telefone()); usuario.setNascimento(p.nascimento());
        if (p.tipo() == Role.ADMINISTRADOR) {
            // A promoção concede acesso antes de tornar a conta somente para consulta.
            usuario.setStatus(StatusConta.ATIVO);
            usuario.setDesabilitadoEm(null);
        }
        entidades.flush();
        // JOINED: trocar apenas o discriminador deixaria o usuário sem sua tabela filha.
        String tabela = usuario.getPapel() == Role.PACIENTE ? "pacientes" : "fisioterapeutas";
        jdbc.update("delete from clinplay." + tabela + " where id = ?", id);
        switch (p.tipo()) {
            case PACIENTE -> jdbc.update("insert into clinplay.pacientes(id) values (?)", id);
            case ADMINISTRADOR -> jdbc.update("insert into clinplay.administradores(id) values (?)", id);
            case FISIOTERAPEUTA -> jdbc.update("insert into clinplay.fisioterapeutas(id, registro, especialidade, conselho_id) values (?, ?, ?, ?)",
                    id, p.registro(), p.especialidade(), p.conselhoId());
        }
        jdbc.update("update clinplay.usuarios set role = ? where id = ?", p.tipo().name(), id);
        entidades.clear();
        return consultar(id);
    }

    @Transactional
    public PerfilResponse alterarStatus(UUID id, StatusConta status) {
        Usuario usuario = gerenciavel(id);
        usuario.setStatus(status);
        if (status == StatusConta.ATIVO) usuario.setDesabilitadoEm(null);
        return PerfilResponse.de(usuario);
    }

    @Transactional
    public void excluir(UUID id) {
        Usuario usuario = gerenciavel(id);
        usuario.setStatus(StatusConta.BLOQUEADO);
        usuario.setDeletadoEm(LocalDate.now());
    }

    @Transactional
    public void recuperarSenha(UUID id) { credenciais.recuperar(gerenciavel(id).getEmail()); }

    private Usuario gerenciavel(UUID id) {
        List<String> papeis = jdbc.query("select role from clinplay.usuarios where id = ? and deletado_em is null for update",
                (rs, n) -> rs.getString(1), id);
        if (papeis.isEmpty()) throw ApiException.perfilNaoEncontrado();
        if (papeis.getFirst().equals(Role.ADMINISTRADOR.name())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ADMINISTRADOR_SOMENTE_LEITURA",
                    "Contas de administrador podem ser apenas consultadas.");
        }
        return usuarios.findById(id).orElseThrow(ApiException::perfilNaoEncontrado);
    }
}
