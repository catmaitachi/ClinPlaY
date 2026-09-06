package com.clinplay.api.modules.profiles.models;

import com.clinplay.api.modules.profiles.models.enums.TamanhoFonte;
import com.clinplay.api.modules.profiles.models.enums.Tema;

import jakarta.persistence.Embeddable;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Column;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Preferências de apresentação da conta, gravadas nas colunas da própria tabela de
 * usuários.
 *
 * <p>É {@code @Embeddable} e não entidade à parte porque não tem vida própria: nasce e
 * morre com o usuário, é sempre lida junto dele e nunca é consultada sozinha. Uma tabela
 * separada custaria um join em toda leitura de perfil para guardar cinco colunas.
 *
 * <p><b>As três opções de acessibilidade sobrepõem o que o sistema operacional já diz</b>
 * ({@code prefers-reduced-motion}, {@code prefers-contrast},
 * {@code prefers-reduced-transparency}), e existem porque a media query só alcança quem
 * sabe mexer na configuração do SO. Elas ligam, nunca desligam: quem pediu menos movimento
 * no sistema continua recebendo menos movimento mesmo com o campo daqui em falso, e é o
 * CSS que garante isso somando as duas condições em vez de trocar uma pela outra.
 *
 * <p><b>Todas as colunas nascem com default em SQL</b>, e não é estilo: o
 * {@code ddl-auto=update} adiciona coluna em tabela que já tem linhas, e um
 * {@code not null} sem default seria recusado pelo Postgres na primeira subida com base
 * povoada — o backend não sobe e o sintoma aparece longe da causa.
 */
@Embeddable
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Preferencias {

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "pref_tamanho_fonte", nullable = false,
            columnDefinition = "varchar(16) not null default 'PADRAO'")
    private TamanhoFonte tamanhoFonte = TamanhoFonte.PADRAO;

    /**
     * Tema de cor. Tri-estado, ao contrário dos três campos booleanos abaixo: ver
     * {@link Tema} para por que "siga o sistema" precisa existir aqui e não lá.
     */
    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "pref_tema", nullable = false,
            columnDefinition = "varchar(16) not null default 'SISTEMA'")
    private Tema tema = Tema.SISTEMA;

    @Builder.Default
    @Column(name = "pref_reduzir_movimento", nullable = false,
            columnDefinition = "boolean not null default false")
    private boolean reduzirMovimento = false;

    @Builder.Default
    @Column(name = "pref_alto_contraste", nullable = false,
            columnDefinition = "boolean not null default false")
    private boolean altoContraste = false;

    @Builder.Default
    @Column(name = "pref_reduzir_transparencia", nullable = false,
            columnDefinition = "boolean not null default false")
    private boolean reduzirTransparencia = false;

    /** O conjunto que toda conta nova recebe: respeitar o sistema e não impor nada. */
    public static Preferencias padrao() {
        return Preferencias.builder().build();
    }

}
