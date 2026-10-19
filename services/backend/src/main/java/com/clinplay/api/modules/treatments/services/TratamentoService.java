package com.clinplay.api.modules.treatments.services;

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
import com.clinplay.api.modules.clinics.models.EventoHistorico;
import com.clinplay.api.modules.clinics.models.EventoHistorico.TipoEvento;
import com.clinplay.api.modules.clinics.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinics.repositories.ClinPacienteRepository;
import com.clinplay.api.modules.clinics.repositories.ClinProfissionalRepository;
import com.clinplay.api.modules.clinics.services.AcessoClinica;
import com.clinplay.api.modules.clinics.services.HistoricoService;
import com.clinplay.api.modules.exercises.models.Exercicio;
import com.clinplay.api.modules.exercises.repositories.ExercicioRepository;
import com.clinplay.api.modules.profiles.models.Paciente;
import com.clinplay.api.modules.shared.Busca;
import com.clinplay.api.modules.shared.dtos.Pagina;
import com.clinplay.api.modules.shared.errors.ApiException;
import com.clinplay.api.modules.treatments.dtos.PrescricaoRequest;
import com.clinplay.api.modules.treatments.dtos.TratamentoRequest;
import com.clinplay.api.modules.treatments.dtos.TratamentoResponse;
import com.clinplay.api.modules.treatments.dtos.TratamentoResumo;
import com.clinplay.api.modules.treatments.models.Lembrete;
import com.clinplay.api.modules.treatments.models.Prescricao;
import com.clinplay.api.modules.treatments.models.Tratamento;
import com.clinplay.api.modules.treatments.repositories.TratamentoRepository;

import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;

/**
 * Manter tratamentos (RF13).
 *
 * <p>Duas regras atravessam tudo aqui:
 *
 * <ol>
 *   <li><b>Só se atende paciente da mesma clínica.</b> O tratamento aponta para o vínculo
 *       do paciente com a clínica (diagrama), e o vínculo precisa existir para criar ou
 *       editar. Como sair da clínica com tratamento é bloqueado, o vínculo de um tratamento
 *       existente nunca some por baixo dele.</li>
 *   <li><b>Cada profissional cuida dos SEUS tratamentos.</b> Ver, editar, finalizar ou
 *       excluir o de outro exige a permissão de tratamentos. Sem ela, o tratamento alheio
 *       responde 404, como se não existisse.</li>
 * </ol>
 *
 * <p>Finalizar é levar a progressão a 100% (decisão do grupo): o diagrama não tem status.
 */
@Service
@RequiredArgsConstructor
public class TratamentoService {

    public enum Situacao { EM_ANDAMENTO, FINALIZADO }

    private final TratamentoRepository tratamentos;
    private final ExercicioRepository exercicios;
    private final ClinPacienteRepository pacientes;
    private final ClinProfissionalRepository profissionais;
    private final AcessoClinica acesso;
    private final HistoricoService historico;

    /** {@code todos} pede a visão da clínica inteira, e exige a permissão de tratamentos. */
    @Transactional(readOnly = true)
    public Pagina<TratamentoResumo> listar(UUID clinicaId, UUID usuarioId, String busca, Situacao situacao,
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
            /* Na consulta da página, `fetch` evita uma ida ao banco por linha para os nomes
               do paciente e do profissional. Na de contagem, fetch é proibido, e o mesmo
               caminho vira um join comum. */
            boolean contagem = Long.class.equals(consulta.getResultType());
            Join<Tratamento, ClinProfissional> conduz = contagem ? raiz.join("clinProfissional")
                    : (Join<Tratamento, ClinProfissional>) raiz.<Tratamento, ClinProfissional>fetch("clinProfissional");
            Join<Tratamento, ClinPaciente> recebe = contagem ? raiz.join("clinPaciente")
                    : (Join<Tratamento, ClinPaciente>) raiz.<Tratamento, ClinPaciente>fetch("clinPaciente");
            Join<ClinPaciente, Paciente> paciente = contagem ? recebe.join("paciente")
                    : (Join<ClinPaciente, Paciente>) recebe.<ClinPaciente, Paciente>fetch("paciente");
            if (!contagem) {
                conduz.fetch("profissional");
            }

            List<Predicate> condicoes = new ArrayList<>();
            condicoes.add(cb.equal(conduz.get("clinica").get("id"), clinicaId));
            if (!todos) {
                condicoes.add(cb.equal(conduz.get("profissional").get("id"), usuarioId));
            }
            if (situacao == Situacao.FINALIZADO) {
                condicoes.add(cb.ge(raiz.get("progressao"), Tratamento.PROGRESSAO_FINAL));
            } else if (situacao == Situacao.EM_ANDAMENTO) {
                condicoes.add(cb.lt(raiz.get("progressao"), Tratamento.PROGRESSAO_FINAL));
            }
            if (!busca.isBlank()) {
                condicoes.add(cb.or(cb.like(cb.lower(raiz.get("descricao")), termo, '\\'),
                        cb.like(cb.lower(paciente.get("nome")), termo, '\\')));
            }
            return cb.and(condicoes.toArray(Predicate[]::new));
        };

        return Pagina.de(tratamentos.findAll(filtro,
                        PageRequest.of(pagina, porPagina, Sort.by(Sort.Direction.DESC, "inicio")))
                .map(TratamentoResumo::de), pagina, porPagina);
    }

    @Transactional(readOnly = true)
    public TratamentoResponse detalhar(UUID clinicaId, UUID usuarioId, UUID id) {
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);
        return TratamentoResponse.de(visivel(clinicaId, id, quem));
    }

    @Transactional
    public TratamentoResponse criar(UUID clinicaId, UUID usuarioId, TratamentoRequest requisicao) {
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);

        Tratamento tratamento = new Tratamento();
        tratamento.setClinProfissional(responsavel(quem, requisicao.profissionalId(), quem));
        tratamento.setClinPaciente(vinculoDoPaciente(clinicaId, requisicao.pacienteId()));
        aplicar(tratamento, requisicao, clinicaId);
        tratamentos.save(tratamento);

        historico.registrar(quem.getClinica(), quem, TipoEvento.CRIOU, EventoHistorico.TRATAMENTO,
                "Tratamento de " + tratamento.getClinPaciente().getPaciente().getNome() + " criado.");
        return TratamentoResponse.de(tratamento);
    }

    @Transactional
    public TratamentoResponse atualizar(UUID clinicaId, UUID usuarioId, UUID id, TratamentoRequest requisicao) {
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);
        Tratamento tratamento = visivel(clinicaId, id, quem);

        tratamento.setClinProfissional(responsavel(quem, requisicao.profissionalId(), tratamento.getClinProfissional()));
        if (!tratamento.getClinPaciente().getPaciente().getId().equals(requisicao.pacienteId())) {
            tratamento.setClinPaciente(vinculoDoPaciente(clinicaId, requisicao.pacienteId()));
        }
        aplicar(tratamento, requisicao, clinicaId);

        historico.registrar(quem.getClinica(), quem, TipoEvento.EDITOU, EventoHistorico.TRATAMENTO,
                "Tratamento de " + tratamento.getClinPaciente().getPaciente().getNome() + " editado.");
        return TratamentoResponse.de(tratamento);
    }

    /** Finalizar é levar a progressão a 100%. O tratamento continua guardado e legível. */
    @Transactional
    public TratamentoResponse finalizar(UUID clinicaId, UUID usuarioId, UUID id) {
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);
        Tratamento tratamento = visivel(clinicaId, id, quem);
        if (!tratamento.isFinalizado()) {
            tratamento.finalizar();
            historico.registrar(quem.getClinica(), quem, TipoEvento.FINALIZOU, EventoHistorico.TRATAMENTO,
                    "Tratamento de " + tratamento.getClinPaciente().getPaciente().getNome() + " finalizado.");
        }
        return TratamentoResponse.de(tratamento);
    }

    @Transactional
    public void excluir(UUID clinicaId, UUID usuarioId, UUID id) {
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);
        Tratamento tratamento = visivel(clinicaId, id, quem);
        historico.registrar(quem.getClinica(), quem, TipoEvento.EXCLUIU, EventoHistorico.TRATAMENTO,
                "Tratamento de " + tratamento.getClinPaciente().getPaciente().getNome() + " excluído.");
        tratamentos.delete(tratamento);
    }

    private Tratamento visivel(UUID clinicaId, UUID id, ClinProfissional quem) {
        Tratamento tratamento = tratamentos.daClinica(clinicaId, id).orElseThrow(ClinicaErros::tratamentoNaoEncontrado);
        boolean dele = tratamento.getClinProfissional().getId().equals(quem.getId());
        if (!dele && !quem.getPermissoes().permite(Permissao.TRATAMENTOS)) {
            throw ClinicaErros.tratamentoNaoEncontrado();
        }
        return tratamento;
    }

    /**
     * Nulo mantém {@code atual} (que, ao criar, é quem chama). Passar o tratamento a outra
     * pessoa é gerenciar o trabalho dela: exige a permissão, e a pessoa precisa ser da
     * equipe desta clínica. É também o caminho para um profissional poder sair da clínica.
     */
    private ClinProfissional responsavel(ClinProfissional quem, UUID profissionalId, ClinProfissional atual) {
        if (profissionalId == null || profissionalId.equals(atual.getProfissional().getId())) {
            return atual;
        }
        if (!quem.getPermissoes().permite(Permissao.TRATAMENTOS)
                && !profissionalId.equals(quem.getProfissional().getId())) {
            throw ClinicaErros.semPermissao();
        }
        return profissionais.buscar(quem.getClinica().getId(), profissionalId)
                .orElseThrow(ClinicaErros::profissionalForaDaClinica);
    }

    private ClinPaciente vinculoDoPaciente(UUID clinicaId, UUID pacienteId) {
        return pacientes.buscar(clinicaId, pacienteId).orElseThrow(ClinicaErros::pacienteForaDaClinica);
    }

    private void aplicar(Tratamento tratamento, TratamentoRequest requisicao, UUID clinicaId) {
        tratamento.setInicio(requisicao.inicio());
        tratamento.setDescricao(requisicao.descricao());
        tratamento.setValor(requisicao.valor());
        tratamento.setDataRetorno(requisicao.dataRetorno());
        if (tratamento.getLembrete() == null) {
            tratamento.setLembrete(new Lembrete(tratamento, requisicao.lembrete().sequencia(), requisicao.lembrete().exercicios()));
        } else {
            tratamento.getLembrete().setSequencia(requisicao.lembrete().sequencia());
            tratamento.getLembrete().setExercicios(requisicao.lembrete().exercicios());
        }
        sincronizarPlano(tratamento, requisicao.prescricoes(), clinicaId);
    }

    /**
     * Substitui o plano preservando a IDENTIDADE das prescrições que continuam nele. Todo
     * exercício precisa estar PUBLICADO na biblioteca desta clínica: um id de outra clínica,
     * ou de uma proposta, recusa o plano inteiro.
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
        for (PrescricaoRequest item : plano) {
            Prescricao prescricao = item.id() == null ? null : atuais.get(item.id());
            if (prescricao == null) {
                prescricao = new Prescricao();
                prescricao.setTratamento(tratamento);
            }
            prescricao.setExercicio(disponiveis.get(item.exercicioId()));
            prescricao.setCustomizacao(item.customizacao().paraModelo());
            prescricao.setObservacao(item.observacao());
            novo.add(prescricao);
        }

        /* `clear` + `addAll` na MESMA coleção: o `orphanRemoval` vigia a coleção que o
           Hibernate entregou, e as prescrições que voltam nela não são apagadas. */
        tratamento.getPrescricoes().clear();
        tratamento.getPrescricoes().addAll(novo);
    }

}
