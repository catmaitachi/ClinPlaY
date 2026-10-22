package com.clinplay.api.modules.admin.services;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.clinplay.api.modules.shared.errors.ApiException;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class EstatisticasAdminService {
    private final JdbcTemplate jdbc;
    public record Estatisticas(Map<String, Object> totais, List<Map<String, Object>> porPapel,
            List<Map<String, Object>> cadastros, LocalDate inicio, LocalDate fim,
            Clinicas clinicas, long acompanhamentosAtivos) {}

    /**
     * As clínicas do sistema (ADM-Q4). {@code desativadas} é zero de verdade, e não dado
     * ausente: a desativação ainda não existe, então nenhuma clínica está desativada.
     * Profissionais e pacientes são os vínculos ativos, somados de todas as clínicas.
     */
    public record Clinicas(long total, long ativas, long desativadas, long profissionais, long pacientes) {}

    @Transactional(readOnly = true)
    public Estatisticas consultar(LocalDate inicio, LocalDate fim) {
        LocalDate hoje = LocalDate.now(java.time.ZoneId.of("America/Sao_Paulo"));
        if (fim == null) fim = hoje;
        if (inicio == null) inicio = fim.minusMonths(11).withDayOfMonth(1);
        if (inicio.isAfter(fim) || java.time.temporal.ChronoUnit.DAYS.between(inicio, fim) > 1096) {
            throw ApiException.dadosInvalidos("Escolha um período de até três anos, com início anterior ao fim.");
        }
        Map<String, Object> totais = jdbc.queryForMap("""
                select count(*) as total,
                  count(*) filter (where status = 1 and desabilitado_em is null) as ativos,
                  count(*) filter (where status = 2) as bloqueados,
                  count(*) filter (where status = 0 and desabilitado_em is null) as inativos,
                  count(*) filter (where desabilitado_em is not null and status <> 2) as desabilitados
                from clinplay.usuarios where deletado_em is null
                """);
        List<Map<String, Object>> papeis = jdbc.queryForList("""
                select role as papel, count(*) as total from clinplay.usuarios
                where deletado_em is null group by role order by role
                """);
        // A data vem da credencial original; não inventa uma data para perfis antigos.
        List<Map<String, Object>> cadastros = jdbc.queryForList("""
                with meses as (select generate_series(date_trunc('month', ?::date),
                    date_trunc('month', ?::date), interval '1 month') as mes),
                dados as (select date_trunc('month', a.created_at at time zone 'America/Sao_Paulo') as mes,
                    count(*) as total from clinplay.usuarios u join auth.users a on a.id = u.id
                    where u.deletado_em is null and (a.created_at at time zone 'America/Sao_Paulo')::date between ?::date and ?::date
                    group by 1)
                select to_char(m.mes, 'YYYY-MM') as mes, coalesce(d.total, 0) as total
                from meses m left join dados d using(mes) order by m.mes
                """, inicio.toString(), fim.toString(), inicio.toString(), fim.toString());
        Clinicas clinicas = jdbc.queryForObject("""
                select (select count(*) from clinplay.clinicas) as total,
                  (select count(*) from clinplay.clin_profissionais where ativo) as profissionais,
                  (select count(*) from clinplay.clin_pacientes where ativo) as pacientes
                """, (rs, n) -> new Clinicas(rs.getLong("total"), rs.getLong("total"), 0,
                        rs.getLong("profissionais"), rs.getLong("pacientes")));
        // Ativo é a situação ATIVO, a mesma de Acompanhamento.isAtivo(): proposto e finalizado não contam.
        long acompanhamentosAtivos = jdbc.queryForObject(
                "select count(*) from clinplay.acompanhamentos where situacao = 'ATIVO'", Long.class);
        return new Estatisticas(totais, papeis, cadastros, inicio, fim, clinicas, acompanhamentosAtivos);
    }
}
