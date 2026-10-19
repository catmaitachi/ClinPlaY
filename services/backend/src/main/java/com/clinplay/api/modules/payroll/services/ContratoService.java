package com.clinplay.api.modules.payroll.services;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.clinics.errors.ClinicaErros;
import com.clinplay.api.modules.clinics.models.ClinProfissional;
import com.clinplay.api.modules.clinics.models.EventoHistorico.TipoEvento;
import com.clinplay.api.modules.clinics.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinics.repositories.ClinProfissionalRepository;
import com.clinplay.api.modules.clinics.services.AcessoClinica;
import com.clinplay.api.modules.payroll.dtos.ContratoRequest;
import com.clinplay.api.modules.payroll.dtos.FuncionarioResponse;
import com.clinplay.api.modules.payroll.errors.FolhaErros;
import com.clinplay.api.modules.payroll.models.Contracheque;
import com.clinplay.api.modules.payroll.models.ContratoTrabalho;
import com.clinplay.api.modules.payroll.repositories.ContrachequeRepository;
import com.clinplay.api.modules.payroll.repositories.ContratoTrabalhoRepository;
import com.clinplay.api.modules.payroll.repositories.LancamentoFolhaRepository;

import lombok.RequiredArgsConstructor;

/**
 * Os contratos de trabalho da equipe: o mínimo para a folha existir.
 *
 * <p>Não é um requisito da lista (nenhum RF diz "manter contrato"), e existe porque sem ele
 * nenhum dos três requisitos da folha que dependem de salário (descontos, benefícios e
 * rescisão) teria sobre o que calcular. É o "cadeia mínima real" combinado com o Davi:
 * cargo, salário base e admissão, como no diagrama. A demissão NÃO se edita aqui; ela é
 * consequência da rescisão (RF27), e contrato encerrado não muda mais: o salário dele é a
 * base da conta que a rescisão já fez.
 *
 * <p>Toda operação começa pelo {@link AcessoClinica} com a permissão de folha: salário é o
 * dado mais sensível que a clínica guarda sobre quem trabalha nela.
 */
@Service
@RequiredArgsConstructor
public class ContratoService {

    private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");
    private static final LocalDate ADMISSAO_MINIMA = LocalDate.of(1950, 1, 1);

    private final AcessoClinica acesso;
    private final ClinProfissionalRepository profissionais;
    private final ContratoTrabalhoRepository contratos;
    private final ContrachequeRepository contracheques;
    private final LancamentoFolhaRepository lancamentos;
    private final HistoricoDaFolha historico;

    /** A equipe inteira, com o contrato de quem tem um. Ver {@link FuncionarioResponse}. */
    @Transactional(readOnly = true)
    public List<FuncionarioResponse> listar(UUID clinicaId, UUID usuarioId) {
        acesso.exigir(clinicaId, usuarioId, Permissao.FOLHA);
        Map<UUID, ContratoTrabalho> porVinculo = contratos.daClinica(clinicaId).stream()
                .collect(Collectors.toMap(c -> c.getClinProfissional().getId(), Function.identity()));
        return profissionais.daClinica(clinicaId).stream()
                .map(v -> FuncionarioResponse.de(v, porVinculo.get(v.getId())))
                .toList();
    }

    /**
     * Cria ou substitui o contrato de um vínculo (PUT idempotente: o vínculo tem no máximo um).
     *
     * <p>Mudar o salário refaz os contracheques das folhas ABERTAS deste contrato, que leem
     * o salário do contrato. Se o salário novo não cobrir os descontos já lançados num deles,
     * a mudança inteira é recusada, pelo mesmo motivo de um desconto que não cabe: líquido
     * negativo não é um estado que a folha possa fechar.
     */
    @Transactional
    public FuncionarioResponse salvar(UUID clinicaId, UUID usuarioId, UUID vinculoId, ContratoRequest requisicao) {
        ClinProfissional quem = acesso.exigir(clinicaId, usuarioId, Permissao.FOLHA);
        ClinProfissional vinculo = daClinica(clinicaId, vinculoId);
        LocalDate hoje = LocalDate.now(FUSO);
        if (requisicao.admissao().isBefore(ADMISSAO_MINIMA) || requisicao.admissao().isAfter(hoje.plusYears(1))) {
            throw FolhaErros.admissaoInvalida();
        }

        ContratoTrabalho contrato = contratos.findByClinProfissionalId(vinculoId).orElse(null);
        boolean novo = contrato == null;
        if (novo) {
            contrato = new ContratoTrabalho(vinculo);
        } else if (contrato.getDemissao() != null) {
            throw FolhaErros.contratoEncerrado();
        }
        contrato.setCargo(requisicao.cargo().trim());
        contrato.setSalarioBase(requisicao.salarioBase());
        contrato.setAdmissao(requisicao.admissao());

        if (novo) {
            contratos.save(contrato);
        } else {
            recalcularAbertos(contrato);
        }
        historico.contrato(quem, novo ? TipoEvento.CRIOU : TipoEvento.EDITOU, vinculo.getProfissional().getNome());
        return FuncionarioResponse.de(vinculo, contrato);
    }

    /**
     * Só sai o contrato que nunca entrou numa folha e que não foi encerrado: contracheque e
     * rescisão são registro do que foi pago. Sem a segunda trava, a rescisão (que tira o
     * contracheque do mês do desligamento) deixaria o contrato livre, e excluí-lo levaria a
     * rescisão junto pela cascata.
     */
    @Transactional
    public void excluir(UUID clinicaId, UUID usuarioId, UUID vinculoId) {
        ClinProfissional quem = acesso.exigir(clinicaId, usuarioId, Permissao.FOLHA);
        ClinProfissional vinculo = daClinica(clinicaId, vinculoId);
        ContratoTrabalho contrato = contratos.findByClinProfissionalId(vinculoId)
                .orElseThrow(FolhaErros::contratoNaoEncontrado);
        if (contrato.getDemissao() != null) {
            throw FolhaErros.contratoEncerrado();
        }
        if (contracheques.existsByContratoId(contrato.getId())) {
            throw FolhaErros.contratoEmUso();
        }
        contratos.delete(contrato);
        historico.contrato(quem, TipoEvento.EXCLUIU, vinculo.getProfissional().getNome());
    }

    private void recalcularAbertos(ContratoTrabalho contrato) {
        for (Contracheque contracheque : contracheques.abertosDoContratoParaEscrita(contrato.getId())) {
            contracheque.recalcular(lancamentos.findByContrachequeId(contracheque.getId()));
            if (contracheque.getValorLiquido().signum() < 0) {
                throw FolhaErros.liquidoNegativo(HistoricoDaFolha.nome(contracheque.getFolha().getCompetencia()));
            }
        }
    }

    /** O vínculo pelo par: um id de equipe de OUTRA clínica responde como inexistente. */
    private ClinProfissional daClinica(UUID clinicaId, UUID vinculoId) {
        return profissionais.findById(vinculoId)
                .filter(v -> v.getClinica().getId().equals(clinicaId))
                .orElseThrow(ClinicaErros::membroNaoEncontrado);
    }

}
