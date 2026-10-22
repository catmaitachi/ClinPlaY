package com.clinplay.api.modules.mensagens.services;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import com.clinplay.api.modules.mensagens.canais.CanalDeEmail;
import com.clinplay.api.modules.mensagens.canais.CanalDeWhatsApp;
import com.clinplay.api.modules.mensagens.canais.FalhaNoCanal;
import com.clinplay.api.modules.mensagens.publico.Canal;
import com.clinplay.api.modules.mensagens.publico.ContatoBruto;
import com.clinplay.api.modules.mensagens.publico.Mensagem;
import com.clinplay.api.modules.mensagens.publico.ResultadoDoEnvio;
import com.clinplay.api.modules.profiles.models.Paciente;
import com.clinplay.api.modules.profiles.models.Usuario;
import com.clinplay.api.modules.profiles.repositories.UsuarioRepository;

/** A escolha dos canais (NOT-L1): o convite vai a todo contato informado; a notificação, só ao confirmado. */
class MensageiroPelosCanaisTest {

    private final CanalDeEmail email = mock(CanalDeEmail.class);
    private final CanalDeWhatsApp whatsApp = mock(CanalDeWhatsApp.class);
    private final UsuarioRepository usuarios = mock(UsuarioRepository.class);
    private final MensageiroPelosCanais mensageiro = new MensageiroPelosCanais(email, whatsApp, usuarios);
    private final Mensagem m = new Mensagem("Assunto", "Texto", null, "modelo", List.of("a"));

    private Usuario conta(Instant emailConfirmado, Instant telefoneConfirmado) {
        Usuario u = Paciente.builder().build();
        u.setId(UUID.randomUUID());
        u.setEmail("ana@exemplo.com");
        u.setTelefone("(11) 98123-4567");
        u.setEmailConfirmadoEm(emailConfirmado);
        u.setTelefoneConfirmadoEm(telefoneConfirmado);
        when(usuarios.findById(u.getId())).thenReturn(Optional.of(u));
        return u;
    }

    @Test
    @DisplayName("NOT-A11: o convite sai pelo e-mail e pelo WhatsApp informados, sem confirmação")
    void convite() {
        when(email.configurado()).thenReturn(true);
        when(whatsApp.configurado()).thenReturn(true);
        ResultadoDoEnvio r = mensageiro.enviarConvite(new ContatoBruto("ana@exemplo.com", "11981234567"), m);
        assertThat(r.enviados()).containsExactly(Canal.EMAIL, Canal.WHATSAPP);
        verify(email).enviar("ana@exemplo.com", m);
        verify(whatsApp).enviar("11981234567", m);
    }

    @Test
    @DisplayName("NOT-A10: com o telefone não confirmado, a notificação não sai pelo WhatsApp; com o e-mail confirmado, sai pelo e-mail")
    void notificacaoSoConfirmada() {
        when(email.configurado()).thenReturn(true);
        when(whatsApp.configurado()).thenReturn(true);
        Usuario u = conta(Instant.now(), null);
        ResultadoDoEnvio r = mensageiro.notificar(u.getId(), m);
        assertThat(r.enviados()).containsExactly(Canal.EMAIL);
        verify(whatsApp, never()).enviar(anyString(), any());

        Usuario semNada = conta(null, null);
        assertThat(mensageiro.notificar(semNada.getId(), m).falhas()).containsExactly("nenhum contato confirmado");
    }

    @Test
    @DisplayName("um canal que falha não impede o outro; canal desligado entra como falha e não chama a rede")
    void falhasPorCanal() {
        when(email.configurado()).thenReturn(false);
        when(whatsApp.configurado()).thenReturn(true);
        doThrow(new FalhaNoCanal("a Meta respondeu 400")).when(whatsApp).enviar(anyString(), any());
        ResultadoDoEnvio r = mensageiro.enviarConvite(new ContatoBruto("ana@exemplo.com", "11981234567"), m);
        assertThat(r.saiuPorAlgum()).isFalse();
        assertThat(r.falhas()).containsExactly("EMAIL: canal não configurado", "WHATSAPP: a Meta respondeu 400");
        verify(email, never()).enviar(anyString(), any());

        when(email.configurado()).thenReturn(true);
        assertThat(mensageiro.enviarConvite(new ContatoBruto("ana@exemplo.com", " "), m).enviados()).containsExactly(Canal.EMAIL);
    }
}
