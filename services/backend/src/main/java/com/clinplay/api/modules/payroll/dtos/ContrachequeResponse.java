package com.clinplay.api.modules.payroll.dtos;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

import com.clinplay.api.modules.payroll.models.Contracheque;
import com.clinplay.api.modules.payroll.models.ContratoTrabalho;
import com.clinplay.api.modules.payroll.models.LancamentoFolha;
import com.clinplay.api.modules.payroll.models.enums.CategoriaLancamento;
import com.clinplay.api.modules.payroll.models.enums.NaturezaLancamento;
import com.clinplay.api.modules.payroll.models.enums.TipoLancamento;
import com.clinplay.api.modules.profiles.models.Fisioterapeuta;

/**
 * O contracheque de um funcionário, com os lançamentos dentro.
 *
 * <p>É também o que toda ESCRITA de lançamento devolve: lançar muda o total e o líquido, e
 * devolver só a linha obrigaria a tela a pedir tudo de novo para mostrar os dois números
 * que acabaram de mudar.
 */
public record ContrachequeResponse(UUID id, Funcionario funcionario, String cargo, BigDecimal salarioBase,
        BigDecimal totalProventos, BigDecimal totalDescontos, BigDecimal valorLiquido,
        List<LancamentoResponse> lancamentos) {

    public record Funcionario(UUID vinculoId, String nome, String avatar) {
    }

    /**
     * {@code total} vem pronto do servidor, pela mesma razão de {@code exclusaoPrevistaEm} no
     * perfil: o cliente que refizesse a conta do percentual teria uma segunda cópia da regra de
     * arredondamento, e duas cópias divergem no centavo.
     */
    public record LancamentoResponse(UUID id, NaturezaLancamento natureza, CategoriaLancamento categoria,
            String descricao, TipoLancamento tipo, BigDecimal valor, BigDecimal quantidade, BigDecimal total) {

        static LancamentoResponse de(LancamentoFolha l, BigDecimal salarioBase) {
            return new LancamentoResponse(l.getId(), l.getNatureza(), l.getCategoria(), l.getDescricao(), l.getTipo(),
                    l.getValor(), l.getQuantidade(), l.total(salarioBase));
        }

    }

    /** Ordem estável entre leituras: a da categoria no enum, e dentro dela a descrição. */
    private static final Comparator<LancamentoFolha> ORDEM = Comparator
            .comparing(LancamentoFolha::getCategoria)
            .thenComparing(l -> l.getDescricao() == null ? "" : l.getDescricao().toLowerCase());

    public static ContrachequeResponse de(Contracheque c, List<LancamentoFolha> lancamentos) {
        ContratoTrabalho contrato = c.getContrato();
        Fisioterapeuta pessoa = contrato.getClinProfissional().getProfissional();
        BigDecimal salarioBase = contrato.getSalarioBase();
        return new ContrachequeResponse(c.getId(),
                new Funcionario(contrato.getClinProfissional().getId(), pessoa.getNome(), pessoa.getAvatar()),
                contrato.getCargo(), salarioBase, c.getTotalProventos(), c.getTotalDescontos(), c.getValorLiquido(),
                lancamentos.stream().sorted(ORDEM).map(l -> LancamentoResponse.de(l, salarioBase)).toList());
    }

}
