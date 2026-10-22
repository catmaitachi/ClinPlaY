package com.clinplay.api.modules.agenda.services;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Pattern;

import org.hibernate.Hibernate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.acompanhamentos.models.Acompanhamento;
import com.clinplay.api.modules.acompanhamentos.repositories.AcompanhamentoRepository;
import com.clinplay.api.modules.agenda.dtos.AgendaDtos.ClinicaDaConsulta;
import com.clinplay.api.modules.agenda.dtos.AgendaDtos.ConsultaDto;
import com.clinplay.api.modules.agenda.dtos.AgendaDtos.FaixaDto;
import com.clinplay.api.modules.agenda.dtos.AgendaDtos.FaixaPedida;
import com.clinplay.api.modules.agenda.dtos.AgendaDtos.HorariosDoProfissional;
import com.clinplay.api.modules.agenda.dtos.AgendaDtos.MinhaConsulta;
import com.clinplay.api.modules.agenda.dtos.AgendaDtos.PacienteDaConsulta;
import com.clinplay.api.modules.agenda.dtos.AgendaDtos.PacienteParaAgendar;
import com.clinplay.api.modules.agenda.dtos.AgendaDtos.PacienteSemCadastro;
import com.clinplay.api.modules.agenda.dtos.AgendaDtos.PedidoDeConsulta;
import com.clinplay.api.modules.agenda.dtos.AgendaDtos.PedidoDeHorarios;
import com.clinplay.api.modules.agenda.dtos.AgendaDtos.ProfissionalDaConsulta;
import com.clinplay.api.modules.agenda.dtos.AgendaDtos.ProfissionalParaAgendar;
import com.clinplay.api.modules.agenda.dtos.AgendaDtos.Remarcacao;
import com.clinplay.api.modules.agenda.dtos.AgendaDtos.TratamentoDaConsulta;
import com.clinplay.api.modules.agenda.errors.AgendaErros;
import com.clinplay.api.modules.agenda.models.Consulta;
import com.clinplay.api.modules.agenda.models.HorarioDeAtendimento;
import com.clinplay.api.modules.agenda.models.QuemCancelou;
import com.clinplay.api.modules.agenda.models.SituacaoDaConsulta;
import com.clinplay.api.modules.agenda.repositories.ConsultaRepository;
import com.clinplay.api.modules.agenda.repositories.HorarioDeAtendimentoRepository;
import com.clinplay.api.modules.clinicas.errors.ClinicaErros;
import com.clinplay.api.modules.clinicas.models.ClinPaciente;
import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.Clinica;
import com.clinplay.api.modules.clinicas.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinicas.repositories.ClinPacienteRepository;
import com.clinplay.api.modules.clinicas.repositories.ClinProfissionalRepository;
import com.clinplay.api.modules.clinicas.services.AcessoClinica;
import com.clinplay.api.modules.clinicas.services.PacientesDaClinica;
import com.clinplay.api.modules.clinicas.services.Leitor;
import com.clinplay.api.modules.exercicios.services.BibliotecaService;
import com.clinplay.api.modules.profiles.models.Usuario;
import com.clinplay.api.modules.shared.Formato;
import com.clinplay.api.modules.shared.errors.ApiException;

import lombok.RequiredArgsConstructor;

/**
 * A agenda da clínica ({@code spec/modulos/agenda.md}): marcar, remarcar e cancelar consultas,
 * com paciente cadastrado ou só nome e contato (AGE-L1), tratamento opcional (AGE-L2) e o
 * profissional escolhido por quem tem a permissão de agenda (AGE-L4); as faixas de
 * atendimento (AGE-01); e o lado do paciente, que vê, confirma nas 24 horas antes e cancela
 * (AGE-L5). As regras de tempo usam o fuso da clínica e o {@link Clock} da aplicação.
 */
@Service
@RequiredArgsConstructor
public class AgendaService {

    /** AGE-A09: a presença se confirma nas 24 horas antes do início. */
    public static final Duration JANELA_DE_CONFIRMACAO = Duration.ofHours(24);

    /** Uma consulta da agenda pede no máximo dois meses de uma vez (o mês da tela e as bordas). */
    private static final long DIAS_MAXIMOS_DA_LISTA = 62;

    private static final Pattern DATA = Pattern.compile("\\d{4}-\\d{2}-\\d{2}");
    private static final Pattern HORA = Pattern.compile("([01]\\d|2[0-3]):[0-5]\\d");

    private final ConsultaRepository consultas;
    private final HorarioDeAtendimentoRepository horarios;
    private final ClinProfissionalRepository profissionais;
    private final ClinPacienteRepository pacientes;
    private final AcompanhamentoRepository acompanhamentos;
    private final AcessoClinica acesso;
    private final PacientesDaClinica pacientesDaClinica;
    private final Clock relogio;

    /* ---- O que a agenda mostra ---- */

    /**
     * As consultas entre dois dias, inclusive. {@code escopo} "equipe" pede a clínica toda e
     * exige a permissão de agenda; qualquer outro valor traz só as de quem lê.
     */
    @Transactional(readOnly = true)
    public List<ConsultaDto> listar(UUID clinicaId, UUID usuarioId, String de, String ate, String escopo) {
        ClinProfissional eu = acesso.profissional(clinicaId, usuarioId);
        boolean daEquipe = "equipe".equals(escopo);
        if (daEquipe && !gere(eu)) {
            throw ClinicaErros.semPermissao("Só quem tem a permissão de agenda vê a agenda da equipe.");
        }
        LocalDate inicio = dia(de, "de");
        LocalDate fim = dia(ate, "ate");
        if (fim.isBefore(inicio) || ChronoUnit.DAYS.between(inicio, fim) > DIAS_MAXIMOS_DA_LISTA) {
            throw ApiException.dadosInvalidos("Peça no máximo dois meses da agenda de uma vez.");
        }
        Leitor leitor = leitor(usuarioId);
        Instant agora = relogio.instant();
        return consultas.daClinica(clinicaId, inicio, fim).stream()
                .filter(c -> daEquipe || c.getClinProfissional().getId().equals(eu.getId()))
                .map(c -> dto(c, leitor, eu, agora)).toList();
    }

    /**
     * As consultas de hoje em diante que ainda ocupam horário, para o painel: as de quem lê
     * ou, com {@code daEquipe}, as da clínica toda. Quem chama já conferiu a permissão.
     */
    @Transactional(readOnly = true)
    public List<ConsultaDto> proximas(ClinProfissional eu, Leitor leitor, boolean daEquipe, int dias) {
        Clinica clinica = eu.getClinica();
        LocalDate hoje = hoje(clinica);
        Instant agora = relogio.instant();
        return consultas.daClinica(clinica.getId(), hoje, hoje.plusDays(dias)).stream()
                .filter(c -> !c.cancelada())
                .filter(c -> daEquipe || c.getClinProfissional().getId().equals(eu.getId()))
                .map(c -> dto(c, leitor, eu, agora)).toList();
    }

    /** Os pacientes ativos da clínica e os acompanhamentos ativos de cada um, para a busca do formulário. */
    @Transactional(readOnly = true)
    public List<PacienteParaAgendar> pacientes(UUID clinicaId, UUID usuarioId) {
        acesso.profissional(clinicaId, usuarioId);
        Leitor leitor = leitor(usuarioId);
        List<Acompanhamento> valendo = acompanhamentos.daClinica(clinicaId).stream().filter(AgendaService::serveParaConsulta).toList();
        return pacientes.todosDaClinica(clinicaId).stream().filter(ClinPaciente::isAtivo)
                .map(v -> {
                    List<TratamentoDaConsulta> deles = valendo.stream()
                            .filter(a -> a.getClinPaciente().getId().equals(v.getId()))
                            .map(a -> new TratamentoDaConsulta(a.getId().toString(), a.getTitulo())).toList();
                    return new PacienteParaAgendar(v.getId().toString(), leitor.nomeDe(v), leitor.avatarDe(v), deles,
                            v.isSemConta());
                })
                .sorted(Comparator.comparing(PacienteParaAgendar::nome, BibliotecaService::compararNomes))
                .toList();
    }

    /** Para quem a pessoa marca: ela mesma e, com a permissão de agenda, a equipe ativa (AGE-L4). */
    @Transactional(readOnly = true)
    public List<ProfissionalParaAgendar> profissionais(UUID clinicaId, UUID usuarioId) {
        ClinProfissional eu = acesso.profissional(clinicaId, usuarioId);
        List<ClinProfissional> lista = gere(eu)
                ? profissionais.daClinica(clinicaId).stream().filter(ClinProfissional::isAtivo).toList()
                : List.of(eu);
        return lista.stream()
                .map(v -> new ProfissionalParaAgendar(v.getId().toString(), v.getProfissional().getNome(),
                        v.getProfissional().getAvatar(), v.getId().equals(eu.getId())))
                .sorted(Comparator.comparing((ProfissionalParaAgendar p) -> !p.eu())
                        .thenComparing(ProfissionalParaAgendar::nome, BibliotecaService::compararNomes))
                .toList();
    }

    /* ---- Marcar, remarcar, cancelar ---- */

    @Transactional
    public ConsultaDto marcar(UUID clinicaId, UUID usuarioId, PedidoDeConsulta pedido) {
        ClinProfissional eu = acesso.profissional(clinicaId, usuarioId);
        if (pedido == null) {
            throw ApiException.campos(Map.of("paciente", "Escolha o paciente."));
        }
        ClinProfissional profissional = profissionalDoPedido(eu, pedido.profissionalVinculoId());
        Map<String, String> campos = new LinkedHashMap<>();

        Consulta c = new Consulta();
        c.setClinica(eu.getClinica());
        c.setClinProfissional(profissional);
        c.setCriadaPor(usuarioId);
        pacienteDoPedido(clinicaId, pedido, c, campos);
        acompanhamentoDoPedido(clinicaId, pedido.acompanhamentoId(), c, campos);
        Horario h = horario(eu.getClinica(), profissional, pedido.data(), pedido.hora(), pedido.duracaoMin(), campos);
        if (!campos.isEmpty()) {
            throw ApiException.campos(campos);
        }
        semSobrepor(profissional, h, null, eu);
        c.setDia(h.dia());
        c.setHora(h.hora());
        c.setDuracaoMin(h.duracaoMin());
        consultas.save(c);
        return dto(c, leitor(usuarioId), eu, relogio.instant());
    }

    /** Muda data, hora e duração; a consulta volta a ficar marcada (AGE-A11). */
    @Transactional
    public ConsultaDto remarcar(UUID consultaId, UUID usuarioId, Remarcacao pedido) {
        Consulta c = consultas.porId(consultaId).orElseThrow(AgendaErros::consultaNaoEncontrada);
        ClinProfissional eu = paraMexer(c, usuarioId);
        Map<String, String> campos = new LinkedHashMap<>();
        Horario h = horario(c.getClinica(), c.getClinProfissional(), pedido == null ? null : pedido.data(),
                pedido == null ? null : pedido.hora(),
                pedido == null || pedido.duracaoMin() == null ? c.getDuracaoMin() : pedido.duracaoMin(), campos);
        if (!campos.isEmpty()) {
            throw ApiException.campos(campos);
        }
        semSobrepor(c.getClinProfissional(), h, c.getId(), eu);
        c.remarcar(h.dia(), h.hora(), h.duracaoMin());
        return dto(c, leitor(usuarioId), eu, relogio.instant());
    }

    @Transactional
    public ConsultaDto cancelar(UUID consultaId, UUID usuarioId) {
        Consulta c = consultas.porId(consultaId).orElseThrow(AgendaErros::consultaNaoEncontrada);
        ClinProfissional eu = paraMexer(c, usuarioId);
        Instant agora = relogio.instant();
        c.cancelar(QuemCancelou.PROFISSIONAL, agora);
        return dto(c, leitor(usuarioId), eu, agora);
    }

    /* ---- O paciente (AGE-L5) ---- */

    @Transactional(readOnly = true)
    public List<MinhaConsulta> minhas(UUID usuarioId) {
        Instant agora = relogio.instant();
        return consultas.doPaciente(usuarioId).stream().map(c -> minha(c, agora)).toList();
    }

    @Transactional
    public MinhaConsulta confirmar(UUID usuarioId, UUID consultaId) {
        Consulta c = minhaConsulta(usuarioId, consultaId);
        Instant agora = relogio.instant();
        if (c.cancelada()) {
            throw AgendaErros.consultaCancelada();
        }
        if (c.getSituacao() == SituacaoDaConsulta.CONFIRMADA) {
            throw AgendaErros.jaConfirmada();
        }
        if (!naJanela(c, agora)) {
            throw AgendaErros.foraDaJanelaDeConfirmacao();
        }
        c.confirmar(agora);
        return minha(c, agora);
    }

    @Transactional
    public MinhaConsulta cancelarMinha(UUID usuarioId, UUID consultaId) {
        Consulta c = minhaConsulta(usuarioId, consultaId);
        Instant agora = relogio.instant();
        if (c.cancelada()) {
            throw AgendaErros.consultaCancelada();
        }
        if (!agora.isBefore(c.inicio())) {
            throw AgendaErros.consultaPassada();
        }
        c.cancelar(QuemCancelou.PACIENTE, agora);
        return minha(c, agora);
    }

    /** Pode confirmar agora: marcada e entre 24 horas antes e o início (AGE-A09). */
    public static boolean naJanela(Consulta c, Instant agora) {
        Instant inicio = c.inicio();
        return c.getSituacao() == SituacaoDaConsulta.MARCADA
                && !agora.isBefore(inicio.minus(JANELA_DE_CONFIRMACAO)) && agora.isBefore(inicio);
    }

    /* ---- Horários de atendimento (AGE-01) ---- */

    @Transactional(readOnly = true)
    public HorariosDoProfissional horarios(UUID clinicaId, UUID usuarioId, String profissionalVinculoId) {
        ClinProfissional eu = acesso.profissional(clinicaId, usuarioId);
        ClinProfissional dele = profissionalDoPedido(eu, profissionalVinculoId);
        return horariosDto(dele);
    }

    /** Troca todas as faixas do profissional de uma vez: a tela edita a semana inteira. */
    @Transactional
    public HorariosDoProfissional salvarHorarios(UUID clinicaId, UUID usuarioId, PedidoDeHorarios pedido) {
        ClinProfissional eu = acesso.profissional(clinicaId, usuarioId);
        ClinProfissional dele = profissionalDoPedido(eu, pedido == null ? null : pedido.profissionalVinculoId());
        List<FaixaPedida> faixas = pedido == null || pedido.faixas() == null ? List.of() : pedido.faixas();
        Map<String, String> campos = new LinkedHashMap<>();
        List<HorarioDeAtendimento> novas = new ArrayList<>();
        for (int i = 0; i < faixas.size(); i++) {
            FaixaPedida f = faixas.get(i);
            String chave = "faixas." + i;
            Integer dia = f == null ? null : f.diaSemana();
            LocalTime inicio = f == null ? null : hora(f.inicio());
            LocalTime fim = f == null ? null : hora(f.fim());
            int duracao = f == null || f.duracaoMin() == null ? Consulta.DURACAO_PADRAO : f.duracaoMin();
            if (dia == null || dia < 1 || dia > 7) {
                campos.put(chave, "Escolha o dia da semana.");
            } else if (inicio == null || fim == null) {
                campos.put(chave, "Escolha o começo e o fim.");
            } else if (!fim.isAfter(inicio)) {
                campos.put(chave, "O fim vem depois do começo.");
            } else if (duracao < Consulta.DURACAO_MINIMA || duracao > Consulta.DURACAO_MAXIMA) {
                campos.put(chave, "A duração vai de 5 minutos a 8 horas.");
            } else {
                novas.add(new HorarioDeAtendimento(dele, dia, inicio, fim, duracao));
            }
        }
        for (int i = 0; i < novas.size(); i++) {
            for (int j = i + 1; j < novas.size(); j++) {
                HorarioDeAtendimento a = novas.get(i);
                HorarioDeAtendimento b = novas.get(j);
                if (a.getDiaSemana() == b.getDiaSemana() && a.getInicio().isBefore(b.getFim())
                        && b.getInicio().isBefore(a.getFim())) {
                    campos.put("faixas." + faixas.indexOf(faixas.get(j)), "Esta faixa cruza outra do mesmo dia.");
                }
            }
        }
        if (!campos.isEmpty()) {
            throw ApiException.campos(campos);
        }
        horarios.apagarDoVinculo(dele.getId());
        horarios.flush();
        horarios.saveAll(novas);
        return horariosDto(dele);
    }

    /* ---- Por dentro ---- */

    private record Horario(LocalDate dia, LocalTime hora, int duracaoMin) {
    }

    private boolean gere(ClinProfissional eu) {
        return eu.getPermissoes().permite(Permissao.AGENDA);
    }

    /** Quem marca é o profissional; outro, só com a permissão de agenda (AGE-A04). */
    private ClinProfissional profissionalDoPedido(ClinProfissional eu, String vinculoId) {
        if (vinculoId == null || vinculoId.isBlank() || vinculoId.equals(eu.getId().toString())) {
            return eu;
        }
        if (!gere(eu)) {
            throw ClinicaErros.semPermissao("Só quem tem a permissão de agenda marca para outro profissional.");
        }
        return profissionais.vinculoDaClinica(eu.getClinica().getId(), uuid(vinculoId))
                .filter(ClinProfissional::isAtivo)
                .orElseThrow(ClinicaErros::profissionalForaDaClinica);
    }

    private void pacienteDoPedido(UUID clinicaId, PedidoDeConsulta pedido, Consulta c, Map<String, String> campos) {
        String vinculo = pedido.pacienteVinculoId();
        PacienteSemCadastro sem = pedido.pacienteSemCadastro();
        boolean semPaciente = (vinculo == null || vinculo.isBlank()) && sem == null;
        if (semPaciente && pedido.acompanhamentoId() != null && !pedido.acompanhamentoId().isBlank()) {
            // Pela tela do acompanhamento: o paciente é o dele (a validação do tratamento vem depois).
            UUID id = uuidOuNulo(pedido.acompanhamentoId());
            acompanhamentos.porId(id == null ? new UUID(0, 0) : id)
                    .filter(a -> a.getClinica().getId().equals(clinicaId))
                    .map(Acompanhamento::getClinPaciente).filter(ClinPaciente::isAtivo)
                    .ifPresentOrElse(c::setClinPaciente, () -> campos.put("paciente", "Escolha o paciente."));
            return;
        }
        if (vinculo != null && !vinculo.isBlank()) {
            pacientes.daClinica(clinicaId, uuidOuNulo(vinculo)).filter(ClinPaciente::isAtivo).ifPresentOrElse(
                    c::setClinPaciente,
                    () -> campos.put("paciente", "Escolha um paciente com vínculo ativo na clínica."));
            return;
        }
        if (sem == null) {
            campos.put("paciente", "Escolha o paciente.");
            return;
        }
        // Alguém novo vira paciente da clínica sem conta, ou reaproveita quem já tem o mesmo
        // contato (AGE-L1 revista pela CLI-L1). Marcar não convida: o convite é opcional.
        PacientesDaClinica.Contato contato = PacientesDaClinica.conferir(
                new PacientesDaClinica.NovoPaciente(sem.nome(), sem.telefone(), sem.email()), campos);
        if (contato != null) {
            c.setClinPaciente(pacientesDaClinica.semConta(c.getClinica(), contato));
        }
    }

    /** Um acompanhamento que ainda vale: ativo, ou esperando o paciente ou o pagamento (AGE-A05). */
    private static boolean serveParaConsulta(Acompanhamento a) {
        return a.isAtivo() || a.getSituacao().esperando();
    }

    /** Um acompanhamento que ainda vale deste mesmo paciente na clínica (AGE-A05). */
    private void acompanhamentoDoPedido(UUID clinicaId, String acompanhamentoId, Consulta c, Map<String, String> campos) {
        if (acompanhamentoId == null || acompanhamentoId.isBlank()) {
            return;
        }
        UUID id = uuidOuNulo(acompanhamentoId);
        Acompanhamento a = id == null ? null : acompanhamentos.porId(id).orElse(null);
        boolean serve = a != null && c.getClinPaciente() != null && serveParaConsulta(a)
                && a.getClinica().getId().equals(clinicaId)
                && a.getClinPaciente().getId().equals(c.getClinPaciente().getId());
        if (!serve) {
            campos.put("acompanhamentoId", "Escolha um tratamento ativo deste paciente.");
            return;
        }
        c.setAcompanhamento(a);
    }

    /** Data, hora e duração; sem duração, a da faixa em que cai, ou 60 minutos. */
    private Horario horario(Clinica clinica, ClinProfissional profissional, String data, String hora, Integer duracao,
            Map<String, String> campos) {
        LocalDate dia = null;
        LocalTime h = null;
        try {
            if (data == null || !DATA.matcher(data).matches()) {
                campos.put("data", "Escolha o dia.");
            } else {
                dia = LocalDate.parse(data);
            }
        } catch (DateTimeParseException e) {
            campos.put("data", "Escolha o dia.");
        }
        if (hora == null || !HORA.matcher(hora).matches()) {
            campos.put("hora", "Escolha o horário.");
        } else {
            h = LocalTime.parse(hora);
        }
        if (dia != null && h != null) {
            Instant inicio = dia.atTime(h).atZone(clinica.zona()).toInstant();
            if (dia.isBefore(hoje(clinica))) {
                campos.put("data", "Escolha hoje ou um dia à frente.");
            } else if (!inicio.isAfter(relogio.instant())) {
                campos.put("hora", "Escolha um horário à frente.");
            }
        }
        int minutos = Consulta.DURACAO_PADRAO;
        if (duracao != null) {
            minutos = duracao;
        } else if (dia != null && h != null) {
            final LocalDate d = dia;
            final LocalTime hh = h;
            minutos = horarios.doVinculo(profissional.getId()).stream()
                    .filter(f -> f.cobre(d.getDayOfWeek(), hh)).findFirst()
                    .map(HorarioDeAtendimento::getDuracaoMin).orElse(Consulta.DURACAO_PADRAO);
        }
        if (minutos < Consulta.DURACAO_MINIMA || minutos > Consulta.DURACAO_MAXIMA) {
            campos.put("duracaoMin", "A duração vai de 5 minutos a 8 horas.");
        }
        return new Horario(dia, h, minutos);
    }

    /** Duas consultas do mesmo profissional não se cruzam, nem em clínicas diferentes (AGE-A01). */
    private void semSobrepor(ClinProfissional profissional, Horario h, UUID ignorar, ClinProfissional eu) {
        boolean cruza = consultas.doProfissionalNoDia(profissional.getProfissional().getId(), h.dia()).stream()
                .filter(c -> !c.getId().equals(ignorar))
                .anyMatch(c -> c.cruza(h.hora(), h.duracaoMin()));
        if (cruza) {
            throw AgendaErros.consultaSobreposta(profissional.getId().equals(eu.getId()));
        }
    }

    /** Remarcar e cancelar: a própria consulta ou a permissão de agenda, antes de começar. */
    private ClinProfissional paraMexer(Consulta c, UUID usuarioId) {
        ClinProfissional eu;
        try {
            eu = acesso.profissional(c.getClinica().getId(), usuarioId);
        } catch (ApiException e) {
            throw AgendaErros.consultaNaoEncontrada();
        }
        if (!c.getClinProfissional().getId().equals(eu.getId()) && !gere(eu)) {
            throw ClinicaErros.semPermissao("Só quem tem a permissão de agenda mexe na consulta de outro profissional.");
        }
        if (c.cancelada()) {
            throw AgendaErros.consultaCancelada();
        }
        if (!relogio.instant().isBefore(c.inicio())) {
            throw AgendaErros.consultaPassada();
        }
        return eu;
    }

    /** A consulta é do paciente que pede; de outra pessoa, 404 (AGE-A08). */
    private Consulta minhaConsulta(UUID usuarioId, UUID consultaId) {
        Consulta c = consultas.porId(consultaId).orElseThrow(AgendaErros::consultaNaoEncontrada);
        if (!c.getClinPaciente().ehDaConta(usuarioId)) {
            throw AgendaErros.consultaNaoEncontrada();
        }
        return c;
    }

    public ConsultaDto dto(Consulta c, Leitor leitor, ClinProfissional eu, Instant agora) {
        ClinPaciente v = c.getClinPaciente();
        PacienteDaConsulta paciente = new PacienteDaConsulta(v.getId().toString(), leitor.nomeDe(v), leitor.avatarDe(v),
                leitor.doPaciente(v.telefoneVisivel()), leitor.doPaciente(v.emailVisivel()), v.isSemConta());
        ClinProfissional cp = c.getClinProfissional();
        Acompanhamento a = c.getAcompanhamento();
        boolean podeMexer = cp.getId().equals(eu.getId()) || gere(eu);
        return new ConsultaDto(c.getId().toString(), Formato.dataHora(c.getDia(), c.getHora()), c.getDuracaoMin(),
                c.getSituacao(), paciente,
                new ProfissionalDaConsulta(cp.getId().toString(), cp.getProfissional().getNome(), cp.getProfissional().getAvatar()),
                a == null ? null : new TratamentoDaConsulta(a.getId().toString(), a.getTitulo()),
                podeMexer && !c.cancelada() && agora.isBefore(c.inicio()));
    }

    private MinhaConsulta minha(Consulta c, Instant agora) {
        Acompanhamento a = c.getAcompanhamento();
        Instant inicio = c.inicio();
        String aPartirDe = Formato.dataHora(java.time.LocalDateTime.ofInstant(inicio.minus(JANELA_DE_CONFIRMACAO),
                c.getClinica().zona()));
        return new MinhaConsulta(c.getId().toString(), Formato.dataHora(c.getDia(), c.getHora()), c.getDuracaoMin(),
                c.getSituacao(), new ClinicaDaConsulta(c.getClinica().getId().toString(), c.getClinica().getNome()),
                c.getClinProfissional().getProfissional().getNome(),
                a == null ? null : new TratamentoDaConsulta(a.getId().toString(), a.getTitulo()),
                aPartirDe, naJanela(c, agora), !c.cancelada() && agora.isBefore(inicio));
    }

    private HorariosDoProfissional horariosDto(ClinProfissional dele) {
        return new HorariosDoProfissional(dele.getId().toString(), horarios.doVinculo(dele.getId()).stream()
                .map(f -> new FaixaDto(f.getId().toString(), f.getDiaSemana(), hhmm(f.getInicio()), hhmm(f.getFim()),
                        f.getDuracaoMin()))
                .toList());
    }

    private LocalDate hoje(Clinica clinica) {
        return LocalDate.now(relogio.withZone(clinica.zona()));
    }

    private static String hhmm(LocalTime t) {
        return t.withSecond(0).withNano(0).toString();
    }

    private static LocalTime hora(String texto) {
        return texto != null && HORA.matcher(texto).matches() ? LocalTime.parse(texto) : null;
    }

    private static LocalDate dia(String texto, String campo) {
        try {
            if (texto != null && DATA.matcher(texto).matches()) {
                return LocalDate.parse(texto);
            }
        } catch (DateTimeParseException e) {
            // cai no erro abaixo
        }
        throw ApiException.campos(Map.of(campo, "Use uma data no formato AAAA-MM-DD."));
    }

    private static UUID uuid(String texto) {
        UUID id = uuidOuNulo(texto);
        if (id == null) {
            throw ClinicaErros.profissionalForaDaClinica();
        }
        return id;
    }

    private static UUID uuidOuNulo(String texto) {
        try {
            return texto == null ? null : UUID.fromString(texto);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private Leitor leitor(UUID usuarioId) {
        return Leitor.de((Usuario) Hibernate.unproxy(acesso.usuario(usuarioId)));
    }
}
