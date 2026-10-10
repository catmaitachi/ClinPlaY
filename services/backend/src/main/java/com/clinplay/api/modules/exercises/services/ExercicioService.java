package com.clinplay.api.modules.exercises.services;

import java.time.Instant;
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

import com.clinplay.api.modules.clinics.dtos.SolicitacaoResponse;
import com.clinplay.api.modules.clinics.errors.ClinicaErros;
import com.clinplay.api.modules.clinics.models.ClinProfissional;
import com.clinplay.api.modules.clinics.models.EventoHistorico.Acao;
import com.clinplay.api.modules.clinics.models.EventoHistorico.Entidade;
import com.clinplay.api.modules.clinics.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinics.models.Solicitacao;
import com.clinplay.api.modules.clinics.repositories.SolicitacaoRepository;
import com.clinplay.api.modules.clinics.services.AcessoClinica;
import com.clinplay.api.modules.clinics.services.HistoricoService;
import com.clinplay.api.modules.exercises.dtos.EscritaExercicioResponse;
import com.clinplay.api.modules.exercises.dtos.ExercicioRequest;
import com.clinplay.api.modules.exercises.dtos.ExercicioResponse;
import com.clinplay.api.modules.exercises.dtos.JogoResponse;
import com.clinplay.api.modules.exercises.models.Exercicio;
import com.clinplay.api.modules.exercises.models.Jogo;
import com.clinplay.api.modules.exercises.models.RegiaoCorporal;
import com.clinplay.api.modules.exercises.models.SolicitacaoExercicio;
import com.clinplay.api.modules.exercises.repositories.ExercicioRepository;
import com.clinplay.api.modules.shared.Busca;
import com.clinplay.api.modules.shared.dtos.Pagina;
import com.clinplay.api.modules.shared.errors.ApiException;

import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;

/**
 * A biblioteca de exercícios da clínica (RF14).
 *
 * <p>Qualquer pessoa da equipe CONSULTA a biblioteca, porque é dela que saem os
 * exercícios dos tratamentos. ESCREVER depende da permissão de exercícios: quem a tem
 * escreve direto; quem não tem, propõe, e a proposta espera na fila de aprovação da
 * clínica (ver {@link Exercicio} e {@link PropostaDeExercicio}). As duas escritas usam o
 * mesmo endpoint, e é o servidor que decide qual delas aconteceu: decidir pela tela
 * deixaria quem não tem permissão escrever direto chamando a API por fora dela.
 */
@Service
@RequiredArgsConstructor
public class ExercicioService {

    private final ExercicioRepository exercicios;
    private final SolicitacaoRepository solicitacoes;
    private final AcessoClinica acesso;
    private final HistoricoService historico;
    private final ObjectProvider<ContadorDeUso> contador;

    /** Só a biblioteca publicada. Busca e paginação no servidor, juntas. */
    @Transactional(readOnly = true)
    public Pagina<ExercicioResponse> listar(UUID clinicaId, UUID usuarioId, String busca, RegiaoCorporal regiao,
            boolean comJogo, int pagina, int porPagina) {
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
                        cb.like(cb.lower(raiz.get("objetivo")), termo, '\\')));
            }
            if (regiao != null) {
                condicoes.add(cb.equal(raiz.get("regiao"), regiao));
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
     * aprová-los. Para o resto da equipe eles não existem, como qualquer outra coisa fora
     * da biblioteca.
     */
    @Transactional(readOnly = true)
    public ExercicioResponse detalhar(UUID clinicaId, UUID usuarioId, UUID id) {
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);
        Exercicio exercicio = exercicios.findByIdAndClinicaId(id, clinicaId)
                .orElseThrow(ClinicaErros::exercicioNaoEncontrado);
        if (exercicio.getSituacao() != Exercicio.Situacao.PUBLICADO
                && !ehAutor(exercicio, usuarioId)
                && !quem.getPermissoes().permite(Permissao.EXERCICIOS)) {
            throw ClinicaErros.exercicioNaoEncontrado();
        }
        return ExercicioResponse.de(exercicio, exercicio.getSituacao() == Exercicio.Situacao.PUBLICADO
                ? usoEmTratamentos(id) : null);
    }

    @Transactional
    public EscritaExercicioResponse criar(UUID clinicaId, UUID usuarioId, ExercicioRequest requisicao) {
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);

        Exercicio exercicio = new Exercicio();
        exercicio.setClinica(quem.getClinica());
        exercicio.setAutor(quem.getProfissional());
        requisicao.aplicar(exercicio);

        if (quem.getPermissoes().permite(Permissao.EXERCICIOS)) {
            exercicios.save(exercicio);
            historico.registrar(quem.getClinica(), quem.getProfissional(), Acao.CRIOU, Entidade.EXERCICIO,
                    exercicio.getId(), "Exercício " + exercicio.getNome() + " criado.");
            return new EscritaExercicioResponse(ExercicioResponse.de(exercicio, 0L), false, null);
        }

        exercicio.setSituacao(Exercicio.Situacao.PROPOSTO);
        exercicios.save(exercicio);
        SolicitacaoExercicio pedido = pedir(quem, exercicio, requisicao.mensagem());
        historico.registrar(quem.getClinica(), quem.getProfissional(), Acao.SOLICITOU, Entidade.EXERCICIO,
                exercicio.getId(), quem.getProfissional().getNome() + " propôs o exercício " + exercicio.getNome() + ".");
        return new EscritaExercicioResponse(ExercicioResponse.de(exercicio, null), true, pedido.getId());
    }

    /**
     * Sem a permissão, a edição não toca o original: vira uma proposta com {@code origem}
     * apontando para ele. Uma proposta aberta por pessoa e por exercício, senão a fila
     * enche de versões do mesmo pedido e quem aprova não sabe qual é a última.
     */
    @Transactional
    public EscritaExercicioResponse atualizar(UUID clinicaId, UUID usuarioId, UUID id, ExercicioRequest requisicao) {
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);
        Exercicio original = publicado(clinicaId, id);

        if (quem.getPermissoes().permite(Permissao.EXERCICIOS)) {
            requisicao.aplicar(original);
            original.setAtualizadoEm(Instant.now());
            historico.registrar(quem.getClinica(), quem.getProfissional(), Acao.EDITOU, Entidade.EXERCICIO,
                    original.getId(), "Exercício " + original.getNome() + " editado.");
            return new EscritaExercicioResponse(ExercicioResponse.de(original, usoEmTratamentos(id)), false, null);
        }

        if (exercicios.existsByOrigemIdAndAutorIdAndSituacao(id, usuarioId, Exercicio.Situacao.PROPOSTO)) {
            throw ClinicaErros.propostaPendente();
        }
        Exercicio proposta = new Exercicio();
        proposta.setClinica(quem.getClinica());
        proposta.setAutor(quem.getProfissional());
        proposta.setOrigem(original);
        proposta.setSituacao(Exercicio.Situacao.PROPOSTO);
        requisicao.aplicar(proposta);
        exercicios.save(proposta);

        SolicitacaoExercicio pedido = pedir(quem, proposta, requisicao.mensagem());
        historico.registrar(quem.getClinica(), quem.getProfissional(), Acao.SOLICITOU, Entidade.EXERCICIO,
                original.getId(), quem.getProfissional().getNome() + " propôs alterar o exercício " + original.getNome() + ".");
        return new EscritaExercicioResponse(ExercicioResponse.de(proposta, null), true, pedido.getId());
    }

    /**
     * Excluir tira o exercício do plano de todo tratamento que o usa (a cascata do banco
     * leva as prescrições), e é isso que a zona de exclusão avisa antes, com a contagem.
     */
    @Transactional
    public void excluir(UUID clinicaId, UUID usuarioId, UUID id) {
        ClinProfissional quem = acesso.exigir(clinicaId, usuarioId, Permissao.EXERCICIOS);
        Exercicio exercicio = publicado(clinicaId, id);
        historico.registrar(quem.getClinica(), quem.getProfissional(), Acao.EXCLUIU, Entidade.EXERCICIO,
                exercicio.getId(), "Exercício " + exercicio.getNome() + " excluído.");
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
        return solicitacoes.doSolicitante(usuarioId, EnumSet.of(Solicitacao.Tipo.EXERCICIO)).stream()
                .filter(s -> s.getClinica().getId().equals(clinicaId))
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
        pedido.setSolicitante(quem.getProfissional());
        pedido.setExercicio(proposta);
        pedido.setMensagem(mensagem);
        return solicitacoes.save(pedido);
    }

    private long usoEmTratamentos(UUID exercicioId) {
        ContadorDeUso disponivel = contador.getIfAvailable();
        return disponivel == null ? 0L : disponivel.tratamentosAtivosCom(exercicioId);
    }

    private static boolean ehAutor(Exercicio exercicio, UUID usuarioId) {
        return exercicio.getAutor() != null && exercicio.getAutor().getId().equals(usuarioId);
    }

}
