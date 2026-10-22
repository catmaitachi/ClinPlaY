package com.clinplay.api.modules.admin.services;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.shared.errors.ApiException;

import lombok.RequiredArgsConstructor;

/**
 * As clínicas do sistema para o administrador (ADM-08): o cadastro, o responsável, a situação
 * e as contagens, e nada de dado de saúde nem nome de paciente (ADM-Q2). O contrato é o da
 * tela ({@code features/admin/types.ts}, {@code ClinicaAdmin}), o mesmo que a demo responde.
 *
 * <p>Contado na leitura (ADM-P2), numa consulta só, com uma subconsulta por contagem: a lista
 * é paginada, então são no máximo {@code porPagina} linhas de subconsultas indexadas por
 * {@code clinica_id}.
 *
 * <p>O que ainda não existe no servidor vai dito, e não inventado: {@code criadaEm} e
 * {@code desativadaEm} são nulos (a clínica não guarda a data de criação e ainda não pode ser
 * desativada), {@code assinatura} é nula (não há módulo de assinaturas) e
 * {@code gestaoDisponivel} é falso, para a tela não oferecer desativar e reativar.
 */
@Service
@RequiredArgsConstructor
public class ClinicasAdminService {

    private final JdbcTemplate jdbc;

    public enum Situacao { ATIVA, DESATIVADA }

    public record Responsavel(String nome, String email) {}

    public record Contagens(long profissionais, long pacientes, long acompanhamentosAtivos, long exercicios) {}

    public record ClinicaAdmin(UUID id, String nome, String tag, String especialidade, String cidade, String uf,
            String cnpj, boolean publica, String criadaEm, String desativadaEm, Responsavel responsavel,
            Contagens contagens, Object assinatura) {}

    public record Pagina(List<ClinicaAdmin> itens, long total, int pagina, int porPagina, boolean gestaoDisponivel) {}

    @Transactional(readOnly = true)
    public Pagina listar(String busca, Situacao situacao, int pagina, int porPagina) {
        if (pagina < 0 || porPagina < 1 || porPagina > 100 || busca.length() > 100) {
            throw ApiException.dadosInvalidos("Confira a busca e a paginação.");
        }
        // O responsável é o vínculo de dono ativo (um só, pelo lateral: a linha nunca se repete);
        // é por ele que a busca acha "quem cuida".
        String de = """
                from clinplay.clinicas c
                left join lateral (select x.nome, x.email from clinplay.clin_profissionais d
                    join clinplay.usuarios x on x.id = d.profissional_id
                    where d.clinica_id = c.id and d.perm_dono and d.ativo
                    order by d.desde, d.id limit 1) u on true
                """;
        String filtro = " where true";
        List<Object> parametros = new ArrayList<>();
        if (!busca.isBlank()) {
            String termo = "%" + busca.trim().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
            filtro += " and (c.nome ilike ? escape '\\' or c.tag ilike ? escape '\\' or c.cidade ilike ? escape '\\'"
                    + " or coalesce(c.cnpj, '') ilike ? escape '\\' or coalesce(u.nome, '') ilike ? escape '\\')";
            for (int i = 0; i < 5; i++) parametros.add(termo);
        }
        // Nenhuma clínica é desativada enquanto a desativação não existir no servidor.
        if (situacao == Situacao.DESATIVADA) filtro += " and false";

        long total = jdbc.queryForObject("select count(*) " + de + filtro, Long.class, parametros.toArray());
        parametros.add(porPagina);
        parametros.add((long) pagina * porPagina);
        List<ClinicaAdmin> itens = jdbc.query("""
                select c.id, c.nome, c.tag, c.especialidade, c.cidade, c.uf, c.cnpj, c.publica,
                  u.nome as responsavel_nome, u.email as responsavel_email,
                  (select count(*) from clinplay.clin_profissionais p where p.clinica_id = c.id and p.ativo) as profissionais,
                  (select count(*) from clinplay.clin_pacientes p where p.clinica_id = c.id and p.ativo) as pacientes,
                  (select count(*) from clinplay.acompanhamentos a
                     join clinplay.clin_profissionais p on p.id = a.clin_profissional_id
                     where p.clinica_id = c.id and a.situacao = 'ATIVO') as acompanhamentos_ativos,
                  (select count(*) from clinplay.exercicios e where e.clinica_id = c.id and e.situacao = 'PUBLICADO') as exercicios
                """ + de + filtro + " order by lower(c.nome), c.id limit ? offset ?", (rs, n) -> new ClinicaAdmin(
                        rs.getObject("id", UUID.class), rs.getString("nome"), rs.getString("tag"),
                        rs.getString("especialidade"), rs.getString("cidade"), rs.getString("uf"), rs.getString("cnpj"),
                        rs.getBoolean("publica"), null, null,
                        rs.getString("responsavel_nome") == null ? null
                                : new Responsavel(rs.getString("responsavel_nome"), rs.getString("responsavel_email")),
                        new Contagens(rs.getLong("profissionais"), rs.getLong("pacientes"),
                                rs.getLong("acompanhamentos_ativos"), rs.getLong("exercicios")),
                        null),
                parametros.toArray());
        return new Pagina(itens, total, pagina, porPagina, false);
    }
}
