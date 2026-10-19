package com.clinplay.api.modules.payroll.dtos;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

import com.clinplay.api.modules.clinics.models.ClinProfissional;
import com.clinplay.api.modules.payroll.models.ContratoTrabalho;
import com.clinplay.api.modules.profiles.models.Fisioterapeuta;

/**
 * Uma pessoa da equipe, do ponto de vista da folha: com o contrato, ou sem ele.
 *
 * <p>A lista inclui quem NÃO tem contrato porque é dali que nasce o primeiro: a tela de
 * contratos é a equipe inteira, e cada linha sem contrato é o botão de criar um. Da pessoa
 * vão só nome e foto; telefone, e-mail e nascimento não são da conta de quem paga.
 */
public record FuncionarioResponse(UUID vinculoId, String nome, String avatar, ContratoResponse contrato) {

    public record ContratoResponse(UUID id, String cargo, BigDecimal salarioBase, LocalDate admissao,
            LocalDate demissao) {

        public static ContratoResponse de(ContratoTrabalho c) {
            return c == null ? null
                    : new ContratoResponse(c.getId(), c.getCargo(), c.getSalarioBase(), c.getAdmissao(), c.getDemissao());
        }

    }

    public static FuncionarioResponse de(ClinProfissional vinculo, ContratoTrabalho contrato) {
        Fisioterapeuta pessoa = vinculo.getProfissional();
        return new FuncionarioResponse(vinculo.getId(), pessoa.getNome(), pessoa.getAvatar(), ContratoResponse.de(contrato));
    }

}
