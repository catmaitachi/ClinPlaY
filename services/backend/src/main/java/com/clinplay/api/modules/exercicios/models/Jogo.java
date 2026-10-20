package com.clinplay.api.modules.exercicios.models;

/**
 * O catálogo de mini-jogos (protótipo "Jogos" do fisioterapeuta).
 *
 * <p>É um enum, e não uma tabela, porque cada jogo é CÓDIGO: o fisioterapeuta escolhe qual
 * vincular ao exercício, mas não cria jogo novo pela tela. Jogo novo nasce numa entrega,
 * junto com o código que o roda, e é nessa entrega que ele entra aqui. Uma tabela abriria
 * a porta para um jogo cadastrado sem implementação.
 *
 * <p>Os jogos em si ainda não existem; o vínculo é guardado desde já para o exercício
 * não precisar ser reeditado quando eles chegarem.
 */
public enum Jogo {
    ALVO_CIRCULAR("Alvo circular", "Rotação de ombro", "precisão, amplitude", Categoria.MEMBROS_SUPERIORES),
    PENDULO("Pêndulo", "Rotação externa", "ritmo, precisão", Categoria.MEMBROS_SUPERIORES),
    ESCALADA("Escalada", "Elevação de quadril", "amplitude, tempo", Categoria.MEMBROS_INFERIORES),
    EQUILIBRIO("Equilíbrio", "Apoio unipodal", "estabilidade, tempo", Categoria.EQUILIBRIO),
    RITMO("Ritmo", "Flexão de joelho", "cadência, repetições", Categoria.MEMBROS_INFERIORES),
    PONTARIA("Pontaria", "Extensão de punho", "precisão", Categoria.MEMBROS_SUPERIORES);

    public enum Categoria { MEMBROS_SUPERIORES, MEMBROS_INFERIORES, COLUNA, EQUILIBRIO }

    private final String nome;
    private final String movimento;
    private final String mede;
    private final Categoria categoria;

    Jogo(String nome, String movimento, String mede, Categoria categoria) {
        this.nome = nome;
        this.movimento = movimento;
        this.mede = mede;
        this.categoria = categoria;
    }

    public String getNome() {
        return nome;
    }

    public String getMovimento() {
        return movimento;
    }

    public String getMede() {
        return mede;
    }

    public Categoria getCategoria() {
        return categoria;
    }
}
