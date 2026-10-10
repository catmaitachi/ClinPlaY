package com.clinplay.api.modules.coupons.models;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.Check;

@Entity
@Table(name = "cupons")
@Check(constraints = "desconto > 0 and (tipo <> 'PERCENTUAL' or desconto <= 100) and (inicio is null or fim is null or inicio <= fim) and (limite_total is null or limite_total > 0) and (limite_por_clinica is null or limite_por_clinica > 0) and (limite_total is null or limite_por_clinica is null or limite_por_clinica <= limite_total)")
@Getter @Setter @NoArgsConstructor
public class Cupom {
    public enum Tipo { PERCENTUAL, VALOR_FIXO }
    @Id @GeneratedValue(strategy = GenerationType.UUID) private UUID id;
    @Column(nullable = false, unique = true, length = 40) private String codigo;
    @Column(length = 200) private String descricao;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20) private Tipo tipo;
    @Column(nullable = false, precision = 12, scale = 2) private BigDecimal desconto;
    private LocalDate inicio;
    private LocalDate fim;
    private Integer limiteTotal;
    private Integer limitePorClinica;
    @Column(nullable = false) private boolean ativo = true;
    @ElementCollection
    @CollectionTable(name = "cupom_planos", joinColumns = @JoinColumn(name = "cupom_id"))
    @Column(name = "plano", nullable = false, length = 80)
    @OrderColumn(name = "ordem")
    private List<String> planos = new ArrayList<>();
}
