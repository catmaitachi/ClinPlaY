package com.clinplay.api.modules.clinicas.models;

import java.util.UUID;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.clinplay.api.modules.profiles.models.Fisioterapeuta;

import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Vínculo de um fisioterapeuta com uma clínica, com as permissões dele ALI.
 *
 * <p><b>As duas chaves estrangeiras são {@code on delete cascade}, e isso não é
 * conveniência.</b> A conta pode sumir por dois caminhos que não passam por este módulo:
 * a exclusão pelo painel do Supabase, que desce em cascata de {@code auth.users} até
 * {@code fisioterapeutas}, e a troca de papel pelo administrador, que apaga a linha da
 * tabela filha. Uma FK sem cascata aqui faria as duas falharem com violação de
 * integridade, e a conta ficaria impossível de excluir por causa de um vínculo que nem é
 * dela de verdade. O {@code @OnDelete} faz o Hibernate gerar a cláusula no DDL, que é o
 * único lugar onde ela vale para quem apaga por fora do Spring.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "clin_profissionais",
        uniqueConstraints = @UniqueConstraint(columnNames = {"clinica_id", "profissional_id"}))
public class ClinProfissional {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "clinica_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Clinica clinica;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "profissional_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Fisioterapeuta profissional;

    @Embedded
    private Permissoes permissoes = Permissoes.nenhuma();

    /** Desativado pela clínica (D20, CLI-Q6): a linha fica, o acesso não. */
    @Column(nullable = false)
    private boolean ativo = true;

    @Column(nullable = false)
    private java.time.LocalDate desde = java.time.LocalDate.now();

    public ClinProfissional(Clinica clinica, Fisioterapeuta profissional, Permissoes permissoes) {
        this.clinica = clinica;
        this.profissional = profissional;
        this.permissoes = permissoes;
    }

}
