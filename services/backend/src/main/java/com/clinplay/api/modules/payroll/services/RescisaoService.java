package com.clinplay.api.modules.payroll.services;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.clinics.errors.ClinicaErros;
import com.clinplay.api.modules.clinics.models.ClinProfissional;
import com.clinplay.api.modules.clinics.models.EventoHistorico.TipoEvento;
import com.clinplay.api.modules.clinics.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinics.repositories.ClinProfissionalRepository;
import com.clinplay.api.modules.clinics.services.AcessoClinica;
import com.clinplay.api.modules.payroll.dtos.RescisaoRequest;
import com.clinplay.api.modules.payroll.dtos.RescisaoResponse;
import com.clinplay.api.modules.payroll.errors.FolhaErros;
import com.clinplay.api.modules.payroll.models.Contracheque;
import com.clinplay.api.modules.payroll.models.ContratoTrabalho;
import com.clinplay.api.modules.payroll.models.LancamentoFolha;
import com.clinplay.api.modules.payroll.models.Rescisao;
import com.clinplay.api.modules.payroll.models.enums.MotivoRescisao;
import com.clinplay.api.modules.payroll.repositories.ContrachequeRepository;
import com.clinplay.api.modules.payroll.repositories.ContratoTrabalhoRepository;
import com.clinplay.api.modules.payroll.repositories.LancamentoFolhaRepository;
import com.clinplay.api.modules.payroll.repositories.RescisaoRepository;

import lombok.RequiredArgsConstructor;

/**
 * Manter rescisões contratuais (RF27): simular, registrar, recalcular e desfazer.
 *
 * <p><b>Simular não grava nada</b>, e existe porque registrar tem consequência: o contrato
 * ganha a data de demissão e sai das folhas a partir do mês do desligamento. Quem calcula vê
 * os quatro valores antes de decidir.
 *
 * <p><b>Registrar encerra o contrato.</b> A demissão é a data do desligamento, o contrato
 * deixa de aceitar edição ({@code CONTRATO_ENCERRADO}) e o contracheque do mês do
 * desligamento em folha aberta sai, porque o saldo de salário passa a ser pago na rescisão.
 * Desfazer devolve o contrato à vigência; quem quiser o contracheque de volta abre a folha
 * daquele mês de novo, o que a completa.
 *
 * <p><b>O desligamento não cai num mês já fechado</b> (RF28): o contracheque fechado pagou o
 * mês inteiro, e a rescisão pagaria os mesmos dias de novo como saldo de salário. A recusa
 * vem já na simulação, para quem calcula saber antes de preencher o resto.
 */
@Service
@RequiredArgsConstructor
public class RescisaoService {

    private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");
    /** O desligamento pode ser registrado com antecedência (aviso trabalhado), até este limite. */
    private static final int DIAS_A_FRENTE = 90;

    private final AcessoClinica acesso;
    private final ClinProfissionalRepository profissionais;
    private final ContratoTrabalhoRepository contratos;
    private final RescisaoRepository rescisoes;
    private final ContrachequeRepository contracheques;
    private final LancamentoFolhaRepository lancamentos;
    private final HistoricoDaFolha historico;

    @Transactional(readOnly = true)
    public List<RescisaoResponse> listar(UUID clinicaId, UUID usuarioId) {
        acesso.exigir(clinicaId, usuarioId, Permissao.FOLHA);
        return rescisoes.daClinica(clinicaId).stream().map(RescisaoResponse::de).toList();
    }

    /** A conta, sem gravar: {@code id} nulo na resposta. */
    @Transactional(readOnly = true)
    public RescisaoResponse simular(UUID clinicaId, UUID usuarioId, UUID vinculoId, RescisaoRequest requisicao) {
        acesso.exigir(clinicaId, usuarioId, Permissao.FOLHA);
        ContratoTrabalho contrato = contratoDe(clinicaId, vinculoId);
        Rescisao simulada = new Rescisao(contrato);
        aplicar(simulada, contrato, requisicao);
        calcular(simulada, contrato);
        return RescisaoResponse.de(simulada);
    }

    /** Registra ou recalcula (PUT idempotente: o contrato tem no máximo uma rescisão). */
    @Transactional
    public RescisaoResponse salvar(UUID clinicaId, UUID usuarioId, UUID vinculoId, RescisaoRequest requisicao) {
        ClinProfissional quem = acesso.exigir(clinicaId, usuarioId, Permissao.FOLHA);
        ContratoTrabalho contrato = contratoDe(clinicaId, vinculoId);
        Rescisao rescisao = rescisoes.findByContratoId(contrato.getId()).orElse(null);
        boolean nova = rescisao == null;
        if (nova) {
            rescisao = new Rescisao(contrato);
        }
        aplicar(rescisao, contrato, requisicao);
        calcular(rescisao, contrato);
        tirarDasFolhasAbertas(contrato, YearMonth.from(requisicao.desligamentoEm()));
        contrato.setDemissao(requisicao.desligamentoEm());
        if (nova) {
            rescisoes.save(rescisao);
        }
        historico.rescisao(quem, nova ? TipoEvento.CRIOU : TipoEvento.EDITOU, nome(contrato));
        return RescisaoResponse.de(rescisao);
    }

    @Transactional
    public void excluir(UUID clinicaId, UUID usuarioId, UUID vinculoId) {
        ClinProfissional quem = acesso.exigir(clinicaId, usuarioId, Permissao.FOLHA);
        ContratoTrabalho contrato = contratoDe(clinicaId, vinculoId);
        Rescisao rescisao = rescisoes.findByContratoId(contrato.getId()).orElseThrow(FolhaErros::rescisaoNaoEncontrada);
        rescisoes.delete(rescisao);
        contrato.setDemissao(null);
        historico.rescisao(quem, TipoEvento.EXCLUIU, nome(contrato));
    }

    /**
     * O contracheque do mês do desligamento em diante, em folha aberta, sai: a rescisão paga o
     * saldo de salário desse mês. Só o vazio sai sozinho; o que tem lançamento é recusado,
     * porque apagá-lo levaria junto um desconto ou um benefício que alguém lançou de propósito.
     * Folha fechada não muda: é o registro do que foi pago.
     */
    private void tirarDasFolhasAbertas(ContratoTrabalho contrato, YearMonth mesDoDesligamento) {
        for (Contracheque contracheque : contracheques.abertosDoContratoParaEscrita(contrato.getId())) {
            YearMonth competencia = contracheque.getFolha().getCompetencia();
            if (competencia.isBefore(mesDoDesligamento)) {
                continue;
            }
            if (!lancamentos.findByContrachequeId(contracheque.getId()).isEmpty()) {
                throw FolhaErros.contrachequeComLancamentos(HistoricoDaFolha.nome(competencia));
            }
            contracheques.delete(contracheque);
        }
    }

    /**
     * A conta, com o que ela precisa das folhas fechadas do contrato: a recusa do mês fechado
     * e, quando o saldo do FGTS é estimado, o FGTS de cada mês já pago.
     */
    private void calcular(Rescisao rescisao, ContratoTrabalho contrato) {
        List<Contracheque> fechados = contracheques.fechadosDoContrato(contrato.getId());
        recusarMesFechado(fechados, YearMonth.from(rescisao.getDesligamentoEm()));
        rescisao.calcular(rescisao.isSaldoFgtsEstimado() ? fgtsPorMes(fechados) : Map.of());
    }

    /** O mês do desligamento, ou um depois dele, já tem contracheque fechado: ver o cabeçalho. */
    private static void recusarMesFechado(List<Contracheque> fechados, YearMonth mesDoDesligamento) {
        fechados.stream()
                .map(c -> c.getFolha().getCompetencia())
                .filter(competencia -> !competencia.isBefore(mesDoDesligamento))
                .max(YearMonth::compareTo)
                .ifPresent(competencia -> {
                    throw FolhaErros.desligamentoEmFolhaFechada(HistoricoDaFolha.nome(competencia));
                });
    }

    /**
     * O FGTS de cada contracheque fechado, pelo mesmo cálculo da folha (RF26), com o salário
     * gravado no fechamento. Os lançamentos vêm numa consulta só, e não uma por mês.
     */
    private Map<YearMonth, BigDecimal> fgtsPorMes(List<Contracheque> fechados) {
        if (fechados.isEmpty()) {
            return Map.of();
        }
        Map<UUID, List<LancamentoFolha>> porContracheque = lancamentos
                .findByContrachequeIdIn(fechados.stream().map(Contracheque::getId).toList()).stream()
                .collect(Collectors.groupingBy(l -> l.getContracheque().getId()));
        return fechados.stream().collect(Collectors.toMap(c -> c.getFolha().getCompetencia(),
                c -> c.calcular(porContracheque.getOrDefault(c.getId(), List.of())).fgts().valor()));
    }

    /** O contrato do vínculo, pelo par: um vínculo de outra clínica responde como inexistente. */
    private ContratoTrabalho contratoDe(UUID clinicaId, UUID vinculoId) {
        ClinProfissional vinculo = profissionais.findById(vinculoId)
                .filter(v -> v.getClinica().getId().equals(clinicaId))
                .orElseThrow(ClinicaErros::membroNaoEncontrado);
        return contratos.findByClinProfissionalId(vinculo.getId()).orElseThrow(FolhaErros::contratoNaoEncontrado);
    }

    /**
     * O que vem do corpo, conferido. Aviso indenizado e FGTS só contam onde o motivo os usa,
     * e são zerados nos outros, para a rescisão gravada não guardar um dado que não entrou na
     * conta. Sem saldo do FGTS no corpo, ele é estimado pelo contrato na conta.
     */
    private static void aplicar(Rescisao rescisao, ContratoTrabalho contrato, RescisaoRequest requisicao) {
        LocalDate desligamento = requisicao.desligamentoEm();
        if (desligamento.isBefore(contrato.getAdmissao())
                || desligamento.isAfter(LocalDate.now(FUSO).plusDays(DIAS_A_FRENTE))) {
            throw FolhaErros.desligamentoInvalido();
        }
        MotivoRescisao motivo = requisicao.motivo();
        rescisao.setDesligamentoEm(desligamento);
        rescisao.setMotivo(motivo);
        rescisao.setAvisoIndenizado(motivo.temAvisoDoEmpregador() && requisicao.avisoIndenizado());
        rescisao.setSaldoFgts(motivo.geraMulta() ? requisicao.saldoFgts() : null);
        rescisao.setSaldoFgtsEstimado(motivo.geraMulta() && requisicao.saldoFgts() == null);
    }

    private static String nome(ContratoTrabalho contrato) {
        return contrato.getClinProfissional().getProfissional().getNome();
    }

}
