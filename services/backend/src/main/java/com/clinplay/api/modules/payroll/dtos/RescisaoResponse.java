package com.clinplay.api.modules.payroll.dtos;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

import com.clinplay.api.modules.payroll.models.ContratoTrabalho;
import com.clinplay.api.modules.payroll.models.Rescisao;
import com.clinplay.api.modules.payroll.models.enums.MotivoRescisao;
import com.clinplay.api.modules.profiles.models.Fisioterapeuta;

/**
 * Uma rescisão como a tela a enxerga: de quem, por quê, e os quatro valores com o que os
 * explica (dias trabalhados, dias de aviso, avos de férias).
 *
 * <p>{@code id} nulo é uma SIMULAÇÃO: a conta feita sem gravar nada. {@code saldoFgtsEstimado}
 * diz se o saldo do FGTS é a estimativa pelo contrato ou o do extrato.
 */
public record RescisaoResponse(UUID id, UUID vinculoId, String nome, String avatar, String cargo, BigDecimal salarioBase,
        LocalDate admissao, LocalDate desligamentoEm, MotivoRescisao motivo, boolean avisoIndenizado, BigDecimal saldoFgts,
        boolean saldoFgtsEstimado, int diasTrabalhados, int diasDeAviso, int avosDeFerias, BigDecimal saldoSalario,
        BigDecimal avisoPrevio, BigDecimal feriasProporcionais, BigDecimal multaRescisoria, BigDecimal total) {

    public static RescisaoResponse de(Rescisao r) {
        ContratoTrabalho c = r.getContrato();
        Fisioterapeuta pessoa = c.getClinProfissional().getProfissional();
        return new RescisaoResponse(r.getId(), c.getClinProfissional().getId(), pessoa.getNome(), pessoa.getAvatar(),
                c.getCargo(), c.getSalarioBase(), c.getAdmissao(), r.getDesligamentoEm(), r.getMotivo(),
                r.isAvisoIndenizado(), r.getSaldoFgts(), r.isSaldoFgtsEstimado(), r.getDiasTrabalhados(),
                r.getDiasDeAviso(), r.getAvosDeFerias(),
                r.getSaldoSalario(), r.getAvisoPrevio(), r.getFeriasProporcionais(), r.getMultaRescisoria(), r.getTotal());
    }

}
