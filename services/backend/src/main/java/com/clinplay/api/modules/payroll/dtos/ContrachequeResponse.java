package com.clinplay.api.modules.payroll.dtos;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

import com.clinplay.api.modules.payroll.models.CalculoDoSalario;
import com.clinplay.api.modules.payroll.models.Contracheque;
import com.clinplay.api.modules.payroll.models.ContratoTrabalho;
import com.clinplay.api.modules.payroll.models.LancamentoFolha;
import com.clinplay.api.modules.payroll.models.enums.CategoriaLancamento;
import com.clinplay.api.modules.payroll.models.enums.Incidencia;
import com.clinplay.api.modules.payroll.models.enums.NaturezaLancamento;
import com.clinplay.api.modules.payroll.models.enums.TipoLancamento;
import com.clinplay.api.modules.profiles.models.Fisioterapeuta;

/**
 * O contracheque de um funcionário, com os lançamentos dentro.
 *
 * <p>É também o que toda ESCRITA de lançamento devolve: lançar muda o total e o líquido, e
 * devolver só a linha obrigaria a tela a pedir tudo de novo para mostrar os dois números
 * que acabaram de mudar.
 *
 * <p><b>Os três totais e a memória de cálculo saem da MESMA conta</b>, refeita aqui com as
 * entradas do banco ({@link CalculoDoSalario}), enquanto a folha está aberta. Os dois dão o
 * mesmo número, porque toda escrita regrava as colunas com esta conta; a diferença é que a
 * leitura nunca mostra um total que não fecha com as linhas embaixo dele (um contracheque
 * gravado antes do RF26 tinha o líquido sem INSS). Folha fechada (RF28) responde os totais
 * GRAVADOS, e o salário e o cargo do fechamento: é o registro do que foi pago.
 */
public record ContrachequeResponse(UUID id, Funcionario funcionario, String cargo, BigDecimal salarioBase,
        BigDecimal totalProventos, BigDecimal totalDescontos, BigDecimal valorLiquido,
        List<LancamentoResponse> lancamentos, CalculoResponse calculo) {

    public record Funcionario(UUID vinculoId, String nome, String avatar) {
    }

    /**
     * {@code total} vem pronto do servidor, pela mesma razão de {@code exclusaoPrevistaEm} no
     * perfil: o cliente que refizesse a conta do percentual teria uma segunda cópia da regra de
     * arredondamento, e duas cópias divergem no centavo.
     *
     * <p>{@code incidencia} (RF26) é da categoria, e vai junto para a memória de cálculo dizer
     * "fora da base do INSS" sem a tela guardar uma cópia da tabela de incidências.
     */
    public record LancamentoResponse(UUID id, NaturezaLancamento natureza, CategoriaLancamento categoria,
            String descricao, TipoLancamento tipo, BigDecimal valor, BigDecimal quantidade, BigDecimal total,
            Incidencia incidencia) {

        static LancamentoResponse de(LancamentoFolha l, BigDecimal salarioBase) {
            return new LancamentoResponse(l.getId(), l.getNatureza(), l.getCategoria(), l.getDescricao(), l.getTipo(),
                    l.getValor(), l.getQuantidade(), l.total(salarioBase), l.getCategoria().getIncidencia());
        }

    }

    /** Ordem estável entre leituras: a da categoria no enum, e dentro dela a descrição. */
    private static final Comparator<LancamentoFolha> ORDEM = Comparator
            .comparing(LancamentoFolha::getCategoria)
            .thenComparing(l -> l.getDescricao() == null ? "" : l.getDescricao().toLowerCase());

    public static ContrachequeResponse de(Contracheque c, List<LancamentoFolha> lancamentos) {
        ContratoTrabalho contrato = c.getContrato();
        Fisioterapeuta pessoa = contrato.getClinProfissional().getProfissional();
        BigDecimal salarioBase = c.getSalarioBase();
        CalculoDoSalario calculo = c.calcular(lancamentos);
        Contracheque.Totais totais = c.totais(calculo);
        return new ContrachequeResponse(c.getId(),
                new Funcionario(contrato.getClinProfissional().getId(), pessoa.getNome(), pessoa.getAvatar()),
                c.getCargo(), salarioBase, totais.proventos(), totais.descontos(), totais.liquido(),
                lancamentos.stream().sorted(ORDEM).map(l -> LancamentoResponse.de(l, salarioBase)).toList(),
                CalculoResponse.de(calculo));
    }

}
