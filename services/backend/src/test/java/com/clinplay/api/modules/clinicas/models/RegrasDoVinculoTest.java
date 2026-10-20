package com.clinplay.api.modules.clinicas.models;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import com.clinplay.api.modules.clinicas.models.Permissoes.Permissao;
import com.clinplay.api.modules.profiles.models.enums.Role;

class RegrasDoVinculoTest {

    @Test
    @DisplayName("dono alcança toda permissão, mesmo com as flags individuais desligadas")
    void donoImplicaTudo() {
        Permissoes dono = Permissoes.nenhuma();
        dono.setDono(true);

        for (Permissao p : Permissao.values()) {
            assertThat(dono.permite(p)).as(p.name()).isTrue();
        }
    }

    @Test
    @DisplayName("sem dono, cada permissão vale só para a própria área")
    void permissaoIsolada() {
        Permissoes p = Permissoes.nenhuma();
        p.setAdminExercicios(true);

        assertThat(p.permite(Permissao.EXERCICIOS)).isTrue();
        assertThat(p.permite(Permissao.ACOMPANHAMENTOS)).isFalse();
        assertThat(p.permite(Permissao.PROFISSIONAIS)).isFalse();
    }

    @Test
    @DisplayName("o papel da conta decide o tipo de vínculo, e administrador não tem nenhum")
    void tipoVemDoPapel() {
        assertThat(TipoVinculo.de(Role.PACIENTE)).isEqualTo(TipoVinculo.PACIENTE);
        assertThat(TipoVinculo.de(Role.FISIOTERAPEUTA)).isEqualTo(TipoVinculo.PROFISSIONAL);
        assertThat(TipoVinculo.de(Role.ADMINISTRADOR)).isNull();
    }

    @Test
    @DisplayName("convite: revogado ganha de expirado, e o limite de usos esgota")
    void estadosDoConvite() {
        Instant agora = Instant.now();
        Convite convite = new Convite();
        assertThat(convite.estado(agora)).isEqualTo(Convite.Estado.VALIDO);

        convite.setUsosMaximos(2);
        convite.setUsos(2);
        assertThat(convite.estado(agora)).isEqualTo(Convite.Estado.ESGOTADO);

        convite.setExpiraEm(agora.minus(Duration.ofMinutes(1)));
        assertThat(convite.estado(agora)).isEqualTo(Convite.Estado.EXPIRADO);

        convite.setRevogadoEm(agora.minus(Duration.ofDays(1)));
        assertThat(convite.estado(agora)).isEqualTo(Convite.Estado.REVOGADO);
    }

    @Test
    @DisplayName("convite expira no instante exato do prazo, não um instante depois")
    void expiraNoPrazo() {
        Instant agora = Instant.now();
        Convite convite = new Convite();
        convite.setExpiraEm(agora);

        assertThat(convite.estado(agora)).isEqualTo(Convite.Estado.EXPIRADO);
        assertThat(convite.estado(agora.minusMillis(1))).isEqualTo(Convite.Estado.VALIDO);
    }

}
