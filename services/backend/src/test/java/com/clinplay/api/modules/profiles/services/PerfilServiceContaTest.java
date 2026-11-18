package com.clinplay.api.modules.profiles.services;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.http.HttpStatus;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import com.clinplay.api.modules.councils.repositories.ConselhoRepository;
import com.clinplay.api.modules.identidade.dispositivos.services.SessaoService;
import com.clinplay.api.modules.profiles.dtos.PerfilResponse;
import com.clinplay.api.modules.profiles.dtos.PreferenciasDto;
import com.clinplay.api.modules.profiles.models.Paciente;
import com.clinplay.api.modules.profiles.models.Usuario;
import com.clinplay.api.modules.profiles.models.enums.StatusConta;
import com.clinplay.api.modules.profiles.models.enums.TamanhoFonte;
import com.clinplay.api.modules.profiles.models.enums.Tema;
import com.clinplay.api.modules.profiles.publico.VetoDeDesabilitacao;
import com.clinplay.api.modules.profiles.repositories.FisioterapeutaRepository;
import com.clinplay.api.modules.profiles.repositories.UsuarioRepository;
import com.clinplay.api.modules.shared.errors.ApiException;

/**
 * O ciclo de vida da conta: desabilitar, reativar e as recusas.
 *
 * <p>São testes de unidade com repositório dublê, e é o recorte certo para o que se quer
 * provar aqui: a máquina de estados e a aritmética do prazo não dependem do banco. O que
 * DEPENDE dele — o {@code @SQLRestriction} escondendo a linha apagada e o
 * {@code ddl-auto} criando as colunas novas — não é verificável assim, e está anotado em
 * {@code .claude/planos/manter-conta.md} para a primeira subida com Postgres de pé.
 */
@ExtendWith(MockitoExtension.class)
class PerfilServiceContaTest {

    @Mock
    private UsuarioRepository usuarios;

    @Mock
    private FisioterapeutaRepository fisioterapeutas;

    @Mock
    private ConselhoRepository conselhos;

    @InjectMocks
    private PerfilService perfis;

    @Mock
    private SessaoService sessoes;

    /** Os vetos de outros módulos (CLI-A11): vazio, nada impede; o teste do veto põe um. */
    @Spy
    private List<VetoDeDesabilitacao> vetos = new ArrayList<>();

    private static final UUID ID = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final UUID SESSAO = UUID.fromString("22222222-2222-2222-2222-222222222222");

    private Usuario contaAtiva() {
        return Paciente.builder()
                .id(ID)
                .email("alguem@exemplo.com")
                .nome("Alguém de Teste")
                .telefone("(31) 99999-0000")
                .nascimento(LocalDate.of(1990, 1, 1))
                .status(StatusConta.ATIVO)
                .build();
    }

    @Test
    @DisplayName("desabilitar grava a data e o status, e NÃO toca em deletadoEm")
    void desabilitarMarcaSemApagar() {
        Usuario usuario = contaAtiva();
        when(usuarios.findById(ID)).thenReturn(Optional.of(usuario));

        PerfilResponse resposta = perfis.desabilitar(ID, SESSAO);

        assertThat(usuario.getDesabilitadoEm()).isEqualTo(LocalDate.now());
        assertThat(usuario.getStatus()).isEqualTo(StatusConta.INATIVO);
        /* O ponto do desenho inteiro: enquanto isto for nulo, a linha continua
           visível ao JPA e a tela de reativar tem perfil para desenhar. */
        assertThat(usuario.getDeletadoEm()).isNull();
        assertThat(resposta.desabilitadoEm()).isEqualTo(LocalDate.now());
    }

    @Test
    @DisplayName("IDE-13: desabilitar encerra as sessões dos outros aparelhos e preserva a deste")
    void desabilitarEncerraAsOutrasSessoes() {
        when(usuarios.findById(ID)).thenReturn(Optional.of(contaAtiva()));

        perfis.desabilitar(ID, SESSAO);

        verify(sessoes).encerrarOutras(ID, SESSAO);
    }

    @Test
    @DisplayName("desabilitar recusado não encerra sessão nenhuma")
    void recusaNaoEncerraSessao() {
        Usuario usuario = contaAtiva();
        usuario.setStatus(StatusConta.BLOQUEADO);
        when(usuarios.findById(ID)).thenReturn(Optional.of(usuario));

        assertThatThrownBy(() -> perfis.desabilitar(ID, SESSAO)).isInstanceOf(ApiException.class);
        verify(sessoes, never()).encerrarOutras(any(), any());
    }

    @Test
    @DisplayName("CLI-A11: um veto de outro módulo recusa antes de escrever ou encerrar sessão")
    void vetoRecusaSemMexerEmNada() {
        Usuario usuario = contaAtiva();
        when(usuarios.findById(ID)).thenReturn(Optional.of(usuario));
        vetos.add(id -> {
            throw new ApiException(HttpStatus.CONFLICT, "RESPONSAVEL_POR_CLINICA", "Passe a posse antes.");
        });

        assertThatThrownBy(() -> perfis.desabilitar(ID, SESSAO)).isInstanceOf(ApiException.class)
                .hasMessage("Passe a posse antes.");
        assertThat(usuario.getStatus()).isEqualTo(StatusConta.ATIVO);
        assertThat(usuario.getDesabilitadoEm()).isNull();
        verify(sessoes, never()).encerrarOutras(any(), any());
    }

    @Test
    @DisplayName("a data prevista de exclusão é a de hoje mais o prazo de retenção")
    void exclusaoPrevistaSaiDoPrazo() {
        Usuario usuario = contaAtiva();
        when(usuarios.findById(ID)).thenReturn(Optional.of(usuario));

        PerfilResponse resposta = perfis.desabilitar(ID, SESSAO);

        assertThat(resposta.exclusaoPrevistaEm())
                .isEqualTo(LocalDate.now().plus(Usuario.RETENCAO_APOS_DESABILITAR));
    }

    @Test
    @DisplayName("conta em uso não tem data de exclusão para mostrar")
    void contaAtivaNaoTemExclusaoPrevista() {
        Usuario usuario = contaAtiva();

        assertThat(usuario.getExclusaoPrevistaEm()).isNull();
        assertThat(usuario.isDesabilitada()).isFalse();
    }

    @Test
    @DisplayName("desabilitar duas vezes é recusado, e a data original não é sobrescrita")
    void desabilitarDuasVezesRecusa() {
        Usuario usuario = contaAtiva();
        LocalDate original = LocalDate.now().minusDays(30);
        usuario.setDesabilitadoEm(original);
        usuario.setStatus(StatusConta.INATIVO);
        when(usuarios.findById(ID)).thenReturn(Optional.of(usuario));

        assertThatThrownBy(() -> perfis.desabilitar(ID, SESSAO))
                .isInstanceOf(ApiException.class)
                .hasFieldOrPropertyWithValue("codigo", "CONTA_JA_DESABILITADA");

        /* Sem esta garantia, um clique repetido empurraria o prazo para a frente e a
           conta nunca venceria. */
        assertThat(usuario.getDesabilitadoEm()).isEqualTo(original);
    }

    @Test
    @DisplayName("conta bloqueada não pode ser desabilitada")
    void bloqueadaNaoDesabilita() {
        Usuario usuario = contaAtiva();
        usuario.setStatus(StatusConta.BLOQUEADO);
        when(usuarios.findById(ID)).thenReturn(Optional.of(usuario));

        assertThatThrownBy(() -> perfis.desabilitar(ID, SESSAO))
                .isInstanceOf(ApiException.class)
                .hasFieldOrPropertyWithValue("codigo", "CONTA_NAO_ESTA_ATIVA");

        assertThat(usuario.getDesabilitadoEm()).isNull();
    }

    @Test
    @DisplayName("reativar limpa a data e devolve a conta para ATIVO")
    void reativarLimpaEVolta() {
        Usuario usuario = contaAtiva();
        usuario.setDesabilitadoEm(LocalDate.now().minusMonths(3));
        usuario.setStatus(StatusConta.INATIVO);
        when(usuarios.findById(ID)).thenReturn(Optional.of(usuario));

        PerfilResponse resposta = perfis.reativar(ID);

        assertThat(usuario.getDesabilitadoEm()).isNull();
        assertThat(usuario.getStatus()).isEqualTo(StatusConta.ATIVO);
        assertThat(resposta.desabilitadoEm()).isNull();
        assertThat(resposta.exclusaoPrevistaEm()).isNull();
    }

    @Test
    @DisplayName("reativar conta em uso é recusado")
    void reativarAtivaRecusa() {
        when(usuarios.findById(ID)).thenReturn(Optional.of(contaAtiva()));

        assertThatThrownBy(() -> perfis.reativar(ID))
                .isInstanceOf(ApiException.class)
                .hasFieldOrPropertyWithValue("codigo", "CONTA_NAO_DESABILITADA");
    }

    @Test
    @DisplayName("perfil inexistente é 404 nos dois caminhos")
    void semPerfilFalha() {
        when(usuarios.findById(ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> perfis.desabilitar(ID, SESSAO))
                .isInstanceOf(ApiException.class)
                .hasFieldOrPropertyWithValue("codigo", "PERFIL_NAO_ENCONTRADO");
        assertThatThrownBy(() -> perfis.reativar(ID))
                .isInstanceOf(ApiException.class)
                .hasFieldOrPropertyWithValue("codigo", "PERFIL_NAO_ENCONTRADO");
    }

    @Test
    @DisplayName("conta nova nasce com as preferências padrão, e não com nulos")
    void preferenciasNascemPreenchidas() {
        /* O `@Builder.Default` do embutido é o que garante isto. Sem ele o
           `@SuperBuilder` ignora o inicializador em silêncio e o save grava nulo nas
           quatro colunas `not null`. */
        Usuario usuario = contaAtiva();

        assertThat(usuario.getPreferencias()).isNotNull();
        assertThat(usuario.getPreferencias().getTamanhoFonte()).isEqualTo(TamanhoFonte.PADRAO);
        assertThat(usuario.getPreferencias().isReduzirMovimento()).isFalse();
        /* O padrão do tema é SISTEMA, e não CLARO: conta nova não impõe cor nenhuma,
           ela obedece ao `prefers-color-scheme` do aparelho até alguém discordar. */
        assertThat(usuario.getPreferencias().getTema()).isEqualTo(Tema.SISTEMA);
    }

    @Test
    @DisplayName("atualizar preferências substitui o conjunto inteiro")
    void preferenciasSubstituem() {
        Usuario usuario = contaAtiva();
        usuario.getPreferencias().setAltoContraste(true);
        when(usuarios.findById(ID)).thenReturn(Optional.of(usuario));

        PreferenciasDto resposta = perfis.atualizarPreferencias(
                ID, new PreferenciasDto(TamanhoFonte.MAIOR, Tema.ESCURO, true, false, false));

        assertThat(resposta.tamanhoFonte()).isEqualTo(TamanhoFonte.MAIOR);
        assertThat(resposta.tema()).isEqualTo(Tema.ESCURO);
        assertThat(resposta.reduzirMovimento()).isTrue();
        /* O que não veio marcado é DESLIGADO, não preservado: o endpoint substitui. */
        assertThat(resposta.altoContraste()).isFalse();
        assertThat(usuario.getPreferencias().isAltoContraste()).isFalse();
    }

}
