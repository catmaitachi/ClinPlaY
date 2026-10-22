package com.clinplay.api.modules.clinicas.services;

import java.time.Clock;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.support.TransactionTemplate;

import com.clinplay.api.modules.clinicas.models.Convite;
import com.clinplay.api.modules.clinicas.models.TipoVinculo;
import com.clinplay.api.modules.clinicas.publico.ConviteCriado;
import com.clinplay.api.modules.clinicas.repositories.ConviteRepository;
import com.clinplay.api.modules.mensagens.publico.ContatoBruto;
import com.clinplay.api.modules.mensagens.publico.Mensageiro;
import com.clinplay.api.modules.mensagens.publico.Mensagem;
import com.clinplay.api.modules.mensagens.publico.ResultadoDoEnvio;

import lombok.extern.slf4j.Slf4j;

/**
 * Manda o link do convite pelo serviço genérico de mensagens (NOT-L1), depois do commit e em
 * segundo plano: o convite já existe quando o envio começa, e uma falha só fica anotada nele
 * (CLI-A19). O convite vai para o contato que quem convidou informou, sem confirmação, porque
 * a pessoa ainda não tem conta ({@link Mensageiro#enviarConvite}).
 */
@Slf4j
@Component
public class EnvioDeConvites {

    private final ConviteRepository convites;
    private final Mensageiro mensageiro;
    private final ConviteService conviteService;
    private final TransactionTemplate transacao;
    private final Clock relogio;
    /** O modelo de WhatsApp do convite recebe, nesta ordem: o nome da clínica e o link. */
    private final String modeloWhatsApp;

    public EnvioDeConvites(ConviteRepository convites, Mensageiro mensageiro, ConviteService conviteService,
            PlatformTransactionManager transacoes, Clock relogio,
            @Value("${WHATSAPP_MODELO_CONVITE:convite_clinplay}") String modeloWhatsApp) {
        this.convites = convites;
        this.mensageiro = mensageiro;
        this.conviteService = conviteService;
        this.transacao = new TransactionTemplate(transacoes);
        this.relogio = relogio;
        this.modeloWhatsApp = modeloWhatsApp;
    }

    @Async
    @TransactionalEventListener
    public void aoCriar(ConviteCriado evento) {
        try {
            transacao.executeWithoutResult(s -> convites.paraEnviar(evento.conviteId()).ifPresent(this::enviar));
        } catch (RuntimeException e) {
            // O convite fica sem envio anotado; a tela oferece reenviar e copiar o link.
            log.warn("Envio do convite {} falhou: {}", evento.conviteId(), e.getMessage());
        }
    }

    private void enviar(Convite c) {
        ResultadoDoEnvio resultado = mensageiro.enviarConvite(new ContatoBruto(c.getEmail(), c.getTelefone()), mensagem(c));
        if (resultado.saiuPorAlgum()) {
            c.setEnviadoEm(relogio.instant());
        }
        String resumo = resultado.resumo();
        c.setEnvio(resumo.length() > 300 ? resumo.substring(0, 300) : resumo);
    }

    /** O texto do convite. Curto e sem travessão, como toda a copy do produto. */
    Mensagem mensagem(Convite c) {
        String clinica = c.getClinica().getNome();
        String link = conviteService.link(c.getCodigo());
        String quem = c.getCriadoPor() == null ? clinica : c.getCriadoPor().getNome() + ", da " + clinica + ",";
        String texto = c.getTipo() == TipoVinculo.PACIENTE
                ? quem + " convidou você para acompanhar seu tratamento no ClinPlaY. Crie sua conta por este link: " + link
                : quem + " convidou você para a equipe no ClinPlaY. Entre por este link: " + link;
        return new Mensagem(clinica + " convidou você para o ClinPlaY", texto, link, modeloWhatsApp, List.of(clinica, link));
    }
}
