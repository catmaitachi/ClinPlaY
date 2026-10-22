package com.clinplay.api.modules.clinicas.services;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

import org.hibernate.Hibernate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDtos.AdesaoRecente;
import com.clinplay.api.modules.acompanhamentos.models.Acompanhamento;
import com.clinplay.api.modules.acompanhamentos.models.SituacaoDoAcompanhamento;
import com.clinplay.api.modules.acompanhamentos.repositories.AcompanhamentoRepository;
import com.clinplay.api.modules.acompanhamentos.services.LeituraDeAcompanhamentos;
import com.clinplay.api.modules.acompanhamentos.services.LeituraDeAcompanhamentos.Contexto;
import com.clinplay.api.modules.clinicas.dtos.EstatisticasDaClinica;
import com.clinplay.api.modules.clinicas.dtos.EstatisticasDaClinica.PorMes;
import com.clinplay.api.modules.clinicas.dtos.EstatisticasDaClinica.PorProfissional;
import com.clinplay.api.modules.clinicas.models.ClinPaciente;
import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.Permissoes;
import com.clinplay.api.modules.clinicas.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinicas.models.Solicitacao;
import com.clinplay.api.modules.clinicas.repositories.ClinPacienteRepository;
import com.clinplay.api.modules.clinicas.repositories.ClinProfissionalRepository;
import com.clinplay.api.modules.clinicas.repositories.SolicitacaoRepository;
import com.clinplay.api.modules.exercicios.services.BibliotecaService;
import com.clinplay.api.modules.profiles.models.Usuario;

import lombok.RequiredArgsConstructor;

/**
 * As estatísticas da clínica (RF22) para quem cuida dela: a permissão de clínica, a mesma da
 * página de dados. As duas contagens de pedidos pendentes seguem a permissão da lista que
 * contam: quem não aprova pacientes não fica sabendo quantos esperam, nem por um número.
 */
@Service
@RequiredArgsConstructor
public class EstatisticasService {

    /** Quantos meses o gráfico de inícios cobre, contando o atual. */
    static final int MESES = 12;

    private final AcessoClinica acesso;
    private final ClinPacienteRepository pacientes;
    private final ClinProfissionalRepository profissionais;
    private final SolicitacaoRepository solicitacoes;
    private final AcompanhamentoRepository acompanhamentos;
    private final LeituraDeAcompanhamentos leitura;
    private final BibliotecaService biblioteca;

    @Transactional(readOnly = true)
    public EstatisticasDaClinica daClinica(UUID clinicaId, UUID usuarioId) {
        ClinProfissional eu = acesso.exigir(clinicaId, usuarioId, Permissao.CLINICA);
        Permissoes p = eu.getPermissoes();
        Leitor leitor = Leitor.de((Usuario) Hibernate.unproxy(acesso.usuario(usuarioId)));
        LocalDate hoje = leitura.hoje(eu.getClinica());
        List<Acompanhamento> todos = acompanhamentos.daClinica(clinicaId);
        Contexto ctx = leitura.contexto(leitor, todos);
        List<Acompanhamento> ativos = todos.stream().filter(Acompanhamento::isAtivo).toList();
        List<ClinProfissional> equipe = profissionais.daClinica(clinicaId).stream().filter(ClinProfissional::isAtivo).toList();
        long pacientesAtivos = pacientes.todosDaClinica(clinicaId).stream().filter(ClinPaciente::isAtivo).count();

        YearMonth mesAtual = YearMonth.from(hoje);
        /* "Iniciado" é o que de fato começou: o ativo e o que já acabou. Proposta recusada,
           cancelada ou ainda sem aceite não começou nada. */
        List<LocalDate> inicios = todos.stream()
                .filter(a -> a.isAtivo() || a.getSituacao() == SituacaoDoAcompanhamento.FINALIZADO)
                .map(Acompanhamento::getInicio).toList();

        // A média da adesão dos últimos 7 dias dos ativos (ENG-L1), sem os que não têm dado.
        List<Integer> adesoes = ativos.stream().map(ctx::adesao).filter(Objects::nonNull)
                .map(AdesaoRecente::percentual).filter(Objects::nonNull).toList();
        Double adesao = adesoes.isEmpty() ? null
                : Math.round(10.0 * adesoes.stream().mapToInt(Integer::intValue).average().orElse(0)) / 10.0;
        BigDecimal valor = ativos.stream().map(Acompanhamento::getValor).filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new EstatisticasDaClinica(hoje.toString(),
                new EstatisticasDaClinica.Pacientes((int) pacientesAtivos,
                        (int) ativos.stream().map(a -> a.getClinPaciente().getId()).distinct().count(),
                        pendentes(p, Permissao.PACIENTES, clinicaId, Solicitacao.Tipo.PACIENTE)),
                new EstatisticasDaClinica.Equipe(equipe.size(),
                        (int) ativos.stream().map(a -> a.getClinProfissional().getId()).distinct().count(),
                        pendentes(p, Permissao.PROFISSIONAIS, clinicaId, Solicitacao.Tipo.PROFISSIONAL)),
                new EstatisticasDaClinica.Acompanhamentos(ativos.size(),
                        (int) todos.stream().filter(Acompanhamento::isFinalizado).count(),
                        (int) inicios.stream().filter(d -> YearMonth.from(d).equals(mesAtual)).count(),
                        (int) ativos.stream().filter(a -> ctx.proxima(a).isEmpty() && ctx.ultima(a).isPresent()).count(),
                        adesao, valor),
                new EstatisticasDaClinica.Exercicios(biblioteca.quantos(clinicaId)),
                porProfissional(equipe, todos),
                porMes(inicios, mesAtual));
    }

    private Integer pendentes(Permissoes p, Permissao permissao, UUID clinicaId, Solicitacao.Tipo tipo) {
        return p.permite(permissao) ? solicitacoes.pendentes(clinicaId, List.of(tipo)).size() : null;
    }

    /** Do mais ocupado para o menos, e pelo nome no empate, para a ordem não mudar entre aberturas. */
    private static List<PorProfissional> porProfissional(List<ClinProfissional> equipe, List<Acompanhamento> todos) {
        return equipe.stream().map(v -> {
            List<Acompanhamento> dele = todos.stream().filter(a -> a.getClinProfissional().getId().equals(v.getId())).toList();
            return new PorProfissional(v.getId().toString(), v.getProfissional().getNome(), v.getProfissional().getAvatar(),
                    (int) dele.stream().filter(Acompanhamento::isAtivo).count(),
                    (int) dele.stream().filter(Acompanhamento::isFinalizado).count());
        }).sorted(Comparator.comparingInt(PorProfissional::ativos).reversed()
                .thenComparing(PorProfissional::nome, BibliotecaService::compararNomes)).toList();
    }

    /** Doze meses, sempre, do mais antigo ao atual. Início no futuro não entra. */
    private static List<PorMes> porMes(List<LocalDate> inicios, YearMonth atual) {
        Map<YearMonth, Integer> meses = new LinkedHashMap<>();
        for (int i = MESES - 1; i >= 0; i--) {
            meses.put(atual.minusMonths(i), 0);
        }
        inicios.forEach(d -> meses.computeIfPresent(YearMonth.from(d), (m, n) -> n + 1));
        return meses.entrySet().stream().map(e -> new PorMes(e.getKey().toString(), e.getValue())).toList();
    }
}
