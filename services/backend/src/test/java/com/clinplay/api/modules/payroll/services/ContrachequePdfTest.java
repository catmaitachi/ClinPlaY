package com.clinplay.api.modules.payroll.services;

import static com.clinplay.api.modules.clinics.services.Fixtures.clinica;
import static com.clinplay.api.modules.payroll.services.FolhaFixtures.contracheque;
import static com.clinplay.api.modules.payroll.services.FolhaFixtures.contrato;
import static com.clinplay.api.modules.payroll.services.FolhaFixtures.folha;
import static com.clinplay.api.modules.payroll.services.FolhaFixtures.salvo;
import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import com.clinplay.api.modules.payroll.models.CalculoDoSalario;
import com.clinplay.api.modules.payroll.models.Contracheque;
import com.clinplay.api.modules.payroll.models.LancamentoFolha;
import com.clinplay.api.modules.payroll.models.enums.CategoriaLancamento;
import com.clinplay.api.modules.payroll.models.enums.TipoLancamento;

/**
 * O contracheque em PDF (RF29): o arquivo é gerado de verdade e lido de volta pelo próprio
 * PDFBox, e o teste confere o TEXTO que está nele, que é o que a pessoa lê.
 */
class ContrachequePdfTest {

    private static final YearMonth OUTUBRO = YearMonth.of(2026, 10);
    private static final LocalDateTime AGORA = LocalDateTime.of(2026, 10, 19, 15, 30);

    private final Contracheque contracheque = contracheque(folha(clinica(), OUTUBRO), contrato(clinica(), "Ana Souza", "3000.00"));

    private ContrachequePdf.Dados dados(boolean fechada, String nome, List<LancamentoFolha> linhas) {
        BigDecimal salario = new BigDecimal("3000.00");
        CalculoDoSalario calculo = CalculoDoSalario.de(salario, OUTUBRO, linhas);
        return new ContrachequePdf.Dados("Clínica Movimento", "12345678000190", OUTUBRO, fechada, nome, "Fisioterapeuta",
                LocalDate.of(2024, 3, 1), salario, linhas, calculo,
                new Contracheque.Totais(calculo.totalProventos(), calculo.totalDescontos(), calculo.valorLiquido()), AGORA);
    }

    private List<LancamentoFolha> faltaEVale() {
        return List.of(
                salvo(contracheque, CategoriaLancamento.VALE_TRANSPORTE, TipoLancamento.FIXO, "10", "22"),
                salvo(contracheque, CategoriaLancamento.FALTA_INJUSTIFICADA, TipoLancamento.PERCENTUAL, "100", "1"));
    }

    private static String texto(byte[] pdf) throws IOException {
        try (PDDocument documento = Loader.loadPDF(pdf)) {
            return new PDFTextStripper().getText(documento);
        }
    }

    private static int paginas(byte[] pdf) throws IOException {
        try (PDDocument documento = Loader.loadPDF(pdf)) {
            return documento.getNumberOfPages();
        }
    }

    @Test
    @DisplayName("o comprovante tem a clínica, a pessoa, cada linha com o valor e o líquido")
    void conteudo() throws IOException {
        byte[] pdf = ContrachequePdf.gerar(dados(true, "Ana Souza", faltaEVale()));

        assertThat(new String(pdf, 0, 5, StandardCharsets.US_ASCII)).isEqualTo("%PDF-");
        String texto = texto(pdf);
        /* 3.000 + 220 de vale; descontos: 100 de falta, INSS de 2.900 (236,68) e 180 de
           vale-transporte (6% de 3.000, menor que o vale). */
        assertThat(texto)
                .contains("Clínica Movimento", "CNPJ 12.345.678/0001-90", "Recibo de pagamento de salário",
                        "Competência: outubro de 2026", "Ana Souza", "Fisioterapeuta", "01/03/2024")
                .contains("Salário base", "R$ 3.000,00", "Vale-transporte", "R$ 10,00 x 22", "R$ 220,00")
                .contains("Falta injustificada", "100% do dia", "R$ 100,00")
                .contains("INSS", "9%", "R$ 236,68", "Imposto de renda retido", "isento")
                .contains("Vale-transporte (coparticipação)", "R$ 180,00")
                .contains("Totais", "R$ 3.220,00", "R$ 516,68", "Líquido a receber", "R$ 2.703,32")
                .contains("Base do INSS", "R$ 2.900,00", "FGTS do mês", "R$ 232,00")
                .contains("INSS pela tabela de janeiro de 2026")
                .contains("Declaro ter recebido", "Assinatura do colaborador")
                .contains("Gerado pelo ClinPlaY em 19/10/2026 às 15:30.")
                .doesNotContain("PRÉVIA");
    }

    @Test
    @DisplayName("folha aberta gera uma PRÉVIA, dizendo que os valores ainda podem mudar")
    void previa() throws IOException {
        String texto = texto(ContrachequePdf.gerar(dados(false, "Ana Souza", faltaEVale())));

        assertThat(texto).contains("PRÉVIA", "podem mudar", "Aberta");
    }

    @Test
    @DisplayName("as linhas seguem a ordem do holerite: salário, proventos, descontos legais, outros descontos")
    void ordem() {
        List<ContrachequePdf.Linha> linhas = ContrachequePdf.linhas(dados(true, "Ana Souza", faltaEVale()));

        assertThat(linhas).extracting(ContrachequePdf.Linha::descricao).containsExactly("Salário base", "Vale-transporte",
                "INSS", "Imposto de renda retido", "Vale-transporte (coparticipação)", "Falta injustificada");
        assertThat(linhas.getFirst().provento()).isEqualByComparingTo("3000.00");
        assertThat(linhas.getLast().desconto()).isEqualByComparingTo("100.00");
    }

    @Test
    @DisplayName("um nome fora do alfabeto da fonte padrão sai com \"?\", em vez de derrubar o documento")
    void letraQueAFonteNaoTem() throws IOException {
        String texto = texto(ContrachequePdf.gerar(dados(true, "Łucja Ωmega", List.of())));

        assertThat(texto).contains("?ucja ?mega");
    }

    @Test
    @DisplayName("mês com muitos lançamentos passa para a página seguinte, e as páginas são numeradas")
    void quebraDePagina() throws IOException {
        List<LancamentoFolha> muitos = new ArrayList<>();
        for (int i = 0; i < 40; i++) {
            LancamentoFolha comissao = salvo(contracheque, CategoriaLancamento.COMISSAO, TipoLancamento.FIXO, "10", "1");
            comissao.setDescricao("venda " + (i + 1));
            muitos.add(comissao);
        }
        byte[] pdf = ContrachequePdf.gerar(dados(true, "Ana Souza", muitos));

        assertThat(paginas(pdf)).isEqualTo(2);
        assertThat(texto(pdf)).contains("Página 1 de 2", "Página 2 de 2", "Comissão: venda 40", "Líquido a receber");
    }

    @Test
    @DisplayName("o nome do arquivo não tem acento nem espaço")
    void nomeDoArquivo() {
        assertThat(ContrachequePdf.nomeDoArquivo(OUTUBRO, "Ana Conceição  Souza"))
                .isEqualTo("contracheque-2026-10-ana-conceicao-souza.pdf");
    }

}
