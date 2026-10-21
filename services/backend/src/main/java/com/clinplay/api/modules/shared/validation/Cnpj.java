package com.clinplay.api.modules.shared.validation;

/**
 * Dígitos verificadores do CNPJ.
 *
 * <p>Confere a FORMA, não a existência: um CNPJ que passa aqui pode não estar na Receita.
 * O que a checagem evita é o erro de digitação, que de outro jeito só apareceria quando
 * alguém precisasse do número de verdade. Sequências repetidas (00000000000000 e afins)
 * passam no cálculo e são recusadas à parte.
 */
public final class Cnpj {

    private static final int[] PESOS_PRIMEIRO = {5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2};
    private static final int[] PESOS_SEGUNDO = {6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2};

    private Cnpj() {
    }

    /** Só os dígitos; tira máscara, espaço e qualquer outro caractere. */
    public static String normalizar(String valor) {
        return valor == null ? null : valor.replaceAll("\\D", "");
    }

    /** "12.345.678/0001-95"; nulo continua nulo. */
    public static String formatar(String digitos) {
        if (digitos == null || !digitos.matches("\\d{14}")) {
            return digitos;
        }
        return digitos.replaceFirst("(\\d{2})(\\d{3})(\\d{3})(\\d{4})(\\d{2})", "$1.$2.$3/$4-$5");
    }

    public static boolean valido(String digitos) {
        if (digitos == null || !digitos.matches("\\d{14}") || digitos.chars().distinct().count() == 1) {
            return false;
        }
        return digito(digitos, PESOS_PRIMEIRO) == digitos.charAt(12) - '0'
                && digito(digitos, PESOS_SEGUNDO) == digitos.charAt(13) - '0';
    }

    private static int digito(String digitos, int[] pesos) {
        int soma = 0;
        for (int i = 0; i < pesos.length; i++) {
            soma += (digitos.charAt(i) - '0') * pesos[i];
        }
        int resto = soma % 11;
        return resto < 2 ? 0 : 11 - resto;
    }

}
