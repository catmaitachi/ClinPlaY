package com.clinplay.api.modules.profiles.dtos;

import java.time.LocalDate;
import java.util.UUID;

import com.clinplay.api.modules.profiles.models.Fisioterapeuta;
import com.clinplay.api.modules.profiles.models.Usuario;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Size;

/** Campos que o próprio usuário pode alterar. Papel e status não estão aqui de propósito. */
public record AtualizarPerfilRequest(
        @NotBlank @Size(max = Usuario.NOME_TAMANHO_MAXIMO) String nome,
        @NotBlank @Size(max = 20) String telefone,
        @NotNull @Past LocalDate nascimento,
        String avatar,

        /**
         * O ÚNICO campo opcional deste endpoint, e a exceção declarada à regra de que ele
         * substitui e não faz merge.
         *
         * <p>Duas razões, e as duas são estruturais. Os três campos de dentro são
         * {@code not null} no banco, então "ausente significa apagar" nem é possível de
         * expressar; e exigir o bloco em todo {@code PUT} obrigaria um paciente a mandar
         * campos que ele não tem. <b>Presente, substitui os três de uma vez; ausente, não
         * toca em nada.</b>
         *
         * <p>É o que permite os dois modos de edição do perfil serem independentes: salvar
         * o telefone não pode mexer na credencial profissional, e salvar a credencial não
         * pode desfazer um telefone que a pessoa acabou de digitar.
         */
        @Valid DadosProfissionaisRequest dadosProfissionais) {

    /**
     * Registro profissional do fisioterapeuta.
     *
     * <p>Os três são obrigatórios DENTRO do bloco, pelo mesmo motivo que os quatro campos
     * de preferências são: dois aparelhos gravando metade cada um fazem um valor voltar
     * sozinho, sem nada na tela explicando o que aconteceu.
     *
     * <p>O que decide se registro e conselho podem MUDAR não está aqui — está no
     * {@code PerfilService}, que consulta a verificação por CPF. Validação de formato não
     * é lugar de regra de negócio, e um campo desabilitado no formulário só protegeria o
     * cliente bem comportado.
     */
    public record DadosProfissionaisRequest(
            @NotBlank @Size(max = Fisioterapeuta.REGISTRO_TAMANHO_MAXIMO) String registro,
            @NotBlank @Size(max = 255) String especialidade,
            @NotNull UUID conselhoId) {
    }

}
