package com.clinplay.api.modules.treatments.services;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.clinics.errors.ClinicaErros;
import com.clinplay.api.modules.clinics.models.ClinPaciente;
import com.clinplay.api.modules.clinics.models.ClinProfissional;
import com.clinplay.api.modules.clinics.models.EventoHistorico.Acao;
import com.clinplay.api.modules.clinics.models.EventoHistorico.Entidade;
import com.clinplay.api.modules.clinics.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinics.repositories.ClinPacienteRepository;
import com.clinplay.api.modules.clinics.repositories.ClinProfissionalRepository;
import com.clinplay.api.modules.clinics.services.AcessoClinica;
import com.clinplay.api.modules.clinics.services.HistoricoService;
import com.clinplay.api.modules.exercises.models.Exercicio;
import com.clinplay.api.modules.exercises.repositories.ExercicioRepository;
import com.clinplay.api.modules.profiles.models.Fisioterapeuta;
import com.clinplay.api.modules.profiles.models.Paciente;
import com.clinplay.api.modules.shared.Busca;
import com.clinplay.api.modules.shared.dtos.Pagina;
import com.clinplay.api.modules.shared.errors.ApiException;
import com.clinplay.api.modules.treatments.dtos.PrescricaoRequest;
import com.clinplay.api.modules.treatments.dtos.TratamentoRequest;
import com.clinplay.api.modules.treatments.dtos.TratamentoResponse;
import com.clinplay.api.modules.treatments.dtos.TratamentoResumo;
import com.clinplay.api.modules.treatments.models.Prescricao;
import com.clinplay.api.modules.treatments.models.Tratamento;
import com.clinplay.api.modules.treatments.repositories.TratamentoRepository;

import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;

/**
 * Manter tratamentos (RF13).
 *
 * <p>Duas regras atravessam tudo aqui:
 *
 * <ol>
 *   <li><b>Só se atende paciente da mesma clínica.</b> Criar ou editar exige que o
 *       paciente esteja vinculado à clínica NAQUELE momento. A única exceção é CONCLUIR o
 *       tratamento de quem já saiu: fechar o registro não é atender, e sem a exceção o
 *       tratamento ficaria "ativo" para sempre.</li>
 *   <li><b>Cada profissional cuida dos SEUS tratamentos.</b> Ver, editar ou excluir o de
 *       outro exige a permissão de tratamentos. Sem ela, o tratamento alheio responde 404,
 *       como se não existisse: o plano de um paciente não é da conta de quem não o atende.</li>
 * </ol>
 */
@Service
@RequiredArgsConstructor
public class TratamentoService {

    private final TratamentoRepository tratamentos;
    private final ExercicioRepository exercicios;
    private final ClinPacienteRepository pacientes;
    private final ClinProfissionalRepository profissionais;
    private final AcessoClinica acesso;
    private final HistoricoService historico;

    /** {@code todos} pede a visão da clínica inteira, e exige a permissão de tratamentos. */
    @Transactional(readOnly = true)
    public Pagina<TratamentoResumo> listar(UUID clinicaId, UUID usuarioId, String busca, Tratamento.Status status,
            boolean todos, int pagina, int porPagina) {
        if (pagina < 0 || porPagina < 1 || porPagina > 100 || busca.length() > 100) {
            throw ApiException.dadosInvalidos("Confira a busca e a paginação.");
        }
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);
        if (todos && !quem.getPermissoes().permite(Permissao.TRATAMENTOS)) {
            throw ClinicaErros.semPermissao();
        }

        String termo = Busca.termoLike(busca);
        Specification<Tratamento> filtro = (raiz, consulta, cb) -> {
            /* Na consulta da página, `fetch` evita uma ida ao banco por linha para o nome
               do paciente e do profissional. Na de contagem, fetch é proibido, e o mesmo
               caminho vira um join comum. */
            boolean contagem = Long.class.equals(consulta.getResultType());
            @SuppressWarnings("unchecked")
            Join<Tratamento, Paciente> paciente = contagem
                    ? raiz.join("paciente")
                    : (Join<Tratamento, Paciente>) raiz.<Tratamento, Paciente>fetch("paciente");
            if (!contagem) {
                raiz.fetch("profissional", JoinType.LEFT);
            }

            List<Predicate> condicoes = new ArrayList<>();
            condicoes.add(cb.equal(raiz.get("clinica").get("id"), clinicaId));
            if (!todos) {
                condicoes.add(cb.equal(raiz.get("profissional").get("id"), usuarioId));
            }
            if (status != null) {
                condicoes.add(cb.equal(raiz.get("status"), status));
            }
            if (!busca.isBlank()) {
                condicoes.add(cb.or(cb.like(cb.lower(raiz.get("nome")), termo, '\\'),
                        cb.like(cb.lower(paciente.get("nome")), termo, '\\')));
            }
            return cb.and(condicoes.toArray(Predicate[]::new));
        };

        return Pagina.de(tratamentos.findAll(filtro,
                        PageRequest.of(pagina, porPagina, Sort.by(Sort.Direction.DESC, "atualizadoEm")))
                .map(TratamentoResumo::de), pagina, porPagina);
    }

    @Transactional(readOnly = true)
    public TratamentoResponse detalhar(UUID clinicaId, UUID usuarioId, UUID id) {
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);
        return resposta(visivel(clinicaId, id, quem));
    }

    @Transactional
    public TratamentoResponse criar(UUID clinicaId, UUID usuarioId, TratamentoRequest requisicao) {
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);

        Tratamento tratamento = new Tratamento();
        tratamento.setClinica(quem.getClinica());
        tratamento.setProfissional(responsavel(quem, requisicao.profissionalId(), quem.getProfissional()));
        tratamento.setPaciente(pacienteDaClinica(clinicaId, requisicao.pacienteId()));
        aplicar(tratamento, requisicao, clinicaId);
        tratamentos.save(tratamento);

        historico.registrar(quem.getClinica(), quem.getProfissional(), Acao.CRIOU, Entidade.TRATAMENTO,
                tratamento.getId(), "Tratamento " + tratamento.getNome() + " criado para "
                        + tratamento.getPaciente().getNome() + ".");
        return resposta(tratamento);
    }

    @Transactional
    public TratamentoResponse atualizar(UUID clinicaId, UUID usuarioId, UUID id, TratamentoRequest requisicao) {
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);
        Tratamento tratamento = visivel(clinicaId, id, quem);

        tratamento.setProfissional(responsavel(quem, requisicao.profissionalId(), tratamento.getProfissional()));

        boolean mesmoPaciente = tratamento.getPaciente().getId().equals(requisicao.pacienteId());
        boolean soConcluindo = mesmoPaciente && requisicao.status() == Tratamento.Status.CONCLUIDO;
        if (!soConcluindo) {
            tratamento.setPaciente(pacienteDaClinica(clinicaId, requisicao.pacienteId()));
        }

        aplicar(tratamento, requisicao, clinicaId);
        tratamento.setAtualizadoEm(Instant.now());

        historico.registrar(quem.getClinica(), quem.getProfissional(), Acao.EDITOU, Entidade.TRATAMENTO,
                tratamento.getId(), "Tratamento " + tratamento.getNome() + " editado.");
        return resposta(tratamento);
    }

    @Transactional
    public void excluir(UUID clinicaId, UUID usuarioId, UUID id) {
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);
        Tratamento tratamento = visivel(clinicaId, id, quem);
        historico.registrar(quem.getClinica(), quem.getProfissional(), Acao.EXCLUIU, Entidade.TRATAMENTO,
                tratamento.getId(), "Tratamento " + tratamento.getNome() + " de "
                        + tratamento.getPaciente().getNome() + " excluído.");
        tratamentos.delete(tratamento);
    }

    private Tratamento visivel(UUID clinicaId, UUID id, ClinProfissional quem) {
        Tratamento tratamento = tratamentos.daClinica(clinicaId, id).orElseThrow(ClinicaErros::tratamentoNaoEncontrado);
        boolean dele = tratamento.getProfissional() != null
                && tratamento.getProfissional().getId().equals(quem.getProfissional().getId());
        if (!dele && !quem.getPermissoes().permite(Permissao.TRATAMENTOS)) {
            throw ClinicaErros.tratamentoNaoEncontrado();
        }
        return tratamento;
    }

    /**
     * Nulo mantém {@code atual} (que, ao criar, é quem chama). Passar o tratamento a outra
     * pessoa é gerenciar o trabalho dela, e por isso exige a permissão, e a pessoa precisa
     * ser da equipe desta clínica.
     */
    private Fisioterapeuta responsavel(ClinProfissional quem, UUID profissionalId, Fisioterapeuta atual) {
        if (profissionalId == null || (atual != null && profissionalId.equals(atual.getId()))) {
            return atual;
        }
        if (!quem.getPermissoes().permite(Permissao.TRATAMENTOS)
                && !profissionalId.equals(quem.getProfissional().getId())) {
            throw ClinicaErros.semPermissao();
        }
        return profissionais.buscar(quem.getClinica().getId(), profissionalId)
                .map(ClinProfissional::getProfissional)
                .orElseThrow(ClinicaErros::profissionalForaDaClinica);
    }

    private Paciente pacienteDaClinica(UUID clinicaId, UUID pacienteId) {
        return pacientes.buscar(clinicaId, pacienteId)
                .map(ClinPaciente::getPaciente)
                .orElseThrow(ClinicaErros::pacienteForaDaClinica);
    }

    private void aplicar(Tratamento tratamento, TratamentoRequest requisicao, UUID clinicaId) {
        tratamento.setNome(requisicao.nome());
        tratamento.setObjetivo(requisicao.objetivo());
        tratamento.setObservacoes(requisicao.observacoes());
        tratamento.setInicio(requisicao.inicio());
        tratamento.setTerminoPrevisto(requisicao.terminoPrevisto());
        tratamento.setLembreteDiario(requisicao.lembreteDiario());
        tratamento.setStatus(requisicao.status());
        sincronizarPlano(tratamento, requisicao.prescricoes(), clinicaId);
    }

    /**
     * Substitui o plano preservando a IDENTIDADE das prescrições que continuam nele (ver
     * {@link PrescricaoRequest}). Todo exercício precisa estar PUBLICADO na biblioteca desta
     * clínica: um id de outra clínica, ou de uma proposta, recusa o plano inteiro.
     */
    private void sincronizarPlano(Tratamento tratamento, List<PrescricaoRequest> plano, UUID clinicaId) {
        Set<UUID> ids = plano.stream().map(PrescricaoRequest::exercicioId).collect(Collectors.toCollection(HashSet::new));
        Map<UUID, Exercicio> disponiveis = ids.isEmpty() ? Map.of()
                : exercicios.findByClinicaIdAndSituacaoAndIdIn(clinicaId, Exercicio.Situacao.PUBLICADO, ids).stream()
                        .collect(Collectors.toMap(Exercicio::getId, Function.identity()));
        if (disponiveis.size() != ids.size()) {
            throw ClinicaErros.exercicioIndisponivel();
        }

        Map<UUID, Prescricao> atuais = tratamento.getPrescricoes().stream()
                .filter(p -> p.getId() != null)
                .collect(Collectors.toMap(Prescricao::getId, Function.identity()));

        List<Prescricao> novo = new ArrayList<>();
        for (int i = 0; i < plano.size(); i++) {
            PrescricaoRequest item = plano.get(i);
            Prescricao prescricao = item.id() == null ? null : atuais.get(item.id());
            if (prescricao == null) {
                prescricao = new Prescricao();
                prescricao.setTratamento(tratamento);
            }
            prescricao.setExercicio(disponiveis.get(item.exercicioId()));
            prescricao.setOrdem(i);
            prescricao.setConfig(item.config().paraModelo());
            prescricao.setDias(item.dias());
            prescricao.setObservacao(item.observacao());
            novo.add(prescricao);
        }

        /* `clear` + `addAll` na MESMA coleção, nunca troca por uma lista nova: o
           `orphanRemoval` vigia a coleção que o Hibernate entregou, e as prescrições que
           voltam nela não são apagadas; só as que ficaram de fora. */
        tratamento.getPrescricoes().clear();
        tratamento.getPrescricoes().addAll(novo);
    }

    private TratamentoResponse resposta(Tratamento tratamento) {
        return TratamentoResponse.de(tratamento, pacientes.existsByClinicaIdAndPacienteId(
                tratamento.getClinica().getId(), tratamento.getPaciente().getId()));
    }

}
