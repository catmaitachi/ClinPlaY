package com.clinplay.api.modules.mensagens.publico;

/** O contato que a clínica digitou para quem ainda não tem conta; um dos dois pode ser nulo. */
public record ContatoBruto(String email, String telefone) {
}
