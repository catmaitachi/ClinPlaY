package com.clinplay.api.modules.acompanhamentos.models;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.hibernate.annotations.BatchSize;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.clinplay.api.modules.clinicas.models.ClinPaciente;
import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.Clinica;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * O {@code Acompanhamento} do diagrama (RF13): a classe de associação entre o profissional e
 * o paciente de uma clínica ({@code clin_profissional_id} "conduz", {@code clin_paciente_id}
 * "recebe"), com início, progressão, sequência, descrição, última ação, valor, data de
 * retorno e o id do evento no Google Agenda.
 *
 * <p><b>Finalizar é chegar a 100% de progressão</b> (decisão do grupo, 12/10/2026): o
 * diagrama não tem status nem término, e o acompanhamento finalizado continua guardado.
 *
 * <p>Como ele aponta para os VÍNCULOS, sair da clínica com acompanhamento é bloqueado pelo
 * serviço (o paciente só sai sem acompanhamento nenhum ali; o profissional passa os dele a
 * outra pessoa antes). As FKs no banco são cascata mesmo assim, porque a exclusão da
 * CONTA pelo painel do Supabase desce em cascata e não pode travar num acompanhamento.
 *
 * <p>{@code progressao}, {@code sequencia} e {@code ultimaAcao} são da execução pelo
 * paciente (RF09); nascem zerados, e os métodos {@code subirProgressao()} e afins chegam
 * com aquela entrega. {@code googleEventId} espera a integração com a agenda.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "acompanhamentos")
public class Acompanhamento {

    public static final int DESCRICAO_TAMANHO_MAXIMO = 2000;
    public static final int PRESCRICOES_MAXIMO = 30;
    public static final double PROGRESSAO_FINAL = 100.0;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "clin_profissional_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private ClinProfissional clinProfissional;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "clin_paciente_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private ClinPaciente clinPaciente;

    @Column(nullable = false)
    private LocalDate inicio;

    /** De 0 a 100. Em 100, o acompanhamento está finalizado. */
    @Column(nullable = false)
    private double progressao;

    @Column(nullable = false)
    private int sequencia;

    @Column(length = DESCRICAO_TAMANHO_MAXIMO)
    private String descricao;

    private LocalDate ultimaAcao;

    @Column(precision = 12, scale = 2)
    private BigDecimal valor;

    private LocalDate dataRetorno;

    @Column(length = 255)
    private String googleEventId;

    @OneToMany(mappedBy = "acompanhamento", cascade = CascadeType.ALL, orphanRemoval = true)
    @BatchSize(size = 50)
    private List<Prescricao> prescricoes = new ArrayList<>();

    @OneToOne(mappedBy = "acompanhamento", cascade = CascadeType.ALL, orphanRemoval = true)
    private Lembrete lembrete;

    /** O {@code clinica} do diagrama de classes. No modelo de dados ela vem pelo vínculo. */
    public Clinica getClinica() {
        return clinProfissional.getClinica();
    }

    public boolean isFinalizado() {
        return progressao >= PROGRESSAO_FINAL;
    }

    public void finalizar() {
        progressao = PROGRESSAO_FINAL;
    }

}
