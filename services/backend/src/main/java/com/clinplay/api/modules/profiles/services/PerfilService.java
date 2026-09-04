package com.clinplay.api.modules.profiles.services;

import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.councils.models.Conselho;
import com.clinplay.api.modules.councils.repositories.ConselhoRepository;
import com.clinplay.api.modules.profiles.dtos.AtualizarPerfilRequest;
import com.clinplay.api.modules.profiles.dtos.CriarPerfilRequest;
import com.clinplay.api.modules.profiles.dtos.PerfilResponse;
import com.clinplay.api.modules.profiles.models.Administrador;
import com.clinplay.api.modules.profiles.models.Fisioterapeuta;
import com.clinplay.api.modules.profiles.models.Paciente;
import com.clinplay.api.modules.profiles.models.Usuario;
import com.clinplay.api.modules.profiles.models.enums.Role;
import com.clinplay.api.modules.profiles.models.enums.StatusConta;
import com.clinplay.api.modules.profiles.repositories.FisioterapeutaRepository;
import com.clinplay.api.modules.profiles.repositories.UsuarioRepository;
import com.clinplay.api.modules.shared.errors.ApiException;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class PerfilService {

    private final UsuarioRepository usuarios;
    private final FisioterapeutaRepository fisioterapeutas;
    private final ConselhoRepository conselhos;

    /**
     * Cria o perfil do usuário recém-cadastrado no Supabase.
     *
     * <p>Idempotente: chamadas repetidas devolvem o perfil existente, sem alterá-lo. Isso
     * importa porque o cliente pode reenviar depois de uma falha de rede.
     */
    @Transactional
    public PerfilResponse criar(UUID id, String email, CriarPerfilRequest requisicao) {
        return usuarios.findById(id)
                .map(PerfilResponse::de)
                .orElseGet(() -> PerfilResponse.de(usuarios.save(montar(id, email, requisicao))));
    }

    @Transactional(readOnly = true)
    public PerfilResponse buscar(UUID id) {
        return usuarios.findById(id)
                .map(PerfilResponse::de)
                .orElseThrow(ApiException::perfilNaoEncontrado);
    }

    @Transactional
    public PerfilResponse atualizar(UUID id, AtualizarPerfilRequest requisicao) {
        Usuario usuario = usuarios.findById(id).orElseThrow(ApiException::perfilNaoEncontrado);

        usuario.setNome(requisicao.nome());
        usuario.setTelefone(requisicao.telefone());
        usuario.setNascimento(requisicao.nascimento());
        usuario.setAvatar(requisicao.avatar());

        if (requisicao.dadosProfissionais() != null) {
            if (!(usuario instanceof Fisioterapeuta fisio)) {
                throw ApiException.dadosInvalidos(
                        "Dados profissionais só existem para fisioterapeuta.");
            }
            atualizarDadosProfissionais(fisio, requisicao.dadosProfissionais());
        }

        return PerfilResponse.de(usuario);
    }

    /**
     * Corrige os dados de conselho do próprio profissional.
     *
     * <p>A especialidade é sempre editável: ela é declaração de atuação, muda com a
     * carreira e não é verificada por ninguém.
     *
     * <p>Registro e conselho travam depois que o CPF chega da validação via .GOV. Até lá
     * eles são o que o profissional digitou no cadastro, e erro de digitação precisa de
     * conserto; depois, eles são a credencial que FOI verificada, e deixar trocar o número
     * mantendo o selo de verificado transformaria a verificação em enfeite. Quem precisar
     * mudar após a verificação passa por revisão, que ainda não existe: por isso é um erro
     * explícito, e não um campo escondido no formulário, que só protegeria o cliente bem
     * comportado.
     */
    private void atualizarDadosProfissionais(
            Fisioterapeuta fisio, AtualizarPerfilRequest.DadosProfissionaisRequest dados) {

        fisio.setEspecialidade(dados.especialidade());

        boolean mudouRegistro = !dados.registro().equals(fisio.getRegistro());
        boolean mudouConselho = !dados.conselhoId().equals(fisio.getConselho().getId());

        if (!mudouRegistro && !mudouConselho) {
            return;
        }

        if (fisio.isVerificado()) {
            throw ApiException.dadosInvalidos(
                    "Registro já verificado não pode ser alterado por aqui.");
        }

        if (mudouRegistro) {
            // Exclui a própria linha: sem isso, reenviar o mesmo registro acusaria
            // conflito consigo mesmo e travaria a edição da especialidade.
            if (fisioterapeutas.existsByRegistroAndIdNot(dados.registro(), fisio.getId())) {
                throw ApiException.registroEmUso();
            }
            fisio.setRegistro(dados.registro());
        }

        if (mudouConselho) {
            fisio.setConselho(conselhos.findById(dados.conselhoId())
                    .orElseThrow(ApiException::conselhoNaoEncontrado));
        }
    }

    private Usuario montar(UUID id, String email, CriarPerfilRequest requisicao) {
        Usuario usuario = switch (requisicao.tipo()) {
            case PACIENTE -> Paciente.builder().build();
            case ADMINISTRADOR -> Administrador.builder().build();
            case FISIOTERAPEUTA -> montarFisioterapeuta(requisicao);
        };

        usuario.setId(id);
        usuario.setEmail(email);
        usuario.setNome(requisicao.nome());
        usuario.setTelefone(requisicao.telefone());
        usuario.setNascimento(requisicao.nascimento());
        usuario.setAvatar(requisicao.avatar());
        usuario.setStatus(statusInicial(requisicao.tipo()));

        return usuario;
    }

    private Fisioterapeuta montarFisioterapeuta(CriarPerfilRequest requisicao) {
        if (requisicao.registro() == null || requisicao.registro().isBlank()) {
            throw ApiException.dadosInvalidos("Informe o número de registro profissional.");
        }
        if (requisicao.especialidade() == null || requisicao.especialidade().isBlank()) {
            throw ApiException.dadosInvalidos("Informe a especialidade.");
        }
        if (requisicao.conselhoId() == null) {
            throw ApiException.dadosInvalidos("Selecione o conselho profissional.");
        }
        if (fisioterapeutas.existsByRegistro(requisicao.registro())) {
            throw ApiException.registroEmUso();
        }

        Conselho conselho = conselhos.findById(requisicao.conselhoId())
                .orElseThrow(ApiException::conselhoNaoEncontrado);

        // O CPF fica nulo de propósito: ele virá da validação via .GOV, e é a ausência
        // dele que marca o profissional como não verificado.
        return Fisioterapeuta.builder()
                .registro(requisicao.registro())
                .especialidade(requisicao.especialidade())
                .conselho(conselho)
                .build();
    }

    /**
     * Quem decide o status é o servidor — o cliente não o envia. Paciente e fisioterapeuta
     * entram direto; administrador nasce bloqueado porque o cadastro é só uma solicitação,
     * liberada manualmente.
     */
    private StatusConta statusInicial(Role tipo) {
        return tipo == Role.ADMINISTRADOR ? StatusConta.BLOQUEADO : StatusConta.ATIVO;
    }

}
