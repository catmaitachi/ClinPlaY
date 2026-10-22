package com.clinplay.api.modules.exercicios.services;

import java.text.Normalizer;
import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.acompanhamentos.models.Execucao;
import com.clinplay.api.modules.acompanhamentos.models.Prescricao;
import com.clinplay.api.modules.acompanhamentos.repositories.ExecucaoRepository;
import com.clinplay.api.modules.acompanhamentos.repositories.PrescricaoRepository;
import com.clinplay.api.modules.acompanhamentos.services.LeituraDeAcompanhamentos;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.Acoes;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.DetalheDoExercicio;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.DificuldadeDaSemana;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.ExercicioDaBiblioteca;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.Posicao;
import com.clinplay.api.modules.clinicas.errors.ClinicaErros;
import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.EventoHistorico.Tipo;
import com.clinplay.api.modules.clinicas.models.EventoHistorico.TipoDeAlvo;
import com.clinplay.api.modules.clinicas.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinicas.services.AcessoClinica;
import com.clinplay.api.modules.clinicas.services.HistoricoService;
import com.clinplay.api.modules.exercicios.models.Exercicio;
import com.clinplay.api.modules.exercicios.repositories.ExercicioRepository;
import com.clinplay.api.modules.minijogos.CamposDoMinijogo;
import com.clinplay.api.modules.minijogos.CamposDoMinijogo.AcoesPedidas;
import com.clinplay.api.modules.minijogos.CamposDoMinijogo.TemposPedidos;
import com.clinplay.api.modules.minijogos.Minijogo;
import com.clinplay.api.modules.minijogos.Tempos;
import com.clinplay.api.modules.shared.Formato;
import com.clinplay.api.modules.shared.errors.ApiException;

import lombok.RequiredArgsConstructor;

/**
 * A biblioteca de exercícios da clínica ({@code spec/modulos/exercicios.md}): todo
 * profissional ativo da clínica a lê para prescrever; criar, editar e excluir é da
 * permissão de exercícios (EXE-03). Excluir um exercício que já foi prescrito alguma vez o
 * ARQUIVA (EXE-Q3): ele sai da biblioteca e continua nos acompanhamentos.
 */
@Service
@RequiredArgsConstructor
public class BibliotecaService {

    /** Só YouTube e Vimeo (EXE-Q1). */
    private static final Pattern VIDEO_ACEITO =
            Pattern.compile("^https://(www\\.)?(youtube\\.com/watch\\?v=|youtu\\.be/|vimeo\\.com/)[\\w-]+.*");
    private static final int SEMANAS_DO_GRAFICO = 8;
    /** Os ícones da posição, os mesmos de {@code features/clinicas/posicoes.ts} e do {@code index.html}. */
    static final Set<String> ICONES_DE_POSICAO = Set.of("airline_seat_flat", "airline_seat_flat_angled",
            "airline_seat_recline_normal", "self_improvement", "accessibility_new", "directions_walk", "sports_gymnastics");

    private final ExercicioRepository exercicios;
    private final PrescricaoRepository prescricoes;
    private final ExecucaoRepository execucoes;
    private final AcessoClinica acesso;
    private final HistoricoService historico;
    private final Clock relogio;

    public record EdicaoDeExercicio(String nome, String instrucoes, String cuidados, String video, String minijogo,
            TemposPedidos tempos, AcoesPedidas acoes, Number intervaloDias, Posicao posicao) {
    }

    /** Para prescrever: todo profissional ativo da clínica lê. */
    @Transactional(readOnly = true)
    public List<ExercicioDaBiblioteca> biblioteca(UUID clinicaId, UUID usuarioId) {
        acesso.profissional(clinicaId, usuarioId);
        return daClinica(clinicaId);
    }

    /** Sem conferir acesso: quem chama (o painel) já conferiu. */
    @Transactional(readOnly = true)
    public List<ExercicioDaBiblioteca> daClinica(UUID clinicaId) {
        Map<UUID, Integer> emUso = emUso(clinicaId);
        return exercicios.biblioteca(clinicaId).stream().map(e -> itemDe(e, emUso.getOrDefault(e.getId(), 0))).toList();
    }

    @Transactional(readOnly = true)
    public int quantos(UUID clinicaId) {
        return exercicios.biblioteca(clinicaId).size();
    }

    @Transactional(readOnly = true)
    public DetalheDoExercicio detalhe(UUID clinicaId, UUID usuarioId, UUID exercicioId) {
        acesso.exigir(clinicaId, usuarioId, Permissao.EXERCICIOS);
        return detalheDe(clinicaId, publicado(clinicaId, exercicioId));
    }

    @Transactional
    public DetalheDoExercicio criar(UUID clinicaId, UUID usuarioId, EdicaoDeExercicio pedido) {
        ClinProfissional quem = acesso.exigir(clinicaId, usuarioId, Permissao.EXERCICIOS);
        Exercicio novo = new Exercicio();
        novo.setClinica(quem.getClinica());
        aplicar(novo, pedido, clinicaId, true);
        exercicios.save(novo);
        historico.registrar(quem.getClinica(), quem, Tipo.EXERCICIO_CRIADO, "criou o exercício", alvo(novo));
        return detalheDe(clinicaId, novo);
    }

    @Transactional
    public DetalheDoExercicio editar(UUID clinicaId, UUID usuarioId, UUID exercicioId, EdicaoDeExercicio pedido) {
        ClinProfissional quem = acesso.exigir(clinicaId, usuarioId, Permissao.EXERCICIOS);
        Exercicio e = publicado(clinicaId, exercicioId);
        aplicar(e, pedido, clinicaId, false);
        historico.registrar(quem.getClinica(), quem, Tipo.EXERCICIO_EDITADO, "editou o exercício", alvo(e));
        return detalheDe(clinicaId, e);
    }

    /** Já prescrito alguma vez, é arquivado em vez de apagado (EXE-Q3); a resposta diz qual dos dois. */
    @Transactional
    public Map<String, Boolean> excluir(UUID clinicaId, UUID usuarioId, UUID exercicioId) {
        ClinProfissional quem = acesso.exigir(clinicaId, usuarioId, Permissao.EXERCICIOS);
        Exercicio e = publicado(clinicaId, exercicioId);
        boolean prescrito = prescricoes.existsByExercicioId(e.getId());
        historico.registrar(quem.getClinica(), quem, Tipo.EXERCICIO_EXCLUIDO, "excluiu o exercício",
                new HistoricoService.Alvo(TipoDeAlvo.EXERCICIO, null, e.getNome()));
        if (prescrito) {
            e.setSituacao(Exercicio.Situacao.ARQUIVADO);
        } else {
            exercicios.delete(e);
        }
        return Map.of("arquivado", prescrito);
    }

    /* ---- apoio ---- */

    private Exercicio publicado(UUID clinicaId, UUID exercicioId) {
        return exercicios.publicado(clinicaId, exercicioId).orElseThrow(ClinicaErros::exercicioNaoEncontrado);
    }

    private Map<UUID, Integer> emUso(UUID clinicaId) {
        Map<UUID, Integer> emUso = new HashMap<>();
        for (Object[] linha : prescricoes.ativasPorExercicio(clinicaId)) {
            emUso.put((UUID) linha[0], ((Number) linha[1]).intValue());
        }
        return emUso;
    }

    private ExercicioDaBiblioteca itemDe(Exercicio e, int prescricoesAtivas) {
        return new ExercicioDaBiblioteca(e.getId().toString(), e.getNome(), e.getMinijogo(), prescricoesAtivas,
                LeituraDeAcompanhamentos.tempos(e.getTempos()), new Acoes(e.getAcaoIda(), e.getAcaoVolta()),
                e.getIntervaloDias(), e.getPosicao() == null ? null : new Posicao(e.getPosicao(), e.getPosicaoIcone()));
    }

    private DetalheDoExercicio detalheDe(UUID clinicaId, Exercicio e) {
        ExercicioDaBiblioteca item = itemDe(e, emUso(clinicaId).getOrDefault(e.getId(), 0));
        return new DetalheDoExercicio(item.id(), item.nome(), item.minijogo(), item.prescricoesAtivas(), item.tempos(),
                item.acoes(), item.intervaloDias(), item.posicao(), e.getInstrucoes(), e.getCuidados(), e.getVideo(), true,
                dificuldadePorSemana(clinicaId, e));
    }

    /**
     * As últimas 8 semanas do exercício na clínica, com as notas de todos os pacientes juntas
     * (só a média, sem quem). Semana sem feedback é nula.
     */
    private List<DificuldadeDaSemana> dificuldadePorSemana(UUID clinicaId, Exercicio e) {
        LocalDate hoje = LocalDate.now(relogio.withZone(e.getClinica().zona()));
        List<UUID> ids = prescricoes.doExercicioNaClinica(e.getId(), clinicaId).stream().map(Prescricao::getId).toList();
        List<Execucao> feitas = ids.isEmpty() ? List.of() : execucoes.concluidasDe(ids);
        List<DificuldadeDaSemana> semanas = new ArrayList<>();
        for (LocalDate s = hoje.minusDays(7L * SEMANAS_DO_GRAFICO - 1); !s.isAfter(hoje); s = s.plusDays(7)) {
            final LocalDate inicio = s;
            List<Integer> notas = feitas.stream()
                    .filter(x -> x.temFeedback() && !x.getDia().isBefore(inicio) && x.getDia().isBefore(inicio.plusDays(7)))
                    .map(Execucao::getDificuldade).toList();
            semanas.add(new DificuldadeDaSemana(Formato.data(s), media(notas)));
        }
        return semanas;
    }

    /** Uma casa decimal, com o arredondamento do JavaScript (meio para cima), como na demo. */
    public static Double media(List<Integer> notas) {
        if (notas.isEmpty()) {
            return null;
        }
        double soma = notas.stream().mapToInt(Integer::intValue).sum();
        return Math.floor(10 * soma / notas.size() + 0.5) / 10;
    }

    private static HistoricoService.Alvo alvo(Exercicio e) {
        return new HistoricoService.Alvo(TipoDeAlvo.EXERCICIO, e.getId(), e.getNome());
    }

    /** Os campos do exercício (EXE-Q2), conferidos igual ao criar e ao editar. */
    private void aplicar(Exercicio e, EdicaoDeExercicio pedido, UUID clinicaId, boolean novo) {
        if (pedido == null) {
            throw ApiException.campos(Map.of("nome", "Diga o nome do exercício."));
        }
        Map<String, String> campos = new LinkedHashMap<>();
        String nome = pedido.nome() == null ? "" : pedido.nome().trim();
        if (nome.length() < 2) {
            campos.put("nome", "Diga o nome do exercício.");
        } else if (nome.length() > Exercicio.NOME_TAMANHO_MAXIMO) {
            campos.put("nome", "Até " + Exercicio.NOME_TAMANHO_MAXIMO + " caracteres.");
        } else if (exercicios.biblioteca(clinicaId).stream()
                .anyMatch(x -> !x.getId().equals(e.getId()) && normalizar(x.getNome()).equals(normalizar(nome)))) {
            campos.put("nome", "Já há um exercício com esse nome nesta clínica.");
        }
        String instrucoes = pedido.instrucoes() == null ? "" : pedido.instrucoes().trim();
        if (instrucoes.isEmpty()) {
            campos.put("instrucoes", "Escreva o passo a passo.");
        } else if (instrucoes.length() > Exercicio.TEXTO_TAMANHO_MAXIMO) {
            campos.put("instrucoes", "Até " + Exercicio.TEXTO_TAMANHO_MAXIMO + " caracteres.");
        }
        String cuidados = pedido.cuidados() == null || pedido.cuidados().isBlank() ? null : pedido.cuidados().trim();
        if (cuidados != null && cuidados.length() > Exercicio.TEXTO_TAMANHO_MAXIMO) {
            campos.put("cuidados", "Até " + Exercicio.TEXTO_TAMANHO_MAXIMO + " caracteres.");
        }
        String video = pedido.video() == null || pedido.video().isBlank() ? null : pedido.video().trim();
        if (video != null && (!VIDEO_ACEITO.matcher(video).matches() || video.length() > 500)) {
            campos.put("video", "Use um link do YouTube ou do Vimeo.");
        }
        Minijogo minijogo = Minijogo.de(pedido.minijogo());
        if (minijogo == null) {
            campos.put("minijogo", "Escolha o minijogo.");
        }
        Tempos tempos = CamposDoMinijogo.tempos(pedido.tempos(), novo ? null : e.getTempos(), campos);
        CamposDoMinijogo.Acoes acoes = CamposDoMinijogo.acoes(pedido.acoes(),
                novo ? null : new CamposDoMinijogo.Acoes(e.getAcaoIda(), e.getAcaoVolta()), campos);
        int intervalo = CamposDoMinijogo.intervalo(pedido.intervaloDias(), campos);
        Posicao posicao = posicao(pedido.posicao(), campos);
        if (!campos.isEmpty()) {
            throw ApiException.campos(campos);
        }
        e.setNome(nome);
        e.setInstrucoes(instrucoes);
        e.setCuidados(cuidados);
        e.setVideo(video);
        e.setMinijogo(minijogo);
        e.setTempos(tempos);
        e.setAcaoIda(acoes.ida());
        e.setAcaoVolta(acoes.volta());
        e.setIntervaloDias(intervalo);
        e.setPosicao(posicao == null ? null : posicao.nome());
        e.setPosicaoIcone(posicao == null ? null : posicao.icone());
    }

    /** A posição pedida, com o nome aparado, ou nula; o erro vai em {@code campos}. Vale para o exercício e a prescrição. */
    public static Posicao posicao(Posicao pedida, Map<String, String> campos) {
        if (pedida == null) {
            return null;
        }
        String nome = pedida.nome() == null ? "" : pedida.nome().trim();
        if (nome.length() < 2 || nome.length() > Exercicio.POSICAO_TAMANHO_MAXIMO) {
            campos.put("posicao", "Dê um nome de 2 a " + Exercicio.POSICAO_TAMANHO_MAXIMO + " caracteres.");
        } else if (!ICONES_DE_POSICAO.contains(pedida.icone())) {
            campos.put("posicao", "Escolha o ícone da posição.");
        }
        return new Posicao(nome, pedida.icone());
    }

    /** A ordem alfabética do português, a mesma do {@code localeCompare(…, 'pt-BR')} da demo. */
    public static int compararNomes(String a, String b) {
        return java.text.Collator.getInstance(Locale.of("pt", "BR")).compare(a, b);
    }

    /** Minúsculas e sem acento, para "Equilíbrio" e "equilibrio" serem o mesmo nome. */
    public static String normalizar(String texto) {
        return Normalizer.normalize(texto, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT).trim();
    }
}
