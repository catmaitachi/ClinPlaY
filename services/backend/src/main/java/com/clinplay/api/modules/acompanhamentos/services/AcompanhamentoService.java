package com.clinplay.api.modules.acompanhamentos.services;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.hibernate.Hibernate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDtos.AcompanhamentoDto;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDtos.AdesaoDaSemana;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDtos.DificuldadeDaPrescricao;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDtos.GraficosDto;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDtos.PontoDeDificuldade;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDtos.ResumoDoAcompanhamento;
import com.clinplay.api.modules.acompanhamentos.models.Acompanhamento;
import com.clinplay.api.modules.acompanhamentos.models.Execucao;
import com.clinplay.api.modules.acompanhamentos.models.Prescricao;
import com.clinplay.api.modules.acompanhamentos.models.SituacaoDoAcompanhamento;
import com.clinplay.api.modules.acompanhamentos.repositories.AcompanhamentoRepository;
import com.clinplay.api.modules.acompanhamentos.repositories.PrescricaoRepository;
import com.clinplay.api.modules.acompanhamentos.services.LeituraDeAcompanhamentos.Contexto;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.PacienteParaAcompanhar;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.Posicao;
import com.clinplay.api.modules.clinicas.errors.ClinicaErros;
import com.clinplay.api.modules.clinicas.models.ClinPaciente;
import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.EventoHistorico.Tipo;
import com.clinplay.api.modules.clinicas.models.EventoHistorico.TipoDeAlvo;
import com.clinplay.api.modules.clinicas.repositories.ClinPacienteRepository;
import com.clinplay.api.modules.clinicas.dtos.ConviteDtos.ConviteDto;
import com.clinplay.api.modules.clinicas.services.AcessoClinica;
import com.clinplay.api.modules.clinicas.services.ConviteService;
import com.clinplay.api.modules.clinicas.services.PacientesDaClinica;
import com.clinplay.api.modules.clinicas.services.HistoricoService;
import com.clinplay.api.modules.clinicas.services.Leitor;
import com.clinplay.api.modules.engajamento.regras.Barra;
import com.clinplay.api.modules.exercicios.models.Exercicio;
import com.clinplay.api.modules.exercicios.repositories.ExercicioRepository;
import com.clinplay.api.modules.exercicios.services.BibliotecaService;
import com.clinplay.api.modules.minijogos.CamposDoMinijogo;
import com.clinplay.api.modules.minijogos.CamposDoMinijogo.AcoesPedidas;
import com.clinplay.api.modules.minijogos.CamposDoMinijogo.TemposPedidos;
import com.clinplay.api.modules.minijogos.Tempos;
import com.clinplay.api.modules.profiles.models.Usuario;
import com.clinplay.api.modules.shared.Formato;
import com.clinplay.api.modules.shared.errors.ApiException;

import lombok.RequiredArgsConstructor;

/**
 * Os acompanhamentos no contrato do painel e do paciente
 * ({@code spec/modulos/acompanhamentos.md}): propor, aceitar ou recusar, renomear,
 * prescrever, ajustar e finalizar.
 *
 * <p>Duas regras atravessam tudo, herdadas da branch da clínica: <b>só se atende paciente da
 * mesma clínica</b> (o vínculo do paciente precisa existir e estar ativo), e <b>cada
 * profissional cuida dos seus</b>: ver ou mudar o de outro exige a permissão de
 * acompanhamentos, e sem ela o acompanhamento alheio responde 404, como se não existisse.
 */
@Service
@RequiredArgsConstructor
public class AcompanhamentoService {

    private final AcompanhamentoRepository acompanhamentos;
    private final PrescricaoRepository prescricoes;
    private final ExercicioRepository exercicios;
    private final ClinPacienteRepository pacientes;
    private final AcessoClinica acesso;
    private final HistoricoService historico;
    private final LeituraDeAcompanhamentos leitura;
    private final CobrancaDoAcompanhamento cobranca;
    private final PacientesDaClinica pacientesDaClinica;
    private final ConviteService convites;
    private final Clock relogio;

    /**
     * Criar (ACO-L1): o paciente é um da clínica ({@code pacienteVinculoId}, com ou sem conta)
     * ou alguém novo ({@code novoPaciente}, nome e contato); os exercícios já vêm junto.
     */
    public record NovoAcompanhamento(String pacienteVinculoId, PacientesDaClinica.NovoPaciente novoPaciente,
            String titulo, Number preco, List<PedidoDePrescricao> prescricoes) {
    }

    /**
     * O que aconteceu ao criar, para a tela dizer: começou, espera o pagamento, ou espera o
     * paciente entrar (com o convite, para mostrar o link e o envio).
     */
    public record Criado(String id, SituacaoDoAcompanhamento situacao, ConviteDto convite) {
    }

    public record NovoTitulo(String titulo) {
    }

    public record PedidoDePrescricao(String exercicioId, String objetivo, TemposPedidos config, AcoesPedidas acoes,
            Number intervaloDias, Posicao posicao) {
    }

    /* ---- Leitura ---- */

    /** Os acompanhamentos do paciente, de todas as clínicas (o paciente é multiclínica). */
    @Transactional(readOnly = true)
    public List<ResumoDoAcompanhamento> doPaciente(UUID usuarioId) {
        Leitor leitor = leitor(usuarioId);
        List<Acompanhamento> lista = acompanhamentos.doPaciente(usuarioId);
        Contexto ctx = leitura.contexto(leitor, lista);
        return lista.stream().map(ctx::resumo).toList();
    }

    @Transactional(readOnly = true)
    public AcompanhamentoDto detalhe(UUID usuarioId, UUID id) {
        Leitor leitor = leitor(usuarioId);
        Acompanhamento a = acompanhamentos.porId(id).orElseThrow(ClinicaErros::acompanhamentoNaoEncontrado);
        Contexto ctx = leitura.contexto(leitor, List.of(a));
        if (!ctx.acessivel(a)) {
            throw ClinicaErros.acompanhamentoNaoEncontrado();
        }
        AcompanhamentoDto dto = ctx.completo(a);
        if (leitor.profissional() && a.getClinPaciente().isSemConta()) {
            return dto.comConvite(convites.pendente(a.getClinPaciente()).orElse(null));
        }
        return dto;
    }

    /** A adesão e a dificuldade por semana, das últimas 8: do profissional, não do paciente. */
    @Transactional(readOnly = true)
    public GraficosDto graficos(UUID usuarioId, UUID id) {
        Leitor leitor = leitor(usuarioId);
        Acompanhamento a = acompanhamentos.porId(id).orElseThrow(ClinicaErros::acompanhamentoNaoEncontrado);
        Contexto ctx = leitura.contexto(leitor, List.of(a));
        if (!ctx.acessivel(a)) {
            throw ClinicaErros.acompanhamentoNaoEncontrado();
        }
        if (a.getClinPaciente().ehDaConta(leitor.id())) {
            throw ClinicaErros.semPermissao("Os gráficos são do profissional.");
        }
        LocalDate hoje = ctx.hoje(a);
        LocalDate comeco = a.getInicio().isAfter(hoje.minusDays(7L * 8 - 1)) ? a.getInicio() : hoje.minusDays(7L * 8 - 1);
        List<LocalDate> semanas = new ArrayList<>();
        for (LocalDate s = comeco; !s.isAfter(hoje); s = s.plusDays(7)) {
            semanas.add(s);
        }
        List<AdesaoDaSemana> adesao = semanas.stream().map(s -> {
            LocalDate fim = s.plusDays(7).isBefore(hoje.plusDays(1)) ? s.plusDays(7) : hoje.plusDays(1);
            // A semana em curso vai até hoje, inclusive: o feito hoje já conta, e o que ainda está
            // no prazo (ou nem liberou) não pesa, porque só perda e execução entram na conta.
            Barra.Resultado b = Barra.calcular(s, fim, hoje, a.getPrescricoes().stream().map(ctx::prescrito).toList());
            return new AdesaoDaSemana(Formato.data(s), b.percentual());
        }).toList();
        List<DificuldadeDaPrescricao> dificuldade = a.getPrescricoes().stream().map(p -> new DificuldadeDaPrescricao(
                p.getId().toString(), p.getExercicio().getNome(),
                semanas.stream().map(s -> new PontoDeDificuldade(Formato.data(s), BibliotecaService.media(
                        ctx.execucoesDe(p).stream()
                                .filter(e -> e.temFeedback() && !e.getDia().isBefore(s) && e.getDia().isBefore(s.plusDays(7)))
                                .map(Execucao::getDificuldade).toList()))).toList()))
                .toList();
        return new GraficosDto(adesao, dificuldade);
    }

    /** Os pacientes ativos da clínica, para escolher a quem propor: todo profissional ativo dela lê. */
    @Transactional(readOnly = true)
    public List<PacienteParaAcompanhar> pacientesParaAcompanhar(UUID clinicaId, UUID usuarioId) {
        acesso.profissional(clinicaId, usuarioId);
        Leitor leitor = leitor(usuarioId);
        return pacientes.todosDaClinica(clinicaId).stream().filter(ClinPaciente::isAtivo)
                .map(v -> new PacienteParaAcompanhar(v.getId().toString(), leitor.nomeDe(v), v.isSemConta()))
                .sorted(Comparator.comparing(PacienteParaAcompanhar::nome, BibliotecaService::compararNomes))
                .toList();
    }

    /* ---- Criar (ACO-L1) ---- */

    /**
     * Cria o acompanhamento numa vez só, com os exercícios, numa transação (ACO-A18): se algo
     * é inválido, nada é criado, nem o paciente novo. O paciente não aceita mais o
     * acompanhamento: com conta, ele começa hoje ou espera o pagamento (ACO-A16); sem conta,
     * espera o paciente entrar, e o convite sai para o contato dele (ACO-A17). Com preço, só
     * se a clínica recebe pela plataforma (PAG-A02); a cobrança nasce no "Pagar" (PAG-A11).
     */
    @Transactional
    public Criado criar(UUID clinicaId, UUID usuarioId, NovoAcompanhamento pedido) {
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);
        NovoAcompanhamento p = pedido == null ? new NovoAcompanhamento(null, null, null, null, null) : pedido;
        Map<String, String> campos = new LinkedHashMap<>();

        ClinPaciente vinculo = null;
        PacientesDaClinica.Contato novo = null;
        if (p.pacienteVinculoId() != null && !p.pacienteVinculoId().isBlank()) {
            vinculo = idOuNulo(p.pacienteVinculoId())
                    .flatMap(id -> pacientes.daClinica(clinicaId, id)).filter(ClinPaciente::isAtivo).orElse(null);
            if (vinculo == null) {
                campos.put("pacienteVinculoId", "Escolha o paciente.");
            }
        } else if (p.novoPaciente() != null) {
            novo = PacientesDaClinica.conferir(p.novoPaciente(), campos);
        } else {
            campos.put("pacienteVinculoId", "Escolha o paciente.");
        }
        String titulo = titulo(p.titulo(), campos);
        BigDecimal preco = preco(p.preco(), clinicaId, campos);
        List<PedidoDePrescricao> pedidas = p.prescricoes() == null ? List.of() : p.prescricoes();
        List<Exercicio> escolhidos = exercicios(clinicaId, pedidas, campos);
        if (!campos.isEmpty()) {
            throw ApiException.campos(campos);
        }
        if (vinculo == null) {
            vinculo = pacientesDaClinica.semConta(quem.getClinica(), novo);
        }

        LocalDate hoje = leitura.hoje(quem.getClinica());
        Acompanhamento a = new Acompanhamento();
        a.setClinProfissional(quem);
        a.setClinPaciente(vinculo);
        a.setTitulo(titulo);
        a.setValor(preco);
        a.setSituacao(SituacaoDoAcompanhamento.AGUARDANDO_PACIENTE);
        a.setInicio(hoje);
        for (int i = 0; i < pedidas.size(); i++) {
            PedidoDePrescricao pp = pedidas.get(i);
            Prescricao nova = new Prescricao();
            nova.setAcompanhamento(a);
            nova.setExercicio(escolhidos.get(i));
            nova.setInicio(hoje);
            aplicar(nova, pp.objetivo(), pp.config(), pp.acoes(), pp.intervaloDias(), pp.posicao());
            a.getPrescricoes().add(nova);
        }

        ConviteDto convite = null;
        if (vinculo.isSemConta()) {
            convite = convites.dto(convites.convidarPaciente(vinculo, quem));
        } else {
            a.comecarOuEsperar(hoje, relogio.instant());
        }
        acompanhamentos.save(a);
        historico.registrar(quem.getClinica(), quem, a.isAtivo() ? Tipo.TRATAMENTO_INICIADO : Tipo.TRATAMENTO_PROPOSTO,
                "criou " + titulo + " para", new HistoricoService.Alvo(TipoDeAlvo.PACIENTE, vinculo.getId(), vinculo.nomeVisivel()));
        return new Criado(a.getId().toString(), a.getSituacao(), convite);
    }

    /**
     * Os exercícios pedidos, na ordem: da biblioteca da clínica (EXE-07), cada um uma vez, até
     * {@link Acompanhamento#PRESCRICOES_MAXIMO}. O erro aponta para a linha ({@code prescricoes.2}).
     */
    private List<Exercicio> exercicios(UUID clinicaId, List<PedidoDePrescricao> pedidas, Map<String, String> campos) {
        if (pedidas.size() > Acompanhamento.PRESCRICOES_MAXIMO) {
            campos.put("prescricoes", "Até " + Acompanhamento.PRESCRICOES_MAXIMO + " exercícios por acompanhamento.");
            return List.of();
        }
        List<Exercicio> lista = new ArrayList<>();
        java.util.Set<UUID> vistos = new java.util.HashSet<>();
        for (int i = 0; i < pedidas.size(); i++) {
            PedidoDePrescricao pp = pedidas.get(i);
            Exercicio e = pp == null ? null
                    : idOuNulo(pp.exercicioId()).flatMap(x -> exercicios.publicado(clinicaId, x)).orElse(null);
            if (e == null) {
                campos.put("prescricoes." + i, "Escolha um exercício da biblioteca.");
            } else if (!vistos.add(e.getId())) {
                campos.put("prescricoes." + i, "Este exercício já está no acompanhamento.");
            }
            lista.add(e);
        }
        return lista;
    }

    /* ---- Mudar: nome, prescrições e fim (ACO-13, ACO-14, ACO-Q8) ---- */

    @Transactional
    public AcompanhamentoDto renomear(UUID usuarioId, UUID id, NovoTitulo pedido) {
        Editavel e = editavel(usuarioId, id);
        Map<String, String> campos = new LinkedHashMap<>();
        String titulo = titulo(pedido == null ? null : pedido.titulo(), campos);
        if (!campos.isEmpty()) {
            throw ApiException.campos(campos);
        }
        e.a().setTitulo(titulo);
        historico.registrar(e.a().getClinica(), e.autor(), Tipo.TRATAMENTO_EDITADO, "renomeou o acompanhamento", alvo(e.a()));
        return detalhe(usuarioId, id);
    }

    /** Só da biblioteca da clínica do acompanhamento (EXE-07), e um exercício aparece uma vez por acompanhamento. */
    @Transactional
    public AcompanhamentoDto prescrever(UUID usuarioId, UUID id, PedidoDePrescricao pedido) {
        Editavel e = editavel(usuarioId, id);
        Acompanhamento a = e.a();
        PedidoDePrescricao p = pedido == null ? new PedidoDePrescricao(null, null, null, null, null, null) : pedido;
        Exercicio exercicio = idOuNulo(p.exercicioId())
                .flatMap(x -> exercicios.publicado(a.getClinica().getId(), x)).orElse(null);
        if (exercicio == null) {
            throw ApiException.campos(Map.of("exercicioId", "Escolha um exercício da biblioteca."));
        }
        if (a.getPrescricoes().stream().anyMatch(x -> x.getExercicio().getId().equals(exercicio.getId()))) {
            throw ClinicaErros.prescricaoDuplicada();
        }
        if (a.getPrescricoes().size() >= Acompanhamento.PRESCRICOES_MAXIMO) {
            throw ApiException.campos(Map.of("exercicioId", "Até " + Acompanhamento.PRESCRICOES_MAXIMO + " exercícios por acompanhamento."));
        }
        Prescricao nova = new Prescricao();
        nova.setAcompanhamento(a);
        nova.setExercicio(exercicio);
        nova.setInicio(leitura.hoje(a.getClinica()));
        aplicar(nova, p.objetivo(), p.config(), p.acoes(), p.intervaloDias(), p.posicao());
        a.getPrescricoes().add(nova);
        historico.registrar(a.getClinica(), e.autor(), Tipo.PRESCRICAO_ADICIONADA, "adicionou " + exercicio.getNome() + " a", alvo(a));
        acompanhamentos.saveAndFlush(a);
        return detalhe(usuarioId, id);
    }

    /** Vale dali em diante; o que já aconteceu não é recalculado (ACO-Q8). */
    @Transactional
    public AcompanhamentoDto ajustar(UUID usuarioId, UUID prescricaoId, PedidoDePrescricao pedido) {
        Prescricao p = prescricoes.porId(prescricaoId).orElseThrow(ClinicaErros::vinculoNaoEncontrado);
        Editavel e = editavel(usuarioId, p.getAcompanhamento().getId());
        PedidoDePrescricao pp = pedido == null ? new PedidoDePrescricao(null, null, null, null, null, null) : pedido;
        aplicar(p, pp.objetivo(), pp.config(), pp.acoes(), pp.intervaloDias(), pp.posicao());
        historico.registrar(e.a().getClinica(), e.autor(), Tipo.PRESCRICAO_ALTERADA,
                "ajustou " + p.getExercicio().getNome() + " em", alvo(e.a()));
        return detalhe(usuarioId, e.a().getId());
    }

    /**
     * Finalizar é do acompanhamento ativo. O que ainda espera o paciente ou o pagamento não
     * começou: ele se cancela, e não se finaliza (ACO-P3, "o profissional desistiu antes de
     * começar"). Com cobrança aberta, o cancelamento espera: quem decide é o pagamento.
     */
    @Transactional
    public AcompanhamentoDto finalizar(UUID usuarioId, UUID id) {
        Editavel e = editavel(usuarioId, id);
        Acompanhamento a = e.a();
        if (a.getSituacao().esperando()) {
            if (cobranca.temCobrancaOuPagamento(a.getId())) {
                throw ClinicaErros.situacaoInvalida("O paciente já abriu o pagamento. Espere o prazo ou marque como recebido.");
            }
            a.setSituacao(SituacaoDoAcompanhamento.CANCELADO);
            historico.registrar(a.getClinica(), e.autor(), Tipo.TRATAMENTO_FINALIZADO, "cancelou antes de começar", alvo(a));
            return detalhe(usuarioId, id);
        }
        if (!a.isAtivo()) {
            throw ClinicaErros.situacaoInvalida("Só um acompanhamento ativo pode ser finalizado.");
        }
        a.finalizar();
        historico.registrar(a.getClinica(), e.autor(), Tipo.TRATAMENTO_FINALIZADO, "finalizou o acompanhamento", alvo(a));
        return detalhe(usuarioId, id);
    }

    /* ---- apoio ---- */

    private record Editavel(Acompanhamento a, ClinProfissional autor) {
    }

    /**
     * Quem muda o acompanhamento: o profissional dele, ou quem tem a permissão de
     * acompanhamentos, enquanto ele está proposto ou ativo. Quem nem pode ver recebe 404.
     */
    private Editavel editavel(UUID usuarioId, UUID id) {
        Leitor leitor = leitor(usuarioId);
        Acompanhamento a = acompanhamentos.porId(id).orElseThrow(ClinicaErros::acompanhamentoNaoEncontrado);
        Contexto ctx = leitura.contexto(leitor, List.of(a));
        if (!ctx.acessivel(a)) {
            throw ClinicaErros.acompanhamentoNaoEncontrado();
        }
        if (!ctx.editavel(a)) {
            throw ClinicaErros.semPermissao("Seu cargo nesta clínica não permite isso.");
        }
        return new Editavel(a, ctx.cargoEm(a.getClinica().getId()).orElseThrow());
    }

    /** Objetivo opcional, tempos dentro dos limites (MIN-A02) e intervalo de 1 a 30 dias (ACO-Q12). */
    private static void aplicar(Prescricao p, String objetivo, TemposPedidos config, AcoesPedidas acoes, Number intervaloDias,
            Posicao pedida) {
        Map<String, String> campos = new LinkedHashMap<>();
        Posicao posicao = BibliotecaService.posicao(pedida, campos);
        CamposDoMinijogo.Acoes nomes = CamposDoMinijogo.acoes(acoes, null, campos);
        Tempos tempos = CamposDoMinijogo.tempos(config, null, campos);
        int intervalo = CamposDoMinijogo.intervalo(intervaloDias, campos);
        String texto = objetivo == null || objetivo.isBlank() ? null : objetivo.trim();
        if (texto != null && texto.length() > Prescricao.OBJETIVO_TAMANHO_MAXIMO) {
            campos.put("objetivo", "Até " + Prescricao.OBJETIVO_TAMANHO_MAXIMO + " caracteres.");
        }
        if (!campos.isEmpty()) {
            throw ApiException.campos(campos);
        }
        p.setObjetivo(texto);
        p.setTempos(tempos);
        p.setAcaoIda(nomes.ida());
        p.setAcaoVolta(nomes.volta());
        p.setIntervaloDias(intervalo);
        p.setPosicao(posicao == null ? null : posicao.nome());
        p.setPosicaoIcone(posicao == null ? null : posicao.icone());
    }

    private static String titulo(String bruto, Map<String, String> campos) {
        String titulo = bruto == null ? "" : bruto.trim();
        if (titulo.length() < Acompanhamento.TITULO_MINIMO || titulo.length() > Acompanhamento.TITULO_MAXIMO) {
            campos.put("titulo", "De 2 a 80 caracteres.");
        }
        return titulo;
    }

    /** Em reais, maior que zero e com até dois centavos; só com conta de recebimento (PAG-A02). */
    private BigDecimal preco(Number bruto, UUID clinicaId, Map<String, String> campos) {
        if (bruto == null) {
            return null;
        }
        BigDecimal preco = new BigDecimal(bruto.toString());
        if (preco.signum() <= 0 || preco.scale() > 2 || preco.compareTo(new BigDecimal("1000000")) >= 0) {
            campos.put("preco", "Use um valor maior que zero, em reais.");
            return null;
        }
        if (!cobranca.clinicaRecebe(clinicaId)) {
            campos.put("preco", "Esta clínica ainda não recebe pela plataforma.");
            return null;
        }
        return preco.setScale(2);
    }

    private static HistoricoService.Alvo alvo(Acompanhamento a) {
        return new HistoricoService.Alvo(TipoDeAlvo.TRATAMENTO, a.getId(), a.getTitulo());
    }

    private static java.util.Optional<UUID> idOuNulo(String texto) {
        try {
            return texto == null ? java.util.Optional.empty() : java.util.Optional.of(UUID.fromString(texto));
        } catch (IllegalArgumentException e) {
            return java.util.Optional.empty();
        }
    }

    private Leitor leitor(UUID usuarioId) {
        return Leitor.de((Usuario) Hibernate.unproxy(acesso.usuario(usuarioId)));
    }
}
