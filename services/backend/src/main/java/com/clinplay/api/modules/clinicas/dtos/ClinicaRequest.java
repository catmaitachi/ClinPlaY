package com.clinplay.api.modules.clinicas.dtos;

import java.util.Locale;

import com.clinplay.api.modules.clinicas.models.Clinica;
import com.clinplay.api.modules.shared.validation.Cnpj;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Criação e edição: o PUT substitui o cadastro inteiro, então os dois corpos são iguais. */
public record ClinicaRequest(
        @NotBlank @Size(max = Clinica.NOME_TAMANHO_MAXIMO) String nome,
        @NotBlank String cnpj,
        @NotBlank @Pattern(regexp = Clinica.TAG_FORMATO,
                message = "Use de 3 a 40 letras minúsculas, números ou hífens, sem hífen nas pontas.") String tag,
        @NotBlank @Pattern(regexp = "[A-Z]{2}", message = "Informe a sigla do estado.") String uf,
        @NotBlank @Size(max = 80) String cidade,
        @NotBlank @Size(max = 80) String especialidade) {

    /** Normaliza ANTES da validação: a máscara do CNPJ e a caixa da tag não são erro de quem digitou. */
    public ClinicaRequest {
        cnpj = Cnpj.normalizar(cnpj);
        if (tag != null) tag = tag.trim().toLowerCase(Locale.ROOT);
        if (uf != null) uf = uf.trim().toUpperCase(Locale.ROOT);
        if (nome != null) nome = nome.trim();
        if (cidade != null) cidade = cidade.trim();
        if (especialidade != null) especialidade = especialidade.trim();
    }

    @AssertTrue(message = "CNPJ inválido. Confira os 14 dígitos.")
    public boolean isCnpjValido() {
        return cnpj == null || cnpj.isEmpty() || Cnpj.valido(cnpj);
    }

    public void aplicar(Clinica clinica) {
        clinica.setNome(nome);
        clinica.setCnpj(cnpj);
        clinica.setTag(tag);
        clinica.setUf(uf);
        clinica.setCidade(cidade);
        clinica.setEspecialidade(especialidade);
    }

}
