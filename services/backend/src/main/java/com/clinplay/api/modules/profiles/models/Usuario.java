package com.clinplay.api.modules.profiles.models;

import java.time.LocalDate;
import java.time.Period;
import java.util.UUID;

import org.hibernate.annotations.SQLRestriction;

import com.clinplay.api.modules.profiles.models.enums.Role;
import com.clinplay.api.modules.profiles.models.enums.StatusConta;

import jakarta.persistence.Column;
import jakarta.persistence.DiscriminatorColumn;
import jakarta.persistence.DiscriminatorType;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Inheritance;
import jakarta.persistence.InheritanceType;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

@AllArgsConstructor
@NoArgsConstructor
@SuperBuilder
@Getter
@Setter
@Entity
@Table(name = "usuarios")
@Inheritance(strategy = InheritanceType.JOINED)
@DiscriminatorColumn(name = "role", discriminatorType = DiscriminatorType.STRING)
@SQLRestriction("deletado_em is null")
public class Usuario {

    /** Limite do nome, espelhado na validação dos DTOs e no `maxLength` do formulário. */
    public static final int NOME_TAMANHO_MAXIMO = 80;

    /**
     * Quanto tempo a conta desabilitada sobrevive antes de o coletor apagá-la.
     *
     * <p>Mora aqui, e só aqui: a data prevista de exclusão é calculada por
     * {@link #getExclusaoPrevistaEm()} e viaja pronta para o cliente. Recalculá-la no
     * navegador seria a segunda cópia da regra, e duas cópias divergem na primeira vez
     * que o prazo mudar.
     */
    public static final Period RETENCAO_APOS_DESABILITAR = Period.ofYears(2);

    /**
     * Mesmo UUID do {@code auth.users} do Supabase — chega no claim {@code sub} do JWT.
     * Não é gerado aqui: quem cria a credencial é o Supabase Auth.
     */
    @Id
    private UUID id;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false, length = NOME_TAMANHO_MAXIMO)
    private String nome;

    @Column(nullable = false)
    private String telefone;

    /**
     * Quando o e-mail foi confirmado (NOT-L1). O GoTrue só abre sessão depois do código
     * enviado ao e-mail, e só troca o e-mail depois de confirmar o novo, então ele nasce e
     * muda já confirmado. Nulo só em conta antiga sem a data no GoTrue.
     */
    @Column(name = "email_confirmado_em")
    private java.time.Instant emailConfirmadoEm;

    /** Quando o telefone foi confirmado pelo código do WhatsApp; nulo até lá, e de novo ao trocar. */
    @Column(name = "telefone_confirmado_em")
    private java.time.Instant telefoneConfirmadoEm;

    @Column(nullable = false)
    private LocalDate nascimento;

    @Column(columnDefinition = "TEXT")
    private String avatar;

    @Column(name = "role", insertable = false, updatable = false) @Enumerated(EnumType.STRING)
    private Role perfil;

    @Column(nullable = false)
    private StatusConta status;

    @Column
    private LocalDate deletadoEm;

    /**
     * Preferências de apresentação, em colunas desta mesma tabela.
     *
     * <p>O {@code @Builder.Default} não é enfeite: com {@code @SuperBuilder}, um
     * inicializador de campo é IGNORADO em silêncio por quem constrói pelo builder — que
     * é o caminho de todo perfil novo em {@code PerfilService.montar} — e o embutido
     * chegaria nulo ao {@code save}, gravando nulo nas quatro colunas {@code not null}.
     */
    @Builder.Default
    @Embedded
    private Preferencias preferencias = Preferencias.padrao();

    /**
     * Dia em que o próprio dono desabilitou a conta, ou {@code null} enquanto ela está em
     * uso. É a PRIMEIRA das duas etapas do encerramento, e por isso não pode ser
     * {@code deletadoEm}: aquele campo está sob o {@code @SQLRestriction} da classe, e
     * preenchê-lo faria a linha sumir de toda consulta JPA — inclusive das que a tela de
     * reativar precisa para existir. Aqui a conta continua legível durante o prazo de
     * graça; quem escreve {@code deletadoEm} é o coletor, depois dele.
     */
    @Column
    private LocalDate desabilitadoEm;

    /** Atalho de leitura para a condição que decide o destino de quem faz login. */
    public boolean isDesabilitada() {
        return desabilitadoEm != null;
    }

    /** Dia em que o coletor pode apagar esta conta, ou {@code null} se ela está em uso. */
    public LocalDate getExclusaoPrevistaEm() {
        return desabilitadoEm == null ? null : desabilitadoEm.plus(RETENCAO_APOS_DESABILITAR);
    }

    /**
     * Papel do usuário derivado do tipo concreto. Diferente de {@link #getPerfil()}, que lê
     * a coluna discriminadora, este valor já está correto logo após um {@code save} — o
     * discriminador só volta preenchido depois que a linha é relida do banco.
     */
    public Role getPapel() {
        return perfil;
    }

}
