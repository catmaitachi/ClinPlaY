package com.clinplay.api.modules.identidade.dispositivos.models;

import java.time.Instant;
import java.util.UUID;

import com.clinplay.api.modules.shared.models.Origem;

/**
 * Uma sessão aberta da conta: um login feito em um aparelho, que continua valendo até
 * alguém sair dele ou encerrá-lo.
 *
 * <p><b>Não é entidade JPA, e não há tabela {@code clinplay.sessoes}.</b> Quem guarda a
 * sessão é o GoTrue, em {@code auth.sessions} — é ele que emite o token e é ele que aceita
 * ou recusa o refresh. Uma cópia no nosso schema seria mais um espelho a reconciliar, e
 * espelho de sessão mente no pior sentido: mostraria como conectado um aparelho que já
 * saiu, e esconderia o que abriu sessão sem nunca chamar esta API — justamente o que a
 * tela de dispositivos existe para revelar. Por isso esta classe é só a LEITURA daquela
 * linha, montada por {@code SessaoRepository}.
 *
 * <p>Do diagrama de classes, ficou de fora o {@code refreshTokenHash}. O refresh token vive
 * entre o navegador e o GoTrue e nunca passa por este backend — e não passar é uma
 * propriedade de segurança a preservar, não uma lacuna. O {@code revogar()} virou
 * {@code SessaoService#encerrar}, porque encerrar é apagar a linha do GoTrue, e isso é
 * escrita em banco, não mudança de estado em memória.
 *
 * @param id o mesmo UUID do claim {@code session_id} dos tokens desta sessão
 * @param origem IP e agente registrados pelo GoTrue no login e a cada renovação
 * @param criadaEm quando o login aconteceu
 * @param ultimoAcesso a renovação mais recente; é aproximado por natureza, já que o
 *     cliente só renova o token perto de ele vencer
 */
public record Sessao(UUID id, Origem origem, Instant criadaEm, Instant ultimoAcesso) {

    public Dispositivo dispositivo() {
        return Dispositivo.de(origem.agente());
    }

}
