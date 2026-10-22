package com.clinplay.api.modules.profiles.services;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.mensagens.publico.ContatoBruto;
import com.clinplay.api.modules.mensagens.publico.Mensageiro;
import com.clinplay.api.modules.mensagens.publico.Mensagem;
import com.clinplay.api.modules.mensagens.publico.ResultadoDoEnvio;
import com.clinplay.api.modules.profiles.dtos.PerfilResponse;
import com.clinplay.api.modules.profiles.models.CodigoDeTelefone;
import com.clinplay.api.modules.profiles.models.Usuario;
import com.clinplay.api.modules.profiles.repositories.CodigoDeTelefoneRepository;
import com.clinplay.api.modules.profiles.repositories.UsuarioRepository;
import com.clinplay.api.modules.shared.errors.ApiException;

/**
 * Confirmar o telefone com um código de 6 dígitos pelo WhatsApp (NOT-L1, NOT-A12). Só
 * depois disso a conta recebe notificação por ele.
 *
 * <ul>
 *   <li>O código vale {@link #VALIDADE} e aceita {@link #TENTATIVAS} erros; depois disso,
 *       só pedindo outro.</li>
 *   <li>Pedir de novo espera {@link #ESPERA_PARA_REENVIAR} e vale {@link #ENVIOS_POR_DIA}
 *       vezes numa janela de 24 horas: o WhatsApp custa por mensagem, e o limite segura
 *       quem aperta o botão sem parar.</li>
 *   <li>O código vale para o telefone ao qual foi: trocar o número no perfil o invalida.</li>
 * </ul>
 * O pedido responde mesmo quando a mensagem não sai (canal desligado): o código fica
 * guardado, e a tela diz que não saiu. Em desenvolvimento o código aparece no log.
 */
@Service
public class ConfirmacaoDoTelefone {

    static final Duration VALIDADE = Duration.ofMinutes(10);
    static final int TENTATIVAS = 5;
    static final Duration ESPERA_PARA_REENVIAR = Duration.ofSeconds(60);
    static final int ENVIOS_POR_DIA = 5;
    private static final SecureRandom ALEATORIO = new SecureRandom();

    private final UsuarioRepository usuarios;
    private final CodigoDeTelefoneRepository codigos;
    private final Mensageiro mensageiro;
    private final Clock relogio;
    private final String modeloDoCodigo;

    public ConfirmacaoDoTelefone(UsuarioRepository usuarios, CodigoDeTelefoneRepository codigos, Mensageiro mensageiro,
            Clock relogio, @Value("${WHATSAPP_MODELO_CODIGO:codigo_clinplay}") String modeloDoCodigo) {
        this.usuarios = usuarios;
        this.codigos = codigos;
        this.mensageiro = mensageiro;
        this.relogio = relogio;
        this.modeloDoCodigo = modeloDoCodigo;
    }

    /** O que a tela precisa para seguir: se a mensagem saiu, até quando vale e quando dá para pedir outra. */
    public record CodigoEnviado(boolean enviado, String validoAte, String reenviarApos) {
    }

    public record PedidoDeConfirmacao(String codigo) {
    }

    @Transactional
    public CodigoEnviado pedir(UUID usuarioId) {
        Usuario u = usuarios.findById(usuarioId).orElseThrow(ApiException::perfilNaoEncontrado);
        if (u.getTelefoneConfirmadoEm() != null) {
            throw new ApiException(HttpStatus.CONFLICT, "TELEFONE_JA_CONFIRMADO", "Este telefone já está confirmado.");
        }
        String telefone = digitos(u.getTelefone());
        if (telefone.length() < 10) {
            throw ApiException.campos(java.util.Map.of("telefone", "Confira o telefone, com o DDD, antes de confirmar."));
        }
        Instant agora = relogio.instant();
        CodigoDeTelefone c = codigos.findById(usuarioId).orElse(null);
        if (c != null) {
            if (agora.isBefore(c.getUltimoEnvioEm().plus(ESPERA_PARA_REENVIAR))) {
                throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "ESPERE_PARA_REENVIAR",
                        "Espere um minuto para pedir outro código.");
            }
            boolean mesmaJanela = agora.isBefore(c.getJanelaDesde().plus(Duration.ofDays(1)));
            if (mesmaJanela && c.getEnvios() >= ENVIOS_POR_DIA) {
                throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "LIMITE_DE_CODIGOS",
                        "Você já pediu muitos códigos hoje. Tente de novo amanhã.");
            }
            c.setEnvios(mesmaJanela ? c.getEnvios() + 1 : 1);
            if (!mesmaJanela) {
                c.setJanelaDesde(agora);
            }
        } else {
            c = new CodigoDeTelefone();
            c.setUsuarioId(usuarioId);
            c.setEnvios(1);
            c.setJanelaDesde(agora);
        }
        String codigo = String.format("%06d", ALEATORIO.nextInt(1_000_000));
        c.setTelefone(telefone);
        c.setCodigoHash(hash(usuarioId, codigo));
        c.setExpiraEm(agora.plus(VALIDADE));
        c.setTentativas(0);
        c.setUltimoEnvioEm(agora);
        codigos.save(c);

        ResultadoDoEnvio r = mensageiro.confirmarContato(new ContatoBruto(null, telefone), new Mensagem(
                "Seu código do ClinPlaY",
                "Seu código do ClinPlaY é " + codigo + ". Ele vale 10 minutos. Não passe para ninguém.",
                null, modeloDoCodigo, List.of(codigo)));
        return new CodigoEnviado(r.saiuPorAlgum(), c.getExpiraEm().toString(), agora.plus(ESPERA_PARA_REENVIAR).toString());
    }

    /** O erro de código grava a tentativa: por isso a exceção não desfaz a transação. */
    @Transactional(noRollbackFor = ApiException.class)
    public PerfilResponse confirmar(UUID usuarioId, PedidoDeConfirmacao pedido) {
        Usuario u = usuarios.findById(usuarioId).orElseThrow(ApiException::perfilNaoEncontrado);
        if (u.getTelefoneConfirmadoEm() != null) {
            return PerfilResponse.de(u);
        }
        CodigoDeTelefone c = codigos.findById(usuarioId).orElseThrow(ConfirmacaoDoTelefone::semCodigo);
        Instant agora = relogio.instant();
        if (!agora.isBefore(c.getExpiraEm()) || c.getTentativas() >= TENTATIVAS || !c.getTelefone().equals(digitos(u.getTelefone()))) {
            throw semCodigo();
        }
        String digitado = pedido == null || pedido.codigo() == null ? "" : pedido.codigo().replaceAll("\\D", "");
        if (!MessageDigest.isEqual(hash(usuarioId, digitado).getBytes(StandardCharsets.UTF_8),
                c.getCodigoHash().getBytes(StandardCharsets.UTF_8))) {
            c.setTentativas(c.getTentativas() + 1);
            int restam = TENTATIVAS - c.getTentativas();
            throw ApiException.campos(java.util.Map.of("codigo", restam > 0
                    ? "Código errado. " + (restam == 1 ? "Resta 1 tentativa." : "Restam " + restam + " tentativas.")
                    : "Código errado. Peça um novo."));
        }
        u.setTelefoneConfirmadoEm(agora);
        codigos.delete(c);
        return PerfilResponse.de(u);
    }

    private static ApiException semCodigo() {
        return new ApiException(HttpStatus.CONFLICT, "CODIGO_INDISPONIVEL", "Este código não vale mais. Peça um novo.");
    }

    private static String digitos(String telefone) {
        return telefone == null ? "" : telefone.replaceAll("\\D", "");
    }

    /** O id da conta entra no hash: o mesmo código de duas contas não dá o mesmo hash. */
    static String hash(UUID usuarioId, String codigo) {
        try {
            MessageDigest sha = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(sha.digest((usuarioId + ":" + codigo).getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
