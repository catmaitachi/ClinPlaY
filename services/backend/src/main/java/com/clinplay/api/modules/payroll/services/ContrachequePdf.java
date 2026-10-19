package com.clinplay.api.modules.payroll.services;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.math.BigDecimal;
import java.text.Normalizer;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDDocumentInformation;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.PDPageContentStream.AppendMode;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;

import com.clinplay.api.modules.payroll.models.CalculoDoSalario;
import com.clinplay.api.modules.payroll.models.Contracheque;
import com.clinplay.api.modules.payroll.models.LancamentoFolha;
import com.clinplay.api.modules.payroll.models.enums.NaturezaLancamento;
import com.clinplay.api.modules.payroll.models.enums.TipoLancamento;
import com.clinplay.api.modules.payroll.models.enums.UnidadeLancamento;

/**
 * O contracheque em PDF (RF29): o comprovante de pagamento de um colaborador num mês, no
 * desenho de um holerite (proventos e descontos em colunas, o líquido, as bases e o recibo).
 *
 * <p><b>Os números são os mesmos da tela</b>, saídos de {@link CalculoDoSalario} e dos totais
 * que o contracheque mostra ({@link Contracheque#totais}): o PDF só desenha. Por isso ele é
 * gerado no servidor, e não pela impressão do navegador: um segundo desenho do cálculo no
 * cliente seria a segunda cópia que a folha evita, e "salvar como PDF" depende de cada
 * navegador.
 *
 * <p>Folha aberta gera uma PRÉVIA, com a faixa dizendo que os valores ainda podem mudar;
 * folha fechada (RF28) gera o comprovante.
 *
 * <p>As fontes são as 14 padrão do PDF (Helvetica), que não precisam ir embutidas no
 * arquivo e cobrem o português inteiro (Windows-1252). O que não couber nelas (um nome em
 * outro alfabeto, um emoji) sai como "?", em vez de derrubar o documento.
 */
final class ContrachequePdf {

    private ContrachequePdf() {
    }

    /** Tudo o que o comprovante mostra, já resolvido por quem chama. */
    record Dados(String clinica, String cnpj, YearMonth competencia, boolean fechada, String nome, String cargo,
            LocalDate admissao, BigDecimal salarioBase, List<LancamentoFolha> lancamentos, CalculoDoSalario calculo,
            Contracheque.Totais totais, LocalDateTime geradoEm) {
    }

    /** Uma linha da tabela do holerite: só uma das duas colunas de valor vem preenchida. */
    record Linha(String descricao, String referencia, BigDecimal provento, BigDecimal desconto) {
    }

    private static final Locale BRASIL = Locale.of("pt", "BR");

    /** A ordem da tela: a da categoria no enum, e dentro dela a descrição. */
    private static final Comparator<LancamentoFolha> ORDEM = Comparator
            .comparing(LancamentoFolha::getCategoria)
            .thenComparing(l -> l.getDescricao() == null ? "" : l.getDescricao().toLowerCase(Locale.ROOT));
    private static final DateTimeFormatter DATA = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter HORA = DateTimeFormatter.ofPattern("HH:mm");

    /* A4 em pontos, com margem de 48 (1,7 cm). */
    private static final float LARGURA = PDRectangle.A4.getWidth();
    private static final float ALTURA = PDRectangle.A4.getHeight();
    private static final float MARGEM = 48;
    private static final float DIREITA = LARGURA - MARGEM;
    private static final float FIM_DA_PAGINA = MARGEM + 28;

    /* As colunas da tabela: descrição e referência à esquerda, os dois valores alinhados à direita. */
    private static final float COL_REFERENCIA = MARGEM + 210;
    private static final float COL_PROVENTOS = DIREITA - 92;
    private static final float COL_DESCONTOS = DIREITA;
    private static final float LINHA_DA_TABELA = 18;

    /* As cores da marca (`theme.css`): navy nos títulos, o verde no fio e no líquido, o
       dourado só na faixa de prévia, e os neutros nas linhas. */
    private static final float[] TINTA = cor(0x1f2b3a);
    private static final float[] TEXTO = cor(0x4d5b6b);
    private static final float[] SUAVE = cor(0x5b6b7c);
    private static final float[] VERDE = cor(0x0e8a66);
    private static final float[] DOURADO = cor(0xa86707);
    private static final float[] FAIXA_DOURADA = cor(0xfbf3e3);
    private static final float[] POCO = cor(0xe3ebed);
    private static final float[] FIO = cor(0xe3eaef);

    static byte[] gerar(Dados d) {
        try (PDDocument documento = new PDDocument()) {
            PDDocumentInformation info = documento.getDocumentInformation();
            info.setTitle("Contracheque de " + d.nome() + ", " + HistoricoDaFolha.nome(d.competencia()));
            info.setAuthor(d.clinica());
            info.setCreator("ClinPlaY");

            Desenho desenho = new Desenho(documento);
            desenho.cabecalho(d);
            desenho.tabela(linhas(d), d.totais());
            desenho.fechamento(d);
            desenho.rodapes(d.geradoEm());

            ByteArrayOutputStream saida = new ByteArrayOutputStream();
            documento.save(saida);
            return saida.toByteArray();
        } catch (IOException e) {
            throw new UncheckedIOException("Não foi possível gerar o PDF do contracheque.", e);
        }
    }

    /**
     * As linhas do holerite, na ordem de um: o que entra (o salário e os proventos lançados),
     * os descontos legais e os outros descontos.
     */
    static List<Linha> linhas(Dados d) {
        CalculoDoSalario c = d.calculo();
        List<LancamentoFolha> lancamentos = d.lancamentos().stream().sorted(ORDEM).toList();
        List<Linha> linhas = new ArrayList<>();
        linhas.add(new Linha("Salário base", "30 dias", d.salarioBase(), null));
        for (LancamentoFolha l : lancamentos) {
            if (l.getNatureza() == NaturezaLancamento.PROVENTO) {
                linhas.add(new Linha(descricao(l), referencia(l), l.total(d.salarioBase()), null));
            }
        }
        linhas.add(new Linha("INSS", porcento(c.inss().calculo().aliquota()), null, c.inss().valor()));
        linhas.add(new Linha("Imposto de renda retido", referencia(c.irrf()), null, c.irrf().valor()));
        if (c.decimoTerceiro() != null) {
            linhas.add(new Linha("INSS do 13º", porcento(c.decimoTerceiro().inss().calculo().aliquota()), null,
                    c.decimoTerceiro().inss().valor()));
            linhas.add(new Linha("Imposto de renda do 13º", referencia(c.decimoTerceiro().irrf()), null,
                    c.decimoTerceiro().irrf().valor()));
        }
        if (c.valeTransporte() != null) {
            linhas.add(new Linha("Vale-transporte (coparticipação)", "6% do salário", null, c.valeTransporte().valor()));
        }
        for (LancamentoFolha l : lancamentos) {
            if (l.getNatureza() == NaturezaLancamento.DESCONTO) {
                linhas.add(new Linha(descricao(l), referencia(l), null, l.total(d.salarioBase())));
            }
        }
        return linhas;
    }

    private static String descricao(LancamentoFolha l) {
        String rotulo = l.getCategoria().getRotulo();
        return l.getDescricao() == null ? rotulo : rotulo + ": " + l.getDescricao();
    }

    /**
     * A regra do lançamento, como a tela a escreve: "100% do dia x 2", "R$ 11,00 x 22". O
     * atraso inteiro, que é o caso comum, sai só em minutos ("30 min"): "100% do minuto x 30"
     * diria a mesma coisa de um jeito que ninguém fala.
     */
    private static String referencia(LancamentoFolha l) {
        boolean percentual = l.getTipo() == TipoLancamento.PERCENTUAL;
        if (percentual && l.getCategoria().getUnidade() == UnidadeLancamento.MINUTO
                && l.getValor().compareTo(BigDecimal.valueOf(100)) == 0) {
            return numero(l.getQuantidade()) + " min";
        }
        String base = percentual
                ? porcento(l.getValor()) + " " + switch (l.getCategoria().getUnidade()) {
                    case MES -> "do salário";
                    case DIA -> "do dia";
                    case HORA -> "da hora";
                    case MINUTO -> "do minuto";
                    case AVO -> "de 1/12";
                }
                : reais(l.getValor());
        return l.getQuantidade().compareTo(BigDecimal.ONE) == 0 ? base : base + " x " + numero(l.getQuantidade());
    }

    private static String referencia(CalculoDoSalario.Irrf irrf) {
        if (irrf.valor().signum() == 0) {
            return irrf.reducao().signum() > 0 ? "isento (Lei 15.270)" : "isento";
        }
        String aliquota = porcento(irrf.calculo().aliquota());
        return irrf.reducao().signum() > 0 ? aliquota + " com redução" : aliquota;
    }

    static String reais(BigDecimal valor) {
        return String.format(BRASIL, "R$ %,.2f", valor);
    }

    private static String porcento(BigDecimal valor) {
        return numero(valor) + "%";
    }

    private static String numero(BigDecimal valor) {
        return valor.stripTrailingZeros().scale() <= 0
                ? valor.setScale(0).toPlainString()
                : String.format(BRASIL, "%,.2f", valor).replaceAll("0$", "");
    }

    /** "12.345.678/0001-90" quando são 14 dígitos; o que vier, quando não são. */
    private static String cnpj(String valor) {
        if (valor == null) {
            return "";
        }
        String d = valor.replaceAll("\\D", "");
        return d.length() != 14 ? valor
                : d.substring(0, 2) + "." + d.substring(2, 5) + "." + d.substring(5, 8) + "/" + d.substring(8, 12) + "-"
                        + d.substring(12);
    }

    /** "contracheque-2026-10-ana-souza.pdf": sem acento nem espaço, para qualquer sistema de arquivos. */
    static String nomeDoArquivo(YearMonth competencia, String nome) {
        String semAcento = Normalizer.normalize(nome, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        String slug = semAcento.toLowerCase(BRASIL).replaceAll("[^a-z0-9]+", "-").replaceAll("(^-|-$)", "");
        return "contracheque-" + competencia + (slug.isEmpty() ? "" : "-" + slug) + ".pdf";
    }

    private static float[] cor(int rgb) {
        return new float[] {((rgb >> 16) & 0xff) / 255f, ((rgb >> 8) & 0xff) / 255f, (rgb & 0xff) / 255f};
    }

    /**
     * O lápis: a página atual, a altura em que se está escrevendo e a quebra de página. A
     * tabela pode passar de uma página quando o mês tem muitos lançamentos; o cabeçalho da
     * tabela se repete na página nova.
     */
    private static final class Desenho {

        private final PDDocument documento;
        /* Por documento, e não estáticas: a fonte guarda cache de larguras, e duas
           requisições gerando PDF ao mesmo tempo dividiriam o mesmo mapa. */
        private final PDType1Font regular = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
        private final PDType1Font negrito = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
        private final List<PDPage> paginas = new ArrayList<>();
        private PDPageContentStream tinta;
        private float y;

        Desenho(PDDocument documento) throws IOException {
            this.documento = documento;
            novaPagina();
        }

        private void novaPagina() throws IOException {
            if (tinta != null) {
                tinta.close();
            }
            PDPage pagina = new PDPage(PDRectangle.A4);
            documento.addPage(pagina);
            paginas.add(pagina);
            tinta = new PDPageContentStream(documento, pagina);
            y = ALTURA - MARGEM;
        }

        /** Quebra a página se o que vem a seguir não cabe; devolve se quebrou. */
        private boolean garantir(float altura) throws IOException {
            if (y - altura >= FIM_DA_PAGINA) {
                return false;
            }
            novaPagina();
            return true;
        }

        void cabecalho(Dados d) throws IOException {
            y -= 14;
            texto(d.clinica(), MARGEM, y, negrito, 14, TINTA, DIREITA - MARGEM - 200);
            textoADireita("Recibo de pagamento de salário", DIREITA, y, negrito, 11, TINTA);
            y -= 14;
            String cnpj = cnpj(d.cnpj());
            if (!cnpj.isEmpty()) {
                texto("CNPJ " + cnpj, MARGEM, y, regular, 9, SUAVE, 260);
            }
            textoADireita("Competência: " + HistoricoDaFolha.nome(d.competencia()), DIREITA, y, regular, 9, TEXTO);
            y -= 12;
            linha(MARGEM, DIREITA, y, VERDE, 1.5f);

            if (!d.fechada()) {
                y -= 26;
                retangulo(MARGEM, y - 6, DIREITA - MARGEM, 22, FAIXA_DOURADA);
                texto("PRÉVIA: a folha deste mês ainda está aberta, e os valores podem mudar até o fechamento.",
                        MARGEM + 8, y + 1, negrito, 9, DOURADO, DIREITA - MARGEM - 16);
                y -= 6;
            }

            y -= 26;
            campo("Colaborador", d.nome(), MARGEM, 250);
            campo("Cargo", d.cargo(), MARGEM + 260, DIREITA - MARGEM - 260);
            y -= 30;
            campo("Admissão", d.admissao() == null ? "" : d.admissao().format(DATA), MARGEM, 120);
            campo("Salário base", reais(d.salarioBase()), MARGEM + 130, 120);
            campo("Situação da folha", d.fechada() ? "Fechada" : "Aberta", MARGEM + 260, 140);
            y -= 22;
        }

        /** Um par rótulo e valor, o rótulo pequeno em cima. */
        private void campo(String rotulo, String valor, float x, float largura) throws IOException {
            texto(rotulo, x, y, regular, 8, SUAVE, largura);
            texto(valor, x, y - 13, negrito, 10, TINTA, largura);
        }

        void tabela(List<Linha> linhas, Contracheque.Totais totais) throws IOException {
            cabecalhoDaTabela();
            for (Linha l : linhas) {
                if (garantir(LINHA_DA_TABELA + 4)) {
                    cabecalhoDaTabela();
                }
                y -= LINHA_DA_TABELA;
                texto(l.descricao(), MARGEM + 6, y + 5, regular, 9, TEXTO, COL_REFERENCIA - MARGEM - 14);
                texto(l.referencia(), COL_REFERENCIA, y + 5, regular, 9, SUAVE, COL_PROVENTOS - COL_REFERENCIA - 70);
                if (l.provento() != null) {
                    textoADireita(reais(l.provento()), COL_PROVENTOS, y + 5, regular, 9, TINTA);
                }
                if (l.desconto() != null) {
                    textoADireita(reais(l.desconto()), COL_DESCONTOS - 6, y + 5, regular, 9, TINTA);
                }
                linha(MARGEM, DIREITA, y, FIO, 0.6f);
            }

            garantir(LINHA_DA_TABELA * 3);
            y -= LINHA_DA_TABELA;
            texto("Totais", MARGEM + 6, y + 5, negrito, 9, TINTA, 120);
            textoADireita(reais(totais.proventos()), COL_PROVENTOS, y + 5, negrito, 9, TINTA);
            textoADireita(reais(totais.descontos()), COL_DESCONTOS - 6, y + 5, negrito, 9, TINTA);
            linha(MARGEM, DIREITA, y, TINTA, 0.8f);

            y -= 30;
            textoADireita("Líquido a receber", COL_PROVENTOS - 20, y, negrito, 11, TINTA);
            textoADireita(reais(totais.liquido()), COL_DESCONTOS - 6, y, negrito, 14, VERDE);
        }

        private void cabecalhoDaTabela() throws IOException {
            y -= LINHA_DA_TABELA + 2;
            retangulo(MARGEM, y, DIREITA - MARGEM, LINHA_DA_TABELA + 2, POCO);
            texto("Descrição", MARGEM + 6, y + 6, negrito, 8, SUAVE, 120);
            texto("Referência", COL_REFERENCIA, y + 6, negrito, 8, SUAVE, 120);
            textoADireita("Proventos", COL_PROVENTOS, y + 6, negrito, 8, SUAVE);
            textoADireita("Descontos", COL_DESCONTOS - 6, y + 6, negrito, 8, SUAVE);
        }

        /** As bases, a nota das tabelas e o recibo para assinar. */
        void fechamento(Dados d) throws IOException {
            CalculoDoSalario c = d.calculo();
            garantir(170);

            y -= 34;
            float quarto = (DIREITA - MARGEM) / 4;
            campo("Base do INSS", reais(c.inss().calculo().base()), MARGEM, quarto - 8);
            campo("Base do IRRF", reais(c.irrf().calculo().base()), MARGEM + quarto, quarto - 8);
            campo("Base do FGTS", reais(c.fgts().base()), MARGEM + quarto * 2, quarto - 8);
            campo("FGTS do mês", reais(c.fgts().valor()), MARGEM + quarto * 3, quarto - 8);

            y -= 32;
            String tabelas = "INSS pela tabela de " + HistoricoDaFolha.nome(c.inss().tabela())
                    + " e imposto de renda pela de " + HistoricoDaFolha.nome(c.irrf().tabela())
                    + ". O FGTS é depositado pela clínica e não sai do líquido.";
            texto(tabelas, MARGEM, y, regular, 8, SUAVE, DIREITA - MARGEM);

            y -= 34;
            texto("Declaro ter recebido a importância líquida discriminada neste recibo.", MARGEM, y, regular, 9, TEXTO,
                    DIREITA - MARGEM);
            y -= 40;
            float meio = MARGEM + (DIREITA - MARGEM) * 0.35f;
            linha(MARGEM, meio - 20, y, TEXTO, 0.6f);
            linha(meio, DIREITA, y, TEXTO, 0.6f);
            texto("Data", MARGEM, y - 11, regular, 8, SUAVE, 100);
            texto("Assinatura do colaborador", meio, y - 11, regular, 8, SUAVE, 200);
        }

        /** O rodapé de todas as páginas, escrito no fim: só ali se sabe quantas são. */
        void rodapes(LocalDateTime geradoEm) throws IOException {
            tinta.close();
            tinta = null;
            String gerado = "Gerado pelo ClinPlaY em " + geradoEm.format(DATA) + " às " + geradoEm.format(HORA) + ".";
            for (int i = 0; i < paginas.size(); i++) {
                try (PDPageContentStream rodape = new PDPageContentStream(documento, paginas.get(i), AppendMode.APPEND,
                        true, true)) {
                    tinta = rodape;
                    texto(gerado, MARGEM, MARGEM - 10, regular, 7, SUAVE, 300);
                    if (paginas.size() > 1) {
                        textoADireita("Página " + (i + 1) + " de " + paginas.size(), DIREITA, MARGEM - 10, regular, 7,
                                SUAVE);
                    }
                }
            }
            tinta = null;
        }

        private void texto(String valor, float x, float base, PDType1Font fonte, float tamanho, float[] cor,
                float largura) throws IOException {
            String seguro = cabe(seguro(fonte, valor), fonte, tamanho, largura);
            tinta.beginText();
            tinta.setFont(fonte, tamanho);
            tinta.setNonStrokingColor(cor[0], cor[1], cor[2]);
            tinta.newLineAtOffset(x, base);
            tinta.showText(seguro);
            tinta.endText();
        }

        private void textoADireita(String valor, float direita, float base, PDType1Font fonte, float tamanho,
                float[] cor) throws IOException {
            String seguro = seguro(fonte, valor);
            texto(seguro, direita - largura(seguro, fonte, tamanho), base, fonte, tamanho, cor, Float.MAX_VALUE);
        }

        private void linha(float de, float ate, float altura, float[] cor, float espessura) throws IOException {
            tinta.setStrokingColor(cor[0], cor[1], cor[2]);
            tinta.setLineWidth(espessura);
            tinta.moveTo(de, altura);
            tinta.lineTo(ate, altura);
            tinta.stroke();
        }

        private void retangulo(float x, float base, float largura, float altura, float[] cor) throws IOException {
            tinta.setNonStrokingColor(cor[0], cor[1], cor[2]);
            tinta.addRect(x, base, largura, altura);
            tinta.fill();
        }

    }

    /** Troca o que a Helvetica não desenha: o menos e os travessões por hífen, o resto por "?". */
    private static String seguro(PDType1Font fonte, String valor) {
        String normal = valor == null ? "" : valor.replace('−', '-').replace('–', '-').replace('—', '-');
        StringBuilder saida = new StringBuilder();
        normal.codePoints().forEach(ponto -> {
            String letra = new String(Character.toChars(ponto));
            try {
                fonte.encode(letra);
                saida.append(letra);
            } catch (IOException | IllegalArgumentException e) {
                saida.append('?');
            }
        });
        return saida.toString();
    }

    /** Corta com reticências o que passaria da coluna. */
    private static String cabe(String valor, PDType1Font fonte, float tamanho, float largura) throws IOException {
        if (largura(valor, fonte, tamanho) <= largura) {
            return valor;
        }
        String cortado = valor;
        while (!cortado.isEmpty() && largura(cortado + "...", fonte, tamanho) > largura) {
            cortado = cortado.substring(0, cortado.length() - 1);
        }
        return cortado.stripTrailing() + "...";
    }

    private static float largura(String valor, PDType1Font fonte, float tamanho) throws IOException {
        return fonte.getStringWidth(valor) / 1000f * tamanho;
    }

}
