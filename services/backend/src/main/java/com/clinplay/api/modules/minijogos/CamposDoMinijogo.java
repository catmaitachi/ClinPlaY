package com.clinplay.api.modules.minijogos;

import java.util.Map;

/**
 * Os campos do minijogo que o exercício e a prescrição pedem (tempos, nomes da ida e da
 * volta, intervalo em dias), lidos do JSON e conferidos com as frases da demo. Os números
 * chegam como {@link Number} para "2,5 segundos" ser recusado em vez de arredondado.
 */
public final class CamposDoMinijogo {

    private CamposDoMinijogo() {
    }

    public record TemposPedidos(Number series, Number repeticoes, Number ida, Number volta, Number descanso) {
    }

    public record AcoesPedidas(String ida, String volta) {
    }

    /** Os nomes conferidos: vazio vira o padrão. */
    public record Acoes(String ida, String volta) {
    }

    /** Sem tempos no pedido, valem os {@code atuais} (nulo os torna obrigatórios). */
    public static Tempos tempos(TemposPedidos pedidos, Tempos atuais, Map<String, String> campos) {
        if (pedidos == null) {
            if (atuais != null) {
                return atuais.copia();
            }
            campos.put("series", "Informe os tempos.");
            return null;
        }
        Map<String, String> erros = Tempos.validar(pedidos.series(), pedidos.repeticoes(), pedidos.ida(),
                pedidos.volta(), pedidos.descanso());
        if (!erros.isEmpty()) {
            campos.putAll(erros);
            return null;
        }
        return new Tempos(pedidos.series().intValue(), pedidos.repeticoes().intValue(), pedidos.ida().intValue(),
                pedidos.volta().intValue(), pedidos.descanso().intValue());
    }

    public static Acoes acoes(AcoesPedidas pedidas, Acoes atuais, Map<String, String> campos) {
        AcoesPedidas fonte = pedidas != null ? pedidas
                : atuais != null ? new AcoesPedidas(atuais.ida(), atuais.volta()) : new AcoesPedidas(null, null);
        return new Acoes(nome(fonte.ida(), "ida", "Ida", campos), nome(fonte.volta(), "volta", "Volta", campos));
    }

    public static int intervalo(Number intervaloDias, Map<String, String> campos) {
        String erro = Tempos.validarIntervalo(intervaloDias);
        if (erro != null) {
            campos.put("intervaloDias", erro);
            return 0;
        }
        return intervaloDias.intValue();
    }

    private static String nome(String valor, String fase, String padrao, Map<String, String> campos) {
        String nome = valor == null ? "" : valor.trim();
        if (nome.length() > LIMITE_DO_NOME_DA_ACAO) {
            campos.put("acoes." + fase, "Até " + LIMITE_DO_NOME_DA_ACAO + " letras.");
        }
        return nome.isEmpty() ? padrao : nome;
    }

    /** Até onde vai o nome de uma ação: precisa caber grande na tela do celular. */
    public static final int LIMITE_DO_NOME_DA_ACAO = 16;
}
