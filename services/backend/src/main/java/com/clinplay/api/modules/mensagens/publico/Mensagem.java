package com.clinplay.api.modules.mensagens.publico;

import java.util.List;

/**
 * Uma mensagem, pronta para qualquer canal. {@code texto} é o corpo em texto simples (o
 * e-mail o usa, com {@code link} como botão); o WhatsApp só manda mensagem a quem não
 * escreveu antes por um modelo aprovado pela Meta, então ele usa {@code modeloWhatsApp} com
 * {@code parametrosWhatsApp}, na ordem do modelo.
 */
public record Mensagem(String assunto, String texto, String link, String modeloWhatsApp, List<String> parametrosWhatsApp) {
}
