package com.clinplay.api.modules.profiles;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.apoio.BancoDeTesteIT;
import com.clinplay.api.modules.mensagens.publico.Canal;
import com.clinplay.api.modules.mensagens.publico.ContatoBruto;
import com.clinplay.api.modules.mensagens.publico.Mensageiro;
import com.clinplay.api.modules.mensagens.publico.Mensagem;
import com.clinplay.api.modules.mensagens.publico.ResultadoDoEnvio;
import com.clinplay.api.modules.profiles.dtos.AtualizarPerfilRequest;
import com.clinplay.api.modules.profiles.repositories.CodigoDeTelefoneRepository;
import com.clinplay.api.modules.profiles.repositories.UsuarioRepository;
import com.clinplay.api.modules.profiles.services.ConfirmacaoDoTelefone;
import com.clinplay.api.modules.profiles.services.ConfirmacaoDoTelefone.PedidoDeConfirmacao;
import com.clinplay.api.modules.profiles.services.PerfilService;
import com.clinplay.api.modules.shared.errors.ApiException;

import jakarta.persistence.EntityManager;

/**
 * O código que confirma o telefone (NOT-A12, NOT-A13), contra o Postgres de verdade. O
 * {@link Mensageiro} é dublê: é por ele que o teste lê o código que "chegou" no WhatsApp.
 */
@SpringBootTest
@Transactional
class ConfirmacaoDoTelefoneIT extends BancoDeTesteIT {

    /** O paciente das fixtures, com o telefone 31999990003. */
    private static final UUID PACIENTE = UUID.fromString("00000000-0000-4000-8000-000000000003");

    @Autowired ConfirmacaoDoTelefone confirmacao;
    @Autowired PerfilService perfis;
    @Autowired UsuarioRepository usuarios;
    @Autowired CodigoDeTelefoneRepository codigos;
    @Autowired EntityManager em;
    @MockitoBean Mensageiro mensageiro;

    @BeforeEach
    void whatsAppQueEntrega() {
        when(mensageiro.confirmarContato(any(), any())).thenReturn(new ResultadoDoEnvio(List.of(Canal.WHATSAPP), List.of()));
    }

    /** Pede o código e devolve o que foi mandado ao WhatsApp. */
    private String pedirCodigo() {
        var enviado = confirmacao.pedir(PACIENTE);
        assertThat(enviado.enviado()).isTrue();
        ArgumentCaptor<ContatoBruto> contato = ArgumentCaptor.forClass(ContatoBruto.class);
        ArgumentCaptor<Mensagem> mensagem = ArgumentCaptor.forClass(Mensagem.class);
        verify(mensageiro, org.mockito.Mockito.atLeastOnce()).confirmarContato(contato.capture(), mensagem.capture());
        assertThat(contato.getValue()).isEqualTo(new ContatoBruto(null, "31999990003"));
        return mensagem.getValue().parametrosWhatsApp().getFirst();
    }

    private void voltarNoTempo() {
        // O teste não espera um minuto: o último envio vai para o passado.
        var c = codigos.findById(PACIENTE).orElseThrow();
        c.setUltimoEnvioEm(c.getUltimoEnvioEm().minusSeconds(120));
        em.flush();
    }

    private static String codigoDe(ApiException e) {
        return e.getCodigo();
    }

    @Test
    @DisplayName("NOT-A12: o código certo confirma; o errado diz quantas tentativas restam")
    void certoEErrado() {
        String codigo = pedirCodigo();
        assertThat(codigo).matches("\\d{6}");
        String errado = codigo.equals("000000") ? "111111" : "000000";
        assertThatThrownBy(() -> confirmacao.confirmar(PACIENTE, new PedidoDeConfirmacao(errado)))
                .isInstanceOfSatisfying(ApiException.class, e -> assertThat(e.getCampos().get("codigo")).contains("Restam 4"));
        assertThat(confirmacao.confirmar(PACIENTE, new PedidoDeConfirmacao(codigo)).telefoneConfirmado()).isTrue();
        assertThat(codigos.findById(PACIENTE)).as("o código usado some").isEmpty();
        assertThatThrownBy(() -> confirmacao.pedir(PACIENTE)).isInstanceOfSatisfying(ApiException.class,
                e -> assertThat(codigoDe(e)).isEqualTo("TELEFONE_JA_CONFIRMADO"));
    }

    @Test
    @DisplayName("NOT-A12: o código vencido e o que passou do limite de tentativas são recusados")
    void vencidoELimite() {
        String codigo = pedirCodigo();
        var c = codigos.findById(PACIENTE).orElseThrow();
        c.setExpiraEm(Instant.now().minusSeconds(1));
        em.flush();
        assertThatThrownBy(() -> confirmacao.confirmar(PACIENTE, new PedidoDeConfirmacao(codigo)))
                .isInstanceOfSatisfying(ApiException.class, e -> assertThat(codigoDe(e)).isEqualTo("CODIGO_INDISPONIVEL"));

        voltarNoTempo();
        String novo = pedirCodigo();
        String errado = novo.equals("000000") ? "111111" : "000000";
        for (int i = 0; i < 5; i++) {
            assertThatThrownBy(() -> confirmacao.confirmar(PACIENTE, new PedidoDeConfirmacao(errado))).isInstanceOf(ApiException.class);
        }
        assertThatThrownBy(() -> confirmacao.confirmar(PACIENTE, new PedidoDeConfirmacao(novo)))
                .as("depois de 5 erros, nem o certo vale").isInstanceOfSatisfying(ApiException.class,
                        e -> assertThat(codigoDe(e)).isEqualTo("CODIGO_INDISPONIVEL"));
    }

    @Test
    @DisplayName("pedir de novo espera um minuto, e vale 5 vezes por dia")
    void reenvio() {
        pedirCodigo();
        assertThatThrownBy(() -> confirmacao.pedir(PACIENTE)).isInstanceOfSatisfying(ApiException.class,
                e -> assertThat(codigoDe(e)).isEqualTo("ESPERE_PARA_REENVIAR"));
        for (int i = 2; i <= 5; i++) {
            voltarNoTempo();
            confirmacao.pedir(PACIENTE);
        }
        voltarNoTempo();
        assertThatThrownBy(() -> confirmacao.pedir(PACIENTE)).isInstanceOfSatisfying(ApiException.class,
                e -> assertThat(codigoDe(e)).isEqualTo("LIMITE_DE_CODIGOS"));
    }

    @Test
    @DisplayName("NOT-A13: trocar o telefone desconfirma; mudar só a máscara, não")
    void trocarDesconfirma() {
        String codigo = pedirCodigo();
        confirmacao.confirmar(PACIENTE, new PedidoDeConfirmacao(codigo));
        var perfil = usuarios.findById(PACIENTE).orElseThrow();
        var mesmo = new AtualizarPerfilRequest(perfil.getNome(), "(31) 99999-0003", perfil.getNascimento(), null, null);
        assertThat(perfis.atualizar(PACIENTE, null, mesmo).telefoneConfirmado()).as("só a máscara mudou").isTrue();

        var outro = new AtualizarPerfilRequest(perfil.getNome(), "31988887777", LocalDate.of(1990, 1, 15), null, null);
        assertThat(perfis.atualizar(PACIENTE, null, outro).telefoneConfirmado()).isFalse();
    }
}
