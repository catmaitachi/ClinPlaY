package com.clinplay.api.modules.profiles.services;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.clinplay.api.modules.councils.models.Conselho;
import com.clinplay.api.modules.councils.repositories.ConselhoRepository;
import com.clinplay.api.modules.profiles.dtos.AtualizarPerfilRequest;
import com.clinplay.api.modules.profiles.dtos.AtualizarPerfilRequest.DadosProfissionaisRequest;
import com.clinplay.api.modules.profiles.dtos.PerfilResponse;
import com.clinplay.api.modules.profiles.models.Fisioterapeuta;
import com.clinplay.api.modules.profiles.models.Paciente;
import com.clinplay.api.modules.profiles.models.Usuario;
import com.clinplay.api.modules.profiles.models.enums.StatusConta;
import com.clinplay.api.modules.profiles.repositories.FisioterapeutaRepository;
import com.clinplay.api.modules.profiles.repositories.UsuarioRepository;
import com.clinplay.api.modules.shared.errors.ApiException;

/**
 * Edição do registro profissional pelo próprio dono, dentro do {@code PUT /api/me}.
 *
 * <p>Unidade com repositório dublê, e é o recorte certo: o que se prova aqui é a REGRA —
 * o bloco opcional que não faz merge, a trava da verificação e as três recusas. Nada
 * disso depende do banco. O que depende — o índice único do registro, que enxerga linha
 * apagada que o {@code existsBy*} não enxerga — está anotado em
 * {@code .claude/planos/dados-profissionais.md}.
 */
@ExtendWith(MockitoExtension.class)
class PerfilServiceProfissionalTest {

    @Mock
    private UsuarioRepository usuarios;

    @Mock
    private FisioterapeutaRepository fisioterapeutas;

    @Mock
    private ConselhoRepository conselhos;

    @InjectMocks
    private PerfilService perfis;

    private static final UUID ID = UUID.fromString("22222222-2222-2222-2222-222222222222");
    private static final UUID CREFITO_4 = UUID.fromString("44444444-4444-4444-4444-444444444444");
    private static final UUID CREFITO_3 = UUID.fromString("33333333-3333-3333-3333-333333333333");

    /**
     * O e-mail que o token traria, e é DE PROPÓSITO o mesmo que está na linha dublê.
     *
     * <p>O {@code atualizar} reconcilia o espelho do e-mail antes de mexer no perfil
     * (ver {@code PerfilService#sincronizarEmail}). Passando o endereço que a entidade
     * já tem, a reconciliação sai no primeiro {@code if} e não chama o repositório —
     * então estes testes seguem provando só a regra do registro profissional, que é o
     * recorte declarado da classe. Passar um endereço diferente aqui mediria a
     * reconciliação de carona, e ela tem lugar próprio.
     */
    private static final String EMAIL_FISIO = "fisio@exemplo.com";
    private static final String EMAIL_PACIENTE = "paciente@exemplo.com";

    private static Conselho conselho(UUID id, String numero, String uf) {
        return new Conselho(id, "CREFITO", numero, uf);
    }

    private Fisioterapeuta fisioterapeuta(String cpf) {
        return Fisioterapeuta.builder()
                .id(ID)
                .email(EMAIL_FISIO)
                .nome("Fisio de Teste")
                .telefone("(31) 99999-0000")
                .nascimento(LocalDate.of(1990, 1, 1))
                .status(StatusConta.ATIVO)
                .registro("123456-F")
                .especialidade("Fisioterapia Ortopédica")
                .conselho(conselho(CREFITO_4, "4", "MG"))
                .cpf(cpf)
                .build();
    }

    /** O corpo comum, sem o bloco profissional. */
    private AtualizarPerfilRequest perfilSem(DadosProfissionaisRequest bloco) {
        return new AtualizarPerfilRequest(
                "Fisio de Teste", "(31) 99999-0000", LocalDate.of(1990, 1, 1), null, bloco);
    }

    @Test
    @DisplayName("bloco ausente não toca em registro, conselho nem especialidade")
    void blocoAusenteNaoFazMerge() {
        Fisioterapeuta fisio = fisioterapeuta(null);
        when(usuarios.findById(ID)).thenReturn(Optional.of(fisio));

        perfis.atualizar(ID, EMAIL_FISIO, perfilSem(null));

        /* A razão de o bloco ser opcional: quem salva o telefone não pode apagar a
           credencial que nem estava na tela. */
        assertThat(fisio.getRegistro()).isEqualTo("123456-F");
        assertThat(fisio.getEspecialidade()).isEqualTo("Fisioterapia Ortopédica");
        assertThat(fisio.getConselho().getId()).isEqualTo(CREFITO_4);
        verify(fisioterapeutas, never()).existsByRegistroAndIdNot(any(), any());
    }

    @Test
    @DisplayName("bloco presente substitui os três campos de uma vez")
    void blocoPresenteSubstituiOsTres() {
        Fisioterapeuta fisio = fisioterapeuta(null);
        Conselho novo = conselho(CREFITO_3, "3", "SP");
        when(usuarios.findById(ID)).thenReturn(Optional.of(fisio));
        when(fisioterapeutas.existsByRegistroAndIdNot("999999-F", ID)).thenReturn(false);
        when(conselhos.findById(CREFITO_3)).thenReturn(Optional.of(novo));

        PerfilResponse resposta = perfis.atualizar(ID, EMAIL_FISIO, perfilSem(
                new DadosProfissionaisRequest("999999-F", "Fisioterapia Neurofuncional", CREFITO_3)));

        assertThat(fisio.getRegistro()).isEqualTo("999999-F");
        assertThat(fisio.getEspecialidade()).isEqualTo("Fisioterapia Neurofuncional");
        assertThat(fisio.getConselho().getId()).isEqualTo(CREFITO_3);
        assertThat(resposta.dadosProfissionais().registro()).isEqualTo("999999-F");
        assertThat(resposta.dadosProfissionais().verificado()).isFalse();
    }

    @Test
    @DisplayName("reenviar o PRÓPRIO registro não é colisão: o AndIdNot exclui a linha do dono")
    void reenviarOProprioRegistroPassa() {
        Fisioterapeuta fisio = fisioterapeuta(null);
        when(usuarios.findById(ID)).thenReturn(Optional.of(fisio));
        /* É o comportamento do `AndIdNot` que o dublê reproduz: com a própria linha fora
           da busca, o mesmo número não colide. Sem ele, trocar só a especialidade seria
           impossível. */
        when(fisioterapeutas.existsByRegistroAndIdNot("123456-F", ID)).thenReturn(false);
        when(conselhos.findById(CREFITO_4)).thenReturn(Optional.of(conselho(CREFITO_4, "4", "MG")));

        perfis.atualizar(ID, EMAIL_FISIO, perfilSem(
                new DadosProfissionaisRequest("123456-F", "Fisioterapia Esportiva", CREFITO_4)));

        assertThat(fisio.getEspecialidade()).isEqualTo("Fisioterapia Esportiva");
    }

    @Test
    @DisplayName("registro de outra conta é recusado com REGISTRO_EM_USO")
    void registroDeOutraContaEhRecusado() {
        Fisioterapeuta fisio = fisioterapeuta(null);
        when(usuarios.findById(ID)).thenReturn(Optional.of(fisio));
        when(fisioterapeutas.existsByRegistroAndIdNot("111111-F", ID)).thenReturn(true);

        assertThatThrownBy(() -> perfis.atualizar(ID, EMAIL_FISIO, perfilSem(
                new DadosProfissionaisRequest("111111-F", "Fisioterapia Ortopédica", CREFITO_4))))
                .isInstanceOf(ApiException.class)
                .extracting("codigo").isEqualTo("REGISTRO_EM_USO");

        assertThat(fisio.getRegistro()).isEqualTo("123456-F");
    }

    @Test
    @DisplayName("verificado: mudar registro ou conselho é recusado com REGISTRO_VERIFICADO")
    void verificadoTravaCredencial() {
        Fisioterapeuta fisio = fisioterapeuta("12345678900");
        when(usuarios.findById(ID)).thenReturn(Optional.of(fisio));

        assertThatThrownBy(() -> perfis.atualizar(ID, EMAIL_FISIO, perfilSem(
                new DadosProfissionaisRequest("999999-F", "Fisioterapia Ortopédica", CREFITO_4))))
                .isInstanceOf(ApiException.class)
                .extracting("codigo").isEqualTo("REGISTRO_VERIFICADO");

        /* Quem trava é o SERVIDOR: a tela nem oferece os campos nesse estado, então este
           caminho só é alcançado por fora dela — e precisa ser recusado em voz alta. */
        assertThat(fisio.getRegistro()).isEqualTo("123456-F");
        verify(conselhos, never()).findById(any());
    }

    @Test
    @DisplayName("verificado: a especialidade continua editável")
    void verificadoDeixaEspecialidadePassar() {
        Fisioterapeuta fisio = fisioterapeuta("12345678900");
        when(usuarios.findById(ID)).thenReturn(Optional.of(fisio));

        perfis.atualizar(ID, EMAIL_FISIO, perfilSem(
                new DadosProfissionaisRequest("123456-F", "Fisioterapia Respiratória", CREFITO_4)));

        /* Especialidade é declaração de atuação, não credencial: mudar de área não é
           mudar de identidade profissional. É o que dá sentido a manter a seção editável
           numa conta já verificada. */
        assertThat(fisio.getEspecialidade()).isEqualTo("Fisioterapia Respiratória");
        verify(fisioterapeutas, never()).existsByRegistroAndIdNot(any(), any());
    }

    @Test
    @DisplayName("conselho inexistente é recusado, e nada é gravado")
    void conselhoInexistenteEhRecusado() {
        Fisioterapeuta fisio = fisioterapeuta(null);
        when(usuarios.findById(ID)).thenReturn(Optional.of(fisio));
        when(fisioterapeutas.existsByRegistroAndIdNot("123456-F", ID)).thenReturn(false);
        when(conselhos.findById(CREFITO_3)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> perfis.atualizar(ID, EMAIL_FISIO, perfilSem(
                new DadosProfissionaisRequest("123456-F", "Fisioterapia Ortopédica", CREFITO_3))))
                .isInstanceOf(ApiException.class)
                .extracting("codigo").isEqualTo("CONSELHO_NAO_ENCONTRADO");

        assertThat(fisio.getConselho().getId()).isEqualTo(CREFITO_4);
    }

    @Test
    @DisplayName("paciente mandando o bloco é recusado: ele não tem registro para trocar")
    void pacienteNaoTemRegistro() {
        Usuario paciente = Paciente.builder()
                .id(ID)
                .email(EMAIL_PACIENTE)
                .nome("Paciente de Teste")
                .telefone("(31) 98888-0000")
                .nascimento(LocalDate.of(1995, 5, 5))
                .status(StatusConta.ATIVO)
                .build();
        when(usuarios.findById(ID)).thenReturn(Optional.of(paciente));

        assertThatThrownBy(() -> perfis.atualizar(ID, EMAIL_PACIENTE, perfilSem(
                new DadosProfissionaisRequest("123456-F", "Fisioterapia Ortopédica", CREFITO_4))))
                .isInstanceOf(ApiException.class)
                .extracting("codigo").isEqualTo("DADOS_INVALIDOS");
    }

}
