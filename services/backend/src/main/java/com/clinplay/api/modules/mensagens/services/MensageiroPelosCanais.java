package com.clinplay.api.modules.mensagens.services;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.mensagens.canais.CanalDeEmail;
import com.clinplay.api.modules.mensagens.canais.CanalDeWhatsApp;
import com.clinplay.api.modules.mensagens.canais.FalhaNoCanal;
import com.clinplay.api.modules.mensagens.publico.Canal;
import com.clinplay.api.modules.mensagens.publico.ContatoBruto;
import com.clinplay.api.modules.mensagens.publico.Mensageiro;
import com.clinplay.api.modules.mensagens.publico.Mensagem;
import com.clinplay.api.modules.mensagens.publico.ResultadoDoEnvio;
import com.clinplay.api.modules.profiles.models.Usuario;
import com.clinplay.api.modules.profiles.repositories.UsuarioRepository;

/**
 * O {@link Mensageiro}: manda a mensagem por todo canal que o destino tiver, e cada canal
 * conta sozinho (um falhar não impede o outro). Canal sem configuração (desenvolvimento,
 * testes, demonstração) não manda nada: anota no log o que mandaria e entra no resultado
 * como falha, para a tela dizer que não saiu e oferecer "Copiar link".
 *
 * <p>A regra de contato confirmado (NOT-L1) mora aqui, num lugar só: {@link #notificar} lê
 * a conta e usa só o e-mail e o telefone confirmados. Convite e código de confirmação vão
 * para o contato que veio, porque a pessoa ainda não tem conta ou está confirmando.
 */
@Service
public class MensageiroPelosCanais implements Mensageiro {

    private static final Logger LOG = LoggerFactory.getLogger(MensageiroPelosCanais.class);

    private final CanalDeEmail email;
    private final CanalDeWhatsApp whatsApp;
    private final UsuarioRepository usuarios;

    public MensageiroPelosCanais(CanalDeEmail email, CanalDeWhatsApp whatsApp, UsuarioRepository usuarios) {
        this.email = email;
        this.whatsApp = whatsApp;
        this.usuarios = usuarios;
    }

    @Override
    public ResultadoDoEnvio enviarConvite(ContatoBruto contato, Mensagem mensagem) {
        return enviar(vazioViraNulo(contato.email()), vazioViraNulo(contato.telefone()), mensagem);
    }

    @Override
    public ResultadoDoEnvio confirmarContato(ContatoBruto contato, Mensagem mensagem) {
        return enviar(vazioViraNulo(contato.email()), vazioViraNulo(contato.telefone()), mensagem);
    }

    @Override
    @Transactional(readOnly = true)
    public ResultadoDoEnvio notificar(UUID usuarioId, Mensagem mensagem) {
        Usuario u = usuarios.findById(usuarioId).orElse(null);
        if (u == null) {
            return new ResultadoDoEnvio(List.of(), List.of("conta não encontrada"));
        }
        String paraEmail = u.getEmailConfirmadoEm() != null ? vazioViraNulo(u.getEmail()) : null;
        String paraTelefone = u.getTelefoneConfirmadoEm() != null ? vazioViraNulo(u.getTelefone()) : null;
        if (paraEmail == null && paraTelefone == null) {
            return new ResultadoDoEnvio(List.of(), List.of("nenhum contato confirmado"));
        }
        return enviar(paraEmail, paraTelefone, mensagem);
    }

    private ResultadoDoEnvio enviar(String paraEmail, String paraTelefone, Mensagem m) {
        List<Canal> enviados = new ArrayList<>();
        List<String> falhas = new ArrayList<>();
        if (paraEmail != null) {
            tentar(Canal.EMAIL, email.configurado(), () -> email.enviar(paraEmail, m), m, enviados, falhas);
        }
        if (paraTelefone != null) {
            tentar(Canal.WHATSAPP, whatsApp.configurado(), () -> whatsApp.enviar(paraTelefone, m), m, enviados, falhas);
        }
        return new ResultadoDoEnvio(List.copyOf(enviados), List.copyOf(falhas));
    }

    private static void tentar(Canal canal, boolean configurado, Runnable envio, Mensagem m, List<Canal> enviados, List<String> falhas) {
        if (!configurado) {
            // Em desenvolvimento é por aqui que se lê o link do convite ou o código.
            LOG.info("{} não configurado; a mensagem não saiu: {} | {}", canal, m.assunto(), m.texto());
            falhas.add(canal + ": canal não configurado");
            return;
        }
        try {
            envio.run();
            enviados.add(canal);
        } catch (FalhaNoCanal e) {
            LOG.warn("{} falhou: {}", canal, e.getMessage());
            falhas.add(canal + ": " + e.getMessage());
        }
    }

    private static String vazioViraNulo(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }
}
