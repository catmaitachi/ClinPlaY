package com.clinplay.api.modules.profiles.services;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.councils.models.Conselho;
import com.clinplay.api.modules.councils.repositories.ConselhoRepository;
import com.clinplay.api.modules.identidade.dispositivos.services.SessaoService;
import com.clinplay.api.modules.profiles.dtos.AtualizarPerfilRequest;
import com.clinplay.api.modules.profiles.dtos.AtualizarPerfilRequest.DadosProfissionaisRequest;
import com.clinplay.api.modules.profiles.dtos.CriarPerfilRequest;
import com.clinplay.api.modules.profiles.dtos.PerfilResponse;
import com.clinplay.api.modules.profiles.dtos.PreferenciasDto;
import com.clinplay.api.modules.profiles.models.Administrador;
import com.clinplay.api.modules.profiles.models.Fisioterapeuta;
import com.clinplay.api.modules.profiles.models.Paciente;
import com.clinplay.api.modules.profiles.models.Usuario;
import com.clinplay.api.modules.profiles.models.enums.Role;
import com.clinplay.api.modules.profiles.models.enums.StatusConta;
import com.clinplay.api.modules.profiles.publico.VetoDeDesabilitacao;
import com.clinplay.api.modules.profiles.repositories.FisioterapeutaRepository;
import com.clinplay.api.modules.profiles.repositories.UsuarioRepository;
import com.clinplay.api.modules.shared.errors.ApiException;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class PerfilService {

    private final UsuarioRepository usuarios;
    private final FisioterapeutaRepository fisioterapeutas;
    private final ConselhoRepository conselhos;
    private final SessaoService sessoes;
    /** Os motivos de outros módulos para a conta não se desabilitar (CLI-A11). */
    private final List<VetoDeDesabilitacao> vetos;

    /**
     * Cria o perfil do usuário recém-cadastrado no Supabase.
     *
     * <p>Idempotente: chamadas repetidas devolvem o perfil existente, sem alterá-lo. Isso
     * importa porque o cliente pode reenviar depois de uma falha de rede.
     */
    @Transactional
    public PerfilResponse criar(UUID id, String email, CriarPerfilRequest requisicao) {
        if (usuarios.foiExcluido(id)) {
            throw new ApiException(org.springframework.http.HttpStatus.FORBIDDEN,
                    "CONTA_EXCLUIDA", "Esta conta foi excluída.");
        }
        return usuarios.findById(id)
                .map(PerfilResponse::de)
                .orElseGet(() -> PerfilResponse.de(usuarios.save(montar(id, email, requisicao))));
    }

    /**
     * Perfil do próprio usuário, com o e-mail reconciliado a partir do token.
     *
     * <p>Não é {@code readOnly}, e a razão é a linha abaixo: quem manda no e-mail é o
     * GoTrue, e {@code clinplay.usuarios.email} é um espelho dele. Ver
     * {@link #sincronizarEmail}.
     */
    @Transactional
    public PerfilResponse buscar(UUID id, String emailDoToken) {
        Usuario usuario = usuarios.findById(id).orElseThrow(ApiException::perfilNaoEncontrado);
        sincronizarEmail(usuario, emailDoToken);
        return PerfilResponse.de(usuario);
    }

    /**
     * Substitui o perfil. O corpo é o estado final, não um conjunto de mudanças.
     *
     * <p>A única exceção é {@code dadosProfissionais}, que é opcional: presente, substitui
     * os três campos de uma vez; ausente, não toca em nada. É o que mantém os dois modos
     * de edição do perfil independentes — salvar o telefone não pode mexer na credencial
     * profissional, e salvar a credencial não pode desfazer um telefone recém-digitado.
     */
    @Transactional
    public PerfilResponse atualizar(UUID id, String emailDoToken, AtualizarPerfilRequest requisicao) {
        Usuario usuario = usuarios.findById(id).orElseThrow(ApiException::perfilNaoEncontrado);
        sincronizarEmail(usuario, emailDoToken);

        usuario.setNome(requisicao.nome());
        // Trocar o telefone desconfirma (NOT-A13): o código confirmou o número antigo.
        if (!mesmoTelefone(usuario.getTelefone(), requisicao.telefone())) {
            usuario.setTelefoneConfirmadoEm(null);
        }
        usuario.setTelefone(requisicao.telefone());
        usuario.setNascimento(requisicao.nascimento());
        usuario.setAvatar(requisicao.avatar());

        if (requisicao.dadosProfissionais() != null) {
            aplicarDadosProfissionais(usuario, requisicao.dadosProfissionais());
        }

        return PerfilResponse.de(usuario);
    }

    /**
     * Troca o registro profissional, com a trava da verificação.
     *
     * <p><b>A trava mora aqui, e não num campo desabilitado no formulário.</b> Enquanto o
     * CPF não chega da validação via .GOV, registro e conselho são o que a pessoa digitou
     * no cadastro, e digitação errada precisa de conserto; a partir dela, os dois passam a
     * ser o que o conselho confirmou, e mudá-los esvaziaria a verificação. Campo escondido
     * protegeria só o cliente bem comportado — esta regra vale para o app Flutter e para
     * um {@code curl} igualmente.
     *
     * <p>A especialidade é editável nos DOIS casos: ela é declaração de atuação, não
     * credencial. É o que dá sentido a manter a seção editável numa conta já verificada.
     *
     * <p>A comparação da trava é por valor e sem {@code trim}, de propósito: {@code criar}
     * também não trima, e trimar só de um lado faria um registro gravado com espaço no
     * cadastro nunca casar consigo mesmo, prendendo o dono fora da própria especialidade.
     */
    private void aplicarDadosProfissionais(Usuario usuario, DadosProfissionaisRequest dados) {
        if (!(usuario instanceof Fisioterapeuta fisio)) {
            throw ApiException.dadosInvalidos(
                    "Só o perfil de fisioterapeuta tem registro profissional.");
        }

        boolean mudouCredencial = !dados.registro().equals(fisio.getRegistro())
                || !dados.conselhoId().equals(fisio.getConselho().getId());

        if (fisio.isVerificado()) {
            if (mudouCredencial) {
                throw ApiException.registroVerificado();
            }
            fisio.setEspecialidade(dados.especialidade());
            return;
        }

        /* `AndIdNot` porque a própria linha já tem este registro: sem excluí-la, reenviar
           o mesmo número acusaria conflito consigo mesmo e travaria a troca da
           especialidade, que é o caminho mais comum desta tela. */
        if (fisioterapeutas.existsByRegistroAndIdNot(dados.registro(), fisio.getId())) {
            throw ApiException.registroEmUso();
        }

        Conselho conselho = conselhos.findById(dados.conselhoId())
                .orElseThrow(ApiException::conselhoNaoEncontrado);

        fisio.setRegistro(dados.registro());
        fisio.setEspecialidade(dados.especialidade());
        fisio.setConselho(conselho);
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
    public PerfilResponse desabilitar(UUID id, UUID sessaoAtual) {
        Usuario usuario = usuarios.findById(id).orElseThrow(ApiException::perfilNaoEncontrado);

        if (usuario.isDesabilitada()) {
            throw ApiException.contaJaDesabilitada();
        }
        if (usuario.getStatus() != StatusConta.ATIVO) {
            throw ApiException.contaNaoEstaAtiva();
        }
        // CLI-A11: o responsável por uma clínica passa a posse antes.
        vetos.forEach(veto -> veto.conferir(id));

        usuario.setDesabilitadoEm(LocalDate.now());
        usuario.setStatus(StatusConta.INATIVO);

        /* IDE-13: os outros aparelhos saem junto, na requisição seguinte de cada um. Este
           aparelho fica: o cliente lê a resposta e só então faz o logout, que precisa do
           token ainda válido (ver `useDesabilitarConta`). */
        sessoes.encerrarOutras(id, sessaoAtual);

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

        if (usuario.getStatus() == StatusConta.BLOQUEADO) {
            throw new ApiException(org.springframework.http.HttpStatus.FORBIDDEN,
                    "CONTA_BLOQUEADA", "Esta conta foi bloqueada pela administração.");
        }

        if (!usuario.isDesabilitada()) {
            throw ApiException.contaNaoDesabilitada();
        }

        usuario.setDesabilitadoEm(null);
        usuario.setStatus(StatusConta.ATIVO);

        return PerfilResponse.de(usuario);
    }

    /**
     * Alinha o e-mail da nossa linha com o claim do token.
     *
     * <p>O e-mail é CREDENCIAL, e a credencial mora no GoTrue: a coluna daqui é um
     * espelho dele, guardado porque é útil listar e buscar por e-mail sem consultar o
     * schema {@code auth}. Espelho que ninguém atualiza mente, e este mentia em dois
     * casos que já existem hoje, antes mesmo de a tela de trocar e-mail existir:
     *
     * <ul>
     *   <li>alguém troca o endereço pelo painel do Supabase, e o {@code GET /api/me}
     *       passa a devolver o antigo para sempre;
     *   <li>e, pior, o endereço antigo continua OCUPANDO a coluna única daqui, então o
     *       dia em que alguém se cadastrar com ele o provisionamento falha com
     *       {@code duplicate key}. É a mesma família de armadilha do perfil órfão que o
     *       CLAUDE.md já registra.
     * </ul>
     *
     * <p>Reconciliar na leitura é o que torna isso auto-curável: não depende de a pessoa
     * abrir o perfil nem de um endpoint novo, e não coloca objeto SQL nosso dentro do
     * schema {@code auth}, o que este projeto não faz.
     *
     * <p>A colisão é checada ANTES de escrever, e quando existe a gravação é abandonada
     * com aviso no log em vez de estourar. Deixar a violação de unicidade chegar ao flush
     * marcaria a transação como rollback-only e transformaria o {@code GET /api/me} num
     * 409: a pessoa ficaria fora do aplicativo por causa de uma linha que não é dela.
     * E-mail desatualizado numa leitura é bem menos grave que isso.
     */
    private void sincronizarEmail(Usuario usuario, String emailDoToken) {
        if (emailDoToken == null || emailDoToken.isBlank()
                || emailDoToken.equalsIgnoreCase(usuario.getEmail())) {
            return;
        }

        if (usuarios.existsByEmailIgnoreCaseAndIdNot(emailDoToken, usuario.getId())) {
            log.warn("E-mail do token ja pertence a outra linha de clinplay.usuarios; "
                    + "perfil {} segue com o endereco antigo", usuario.getId());
            return;
        }

        log.info("E-mail do perfil {} reconciliado com o claim do token", usuario.getId());
        usuario.setEmail(emailDoToken);
        // O GoTrue só troca o e-mail do token depois de confirmar o novo endereço.
        usuario.setEmailConfirmadoEm(java.time.Instant.now());
    }

    /** O mesmo número, com ou sem máscara: "(11) 98123-4567" e "11981234567" são iguais. */
    static boolean mesmoTelefone(String a, String b) {
        String x = a == null ? "" : a.replaceAll("\\D", "");
        String y = b == null ? "" : b.replaceAll("\\D", "");
        return x.equals(y);
    }

    /** Valida antes de enviar um convite, sem criar credencial ou perfil. */
    public void validarCriacao(CriarPerfilRequest requisicao) {
        montar(UUID.randomUUID(), "validacao@clinplay.invalid", requisicao);
    }

    private Usuario montar(UUID id, String email, CriarPerfilRequest requisicao) {
        Usuario usuario = switch (requisicao.tipo()) {
            case PACIENTE -> Paciente.builder().build();
            case ADMINISTRADOR -> Administrador.builder().build();
            case FISIOTERAPEUTA -> montarFisioterapeuta(requisicao);
        };

        usuario.setId(id);
        usuario.setEmail(email);
        // O perfil só nasce depois de a sessão existir, e o GoTrue só abre sessão com o e-mail confirmado.
        usuario.setEmailConfirmadoEm(java.time.Instant.now());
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
