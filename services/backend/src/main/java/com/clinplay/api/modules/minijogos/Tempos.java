package com.clinplay.api.modules.minijogos;

import java.util.LinkedHashMap;
import java.util.Map;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Os tempos que o minijogo executa ({@code spec/modulos/minijogos.md}, "Configuração de
 * tempos"): séries, repetições por série, segundos de ida e de volta e segundos de descanso
 * entre séries. É o {@code ConfiguracaoDeTempos} de {@code lib/minijogos/roteiro.ts}, e a
 * tabela {@link #LIMITES} é a mesma de {@code lib/minijogos/limites.ts}.
 *
 * <p>O intervalo em dias fica de fora: ele é da prescrição, não do minijogo.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Embeddable
public class Tempos {

    public record Limite(int min, int max) {
    }

    /** Na ordem em que a tela mostra os campos. */
    public static final Map<String, Limite> LIMITES;
    public static final Limite INTERVALO_DIAS = new Limite(1, 30);

    static {
        Map<String, Limite> limites = new LinkedHashMap<>();
        limites.put("series", new Limite(1, 20));
        limites.put("repeticoes", new Limite(1, 100));
        limites.put("ida", new Limite(1, 60));
        limites.put("volta", new Limite(1, 60));
        limites.put("descanso", new Limite(0, 600));
        LIMITES = Map.copyOf(limites);
    }

    @Column(name = "series", nullable = false)
    private int series;

    @Column(name = "repeticoes", nullable = false)
    private int repeticoes;

    @Column(name = "ida", nullable = false)
    private int ida;

    @Column(name = "volta", nullable = false)
    private int volta;

    @Column(name = "descanso", nullable = false)
    private int descanso;

    public Tempos copia() {
        return new Tempos(series, repeticoes, ida, volta, descanso);
    }

    /**
     * Erros por campo, com a mesma frase da demo; vazio quando tudo está dentro dos limites.
     * Recebe números como vieram no JSON ({@code null} e fração são recusados).
     */
    public static Map<String, String> validar(Number series, Number repeticoes, Number ida, Number volta, Number descanso) {
        Map<String, String> erros = new LinkedHashMap<>();
        conferir(erros, "series", series);
        conferir(erros, "repeticoes", repeticoes);
        conferir(erros, "ida", ida);
        conferir(erros, "volta", volta);
        conferir(erros, "descanso", descanso);
        return erros;
    }

    /** O intervalo em dias da prescrição e do exercício (ACO-Q12). */
    public static String validarIntervalo(Number intervaloDias) {
        return dentro(intervaloDias, INTERVALO_DIAS) ? null : mensagem(INTERVALO_DIAS);
    }

    private static void conferir(Map<String, String> erros, String campo, Number valor) {
        Limite limite = LIMITES.get(campo);
        if (!dentro(valor, limite)) {
            erros.put(campo, mensagem(limite));
        }
    }

    private static boolean dentro(Number valor, Limite limite) {
        if (valor == null) {
            return false;
        }
        double v = valor.doubleValue();
        return v == Math.rint(v) && v >= limite.min() && v <= limite.max();
    }

    private static String mensagem(Limite limite) {
        return "Use um número inteiro entre " + limite.min() + " e " + limite.max() + ".";
    }
}
