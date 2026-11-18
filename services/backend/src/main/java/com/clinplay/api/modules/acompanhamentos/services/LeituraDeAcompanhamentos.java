package com.clinplay.api.modules.acompanhamentos.services;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDtos.AcompanhamentoDto;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDtos.AdesaoRecente;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDtos.ClinicaResumo;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDtos.EstadoDaPrescricaoDto;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDtos.ExecucaoDto;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDtos.ExercicioDaPrescricao;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDtos.PessoaResumo;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDtos.PrescricaoDto;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoDtos.ResumoDoAcompanhamento;
import com.clinplay.api.modules.acompanhamentos.models.Acompanhamento;
import com.clinplay.api.modules.acompanhamentos.models.Execucao;
import com.clinplay.api.modules.acompanhamentos.models.Prescricao;
import com.clinplay.api.modules.acompanhamentos.repositories.ExecucaoRepository;
import com.clinplay.api.modules.agenda.models.Consulta;
import com.clinplay.api.modules.agenda.models.SituacaoDaConsulta;
import com.clinplay.api.modules.agenda.publico.ConsultasDoAcompanhamento;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.AcompanhamentoNaClinica;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.Acoes;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.Posicao;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.FeedbackNovo;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.PacienteDoAcompanhamento;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.Pessoa;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.Tempos;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.UltimoFeedback;
import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.Clinica;
import com.clinplay.api.modules.clinicas.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinicas.repositories.ClinProfissionalRepository;
import com.clinplay.api.modules.clinicas.services.Leitor;
import com.clinplay.api.modules.engajamento.regras.Barra;
import com.clinplay.api.modules.engajamento.regras.LinhaDoTempo;
import com.clinplay.api.modules.engajamento.regras.Prescrito;
import com.clinplay.api.modules.exercicios.models.Exercicio;
import com.clinplay.api.modules.profiles.models.Usuario;
import com.clinplay.api.modules.shared.Formato;

import lombok.RequiredArgsConstructor;

/**
 * Monta as respostas de acompanhamento do contrato (o paciente, o painel e o trilho) com as
 * regras de {@code engajamento.regras}, que são as mesmas da demo.
 *
 * <p>Um {@link Contexto} carrega de uma vez as execuções concluídas e as consultas de um
 * conjunto de acompanhamentos (duas consultas ao banco, qualquer que seja o tamanho da lista)
 * e os vínculos de quem lê, e a partir daí cada resposta é só conta.
 */
@Service
@RequiredArgsConstructor
public class LeituraDeAcompanhamentos {

    private final ExecucaoRepository execucoes;
    private final ConsultasDoAcompanhamento consultas;
    private final ClinProfissionalRepository vinculos;
    private final Clock relogio;

    public Contexto contexto(Leitor leitor, Collection<Acompanhamento> acompanhamentos) {
        List<UUID> prescricaoIds = acompanhamentos.stream()
                .flatMap(a -> a.getPrescricoes().stream()).map(Prescricao::getId).toList();
        List<UUID> acompanhamentoIds = acompanhamentos.stream().map(Acompanhamento::getId).toList();
        Map<UUID, List<Execucao>> porPrescricao = prescricaoIds.isEmpty() ? Map.of()
                : execucoes.concluidasDe(prescricaoIds).stream()
                        .collect(Collectors.groupingBy(e -> e.getPrescricao().getId()));
        Map<UUID, List<Consulta>> porAcompanhamento = consultas.porAcompanhamento(acompanhamentoIds);
        Map<UUID, ClinProfissional> cargos = leitor.profissional()
                ? vinculos.ativosDoProfissional(leitor.id()).stream()
                        .collect(Collectors.toMap(v -> v.getClinica().getId(), v -> v))
                : Map.of();
        return new Contexto(leitor, cargos, porPrescricao, porAcompanhamento);
    }

    public LocalDate hoje(Clinica clinica) {
        return LocalDate.now(relogio.withZone(clinica.zona()));
    }

    public final class Contexto {

        private final Leitor leitor;
        private final Map<UUID, ClinProfissional> cargos;
        private final Map<UUID, List<Execucao>> execucoesPorPrescricao;
        private final Map<UUID, List<Consulta>> consultasPorAcompanhamento;
        private final Map<ZoneId, LocalDate> hojePorFuso = new HashMap<>();

        private Contexto(Leitor leitor, Map<UUID, ClinProfissional> cargos, Map<UUID, List<Execucao>> execucoes,
                Map<UUID, List<Consulta>> consultas) {
            this.leitor = leitor;
            this.cargos = cargos;
            this.execucoesPorPrescricao = execucoes;
            this.consultasPorAcompanhamento = consultas;
        }

        public Leitor leitor() {
            return leitor;
        }

        public LocalDate hoje(Acompanhamento a) {
            return hojePorFuso.computeIfAbsent(a.getClinica().zona(), z -> LocalDate.now(relogio.withZone(z)));
        }

        /* ---- Quem pode o quê ---- */

        public Optional<ClinProfissional> cargoEm(UUID clinicaId) {
            return Optional.ofNullable(cargos.get(clinicaId));
        }

        public boolean pode(UUID clinicaId, Permissao permissao) {
            return cargoEm(clinicaId).map(c -> c.getPermissoes().permite(permissao)).orElse(false);
        }

        /** O paciente, o profissional dele e quem tem a permissão de acompanhamentos na clínica. */
        public boolean acessivel(Acompanhamento a) {
            return a.getClinPaciente().ehDaConta(leitor.id()) || meu(a) || pode(a.getClinica().getId(), Permissao.ACOMPANHAMENTOS);
        }

        /** Quem conduz o acompanhamento. */
        public boolean meu(Acompanhamento a) {
            return leitor.profissional() && leitor.eu(profissional(a).getId());
        }

        /** Mudar nome, prescrições e finalizar (ACO-13, ACO-14): enquanto proposto ou ativo. */
        public boolean editavel(Acompanhamento a) {
            boolean dele = meu(a) || pode(a.getClinica().getId(), Permissao.ACOMPANHAMENTOS);
            return leitor.profissional() && dele && a.getSituacao().editavel();
        }

        /**
         * Passar o acompanhamento a outro profissional (ACO-Q10): só quem tem a permissão de
         * acompanhamentos, nem o próprio condutor sem ela, enquanto ele ainda muda.
         */
        public boolean podeTrocarProfissional(Acompanhamento a) {
            return leitor.profissional() && pode(a.getClinica().getId(), Permissao.ACOMPANHAMENTOS)
                    && a.getSituacao().editavel();
        }

        /* ---- Execuções e intervalo ---- */

        public List<Execucao> execucoesDe(Prescricao p) {
            return execucoesPorPrescricao.getOrDefault(p.getId(), List.of());
        }

        public Prescrito prescrito(Prescricao p) {
            return Prescrito.de(p.getInicio(), p.getIntervaloDias(), execucoesDe(p).stream().map(Execucao::getDia).toList());
        }

        public EstadoDaPrescricaoDto estado(Acompanhamento a, Prescricao p) {
            LinhaDoTempo.Estado e = LinhaDoTempo.estado(prescrito(p), hoje(a));
            List<Execucao> feitas = execucoesDe(p);
            Execucao ultima = feitas.isEmpty() ? null : feitas.getLast();
            // Proposto não libera nada antes do aceite (ACO-A01).
            boolean libera = a.isAtivo();
            return new EstadoDaPrescricaoDto(
                    libera && e.disponivel(),
                    libera ? Formato.data(e.liberadaEm()) : null,
                    Formato.data(e.prazoAte()),
                    Formato.data(e.proximaLiberacao()),
                    ultima != null && !ultima.temFeedback());
        }

        public PrescricaoDto prescricao(Acompanhamento a, Prescricao p) {
            Exercicio x = p.getExercicio();
            List<Execucao> feitas = execucoesDe(p);
            return new PrescricaoDto(p.getId().toString(),
                    new ExercicioDaPrescricao(x.getId().toString(), x.getNome(), x.getInstrucoes(), x.getCuidados(), x.getVideo()),
                    x.getMinijogo(), Formato.data(p.getInicio()), tempos(p.getTempos()),
                    new Acoes(p.getAcaoIda(), p.getAcaoVolta()), p.getIntervaloDias(),
                    p.getPosicao() == null ? null : new Posicao(p.getPosicao(), p.getPosicaoIcone()), p.getObjetivo(),
                    estado(a, p), feitas.isEmpty() ? null : Formato.data(feitas.getLast().getDia()));
        }

        /* ---- Consultas e adesão ---- */

        private List<Consulta> consultasDe(Acompanhamento a) {
            return consultasPorAcompanhamento.getOrDefault(a.getId(), List.of());
        }

        /** A próxima consulta não cancelada vinculada a ele, de hoje em diante (AGE-L2). */
        public Optional<Consulta> proxima(Acompanhamento a) {
            LocalDate hoje = hoje(a);
            return consultasDe(a).stream().filter(c -> !c.getDia().isBefore(hoje))
                    .min(Comparator.comparing(Consulta::getDia).thenComparing(Consulta::getHora));
        }

        /** O dia da consulta mais recente que já passou. */
        public Optional<LocalDate> ultima(Acompanhamento a) {
            LocalDate hoje = hoje(a);
            return consultasDe(a).stream().map(Consulta::getDia).filter(d -> d.isBefore(hoje)).max(Comparator.naturalOrder());
        }

        public String proximaIso(Acompanhamento a) {
            return proxima(a).map(c -> Formato.dataHora(c.getDia(), c.getHora())).orElse(null);
        }

        /** A adesão dos últimos 7 dias (ENG-L1). Só o ativo tem: o resto não espera execução. */
        public AdesaoRecente adesao(Acompanhamento a) {
            if (!a.isAtivo()) {
                return null;
            }
            Barra.Resultado b = Barra.adesaoDaSemana(hoje(a), a.getPrescricoes().stream().map(this::prescrito).toList());
            return new AdesaoRecente(b.feitas(), b.previstas(), b.percentual());
        }

        /* ---- As respostas ---- */

        public ResumoDoAcompanhamento resumo(Acompanhamento a) {
            Clinica c = a.getClinica();
            Usuario profissional = profissional(a);
            return new ResumoDoAcompanhamento(a.getId().toString(), a.getTitulo(), a.getSituacao(),
                    new ClinicaResumo(c.getId().toString(), c.getNome(), c.getEspecialidade()),
                    new PessoaResumo(profissional.getId().toString(), profissional.getNome()),
                    new PessoaResumo(contaId(a), leitor.nomeDe(a.getClinPaciente())),
                    proximaIso(a), proxima(a).map(x -> x.getId().toString()).orElse(null),
                    proxima(a).map(Consulta::getDuracaoMin).orElse(null),
                    proxima(a).map(x -> x.getSituacao() == SituacaoDaConsulta.CONFIRMADA).orElse(false), adesao(a), a.getPrescricoes().stream().map(p -> prescricao(a, p)).toList(), a.getValor());
        }

        public List<ExecucaoDto> execucoes(Acompanhamento a) {
            List<ExecucaoDto> lista = new ArrayList<>();
            for (Prescricao p : a.getPrescricoes()) {
                for (Execucao e : execucoesDe(p)) {
                    lista.add(new ExecucaoDto(e.getId().toString(), p.getId().toString(), p.getExercicio().getNome(),
                            Formato.data(e.getDia()), e.getDificuldade(), leitor.doPaciente(e.getObservacao()), e.isVisto()));
                }
            }
            lista.sort(Comparator.comparing(ExecucaoDto::dia).reversed());
            return lista;
        }

        public AcompanhamentoDto completo(Acompanhamento a) {
            ResumoDoAcompanhamento r = resumo(a);
            return new AcompanhamentoDto(r.id(), r.titulo(), r.situacao(), r.clinica(), r.profissional(), r.paciente(),
                    r.proximaConsulta(), r.proximaConsultaId(), r.proximaConsultaDuracao(), r.proximaConsultaConfirmada(),
                    r.adesao(), r.prescricoes(), r.preco(), Formato.data(a.getInicio()),
                    execucoes(a), editavel(a), meu(a), leitor.profissional() ? a.getClinPaciente().getId().toString() : null,
                    null, podeTrocarProfissional(a));
        }

        /** O acompanhamento numa linha do painel, com o que a linha mostra sem trocar de tela. */
        public AcompanhamentoNaClinica naClinica(Acompanhamento a) {
            record ComFeedback(Prescricao p, Execucao e) {
            }
            List<ComFeedback> comFeedback = a.getPrescricoes().stream()
                    .flatMap(p -> execucoesDe(p).stream().map(e -> new ComFeedback(p, e)))
                    .filter(x -> x.e().temFeedback())
                    .sorted(Comparator.comparing((ComFeedback x) -> x.e().getDia())
                            .thenComparing(x -> x.e().getHora(), Comparator.nullsFirst(Comparator.naturalOrder())))
                    .toList();
            ComFeedback ultimoComFeedback = comFeedback.isEmpty() ? null : comFeedback.getLast();
            Execucao ultimo = ultimoComFeedback == null ? null : ultimoComFeedback.e();
            List<FeedbackNovo> novos = new ArrayList<>();
            for (int i = comFeedback.size() - 1; i >= 0; i--) {
                ComFeedback x = comFeedback.get(i);
                if (!x.e().isVisto()) {
                    novos.add(new FeedbackNovo(x.e().getId().toString(), x.p().getExercicio().getNome(),
                            Formato.data(x.e().getDia()), x.e().getDificuldade(), leitor.doPaciente(x.e().getObservacao())));
                }
            }
            Usuario profissional = profissional(a);
            return new AcompanhamentoNaClinica(a.getId().toString(), a.getTitulo(), a.getSituacao(),
                    new PacienteDoAcompanhamento(contaId(a), leitor.nomeDe(a.getClinPaciente()),
                            leitor.avatarDe(a.getClinPaciente()),
                            a.getClinPaciente().getId().toString()),
                    // O modo seguro protege o paciente; a foto do colega continua.
                    new Pessoa(profissional.getId().toString(), profissional.getNome(), profissional.getAvatar()),
                    adesao(a),
                    ultimo == null ? null : new UltimoFeedback(Formato.data(ultimo.getDia()), ultimo.getDificuldade(),
                            ultimoComFeedback.p().getExercicio().getNome(), leitor.doPaciente(ultimo.getObservacao())),
                    novos, proximaIso(a),
                    a.isAtivo() && proxima(a).isEmpty() && ultima(a).isPresent());
        }

        public int feedbacksNaoVistos(Acompanhamento a) {
            return (int) a.getPrescricoes().stream().flatMap(p -> execucoesDe(p).stream())
                    .filter(e -> !e.isVisto() && e.temFeedback()).count();
        }
    }

    public static Tempos tempos(com.clinplay.api.modules.minijogos.Tempos t) {
        return new Tempos(t.getSeries(), t.getRepeticoes(), t.getIda(), t.getVolta(), t.getDescanso());
    }

    /** A conta do paciente; nula enquanto ele não tem conta (CLI-L1). */
    public static Usuario paciente(Acompanhamento a) {
        return a.getClinPaciente().getPaciente();
    }

    /** O id da conta do paciente, ou nulo se ele ainda não tem conta. */
    public static String contaId(Acompanhamento a) {
        Usuario p = paciente(a);
        return p == null ? null : p.getId().toString();
    }

    public static Usuario profissional(Acompanhamento a) {
        return a.getClinProfissional().getProfissional();
    }
}
