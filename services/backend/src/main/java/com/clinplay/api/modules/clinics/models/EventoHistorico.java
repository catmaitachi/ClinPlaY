package com.clinplay.api.modules.clinics.models;

import java.time.Instant;
import java.util.UUID;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.clinplay.api.modules.profiles.models.Usuario;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Uma linha do histórico da clínica (RF13, RF14 e RF18).
 *
 * <p>O nome de quem agiu é COPIADO para a linha, além da referência. Histórico é registro
 * do que aconteceu, e precisa continuar dizendo "criado por Ana" depois que a Ana sair da
 * clínica ou apagar a conta, quando a referência vira nula. Ler o nome pela referência
 * faria o passado mudar junto com o presente.
 *
 * <p>{@code entidadeId} não é chave estrangeira de propósito: o evento de EXCLUSÃO precisa
 * sobreviver à linha que ele descreve.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "eventos_historico", indexes = {
        @Index(name = "ix_eventos_clinica_quando", columnList = "clinica_id, quando"),
        @Index(name = "ix_eventos_entidade", columnList = "entidade_id")
})
public class EventoHistorico {

    public enum Acao { CRIOU, EDITOU, EXCLUIU, SOLICITOU, APROVOU, RECUSOU, VINCULOU, DESVINCULOU }

    public enum Entidade { CLINICA, EXERCICIO, TRATAMENTO, PACIENTE, PROFISSIONAL, CONVITE }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "clinica_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Clinica clinica;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "autor_id")
    @OnDelete(action = OnDeleteAction.SET_NULL)
    private Usuario autor;

    @Column(nullable = false, length = Usuario.NOME_TAMANHO_MAXIMO)
    private String autorNome;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Acao acao;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Entidade entidade;

    @Column(name = "entidade_id")
    private UUID entidadeId;

    @Column(nullable = false, length = 300)
    private String descricao;

    @Column(nullable = false, updatable = false)
    private Instant quando = Instant.now();

}
