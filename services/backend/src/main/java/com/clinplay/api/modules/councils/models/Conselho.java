package com.clinplay.api.modules.councils.models;

import java.util.Comparator;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@AllArgsConstructor
@NoArgsConstructor
@Getter
@Setter
@Entity
@Table(
    name = "conselhos",
    uniqueConstraints = @UniqueConstraint(
        name = "uk_conselhos_nome_numero",
        columnNames = { "nome", "numero" }
    )
)
public class Conselho {
    
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false)
    private String nome;

    @Column(nullable = false)
    private String numero;

    @Column(nullable = false)
    private String uf;

    /**
     * A ordem em que o conselho aparece em QUALQUER lista do sistema.
     *
     * <p>Ordenar por {@code numero} como texto dá 1, 10, 11, 2, 3: a região é um número
     * guardado numa coluna de texto, e ordenação alfabética compara dígito a dígito.
     * Daí a extração do valor numérico antes de comparar — e o desempate pelo texto
     * cru, para uma região que não seja numérica ("DF", um dia) não sumir da ordem nem
     * empatar com outra.
     *
     * <p>A ordenação acontece em MEMÓRIA, e não no {@code order by}, de propósito.
     * Fazê-la no banco exigiria SQL nativo com {@code regexp_replace} e um cast, o que
     * amarraria a consulta ao Postgres para resolver a ordem de uma tabela que tem uma
     * linha por região do país — dezoito no Brasil. Se um dia essa lista virar milhares
     * de linhas, ela precisará de paginação no servidor ANTES de precisar disso, e aí a
     * ordem volta para o {@code order by} junto.
     */
    public static final Comparator<Conselho> POR_NOME_E_REGIAO = Comparator
            .comparing(Conselho::getNome, String.CASE_INSENSITIVE_ORDER)
            .thenComparingLong(Conselho::regiaoNumerica)
            .thenComparing(Conselho::getNumero, String.CASE_INSENSITIVE_ORDER)
            .thenComparing(Conselho::getUf, String.CASE_INSENSITIVE_ORDER);

    /**
     * Os dígitos do número da região, como inteiro.
     *
     * <p>Sem dígito nenhum devolve {@link Long#MAX_VALUE}, o que joga a linha para o fim
     * do grupo do mesmo nome em vez de para o começo: um número não numérico é a exceção,
     * e exceção no fim é mais fácil de notar do que exceção no topo.
     */
    private long regiaoNumerica() {
        String digitos = numero == null ? "" : numero.replaceAll("\\D", "");
        return digitos.isEmpty() ? Long.MAX_VALUE : Long.parseLong(digitos);
    }

}
