package com.clinplay.api.modules.identidade.dispositivos.services;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.clinplay.api.modules.identidade.dispositivos.dtos.SessaoResponse;
import com.clinplay.api.modules.identidade.dispositivos.models.Sessao;
import com.clinplay.api.modules.identidade.dispositivos.models.enums.TipoDispositivo;
import com.clinplay.api.modules.identidade.dispositivos.repositories.SessaoRepository;
import com.clinplay.api.modules.shared.errors.ApiException;
import com.clinplay.api.modules.shared.models.Origem;

/**
 * As regras de gerenciar dispositivos, com o repositório dublê.
 *
 * <p>O recorte é a REGRA: ordem da lista, recusa da sessão atual, resposta igual para
 * "não existe" e "é de outro". O SQL e o efeito no GoTrue estão no
 * {@code SessaoRepositoryIT}; o encaixe na cadeia de segurança, no
 * {@code SessaoControllerSegurancaTest}.
 */
@ExtendWith(MockitoExtension.class)
class SessaoServiceTest {

    @Mock
    private SessaoRepository repositorio;

    @InjectMocks
    private SessaoService sessoes;

    private static final UUID USUARIO = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final UUID ATUAL = UUID.fromString("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa");
    private static final UUID OUTRA = UUID.fromString("bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb");

    private static final String CHROME_WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            + "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";

    private static Sessao sessao(UUID id, Instant ultimoAcesso) {
        return new Sessao(id, new Origem("200.10.20.30", CHROME_WINDOWS),
                Instant.parse("2026-09-01T12:00:00Z"), ultimoAcesso);
    }

    @Test
    @DisplayName("a atual vem primeiro mesmo sendo a menos recente; as outras, da mais recente")
    void ordemDaLista() {
        UUID antiga = UUID.randomUUID();
        UUID semData = UUID.randomUUID();
        when(repositorio.listarDoUsuario(USUARIO)).thenReturn(List.of(
                sessao(antiga, Instant.parse("2026-09-10T08:00:00Z")),
                sessao(semData, null),
                sessao(ATUAL, Instant.parse("2026-09-09T08:00:00Z")),
                sessao(OUTRA, Instant.parse("2026-09-17T08:00:00Z"))));

        List<SessaoResponse> lista = sessoes.listar(USUARIO, ATUAL);

        assertThat(lista).extracting(SessaoResponse::id)
                .containsExactly(ATUAL, OUTRA, antiga, semData);
        assertThat(lista).extracting(SessaoResponse::atual)
                .containsExactly(true, false, false, false);
    }

    @Test
    @DisplayName("a resposta traz o aparelho deduzido, não o agente cru")
    void respostaSemAgenteCru() {
        when(repositorio.listarDoUsuario(USUARIO))
                .thenReturn(List.of(sessao(ATUAL, Instant.parse("2026-09-17T08:00:00Z"))));

        SessaoResponse resposta = sessoes.listar(USUARIO, ATUAL).getFirst();

        assertThat(resposta.dispositivo().tipo()).isEqualTo(TipoDispositivo.COMPUTADOR);
        assertThat(resposta.dispositivo().navegador()).isEqualTo("Chrome");
        assertThat(resposta.dispositivo().sistema()).isEqualTo("Windows");
        assertThat(resposta.ip()).isEqualTo("200.10.20.30");
    }

    @Test
    @DisplayName("encerrar outra sessão apaga filtrando pelo dono")
    void encerrarOutra() {
        when(repositorio.encerrar(OUTRA, USUARIO)).thenReturn(true);

        sessoes.encerrar(USUARIO, ATUAL, OUTRA);

        verify(repositorio).encerrar(OUTRA, USUARIO);
    }

    @Test
    @DisplayName("encerrar a sessão atual é recusado ANTES de qualquer escrita")
    void atualRecusada() {
        assertThatThrownBy(() -> sessoes.encerrar(USUARIO, ATUAL, ATUAL))
                .isInstanceOf(ApiException.class)
                .extracting("codigo").isEqualTo("DISPOSITIVO_ATUAL");

        verify(repositorio, never()).encerrar(any(), any());
    }

    @Test
    @DisplayName("sessão inexistente ou de outra conta dá o mesmo 404")
    void naoEncontradaOuAlheia() {
        /* O repositório devolve `false` nos dois casos, porque o delete filtra por
           `user_id`. É o que impede a API de confirmar que um id alheio existe. */
        when(repositorio.encerrar(OUTRA, USUARIO)).thenReturn(false);

        assertThatThrownBy(() -> sessoes.encerrar(USUARIO, ATUAL, OUTRA))
                .isInstanceOf(ApiException.class)
                .hasFieldOrPropertyWithValue("codigo", "DISPOSITIVO_NAO_ENCONTRADO")
                .extracting("status").hasToString("404 NOT_FOUND");
    }

    @Test
    @DisplayName("encerrar as outras mantém a atual e devolve a contagem")
    void encerrarOutras() {
        when(repositorio.encerrarOutras(USUARIO, ATUAL)).thenReturn(3);

        assertThat(sessoes.encerrarOutras(USUARIO, ATUAL).encerradas()).isEqualTo(3);
        verify(repositorio).encerrarOutras(USUARIO, ATUAL);
    }

    @Test
    @DisplayName("sem outras sessões abertas, a resposta é zero, e não erro")
    void nenhumaOutra() {
        when(repositorio.encerrarOutras(USUARIO, ATUAL)).thenReturn(0);

        assertThat(sessoes.encerrarOutras(USUARIO, ATUAL).encerradas()).isZero();
    }

}
