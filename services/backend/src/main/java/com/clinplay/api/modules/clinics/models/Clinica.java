package com.clinplay.api.modules.clinics.models;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * A clínica é a fronteira de tudo o que é clínico no produto: exercícios, tratamentos e
 * pacientes pertencem a ela, e um profissional só alcança o que é da clínica em que está
 * vinculado.
 *
 * <p>A {@code tag} é o endereço público da clínica, o que a pessoa digita para pedir
 * vínculo. Ela é única e normalizada (minúsculas, letras, números e hífen), porque é
 * comparada por igualdade: "Clinica-Sul" e "clinica-sul" precisam ser a mesma porta.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "clinicas")
public class Clinica {

    public static final int NOME_TAMANHO_MAXIMO = 120;
    public static final String TAG_FORMATO = "[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])";

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = NOME_TAMANHO_MAXIMO)
    private String nome;

    /** Só os 14 dígitos, sem máscara: a máscara é apresentação, e muda por tela. */
    @Column(nullable = false, unique = true, length = 14)
    private String cnpj;

    @Column(nullable = false, unique = true, length = 40)
    private String tag;

    @Column(nullable = false, length = 2)
    private String uf;

    @Column(nullable = false, length = 80)
    private String cidade;

    @Column(nullable = false, length = 80)
    private String especialidade;

    @Column(nullable = false, updatable = false)
    private Instant criadaEm = Instant.now();

}
