package com.clinplay.api.modules.identidade.dispositivos.services;

import java.util.Comparator;
import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.identidade.dispositivos.dtos.SessaoResponse;
import com.clinplay.api.modules.identidade.dispositivos.dtos.SessoesEncerradasResponse;
import com.clinplay.api.modules.identidade.dispositivos.errors.SessaoErros;
import com.clinplay.api.modules.identidade.dispositivos.models.Sessao;
import com.clinplay.api.modules.identidade.dispositivos.repositories.SessaoRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * Gerenciar dispositivos: ver onde a conta está conectada e derrubar o que não deveria
 * estar.
 *
 * <p><b>Encerrar tira o acesso em duas frentes, e as duas são necessárias.</b> Apagar a
 * sessão no GoTrue impede o aparelho de RENOVAR o token, e é o que o obriga a fazer login
 * de novo; mas o access token que ele já tem vale até expirar (uma hora, no padrão do
 * Supabase). Quem fecha essa janela na API é o {@code SessaoAtivaValidator}, que recusa na
 * requisição seguinte o token de sessão que não existe mais.
 *
 * <p>Os dois ids chegam sempre do token validado — o do usuário e o da sessão atual —,
 * nunca do corpo da requisição. O único id que o cliente escolhe é o da sessão a encerrar,
 * e ele só alcança sessões do próprio dono.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class SessaoService {

    private final SessaoRepository sessoes;

    /**
     * Todas as sessões abertas, com a atual no topo e as demais da mais recente para a mais
     * antiga.
     *
     * <p>A atual vai primeiro porque é a referência da tela ("este dispositivo"), e o resto
     * por último acesso porque a pergunta de quem abre a tela é "quem está usando a minha
     * conta agora?". Sessão sem data vai para o fim: não há como dizer que ela é recente.
     */
    @Transactional(readOnly = true)
    public List<SessaoResponse> listar(UUID usuario, UUID sessaoAtual) {
        Comparator<Sessao> atualPrimeiro =
                Comparator.comparing(sessao -> !sessao.id().equals(sessaoAtual));
        Comparator<Sessao> maisRecente =
                Comparator.comparing(Sessao::ultimoAcesso, Comparator.nullsLast(Comparator.reverseOrder()));

        return sessoes.listarDoUsuario(usuario).stream()
                .sorted(atualPrimeiro.thenComparing(maisRecente))
                .map(sessao -> SessaoResponse.de(sessao, sessaoAtual))
                .toList();
    }

    /**
     * Encerra uma sessão de OUTRO aparelho.
     *
     * <p>A atual é recusada antes de qualquer escrita (ver {@link SessaoErros#dispositivoAtual}).
     * A de outra conta nem chega a ser encontrada: o repositório apaga filtrando pelo dono,
     * e a resposta é o mesmo 404 de uma sessão que não existe.
     */
    @Transactional
    public void encerrar(UUID usuario, UUID sessaoAtual, UUID sessao) {
        if (sessao.equals(sessaoAtual)) {
            throw SessaoErros.dispositivoAtual();
        }
        if (!sessoes.encerrar(sessao, usuario)) {
            throw SessaoErros.dispositivoNaoEncontrado();
        }

        /* Em INFO, como o coletor de contas: é a pista de que alguém tirou um aparelho da
           conta, e ajuda a reconstruir um incidente. Vai só o id do usuário — IP e agente
           são dado pessoal e não entram em log. */
        log.info("Usuário {} encerrou 1 sessão de outro dispositivo.", usuario);
    }

    /** Encerra todas as sessões menos a atual. Não ter nenhuma outra não é erro. */
    @Transactional
    public SessoesEncerradasResponse encerrarOutras(UUID usuario, UUID sessaoAtual) {
        int encerradas = sessoes.encerrarOutras(usuario, sessaoAtual);

        if (encerradas > 0) {
            log.info("Usuário {} encerrou {} sessão(ões) de outros dispositivos.", usuario, encerradas);
        }

        return new SessoesEncerradasResponse(encerradas);
    }

}
