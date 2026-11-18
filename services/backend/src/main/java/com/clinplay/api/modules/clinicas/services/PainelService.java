package com.clinplay.api.modules.clinicas.services;

import java.text.Normalizer;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.function.Predicate;
import java.util.stream.Stream;

import org.hibernate.Hibernate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.acompanhamentos.models.Acompanhamento;
import com.clinplay.api.modules.acompanhamentos.models.Execucao;
import com.clinplay.api.modules.acompanhamentos.models.Prescricao;
import com.clinplay.api.modules.acompanhamentos.repositories.AcompanhamentoRepository;
import com.clinplay.api.modules.acompanhamentos.services.LeituraDeAcompanhamentos;
import com.clinplay.api.modules.acompanhamentos.services.LeituraDeAcompanhamentos.Contexto;
import com.clinplay.api.modules.agenda.dtos.AgendaDtos.ConsultaDto;
import com.clinplay.api.modules.agenda.services.AgendaService;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.AlvoDoEvento;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.AoVivoDaClinica;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.Atencao;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.AutorDoEvento;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.Cargo;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.ClinicaDoPedido;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.ClinicaPublica;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.Contagens;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.DadosDaClinica;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.DetalheDoPaciente;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.DetalheDoProfissional;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.EventoAoVivo;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.EventoDoHistorico;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.MembroDaEquipe;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.MeuPedido;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.MinhaClinica;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.PacienteDaClinica;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.PainelDaClinica;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.PossePendente;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.SecaoDaFolha;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.SolicitacaoDeVinculo;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.TratamentoDoPaciente;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.TratamentoDoProfissional;
import com.clinplay.api.modules.clinicas.errors.ClinicaErros;
import com.clinplay.api.modules.clinicas.models.ClinPaciente;
import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.Convite;
import com.clinplay.api.modules.clinicas.repositories.ConviteRepository;
import com.clinplay.api.modules.clinicas.models.Clinica;
import com.clinplay.api.modules.clinicas.models.EventoHistorico;
import com.clinplay.api.modules.clinicas.models.PassagemDePosse;
import com.clinplay.api.modules.clinicas.models.Permissoes;
import com.clinplay.api.modules.clinicas.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinicas.models.Solicitacao;
import com.clinplay.api.modules.clinicas.repositories.ClinPacienteRepository;
import com.clinplay.api.modules.clinicas.repositories.ClinProfissionalRepository;
import com.clinplay.api.modules.clinicas.repositories.ClinicaRepository;
import com.clinplay.api.modules.clinicas.repositories.PassagemDePosseRepository;
import com.clinplay.api.modules.clinicas.repositories.SolicitacaoPacienteRepository;
import com.clinplay.api.modules.clinicas.repositories.SolicitacaoProfissionalRepository;
import com.clinplay.api.modules.clinicas.repositories.SolicitacaoRepository;
import com.clinplay.api.modules.exercicios.services.BibliotecaService;
import com.clinplay.api.modules.profiles.models.Usuario;
import com.clinplay.api.modules.shared.validation.Cnpj;
import com.clinplay.api.modules.shared.Formato;

import lombok.RequiredArgsConstructor;

/**
 * As leituras da área clínica do profissional no contrato do painel
 * ({@code features/clinicas/types.ts}): minhas clínicas, o painel de uma clínica (cada seção
 * só com a permissão dela), o trilho ao vivo, os detalhes de paciente e de profissional, a
 * busca de clínicas públicas e os meus pedidos de vínculo.
 *
 * <p>Quem decide o que o cargo vê é o servidor: a seção que o cargo não libera não vem, e o
 * item do menu some. A conta de cada número é a de {@code lib/demo/servidor.ts}.
 */
@Service
@RequiredArgsConstructor
public class PainelService {

    /** O ordem em que o menu mostra as permissões; a mesma do enum. */
    private static final List<Permissao> PERMISSOES = List.of(Permissao.values());
    private static final int EVENTOS_DO_TRILHO = 8;

    private final AcessoClinica acesso;
    private final ClinicaRepository clinicas;
    private final ClinProfissionalRepository profissionais;
    private final ClinPacienteRepository pacientes;
    private final SolicitacaoRepository solicitacoes;
    private final SolicitacaoPacienteRepository pedidosDePaciente;
    private final SolicitacaoProfissionalRepository pedidosDeProfissional;
    private final AcompanhamentoRepository acompanhamentos;
    private final LeituraDeAcompanhamentos leitura;
    private final BibliotecaService biblioteca;
    private final HistoricoService historico;
    private final FolhaNoPainel folha;
    private final AgendaService agenda;
    private final ConviteRepository convites;
    private final ConviteService conviteService;
    private final PassagemDePosseRepository posses;

    /* ---- Minhas clínicas ---- */

    @Transactional(readOnly = true)
    public List<MinhaClinica> minhasClinicas(UUID usuarioId) {
        Leitor leitor = leitor(usuarioId);
        if (!leitor.profissional()) {
            return List.of();
        }
        return profissionais.ativosDoProfissional(usuarioId).stream().map(v -> {
            List<Acompanhamento> daClinica = acompanhamentos.daClinica(v.getClinica().getId());
            return minhaClinica(v, leitura.contexto(leitor, daClinica), daClinica);
        }).toList();
    }

    private MinhaClinica minhaClinica(ClinProfissional v, Contexto ctx, List<Acompanhamento> daClinica) {
        Clinica c = v.getClinica();
        Cargo cargo = cargo(v);
        List<Acompanhamento> meus = daClinica.stream().filter(ctx::meu).toList();
        int naoVistos = meus.stream().mapToInt(ctx::feedbacksNaoVistos).sum();
        int porMarcar = (int) meus.stream().filter(a -> a.isAtivo() && ctx.proxima(a).isEmpty()).count();
        return new MinhaClinica(c.getId().toString(), c.getNome(), c.getEspecialidade(), c.getCidade(), c.getUf(), cargo,
                new Atencao(naoVistos, solicitacoesVisiveis(c.getId(), v).size(), porMarcar));
    }

    /** O cargo no contrato: o dono vira {@code responsavel}; as permissões vêm na ordem do enum. */
    public static Cargo cargo(ClinProfissional v) {
        Permissoes p = v.getPermissoes();
        List<Permissao> lista = p.isDono() ? List.of()
                : PERMISSOES.stream().filter(p::permite).toList();
        return new Cargo(p.isDono(), lista);
    }

    /** Os pedidos pendentes que este cargo pode responder: pacientes por PACIENTES, equipe por PROFISSIONAIS. */
    private List<Solicitacao> solicitacoesVisiveis(UUID clinicaId, ClinProfissional v) {
        Set<Solicitacao.Tipo> tipos = EnumSet.noneOf(Solicitacao.Tipo.class);
        if (v.getPermissoes().permite(Permissao.PACIENTES)) {
            tipos.add(Solicitacao.Tipo.PACIENTE);
        }
        if (v.getPermissoes().permite(Permissao.PROFISSIONAIS)) {
            tipos.add(Solicitacao.Tipo.PROFISSIONAL);
        }
        return tipos.isEmpty() ? List.of() : solicitacoes.pendentes(clinicaId, tipos);
    }

    /* ---- O painel ---- */

    @Transactional(readOnly = true)
    public PainelDaClinica painel(UUID clinicaId, UUID usuarioId) {
        ClinProfissional eu = acesso.profissional(clinicaId, usuarioId);
        Leitor leitor = leitor(usuarioId);
        List<Acompanhamento> daClinica = acompanhamentos.daClinica(clinicaId);
        Contexto ctx = leitura.contexto(leitor, daClinica);
        Permissoes p = eu.getPermissoes();
        Comparator<Acompanhamento> ordem = Comparator.comparingInt(a -> a.getSituacao().ordem());
        List<Acompanhamento> meus = daClinica.stream().filter(ctx::meu).toList();

        var meusAcompanhamentos = meus.stream().sorted(ordem).map(ctx::naClinica).toList();
        var minhaAgenda = agenda.proximas(eu, leitor, false, DIAS_DA_AGENDA_NO_PAINEL);
        var daEquipe = p.permite(Permissao.ACOMPANHAMENTOS)
                ? daClinica.stream().sorted(ordem).map(ctx::naClinica).toList() : null;
        var equipe = p.permite(Permissao.PROFISSIONAIS) ? equipe(clinicaId, daClinica) : null;
        var listaDePacientes = p.permite(Permissao.PACIENTES) ? pacientes(clinicaId, leitor, daClinica) : null;
        var exercicios = p.permite(Permissao.EXERCICIOS) ? biblioteca.daClinica(clinicaId) : null;
        var agendaDaEquipe = p.permite(Permissao.AGENDA) ? agenda.proximas(eu, leitor, true, DIAS_DA_AGENDA_NO_PAINEL) : null;
        var secaoDaFolha = p.permite(Permissao.FOLHA) ? new SecaoDaFolha(folha.pessoasSemContrato(clinicaId)) : null;
        boolean algumaGestao = p.isDono() || PERMISSOES.stream().anyMatch(p::permite);
        var eventos = algumaGestao ? historico(eu.getClinica(), leitor) : null;
        var dados = p.permite(Permissao.CLINICA) ? dados(eu.getClinica(), daClinica) : null;

        return new PainelDaClinica(minhaClinica(eu, ctx, daClinica), meusAcompanhamentos, daEquipe, minhaAgenda, equipe,
                listaDePacientes, exercicios, agendaDaEquipe, eventos, dados, secaoDaFolha);
    }

    /**
     * Quantos dias à frente o painel traz da agenda (o que a escolha do dia mostra ao marcar).
     * A tela da agenda pede o mês dela à parte ({@code GET /api/clinicas/{id}/agenda/consultas}).
     */
    private static final int DIAS_DA_AGENDA_NO_PAINEL = 90;

    private List<MembroDaEquipe> equipe(UUID clinicaId, List<Acompanhamento> daClinica) {
        return profissionais.daClinica(clinicaId).stream()
                .sorted(Comparator.comparing((ClinProfissional v) -> !v.getPermissoes().isDono())
                        .thenComparing(v -> !v.isAtivo())
                        .thenComparing(v -> v.getProfissional().getNome(), BibliotecaService::compararNomes))
                .map(v -> membro(v, daClinica)).toList();
    }

    private static MembroDaEquipe membro(ClinProfissional v, List<Acompanhamento> daClinica) {
        Usuario pessoa = v.getProfissional();
        int ativos = (int) daClinica.stream()
                .filter(a -> a.isAtivo() && a.getClinProfissional().getId().equals(v.getId())).count();
        return new MembroDaEquipe(pessoa.getId().toString(), v.getId().toString(), pessoa.getNome(), cargo(v), v.isAtivo(),
                Formato.data(v.getDesde()), ativos);
    }

    private List<PacienteDaClinica> pacientes(UUID clinicaId, Leitor leitor, List<Acompanhamento> daClinica) {
        Map<UUID, Convite> convitePorPaciente = convitesPendentes(clinicaId);
        return pacientes.todosDaClinica(clinicaId).stream()
                .map(v -> paciente(v, leitor, daClinica, convitePorPaciente.get(v.getId())))
                .sorted(Comparator.comparing((PacienteDaClinica x) -> !x.ativo())
                        .thenComparing(PacienteDaClinica::nome, BibliotecaService::compararNomes))
                .toList();
    }

    private PacienteDaClinica paciente(ClinPaciente v, Leitor leitor, List<Acompanhamento> daClinica, Convite convite) {
        int ativos = (int) daClinica.stream()
                .filter(a -> a.isAtivo() && a.getClinPaciente().getId().equals(v.getId())).count();
        return new PacienteDaClinica(v.getId().toString(), v.isSemConta() ? null : v.getPaciente().getId().toString(),
                leitor.nomeDe(v), leitor.avatarDe(v), v.isAtivo(), Formato.data(v.getDesde()), ativos, v.isSemConta(),
                v.isSemConta() ? estadoDoConvite(convite) : null);
    }

    /** O convite mais novo ainda não aceito de cada paciente sem conta da clínica. */
    private Map<UUID, Convite> convitesPendentes(UUID clinicaId) {
        Map<UUID, Convite> porPaciente = new java.util.HashMap<>();
        for (Convite c : convites.findByClinicaIdOrderByCriadoEmDesc(clinicaId)) {
            if (c.getClinPaciente() != null && c.getAceitoEm() == null && c.getRevogadoEm() == null) {
                porPaciente.putIfAbsent(c.getClinPaciente().getId(), c);
            }
        }
        return porPaciente;
    }

    private String estadoDoConvite(Convite c) {
        if (c == null) {
            return null;
        }
        if (c.estado(java.time.Instant.now()) == Convite.Estado.EXPIRADO) {
            return "EXPIRADO";
        }
        return c.getEnviadoEm() == null ? "NAO_ENVIADO" : "ENVIADO";
    }

    private List<EventoDoHistorico> historico(Clinica clinica, Leitor leitor) {
        ZoneId zona = clinica.zona();
        return historico.recentes(clinica.getId()).stream().map(h -> {
            ClinProfissional autor = h.getAutor();
            String nomeDoAlvo = h.getAlvoNome();
            if (h.getAlvoTipo() == EventoHistorico.TipoDeAlvo.PACIENTE && nomeDoAlvo != null && leitor.modoSeguro()) {
                nomeDoAlvo = Leitor.abreviado(nomeDoAlvo);
            }
            AlvoDoEvento alvo = h.getAlvoTipo() == null ? null
                    : new AlvoDoEvento(h.getAlvoTipo(), h.getAlvoId() == null ? null : h.getAlvoId().toString(), nomeDoAlvo);
            return new EventoDoHistorico(h.getId().toString(),
                    Formato.dataHora(h.getQuando().atZone(zona).toLocalDateTime()), h.getTipo(),
                    new AutorDoEvento(h.getAutorNome() == null ? "" : h.getAutorNome(),
                            autor == null ? null : autor.getId().toString()),
                    h.getAcao(), alvo);
        }).toList();
    }

    @Transactional(readOnly = true)
    public DadosDaClinica dados(Clinica clinica, List<Acompanhamento> daClinica) {
        UUID id = clinica.getId();
        String responsavel = profissionais.donos(id).stream().map(v -> v.getProfissional().getNome()).findFirst().orElse("");
        return new DadosDaClinica(Cnpj.formatar(clinica.getCnpj()), clinica.getTag(), clinica.isPublica(), clinica.getFuso(),
                responsavel, new Contagens(
                        (int) profissionais.daClinica(id).stream().filter(ClinProfissional::isAtivo).count(),
                        (int) pacientes.todosDaClinica(id).stream().filter(ClinPaciente::isAtivo).count(),
                        biblioteca.quantos(id),
                        (int) daClinica.stream().filter(Acompanhamento::isAtivo).count()));
    }

    /* ---- O trilho ao vivo ---- */

    @Transactional(readOnly = true)
    public AoVivoDaClinica aoVivo(UUID clinicaId, UUID usuarioId) {
        ClinProfissional eu = acesso.profissional(clinicaId, usuarioId);
        Leitor leitor = leitor(usuarioId);
        List<Acompanhamento> daClinica = acompanhamentos.daClinica(clinicaId);
        Contexto ctx = leitura.contexto(leitor, daClinica);
        List<Acompanhamento> meus = daClinica.stream().filter(ctx::meu).toList();
        LocalDate hoje = leitura.hoje(eu.getClinica());

        record Ocorrencia(Acompanhamento a, Prescricao p, Execucao e) {
        }
        List<EventoAoVivo> eventos = meus.stream()
                .flatMap(a -> a.getPrescricoes().stream().flatMap(p -> ctx.execucoesDe(p).stream()
                        .filter(e -> !e.getDia().isBefore(hoje.minusDays(1))).map(e -> new Ocorrencia(a, p, e))))
                .sorted(Comparator.comparing((Ocorrencia o) -> o.e().getDia())
                        .thenComparing(o -> o.e().getHora(), Comparator.nullsFirst(Comparator.naturalOrder())).reversed())
                .limit(EVENTOS_DO_TRILHO)
                .map(o -> new EventoAoVivo(o.e().getId().toString(),
                        o.e().getHora() == null ? Formato.data(o.e().getDia()) : Formato.dataHora(o.e().getDia(), o.e().getHora()),
                        o.e().temFeedback() ? "FEEDBACK" : "EXECUCAO",
                        leitor.nomeDe(o.a().getClinPaciente()),
                        o.a().getId().toString(), o.p().getExercicio().getNome(), o.e().getDificuldade()))
                .toList();

        List<ConsultaDto> deHoje = agenda.proximas(eu, leitor, eu.getPermissoes().permite(Permissao.AGENDA), 0);

        Permissoes p = eu.getPermissoes();
        List<SolicitacaoDeVinculo> pedidos = p.permite(Permissao.PACIENTES) || p.permite(Permissao.PROFISSIONAIS)
                ? solicitacoesVisiveis(clinicaId, eu).stream()
                        .map(s -> new SolicitacaoDeVinculo(s.getId().toString(), s.getSolicitante().getNome(), s.getTipo().name(),
                                Formato.data(s.getSolicitadoEm().atZone(eu.getClinica().zona()).toLocalDate())))
                        .toList()
                : null;
        return new AoVivoDaClinica(pedidos, eventos, deHoje);
    }

    /* ---- Detalhes ---- */

    @Transactional(readOnly = true)
    public DetalheDoPaciente detalheDoPaciente(UUID clinicaId, UUID usuarioId, UUID vinculoId) {
        acesso.exigir(clinicaId, usuarioId, Permissao.PACIENTES);
        Leitor leitor = leitor(usuarioId);
        ClinPaciente v = pacientes.daClinica(clinicaId, vinculoId).orElseThrow(ClinicaErros::vinculoNaoEncontrado);
        List<Acompanhamento> daClinica = acompanhamentos.daClinica(clinicaId);
        Contexto ctx = leitura.contexto(leitor, daClinica);
        PacienteDaClinica base = paciente(v, leitor, daClinica, null);
        List<TratamentoDoPaciente> tratamentos = daClinica.stream()
                .filter(a -> a.getClinPaciente().getId().equals(v.getId()))
                .map(a -> new TratamentoDoPaciente(a.getId().toString(), a.getTitulo(), a.getSituacao(),
                        LeituraDeAcompanhamentos.profissional(a).getNome(), ctx.acessivel(a)))
                .toList();
        return new DetalheDoPaciente(base.vinculoId(), base.id(), base.nome(), base.avatar(), base.ativo(), base.desde(),
                base.tratamentosAtivos(), leitor.doPaciente(v.emailVisivel()), leitor.doPaciente(v.telefoneVisivel()),
                v.isSemConta() ? null : leitor.doPaciente(Formato.data(v.getPaciente().getNascimento())), tratamentos, true,
                v.isSemConta(), v.isSemConta() ? conviteService.pendente(v).orElse(null) : null);
    }

    @Transactional(readOnly = true)
    public DetalheDoProfissional detalheDoProfissional(UUID clinicaId, UUID usuarioId, UUID vinculoId) {
        ClinProfissional eu = acesso.exigir(clinicaId, usuarioId, Permissao.PROFISSIONAIS);
        Leitor leitor = leitor(usuarioId);
        ClinProfissional v = profissionais.vinculoDaClinica(clinicaId, vinculoId).orElseThrow(ClinicaErros::vinculoNaoEncontrado);
        List<Acompanhamento> daClinica = acompanhamentos.daClinica(clinicaId);
        Contexto ctx = leitura.contexto(leitor, daClinica);
        MembroDaEquipe base = membro(v, daClinica);
        List<TratamentoDoProfissional> tratamentos = daClinica.stream()
                .filter(a -> a.getClinProfissional().getId().equals(v.getId()))
                .map(a -> new TratamentoDoProfissional(a.getId().toString(), a.getTitulo(), a.getSituacao(),
                        leitor.nomeDe(a.getClinPaciente()), ctx.acessivel(a)))
                .toList();
        boolean responsavel = eu.getPermissoes().isDono();
        PossePendente posse = !responsavel ? null
                : posses.findByClinicaIdAndSituacao(clinicaId, PassagemDePosse.Situacao.PENDENTE)
                        .map(p -> new PossePendente(p.getId().toString(), p.getPara().getId().toString(),
                                p.getPara().getProfissional().getNome(),
                                Formato.data(p.getPropostaEm().atZone(eu.getClinica().zona()).toLocalDate())))
                        .orElse(null);
        return new DetalheDoProfissional(base.id(), base.vinculoId(), base.nome(), base.cargo(), base.ativo(), base.desde(),
                base.tratamentosAtivos(), v.getProfissional().getEmail(), tratamentos,
                !v.getPermissoes().isDono() && !v.getProfissional().getId().equals(usuarioId),
                responsavel, responsavel && v.isAtivo() && !v.getId().equals(eu.getId()), posse);
    }

    /* ---- Busca e pedidos ---- */

    /** As clínicas públicas em que a pessoa ainda não está, filtradas por nome, cidade, especialidade ou tag. */
    @Transactional(readOnly = true)
    public List<ClinicaPublica> buscar(UUID usuarioId, String q) {
        String termo = normalizar(q == null ? "" : q);
        Set<UUID> minhas = new HashSet<>();
        profissionais.doProfissional(usuarioId).forEach(v -> minhas.add(v.getClinica().getId()));
        pacientes.doPaciente(usuarioId).forEach(v -> minhas.add(v.getClinica().getId()));
        Set<UUID> comPedido = new HashSet<>();
        meusPedidosPendentes(usuarioId).forEach(s -> comPedido.add(s.getClinica().getId()));
        Predicate<Clinica> casa = c -> termo.isEmpty()
                || Stream.of(c.getNome(), c.getCidade(), c.getEspecialidade(), c.getTag()).anyMatch(t -> normalizar(t).contains(termo));
        return clinicas.findByPublicaTrueOrderByNome().stream()
                .filter(c -> !minhas.contains(c.getId())).filter(casa)
                .map(c -> new ClinicaPublica(c.getId().toString(), c.getNome(), c.getTag(), c.getCidade(), c.getUf(),
                        c.getEspecialidade(), comPedido.contains(c.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<MeuPedido> meusPedidos(UUID usuarioId) {
        return meusPedidosPendentes(usuarioId).stream().map(s -> {
            Clinica c = s.getClinica();
            return new MeuPedido(s.getId().toString(), new ClinicaDoPedido(c.getId().toString(), c.getNome(), c.getCidade(), c.getUf()),
                    Formato.data(s.getSolicitadoEm().atZone(c.zona()).toLocalDate()));
        }).toList();
    }

    List<Solicitacao> meusPedidosPendentes(UUID usuarioId) {
        List<Solicitacao> lista = new ArrayList<>();
        lista.addAll(pedidosDePaciente.findByPacienteIdOrderBySolicitadoEmDesc(usuarioId));
        lista.addAll(pedidosDeProfissional.findByProfissionalIdOrderBySolicitadoEmDesc(usuarioId));
        return lista.stream().filter(Solicitacao::isPendente).toList();
    }

    /* ---- apoio ---- */

    private Leitor leitor(UUID usuarioId) {
        return Leitor.de((Usuario) Hibernate.unproxy(acesso.usuario(usuarioId)));
    }

    static String normalizar(String texto) {
        return Normalizer.normalize(texto, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT).trim();
    }
}
