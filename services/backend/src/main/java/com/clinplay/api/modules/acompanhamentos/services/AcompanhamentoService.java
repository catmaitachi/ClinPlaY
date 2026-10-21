package com.clinplay.api.modules.acompanhamentos.services;

import java.math.BigDecimal;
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
import com.clinplay.api.modules.clinicas.errors.ClinicaErros;
import com.clinplay.api.modules.clinicas.models.ClinPaciente;
import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.EventoHistorico.Tipo;
import com.clinplay.api.modules.clinicas.models.EventoHistorico.TipoDeAlvo;
import com.clinplay.api.modules.clinicas.repositories.ClinPacienteRepository;
import com.clinplay.api.modules.clinicas.services.AcessoClinica;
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

    public record Proposta(String pacienteVinculoId, String titulo, Number preco) {
    }

    public record NovoTitulo(String titulo) {
    }

    public record PedidoDePrescricao(String exercicioId, String objetivo, TemposPedidos config, AcoesPedidas acoes,
            Number intervaloDias) {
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
        return ctx.completo(a);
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
        if (leitor.eu(LeituraDeAcompanhamentos.paciente(a).getId())) {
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
            Barra.Resultado b = Barra.calcular(s, fim, fim, a.getPrescricoes().stream().map(ctx::prescrito).toList());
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
                .map(v -> new PacienteParaAcompanhar(v.getId().toString(),
                        leitor.nomeDoPaciente(v.getPaciente().getId(), v.getPaciente().getNome())))
                .sorted(Comparator.comparing(PacienteParaAcompanhar::nome, BibliotecaService::compararNomes))
                .toList();
    }

    /* ---- Propor, aceitar, recusar ---- */

    /**
     * Propor (ACO-Q3): nasce proposto, com quem propôs como profissional, e só libera
     * exercício depois do aceite (ACO-A01). Com preço, só se a clínica recebe pela
     * plataforma (PAG-A02).
     */
    @Transactional
    public Map<String, String> propor(UUID clinicaId, UUID usuarioId, Proposta pedido) {
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);
        Proposta p = pedido == null ? new Proposta(null, null, null) : pedido;
        Map<String, String> campos = new LinkedHashMap<>();
        ClinPaciente vinculo = idOuNulo(p.pacienteVinculoId())
                .flatMap(id -> pacientes.daClinica(clinicaId, id)).filter(ClinPaciente::isAtivo).orElse(null);
        if (vinculo == null) {
            campos.put("pacienteVinculoId", "Escolha o paciente.");
        }
        String titulo = titulo(p.titulo(), campos);
        BigDecimal preco = preco(p.preco(), clinicaId, campos);
        if (!campos.isEmpty()) {
            throw ApiException.campos(campos);
        }
        Acompanhamento a = new Acompanhamento();
        a.setClinProfissional(quem);
        a.setClinPaciente(vinculo);
        a.setTitulo(titulo);
        a.setValor(preco);
        a.setSituacao(SituacaoDoAcompanhamento.PROPOSTO);
        a.setInicio(leitura.hoje(quem.getClinica()));
        acompanhamentos.save(a);
        historico.registrar(quem.getClinica(), quem, Tipo.TRATAMENTO_PROPOSTO, "propôs " + titulo + " para",
                new HistoricoService.Alvo(TipoDeAlvo.PACIENTE, vinculo.getId(), vinculo.getPaciente().getNome()));
        return Map.of("id", a.getId().toString());
    }

    /**
     * O paciente aceita a proposta. Sem preço, ela começa hoje (PAG-A01); com preço, a cobrança
     * nasce na MESMA transação e o acompanhamento espera o pagamento. A linha fica travada:
     * dois cliques no aceite não criam duas cobranças.
     */
    @Transactional
    public AcompanhamentoDto aceitar(UUID usuarioId, UUID id) {
        Acompanhamento a = propostaDoPaciente(usuarioId, id);
        if (a.getValor() == null) {
            ativar(a);
            historico.registrarDoPaciente(a.getClinica(), LeituraDeAcompanhamentos.paciente(a).getNome(),
                    Tipo.TRATAMENTO_INICIADO, "aceitou e começou", alvo(a));
        } else {
            a.setSituacao(SituacaoDoAcompanhamento.AGUARDANDO_PAGAMENTO);
            cobranca.cobrar(a);
            historico.registrarDoPaciente(a.getClinica(), LeituraDeAcompanhamentos.paciente(a).getNome(),
                    Tipo.TRATAMENTO_EDITADO, "aceitou e vai pagar", alvo(a));
        }
        return detalhe(usuarioId, id);
    }

    @Transactional
    public AcompanhamentoDto recusar(UUID usuarioId, UUID id) {
        Acompanhamento a = propostaDoPaciente(usuarioId, id);
        a.setSituacao(SituacaoDoAcompanhamento.RECUSADO);
        historico.registrarDoPaciente(a.getClinica(), LeituraDeAcompanhamentos.paciente(a).getNome(),
                Tipo.TRATAMENTO_EDITADO, "recusou a proposta", alvo(a));
        return detalhe(usuarioId, id);
    }

    /**
     * Começar: o dia de hoje vira o início do acompanhamento e de toda prescrição que entrou
     * na proposta, porque a linha do tempo do intervalo só pode contar a partir do aceite.
     * O módulo de pagamentos chama isto quando o pagamento é confirmado.
     */
    public void ativar(Acompanhamento a) {
        LocalDate hoje = leitura.hoje(a.getClinica());
        a.setSituacao(SituacaoDoAcompanhamento.ATIVO);
        a.setInicio(hoje);
        for (Prescricao p : a.getPrescricoes()) {
            if (p.getInicio().isBefore(hoje)) {
                p.setInicio(hoje);
            }
        }
    }

    private Acompanhamento propostaDoPaciente(UUID usuarioId, UUID id) {
        acompanhamentos.travar(id).orElseThrow(ClinicaErros::acompanhamentoNaoEncontrado);
        Acompanhamento a = acompanhamentos.porId(id).orElseThrow(ClinicaErros::acompanhamentoNaoEncontrado);
        if (!LeituraDeAcompanhamentos.paciente(a).getId().equals(usuarioId)) {
            throw ClinicaErros.acompanhamentoNaoEncontrado();
        }
        if (a.getSituacao() != SituacaoDoAcompanhamento.PROPOSTO) {
            throw ClinicaErros.situacaoInvalida("Esta proposta já foi respondida.");
        }
        return a;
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
        PedidoDePrescricao p = pedido == null ? new PedidoDePrescricao(null, null, null, null, null) : pedido;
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
        aplicar(nova, p.objetivo(), p.config(), p.acoes(), p.intervaloDias());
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
        PedidoDePrescricao pp = pedido == null ? new PedidoDePrescricao(null, null, null, null, null) : pedido;
        aplicar(p, pp.objetivo(), pp.config(), pp.acoes(), pp.intervaloDias());
        historico.registrar(e.a().getClinica(), e.autor(), Tipo.PRESCRICAO_ALTERADA,
                "ajustou " + p.getExercicio().getNome() + " em", alvo(e.a()));
        return detalhe(usuarioId, e.a().getId());
    }

    /** Finalizar é do acompanhamento ativo; a proposta se cancela, não se finaliza (ACO-P3). */
    @Transactional
    public AcompanhamentoDto finalizar(UUID usuarioId, UUID id) {
        Editavel e = editavel(usuarioId, id);
        if (!e.a().isAtivo()) {
            throw ClinicaErros.situacaoInvalida("Só um acompanhamento ativo pode ser finalizado.");
        }
        e.a().finalizar();
        historico.registrar(e.a().getClinica(), e.autor(), Tipo.TRATAMENTO_FINALIZADO, "finalizou o acompanhamento", alvo(e.a()));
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
    private static void aplicar(Prescricao p, String objetivo, TemposPedidos config, AcoesPedidas acoes, Number intervaloDias) {
        Map<String, String> campos = new LinkedHashMap<>();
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
