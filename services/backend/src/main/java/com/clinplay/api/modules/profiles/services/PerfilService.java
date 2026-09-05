package com.clinplay.api.modules.profiles.services;

import java.time.LocalDate;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.councils.models.Conselho;
import com.clinplay.api.modules.councils.repositories.ConselhoRepository;
import com.clinplay.api.modules.profiles.dtos.AtualizarPerfilRequest;
import com.clinplay.api.modules.profiles.dtos.CriarPerfilRequest;
import com.clinplay.api.modules.profiles.dtos.PerfilResponse;
import com.clinplay.api.modules.profiles.dtos.PreferenciasDto;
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

        return PerfilResponse.de(usuario);
    }

    /**
     * Troca o conjunto inteiro de preferências.
     *
     * <p>Endpoint próprio, e não mais um bloco em {@code PUT /api/me}: preferência se
     * aplica no instante do clique, não ao fim de um formulário, e o perfil declara que
     * {@code dadosProfissionais} é o ÚNICO campo opcional dele. Um segundo bloco opcional
     * ali desfaria a regra de que aquele endpoint substitui e não faz merge.
     */
    @Transactional
    public PreferenciasDto atualizarPreferencias(UUID id, PreferenciasDto requisicao) {
        Usuario usuario = usuarios.findById(id).orElseThrow(ApiException::perfilNaoEncontrado);

        requisicao.aplicarEm(usuario.getPreferencias());

        return PreferenciasDto.de(usuario.getPreferencias());
    }

    /**
     * Primeira das duas etapas do encerramento: marca a decisão do dono e tira o acesso,
     * sem apagar nada.
     *
     * <p>O que NÃO se escreve aqui é {@code deletadoEm}. Ele está sob o
     * {@code @SQLRestriction} da entidade, e preenchê-lo agora faria a linha sumir de
     * toda consulta JPA — a tela de reativar ficaria sem perfil para desenhar e o
     * provisionamento tentaria recriar um usuário que ainda existe, quebrando no e-mail
     * único. Quem escreve aquele campo é o coletor, depois do prazo de retenção.
     *
     * <p>Exigir {@code ATIVO} não é zelo: é o que garante que reativar tenha um destino
     * único e conhecido. Como {@code /perfil} vive dentro do {@code ProtectedRoute}, que
     * só deixa passar conta ativa, nenhum outro estado alcança este método pela UI — e o
     * que chega por fora dela é justamente o que precisa ser recusado.
     */
    @Transactional
    public PerfilResponse desabilitar(UUID id) {
        Usuario usuario = usuarios.findById(id).orElseThrow(ApiException::perfilNaoEncontrado);

        if (usuario.isDesabilitada()) {
            throw ApiException.contaJaDesabilitada();
        }
        if (usuario.getStatus() != StatusConta.ATIVO) {
            throw ApiException.contaNaoEstaAtiva();
        }

        usuario.setDesabilitadoEm(LocalDate.now());
        usuario.setStatus(StatusConta.INATIVO);

        return PerfilResponse.de(usuario);
    }

    /**
     * Desfaz a desabilitação enquanto o prazo de graça não venceu.
     *
     * <p>Volta sempre para {@code ATIVO}, e não para um estado guardado, porque não há
     * estado a guardar: só conta ativa consegue se desabilitar. Passado o prazo, o
     * coletor já preencheu {@code deletadoEm} e esta linha não é mais encontrável — o
     * {@code findById} falha antes de qualquer checagem de data, que é o comportamento
     * correto e é por isso que não há uma comparação de prazo aqui.
     */
    @Transactional
    public PerfilResponse reativar(UUID id) {
        Usuario usuario = usuarios.findById(id).orElseThrow(ApiException::perfilNaoEncontrado);

        if (!usuario.isDesabilitada()) {
            throw ApiException.contaNaoDesabilitada();
        }

        usuario.setDesabilitadoEm(null);
        usuario.setStatus(StatusConta.ATIVO);

        return PerfilResponse.de(usuario);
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
