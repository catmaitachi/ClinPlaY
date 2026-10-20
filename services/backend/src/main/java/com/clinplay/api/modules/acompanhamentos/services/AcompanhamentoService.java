package com.clinplay.api.modules.acompanhamentos.services;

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

import com.clinplay.api.modules.clinicas.errors.ClinicaErros;
import com.clinplay.api.modules.clinicas.models.ClinPaciente;
import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.EventoHistorico;
import com.clinplay.api.modules.clinicas.models.EventoHistorico.TipoEvento;
import com.clinplay.api.modules.clinicas.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinicas.repositories.ClinPacienteRepository;
import com.clinplay.api.modules.clinicas.repositories.ClinProfissionalRepository;
import com.clinplay.api.modules.clinicas.services.AcessoClinica;
import com.clinplay.api.modules.clinicas.services.HistoricoService;
import com.clinplay.api.modules.exercicios.models.Exercicio;
import com.clinplay.api.modules.exercicios.repositories.ExercicioRepository;
import com.clinplay.api.modules.profiles.models.Paciente;
import com.clinplay.api.modules.shared.Busca;
import com.clinplay.api.modules.shared.dtos.Pagina;
import com.clinplay.api.modules.shared.errors.ApiException;
import com.clinplay.api.modules.acompanhamentos.dtos.PrescricaoRequest;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoRequest;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoResponse;
import com.clinplay.api.modules.acompanhamentos.dtos.AcompanhamentoResumo;
import com.clinplay.api.modules.acompanhamentos.models.Lembrete;
import com.clinplay.api.modules.acompanhamentos.models.Prescricao;
import com.clinplay.api.modules.acompanhamentos.models.Acompanhamento;
import com.clinplay.api.modules.acompanhamentos.repositories.AcompanhamentoRepository;

import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;

/**
 * Manter acompanhamentos (RF13).
 *
 * <p>Duas regras atravessam tudo aqui:
 *
 * <ol>
 *   <li><b>Só se atende paciente da mesma clínica.</b> O acompanhamento aponta para o vínculo
 *       do paciente com a clínica (diagrama), e o vínculo precisa existir para criar ou
 *       editar. Como sair da clínica com acompanhamento é bloqueado, o vínculo de um acompanhamento
 *       existente nunca some por baixo dele.</li>
 *   <li><b>Cada profissional cuida dos SEUS acompanhamentos.</b> Ver, editar, finalizar ou
 *       excluir o de outro exige a permissão de acompanhamentos. Sem ela, o acompanhamento alheio
 *       responde 404, como se não existisse.</li>
 * </ol>
 *
 * <p>Finalizar é levar a progressão a 100% (decisão do grupo): o diagrama não tem status.
 */
@Service
@RequiredArgsConstructor
public class AcompanhamentoService {

    public enum Situacao { EM_ANDAMENTO, FINALIZADO }

    private final AcompanhamentoRepository acompanhamentos;
    private final ExercicioRepository exercicios;
    private final ClinPacienteRepository pacientes;
    private final ClinProfissionalRepository profissionais;
    private final AcessoClinica acesso;
    private final HistoricoService historico;

    /** {@code todos} pede a visão da clínica inteira, e exige a permissão de acompanhamentos. */
    @Transactional(readOnly = true)
    public Pagina<AcompanhamentoResumo> listar(UUID clinicaId, UUID usuarioId, String busca, Situacao situacao,
            boolean todos, int pagina, int porPagina) {
        if (pagina < 0 || porPagina < 1 || porPagina > 100 || busca.length() > 100) {
            throw ApiException.dadosInvalidos("Confira a busca e a paginação.");
        }
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);
        if (todos && !quem.getPermissoes().permite(Permissao.ACOMPANHAMENTOS)) {
            throw ClinicaErros.semPermissao();
        }

        String termo = Busca.termoLike(busca);
        Specification<Acompanhamento> filtro = (raiz, consulta, cb) -> {
            /* Na consulta da página, `fetch` evita uma ida ao banco por linha para os nomes
               do paciente e do profissional. Na de contagem, fetch é proibido, e o mesmo
               caminho vira um join comum. */
            boolean contagem = Long.class.equals(consulta.getResultType());
            Join<Acompanhamento, ClinProfissional> conduz = contagem ? raiz.join("clinProfissional")
                    : (Join<Acompanhamento, ClinProfissional>) raiz.<Acompanhamento, ClinProfissional>fetch("clinProfissional");
            Join<Acompanhamento, ClinPaciente> recebe = contagem ? raiz.join("clinPaciente")
                    : (Join<Acompanhamento, ClinPaciente>) raiz.<Acompanhamento, ClinPaciente>fetch("clinPaciente");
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
                condicoes.add(cb.ge(raiz.get("progressao"), Acompanhamento.PROGRESSAO_FINAL));
            } else if (situacao == Situacao.EM_ANDAMENTO) {
                condicoes.add(cb.lt(raiz.get("progressao"), Acompanhamento.PROGRESSAO_FINAL));
            }
            if (!busca.isBlank()) {
                condicoes.add(cb.or(cb.like(cb.lower(raiz.get("descricao")), termo, '\\'),
                        cb.like(cb.lower(paciente.get("nome")), termo, '\\')));
            }
            return cb.and(condicoes.toArray(Predicate[]::new));
        };

        return Pagina.de(acompanhamentos.findAll(filtro,
                        PageRequest.of(pagina, porPagina, Sort.by(Sort.Direction.DESC, "inicio")))
                .map(AcompanhamentoResumo::de), pagina, porPagina);
    }

    @Transactional(readOnly = true)
    public AcompanhamentoResponse detalhar(UUID clinicaId, UUID usuarioId, UUID id) {
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);
        return AcompanhamentoResponse.de(visivel(clinicaId, id, quem));
    }

    @Transactional
    public AcompanhamentoResponse criar(UUID clinicaId, UUID usuarioId, AcompanhamentoRequest requisicao) {
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);

        Acompanhamento acompanhamento = new Acompanhamento();
        acompanhamento.setClinProfissional(responsavel(quem, requisicao.profissionalId(), quem));
        acompanhamento.setClinPaciente(vinculoDoPaciente(clinicaId, requisicao.pacienteId()));
        aplicar(acompanhamento, requisicao, clinicaId);
        acompanhamentos.save(acompanhamento);

        historico.registrar(quem.getClinica(), quem, TipoEvento.CRIOU, EventoHistorico.ACOMPANHAMENTO,
                "Acompanhamento de " + acompanhamento.getClinPaciente().getPaciente().getNome() + " criado.");
        return AcompanhamentoResponse.de(acompanhamento);
    }

    @Transactional
    public AcompanhamentoResponse atualizar(UUID clinicaId, UUID usuarioId, UUID id, AcompanhamentoRequest requisicao) {
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);
        Acompanhamento acompanhamento = visivel(clinicaId, id, quem);

        acompanhamento.setClinProfissional(responsavel(quem, requisicao.profissionalId(), acompanhamento.getClinProfissional()));
        if (!acompanhamento.getClinPaciente().getPaciente().getId().equals(requisicao.pacienteId())) {
            acompanhamento.setClinPaciente(vinculoDoPaciente(clinicaId, requisicao.pacienteId()));
        }
        aplicar(acompanhamento, requisicao, clinicaId);

        historico.registrar(quem.getClinica(), quem, TipoEvento.EDITOU, EventoHistorico.ACOMPANHAMENTO,
                "Acompanhamento de " + acompanhamento.getClinPaciente().getPaciente().getNome() + " editado.");
        return AcompanhamentoResponse.de(acompanhamento);
    }

    /** Finalizar é levar a progressão a 100%. O acompanhamento continua guardado e legível. */
    @Transactional
    public AcompanhamentoResponse finalizar(UUID clinicaId, UUID usuarioId, UUID id) {
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);
        Acompanhamento acompanhamento = visivel(clinicaId, id, quem);
        if (!acompanhamento.isFinalizado()) {
            acompanhamento.finalizar();
            historico.registrar(quem.getClinica(), quem, TipoEvento.FINALIZOU, EventoHistorico.ACOMPANHAMENTO,
                    "Acompanhamento de " + acompanhamento.getClinPaciente().getPaciente().getNome() + " finalizado.");
        }
        return AcompanhamentoResponse.de(acompanhamento);
    }

    @Transactional
    public void excluir(UUID clinicaId, UUID usuarioId, UUID id) {
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);
        Acompanhamento acompanhamento = visivel(clinicaId, id, quem);
        historico.registrar(quem.getClinica(), quem, TipoEvento.EXCLUIU, EventoHistorico.ACOMPANHAMENTO,
                "Acompanhamento de " + acompanhamento.getClinPaciente().getPaciente().getNome() + " excluído.");
        acompanhamentos.delete(acompanhamento);
    }

    private Acompanhamento visivel(UUID clinicaId, UUID id, ClinProfissional quem) {
        Acompanhamento acompanhamento = acompanhamentos.daClinica(clinicaId, id).orElseThrow(ClinicaErros::acompanhamentoNaoEncontrado);
        boolean dele = acompanhamento.getClinProfissional().getId().equals(quem.getId());
        if (!dele && !quem.getPermissoes().permite(Permissao.ACOMPANHAMENTOS)) {
            throw ClinicaErros.acompanhamentoNaoEncontrado();
        }
        return acompanhamento;
    }

    /**
     * Nulo mantém {@code atual} (que, ao criar, é quem chama). Passar o acompanhamento a outra
     * pessoa é gerenciar o trabalho dela: exige a permissão, e a pessoa precisa ser da
     * equipe desta clínica. É também o caminho para um profissional poder sair da clínica.
     */
    private ClinProfissional responsavel(ClinProfissional quem, UUID profissionalId, ClinProfissional atual) {
        if (profissionalId == null || profissionalId.equals(atual.getProfissional().getId())) {
            return atual;
        }
        if (!quem.getPermissoes().permite(Permissao.ACOMPANHAMENTOS)
                && !profissionalId.equals(quem.getProfissional().getId())) {
            throw ClinicaErros.semPermissao();
        }
        return profissionais.buscar(quem.getClinica().getId(), profissionalId)
                .orElseThrow(ClinicaErros::profissionalForaDaClinica);
    }

    private ClinPaciente vinculoDoPaciente(UUID clinicaId, UUID pacienteId) {
        return pacientes.buscar(clinicaId, pacienteId).orElseThrow(ClinicaErros::pacienteForaDaClinica);
    }

    private void aplicar(Acompanhamento acompanhamento, AcompanhamentoRequest requisicao, UUID clinicaId) {
        acompanhamento.setInicio(requisicao.inicio());
        acompanhamento.setDescricao(requisicao.descricao());
        acompanhamento.setValor(requisicao.valor());
        acompanhamento.setDataRetorno(requisicao.dataRetorno());
        if (acompanhamento.getLembrete() == null) {
            acompanhamento.setLembrete(new Lembrete(acompanhamento, requisicao.lembrete().sequencia(), requisicao.lembrete().exercicios()));
        } else {
            acompanhamento.getLembrete().setSequencia(requisicao.lembrete().sequencia());
            acompanhamento.getLembrete().setExercicios(requisicao.lembrete().exercicios());
        }
        sincronizarPlano(acompanhamento, requisicao.prescricoes(), clinicaId);
    }

    /**
     * Substitui o plano preservando a IDENTIDADE das prescrições que continuam nele. Todo
     * exercício precisa estar PUBLICADO na biblioteca desta clínica: um id de outra clínica,
     * ou de uma proposta, recusa o plano inteiro.
     */
    private void sincronizarPlano(Acompanhamento acompanhamento, List<PrescricaoRequest> plano, UUID clinicaId) {
        Set<UUID> ids = plano.stream().map(PrescricaoRequest::exercicioId).collect(Collectors.toCollection(HashSet::new));
        Map<UUID, Exercicio> disponiveis = ids.isEmpty() ? Map.of()
                : exercicios.findByClinicaIdAndSituacaoAndIdIn(clinicaId, Exercicio.Situacao.PUBLICADO, ids).stream()
                        .collect(Collectors.toMap(Exercicio::getId, Function.identity()));
        if (disponiveis.size() != ids.size()) {
            throw ClinicaErros.exercicioIndisponivel();
        }

        Map<UUID, Prescricao> atuais = acompanhamento.getPrescricoes().stream()
                .filter(p -> p.getId() != null)
                .collect(Collectors.toMap(Prescricao::getId, Function.identity()));

        List<Prescricao> novo = new ArrayList<>();
        for (PrescricaoRequest item : plano) {
            Prescricao prescricao = item.id() == null ? null : atuais.get(item.id());
            if (prescricao == null) {
                prescricao = new Prescricao();
                prescricao.setAcompanhamento(acompanhamento);
            }
            prescricao.setExercicio(disponiveis.get(item.exercicioId()));
            prescricao.setCustomizacao(item.customizacao().paraModelo());
            prescricao.setObservacao(item.observacao());
            novo.add(prescricao);
        }

        /* `clear` + `addAll` na MESMA coleção: o `orphanRemoval` vigia a coleção que o
           Hibernate entregou, e as prescrições que voltam nela não são apagadas. */
        acompanhamento.getPrescricoes().clear();
        acompanhamento.getPrescricoes().addAll(novo);
    }

}
