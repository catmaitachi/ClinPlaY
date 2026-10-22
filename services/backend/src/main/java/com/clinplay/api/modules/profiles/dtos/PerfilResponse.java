package com.clinplay.api.modules.profiles.dtos;

import java.time.LocalDate;
import java.util.UUID;

import com.clinplay.api.modules.councils.dtos.ConselhoResponse;
import com.clinplay.api.modules.profiles.models.Fisioterapeuta;
import com.clinplay.api.modules.profiles.models.Usuario;
import com.clinplay.api.modules.profiles.models.enums.Role;
import com.clinplay.api.modules.profiles.models.enums.StatusConta;
import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * Perfil como o cliente o enxerga. É um DTO explícito, e não a entidade serializada,
 * para que mudanças no modelo não quebrem o web nem um futuro app.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record PerfilResponse(
        UUID id,
        String email,
        String nome,
        String telefone,
        LocalDate nascimento,
        String avatar,
        Role papel,
        StatusConta status,
        /* Os dois só aparecem na conta desabilitada, e é a presença deles que separa
           "o dono desativou" de "nunca foi liberada" — as duas situações compartilham
           o status INATIVO, e sem isto a tela de reativar e a de conta em análise
           seriam o mesmo destino. */
        LocalDate desabilitadoEm,
        LocalDate exclusaoPrevistaEm,
        /* Viaja junto do perfil, e não num GET próprio: a tela precisa delas no mesmo
           instante em que sabe quem é o usuário, e uma segunda requisição só atrasaria
           a aplicação, que já acontece depois da primeira pintura. */
        PreferenciasDto preferencias,
        DadosProfissionaisResponse dadosProfissionais,
        /* Só do profissional (IDE-18); ausente para o paciente, como na demo. */
        Boolean modoSeguro,
        /* Notificação só sai por contato confirmado (NOT-L1). */
        boolean emailConfirmado,
        boolean telefoneConfirmado) {

    /** Presente apenas quando o usuário é fisioterapeuta. */
    public record DadosProfissionaisResponse(
            String registro,
            String especialidade,
            ConselhoResponse conselho,
            boolean verificado) {
    }

    public static PerfilResponse de(Usuario usuario) {
        return new PerfilResponse(
                usuario.getId(),
                usuario.getEmail(),
                usuario.getNome(),
                usuario.getTelefone(),
                usuario.getNascimento(),
                usuario.getAvatar(),
                usuario.getPapel(),
                usuario.getStatus(),
                usuario.getDesabilitadoEm(),
                usuario.getExclusaoPrevistaEm(),
                PreferenciasDto.de(usuario.getPreferencias()),
                usuario instanceof Fisioterapeuta fisio ? dadosDe(fisio) : null,
                usuario instanceof Fisioterapeuta fisio ? fisio.isModoSeguro() : null,
                usuario.getEmailConfirmadoEm() != null,
                usuario.getTelefoneConfirmadoEm() != null);
    }

    private static DadosProfissionaisResponse dadosDe(Fisioterapeuta fisio) {
        return new DadosProfissionaisResponse(
                fisio.getRegistro(),
                fisio.getEspecialidade(),
                ConselhoResponse.de(fisio.getConselho()),
                fisio.isVerificado());
    }

}
