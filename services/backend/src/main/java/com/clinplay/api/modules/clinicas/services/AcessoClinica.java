package com.clinplay.api.modules.clinicas.services;

import java.util.UUID;

import org.springframework.stereotype.Service;

import com.clinplay.api.modules.clinicas.errors.ClinicaErros;
import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinicas.repositories.ClinPacienteRepository;
import com.clinplay.api.modules.clinicas.repositories.ClinProfissionalRepository;
import com.clinplay.api.modules.profiles.models.Usuario;
import com.clinplay.api.modules.profiles.repositories.UsuarioRepository;
import com.clinplay.api.modules.shared.errors.ApiException;

import lombok.RequiredArgsConstructor;

/**
 * A pergunta que toda rota da área clínica faz antes de qualquer outra: quem está pedindo
 * pertence a ESTA clínica, e pode fazer isto?
 *
 * <p><b>A resposta vem sempre do banco, a cada requisição</b>, pela mesma razão de o papel
 * vir do banco no {@code UsuarioJwtConverter}: tirar alguém da equipe ou revogar uma
 * permissão vale no request seguinte. A clínica nunca vem do token nem do corpo; ela vem
 * da URL e é conferida aqui contra o vínculo de quem chama.
 *
 * <p>Espalhar essa checagem por serviço faria o próximo endpoint nascer aberto quando
 * alguém esquecesse a linha. Concentrada, esquecer de chamá-la significa não ter a
 * clínica em mãos, e o código seguinte nem compila do jeito óbvio.
 */
@Service
@RequiredArgsConstructor
public class AcessoClinica {

    private final ClinProfissionalRepository profissionais;
    private final ClinPacienteRepository pacientes;
    private final UsuarioRepository usuarios;

    /**
     * O vínculo de equipe ATIVO de quem chama, ou 404 se não houver (ver
     * {@link ClinicaErros#clinicaNaoEncontrada}): o vínculo desativado não dá acesso (CLI-Q6).
     */
    public ClinProfissional profissional(UUID clinicaId, UUID usuarioId) {
        return profissionais.buscar(clinicaId, usuarioId)
                .filter(ClinProfissional::isAtivo)
                .orElseThrow(ClinicaErros::clinicaNaoEncontrada);
    }

    /** Como {@link #profissional}, e além disso exige a permissão. */
    public ClinProfissional exigir(UUID clinicaId, UUID usuarioId, Permissao permissao) {
        ClinProfissional vinculo = profissional(clinicaId, usuarioId);
        if (!vinculo.getPermissoes().permite(permissao)) {
            throw ClinicaErros.semPermissao();
        }
        return vinculo;
    }

    /** Membro de qualquer lado: equipe ou paciente. Para o que os dois podem ler. */
    public void exigirMembro(UUID clinicaId, UUID usuarioId) {
        if (!profissionais.existsByClinicaIdAndProfissionalId(clinicaId, usuarioId)
                && !pacientes.existsByClinicaIdAndPacienteId(clinicaId, usuarioId)) {
            throw ClinicaErros.clinicaNaoEncontrada();
        }
    }

    public Usuario usuario(UUID usuarioId) {
        return usuarios.findById(usuarioId).orElseThrow(ApiException::perfilNaoEncontrado);
    }

}
