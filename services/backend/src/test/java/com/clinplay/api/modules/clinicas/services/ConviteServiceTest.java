package com.clinplay.api.modules.clinicas.services;

import static com.clinplay.api.modules.clinicas.services.Fixtures.*;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.clinplay.api.modules.clinicas.models.Clinica;
import com.clinplay.api.modules.clinicas.models.Convite;
import com.clinplay.api.modules.clinicas.models.TipoVinculo;
import com.clinplay.api.modules.clinicas.repositories.ConviteRepository;
import com.clinplay.api.modules.profiles.models.Paciente;
import com.clinplay.api.modules.shared.errors.ApiException;

@ExtendWith(MockitoExtension.class)
class ConviteServiceTest {

    @Mock private ConviteRepository convites;
    @Mock private AcessoClinica acesso;
    @Mock private Vinculador vinculador;
    @Mock private HistoricoService historico;
    @InjectMocks private ConviteService servico;

    private final Clinica clinica = clinica();
    private final Paciente paciente = paciente("Paula");

    private Convite convite(TipoVinculo tipo) {
        Convite c = new Convite();
        c.setClinica(clinica);
        c.setCodigo("abcDEF2345");
        c.setTipo(tipo);
        return c;
    }

    @Test
    @DisplayName("link de equipe não põe paciente na equipe")
    void tipoIncompativel() {
        when(convites.porCodigoParaUso("abcDEF2345")).thenReturn(Optional.of(convite(TipoVinculo.PROFISSIONAL)));
        when(acesso.usuario(paciente.getId())).thenReturn(paciente);

        assertThatThrownBy(() -> servico.aceitar("abcDEF2345", paciente.getId()))
                .isInstanceOf(ApiException.class).hasFieldOrPropertyWithValue("codigo", "CONVITE_DE_OUTRO_TIPO");
        verify(vinculador, never()).vincular(any(), any(), any(), any());
    }

    @Test
    @DisplayName("convite expirado não é aceito, e nem chega a olhar a conta")
    void expirado() {
        Convite c = convite(TipoVinculo.PACIENTE);
        c.setExpiraEm(Instant.now().minus(Duration.ofHours(1)));
        when(convites.porCodigoParaUso("abcDEF2345")).thenReturn(Optional.of(c));

        assertThatThrownBy(() -> servico.aceitar("abcDEF2345", paciente.getId()))
                .isInstanceOf(ApiException.class).hasFieldOrPropertyWithValue("codigo", "CONVITE_INDISPONIVEL");
        verify(vinculador, never()).vincular(any(), any(), any(), any());
    }

    @Test
    @DisplayName("aceitar um convite válido vincula a pessoa e conta o uso")
    void aceitaEConta() {
        Convite c = convite(TipoVinculo.PACIENTE);
        c.setUsosMaximos(3);
        c.setUsos(2);
        when(convites.porCodigoParaUso("abcDEF2345")).thenReturn(Optional.of(c));
        when(acesso.usuario(paciente.getId())).thenReturn(paciente);

        servico.aceitar("abcDEF2345", paciente.getId());

        verify(vinculador).vincular(clinica, paciente, null, "pelo convite");
        assertThat(c.getUsos()).isEqualTo(3);
        assertThat(c.estado(Instant.now())).isEqualTo(Convite.Estado.ESGOTADO);
    }

}
