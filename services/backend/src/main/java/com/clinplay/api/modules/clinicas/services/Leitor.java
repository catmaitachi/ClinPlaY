package com.clinplay.api.modules.clinicas.services;

import java.util.UUID;

import com.clinplay.api.modules.profiles.models.Fisioterapeuta;
import com.clinplay.api.modules.profiles.models.Usuario;

/**
 * Quem está lendo, e o que o modo seguro dele esconde (IDE-18): com o modo ligado, o
 * profissional vê o paciente pelo primeiro nome e a inicial do sobrenome, sem foto, contato,
 * nascimento nem observação. O próprio nome e o dos colegas aparecem inteiros.
 *
 * <p>É a mesma regra de {@code nomeVisivel} e {@code avatarVisivel} em
 * {@code lib/demo/servidor.ts}.
 */
public record Leitor(UUID id, boolean profissional, boolean modoSeguro) {

    public static Leitor de(Usuario usuario) {
        boolean profissional = usuario instanceof Fisioterapeuta;
        return new Leitor(usuario.getId(), profissional,
                profissional && ((Fisioterapeuta) usuario).isModoSeguro());
    }

    public boolean eu(UUID pessoaId) {
        return id.equals(pessoaId);
    }

    /** O nome do PACIENTE como este leitor pode ver. */
    public String nomeDoPaciente(UUID pacienteId, String nome) {
        return modoSeguro && !eu(pacienteId) ? abreviado(nome) : nome;
    }

    public String avatarDoPaciente(UUID pacienteId, String avatar) {
        return modoSeguro && !eu(pacienteId) ? null : avatar;
    }

    /** Contato, nascimento e observação do paciente: nada disso aparece com o modo seguro. */
    public <T> T doPaciente(T valor) {
        return modoSeguro ? null : valor;
    }

    /** "Bruno Almeida Souza" vira "Bruno S."; um nome só fica como está. */
    public static String abreviado(String nome) {
        String[] partes = nome.trim().split("\\s+");
        if (partes.length < 2) {
            return partes[0];
        }
        return partes[0] + " " + partes[partes.length - 1].charAt(0) + ".";
    }
}
