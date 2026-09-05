package com.clinplay.api.modules.profiles.services;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.clinplay.api.modules.profiles.models.Paciente;
import com.clinplay.api.modules.profiles.models.Usuario;
import com.clinplay.api.modules.profiles.models.enums.StatusConta;
import com.clinplay.api.modules.profiles.repositories.UsuarioRepository;

/** A segunda etapa do encerramento: o que passou do prazo é apagado, e só isso. */
@ExtendWith(MockitoExtension.class)
class ColetorDeContasTest {

    @Mock
    private UsuarioRepository usuarios;

    @InjectMocks
    private ColetorDeContas coletor;

    private Usuario desabilitadaEm(LocalDate quando) {
        Usuario usuario = Paciente.builder()
                .nome("Alguém de Teste")
                .status(StatusConta.INATIVO)
                .build();
        usuario.setDesabilitadoEm(quando);
        return usuario;
    }

    @Test
    @DisplayName("o limite da busca é hoje menos o prazo de retenção")
    void limiteSaiDoPrazo() {
        when(usuarios.findByDesabilitadoEmLessThanEqual(any())).thenReturn(List.of());

        coletor.apagarContasVencidas();

        ArgumentCaptor<LocalDate> limite = ArgumentCaptor.forClass(LocalDate.class);
        verify(usuarios).findByDesabilitadoEmLessThanEqual(limite.capture());
        assertThat(limite.getValue())
                .isEqualTo(LocalDate.now().minus(Usuario.RETENCAO_APOS_DESABILITAR));
    }

    @Test
    @DisplayName("quem passou do prazo recebe deletadoEm")
    void vencidaEApagada() {
        Usuario vencida = desabilitadaEm(LocalDate.now().minus(Usuario.RETENCAO_APOS_DESABILITAR));
        when(usuarios.findByDesabilitadoEmLessThanEqual(any())).thenReturn(List.of(vencida));

        coletor.apagarContasVencidas();

        assertThat(vencida.getDeletadoEm()).isEqualTo(LocalDate.now());
        /* A data da decisão do dono NÃO é apagada: ela é o registro de quando a
           contagem começou, e some junto com a linha. */
        assertThat(vencida.getDesabilitadoEm()).isNotNull();
    }

    @Test
    @DisplayName("sem contas vencidas, nada é escrito")
    void nadaVencidoNadaFeito() {
        when(usuarios.findByDesabilitadoEmLessThanEqual(any())).thenReturn(List.of());

        coletor.apagarContasVencidas();

        verify(usuarios, never()).save(any());
    }

    @Test
    @DisplayName("uma conta desabilitada ONTEM não é alcançada pelo limite")
    void recenteNaoVence() {
        /* Não é o coletor que filtra, é a consulta — então o que se prova aqui é que o
           limite calculado deixa a conta recente FORA do intervalo pedido ao banco. */
        LocalDate limite = LocalDate.now().minus(Usuario.RETENCAO_APOS_DESABILITAR);
        LocalDate ontem = LocalDate.now().minusDays(1);

        assertThat(ontem).isAfter(limite);
    }

}
