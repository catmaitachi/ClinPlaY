package com.clinplay.api.modules.exercicios.services;

import java.util.ArrayList;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.clinicas.dtos.SolicitacaoResponse;
import com.clinplay.api.modules.clinicas.errors.ClinicaErros;
import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.EventoHistorico;
import com.clinplay.api.modules.clinicas.models.EventoHistorico.TipoEvento;
import com.clinplay.api.modules.clinicas.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinicas.models.Solicitacao;
import com.clinplay.api.modules.clinicas.services.AcessoClinica;
import com.clinplay.api.modules.clinicas.services.HistoricoService;
import com.clinplay.api.modules.exercicios.dtos.EscritaExercicioResponse;
import com.clinplay.api.modules.exercicios.dtos.ExercicioRequest;
import com.clinplay.api.modules.exercicios.dtos.ExercicioResponse;
import com.clinplay.api.modules.exercicios.dtos.JogoResponse;
import com.clinplay.api.modules.exercicios.models.Exercicio;
import com.clinplay.api.modules.exercicios.models.Jogo;
import com.clinplay.api.modules.exercicios.models.SolicitacaoExercicio;
import com.clinplay.api.modules.exercicios.repositories.ExercicioRepository;
import com.clinplay.api.modules.exercicios.repositories.SolicitacaoExercicioRepository;
import com.clinplay.api.modules.shared.Busca;
import com.clinplay.api.modules.shared.dtos.Pagina;
import com.clinplay.api.modules.shared.errors.ApiException;

import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;

/**
 * A biblioteca de exercícios da clínica (RF14).
 *
 * <p>Qualquer pessoa da equipe CONSULTA a biblioteca, porque é dela que saem os exercícios
 * dos acompanhamentos. ESCREVER depende da permissão de exercícios: quem a tem escreve direto;
 * quem não tem, propõe (ver {@link Exercicio} e {@link PropostaDeExercicio}). As duas
 * escritas usam o mesmo endpoint, e é o servidor que decide qual aconteceu.
 */
@Service
@RequiredArgsConstructor
public class ExercicioService {

    private final ExercicioRepository exercicios;
    private final SolicitacaoExercicioRepository propostas;
    private final AcessoClinica acesso;
    private final HistoricoService historico;
    private final ObjectProvider<ContadorDeUso> contador;

    /** Só a biblioteca publicada. Busca e paginação no servidor, juntas. */
    @Transactional(readOnly = true)
    public Pagina<ExercicioResponse> listar(UUID clinicaId, UUID usuarioId, String busca, boolean comJogo,
            int pagina, int porPagina) {
        if (pagina < 0 || porPagina < 1 || porPagina > 100 || busca.length() > 100) {
            throw ApiException.dadosInvalidos("Confira a busca e a paginação.");
        }
        acesso.profissional(clinicaId, usuarioId);

        String termo = Busca.termoLike(busca);
        Specification<Exercicio> filtro = (raiz, consulta, cb) -> {
            List<Predicate> condicoes = new ArrayList<>();
            condicoes.add(cb.equal(raiz.get("clinica").get("id"), clinicaId));
            condicoes.add(cb.equal(raiz.get("situacao"), Exercicio.Situacao.PUBLICADO));
            if (!busca.isBlank()) {
                condicoes.add(cb.or(cb.like(cb.lower(raiz.get("nome")), termo, '\\'),
                        cb.like(cb.lower(raiz.get("descricao")), termo, '\\')));
            }
            if (comJogo) {
                condicoes.add(cb.isNotNull(raiz.get("jogo")));
            }
            return cb.and(condicoes.toArray(Predicate[]::new));
        };

        return Pagina.de(exercicios.findAll(filtro, PageRequest.of(pagina, porPagina, Sort.by("nome")))
                .map(e -> ExercicioResponse.de(e, null)), pagina, porPagina);
    }

    /**
     * Proposta e exercício arquivado só aparecem para quem os propôs e para quem pode
     * aprová-los. Para o resto da equipe eles não existem.
     */
    @Transactional(readOnly = true)
    public ExercicioResponse detalhar(UUID clinicaId, UUID usuarioId, UUID id) {
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);
        Exercicio exercicio = exercicios.findByIdAndClinicaId(id, clinicaId)
                .orElseThrow(ClinicaErros::exercicioNaoEncontrado);
        if (exercicio.getSituacao() != Exercicio.Situacao.PUBLICADO
                && !quem.getPermissoes().permite(Permissao.EXERCICIOS)
                && !propostoPor(exercicio, usuarioId)) {
            throw ClinicaErros.exercicioNaoEncontrado();
        }
        return ExercicioResponse.de(exercicio, exercicio.getSituacao() == Exercicio.Situacao.PUBLICADO
                ? usoEmAcompanhamentos(id) : null);
    }

    @Transactional
    public EscritaExercicioResponse criar(UUID clinicaId, UUID usuarioId, ExercicioRequest requisicao) {
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);

        Exercicio exercicio = new Exercicio();
        exercicio.setClinica(quem.getClinica());
        requisicao.aplicar(exercicio);

        if (quem.getPermissoes().permite(Permissao.EXERCICIOS)) {
            exercicios.save(exercicio);
            historico.registrar(quem.getClinica(), quem, TipoEvento.CRIOU, EventoHistorico.EXERCICIO,
                    "Exercício " + exercicio.getNome() + " criado.");
            return new EscritaExercicioResponse(ExercicioResponse.de(exercicio, 0L), false, null);
        }

        exercicio.setSituacao(Exercicio.Situacao.PROPOSTO);
        exercicios.save(exercicio);
        SolicitacaoExercicio pedido = pedir(quem, exercicio, requisicao.mensagem());
        historico.registrar(quem.getClinica(), quem, TipoEvento.SOLICITOU, EventoHistorico.EXERCICIO,
                quem.getProfissional().getNome() + " propôs o exercício " + exercicio.getNome() + ".");
        return new EscritaExercicioResponse(ExercicioResponse.de(exercicio, null), true, pedido.getId());
    }

    /**
     * Sem a permissão, a edição não toca o original: vira uma proposta com {@code origem}
     * apontando para ele. Uma proposta aberta por pessoa e por exercício.
     */
    @Transactional
    public EscritaExercicioResponse atualizar(UUID clinicaId, UUID usuarioId, UUID id, ExercicioRequest requisicao) {
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);
        Exercicio original = publicado(clinicaId, id);

        if (quem.getPermissoes().permite(Permissao.EXERCICIOS)) {
            requisicao.aplicar(original);
            historico.registrar(quem.getClinica(), quem, TipoEvento.EDITOU, EventoHistorico.EXERCICIO,
                    "Exercício " + original.getNome() + " editado.");
            return new EscritaExercicioResponse(ExercicioResponse.de(original, usoEmAcompanhamentos(id)), false, null);
        }

        if (propostas.existsByExercicioOrigemIdAndProfissionalIdAndSituacao(id, usuarioId, Solicitacao.Situacao.PENDENTE)) {
            throw ClinicaErros.propostaPendente();
        }
        Exercicio proposta = new Exercicio();
        proposta.setClinica(quem.getClinica());
        proposta.setOrigem(original);
        proposta.setSituacao(Exercicio.Situacao.PROPOSTO);
        requisicao.aplicar(proposta);
        exercicios.save(proposta);

        SolicitacaoExercicio pedido = pedir(quem, proposta, requisicao.mensagem());
        historico.registrar(quem.getClinica(), quem, TipoEvento.SOLICITOU, EventoHistorico.EXERCICIO,
                quem.getProfissional().getNome() + " propôs alterar o exercício " + original.getNome() + ".");
        return new EscritaExercicioResponse(ExercicioResponse.de(proposta, null), true, pedido.getId());
    }

    /**
     * O {@code reutilizar()} do diagrama: uma cópia publicada na mesma biblioteca, para criar
     * uma variação sem mexer no exercício que outros acompanhamentos usam. É uma criação, e por
     * isso pede a permissão de exercícios.
     */
    @Transactional
    public ExercicioResponse reutilizar(UUID clinicaId, UUID usuarioId, UUID id) {
        ClinProfissional quem = acesso.exigir(clinicaId, usuarioId, Permissao.EXERCICIOS);
        Exercicio copia = exercicios.save(publicado(clinicaId, id).reutilizar());
        historico.registrar(quem.getClinica(), quem, TipoEvento.CRIOU, EventoHistorico.EXERCICIO,
                "Exercício " + copia.getNome() + " reutilizado como novo exercício.");
        return ExercicioResponse.de(copia, 0L);
    }

    /**
     * Excluir tira o exercício do plano de todo acompanhamento que o usa (cascata em
     * {@code prescricoes}), e a zona de exclusão avisa antes, com a contagem. As propostas
     * de edição dele saem junto; as cópias reutilizadas ficam, sem origem.
     */
    @Transactional
    public void excluir(UUID clinicaId, UUID usuarioId, UUID id) {
        ClinProfissional quem = acesso.exigir(clinicaId, usuarioId, Permissao.EXERCICIOS);
        Exercicio exercicio = publicado(clinicaId, id);
        historico.registrar(quem.getClinica(), quem, TipoEvento.EXCLUIU, EventoHistorico.EXERCICIO,
                "Exercício " + exercicio.getNome() + " excluído.");
        exercicios.excluirPropostasDe(id);
        exercicios.delete(exercicio);
    }

    @Transactional(readOnly = true)
    public List<JogoResponse> jogos(UUID clinicaId, UUID usuarioId) {
        acesso.profissional(clinicaId, usuarioId);
        Map<Jogo, Long> porJogo = exercicios.contarPorJogo(clinicaId).stream()
                .collect(Collectors.toMap(linha -> (Jogo) linha[0], linha -> (Long) linha[1]));
        return EnumSet.allOf(Jogo.class).stream()
                .map(j -> JogoResponse.de(j, porJogo.getOrDefault(j, 0L)))
                .toList();
    }

    /** As propostas de quem pergunta, nesta clínica, com a resposta quando já houver. */
    @Transactional(readOnly = true)
    public List<SolicitacaoResponse> minhasPropostas(UUID clinicaId, UUID usuarioId) {
        acesso.profissional(clinicaId, usuarioId);
        return propostas.findByClinicaIdAndProfissionalIdOrderBySolicitadoEmDesc(clinicaId, usuarioId).stream()
                .filter(s -> s.getSituacao() != Solicitacao.Situacao.ARQUIVADA)
                .map(SolicitacaoResponse::de)
                .toList();
    }

    private Exercicio publicado(UUID clinicaId, UUID id) {
        return exercicios.findByIdAndClinicaId(id, clinicaId)
                .filter(e -> e.getSituacao() == Exercicio.Situacao.PUBLICADO)
                .orElseThrow(ClinicaErros::exercicioNaoEncontrado);
    }

    private SolicitacaoExercicio pedir(ClinProfissional quem, Exercicio proposta, String mensagem) {
        SolicitacaoExercicio pedido = new SolicitacaoExercicio();
        pedido.setClinica(quem.getClinica());
        pedido.setProfissional(quem.getProfissional());
        pedido.setExercicio(proposta);
        pedido.setMensagem(mensagem);
        return propostas.save(pedido);
    }

    private boolean propostoPor(Exercicio exercicio, UUID usuarioId) {
        return propostas.findFirstByExercicioId(exercicio.getId())
                .map(s -> s.getProfissional() != null && s.getProfissional().getId().equals(usuarioId))
                .orElse(false);
    }

    private long usoEmAcompanhamentos(UUID exercicioId) {
        ContadorDeUso disponivel = contador.getIfAvailable();
        return disponivel == null ? 0L : disponivel.acompanhamentosAtivosCom(exercicioId);
    }

}
