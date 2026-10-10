package com.clinplay.api.modules.clinics.services;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.clinics.dtos.ConvitePublicoResponse;
import com.clinplay.api.modules.clinics.dtos.ConviteRequest;
import com.clinplay.api.modules.clinics.dtos.ConviteResponse;
import com.clinplay.api.modules.clinics.dtos.MinhaClinicaResponse;
import com.clinplay.api.modules.clinics.errors.ClinicaErros;
import com.clinplay.api.modules.clinics.models.ClinProfissional;
import com.clinplay.api.modules.clinics.models.Clinica;
import com.clinplay.api.modules.clinics.models.Convite;
import com.clinplay.api.modules.clinics.models.EventoHistorico.Acao;
import com.clinplay.api.modules.clinics.models.EventoHistorico.Entidade;
import com.clinplay.api.modules.clinics.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinics.models.TipoVinculo;
import com.clinplay.api.modules.clinics.repositories.ConviteRepository;
import com.clinplay.api.modules.profiles.models.Usuario;

import lombok.RequiredArgsConstructor;

/** Links de convite (ver {@link Convite}). */
@Service
@RequiredArgsConstructor
public class ConviteService {

    /** Sem 0/O e 1/l/I: o código também é lido em voz alta e digitado à mão. */
    private static final char[] ALFABETO = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789".toCharArray();
    private static final int TAMANHO_CODIGO = 10;
    private static final SecureRandom ALEATORIO = new SecureRandom();

    private final ConviteRepository convites;
    private final AcessoClinica acesso;
    private final Vinculador vinculador;
    private final HistoricoService historico;

    /** Convidar paciente pede a permissão de pacientes; convidar equipe, a de profissionais. */
    @Transactional
    public ConviteResponse criar(UUID clinicaId, UUID usuarioId, ConviteRequest requisicao) {
        ClinProfissional quem = acesso.exigir(clinicaId, usuarioId, permissaoPara(requisicao.tipo()));
        Instant agora = Instant.now();

        Convite convite = new Convite();
        convite.setClinica(quem.getClinica());
        convite.setCodigo(codigoNovo());
        convite.setTipo(requisicao.tipo());
        convite.setCriadoPor(quem.getProfissional());
        convite.setExpiraEm(requisicao.validadeDias() == null ? null
                : agora.plus(Duration.ofDays(requisicao.validadeDias())));
        convite.setUsosMaximos(requisicao.usosMaximos());
        convites.save(convite);

        historico.registrar(quem.getClinica(), quem.getProfissional(), Acao.CRIOU, Entidade.CONVITE,
                convite.getId(), "Convite para " + rotulo(requisicao.tipo()) + " criado.");
        return ConviteResponse.de(convite, agora);
    }

    /** Cada um vê os convites que poderia ter criado. */
    @Transactional(readOnly = true)
    public List<ConviteResponse> listar(UUID clinicaId, UUID usuarioId) {
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);
        Instant agora = Instant.now();
        return convites.findByClinicaIdOrderByCriadoEmDesc(clinicaId).stream()
                .filter(c -> quem.getPermissoes().permite(permissaoPara(c.getTipo())))
                .map(c -> ConviteResponse.de(c, agora))
                .toList();
    }

    /** Revogar não apaga: o convite revogado continua na lista, para ninguém recriar sem saber. */
    @Transactional
    public ConviteResponse revogar(UUID clinicaId, UUID usuarioId, UUID conviteId) {
        Convite convite = convites.findByIdAndClinicaId(conviteId, clinicaId)
                .orElseThrow(ClinicaErros::conviteNaoEncontrado);
        ClinProfissional quem = acesso.exigir(clinicaId, usuarioId, permissaoPara(convite.getTipo()));
        if (convite.getRevogadoEm() == null) {
            convite.setRevogadoEm(Instant.now());
            historico.registrar(quem.getClinica(), quem.getProfissional(), Acao.EXCLUIU, Entidade.CONVITE,
                    convite.getId(), "Convite para " + rotulo(convite.getTipo()) + " revogado.");
        }
        return ConviteResponse.de(convite, Instant.now());
    }

    /** O que a tela do link mostra antes do botão de aceitar. Qualquer conta logada pode abrir. */
    @Transactional(readOnly = true)
    public ConvitePublicoResponse consultar(String codigo, UUID usuarioId) {
        Convite convite = convites.porCodigo(codigo).orElseThrow(ClinicaErros::conviteNaoEncontrado);
        Usuario usuario = acesso.usuario(usuarioId);
        Clinica clinica = convite.getClinica();
        return new ConvitePublicoResponse(convite.getCodigo(), clinica.getNome(), clinica.getCidade(),
                clinica.getUf(), clinica.getEspecialidade(), convite.getTipo(), convite.estado(Instant.now()),
                TipoVinculo.de(usuario.getPapel()) == convite.getTipo(),
                vinculador.jaVinculado(clinica.getId(), usuario));
    }

    @Transactional
    public MinhaClinicaResponse aceitar(String codigo, UUID usuarioId) {
        Convite convite = convites.porCodigoParaUso(codigo).orElseThrow(ClinicaErros::conviteNaoEncontrado);
        if (convite.estado(Instant.now()) != Convite.Estado.VALIDO) {
            throw ClinicaErros.conviteIndisponivel();
        }
        Usuario usuario = acesso.usuario(usuarioId);
        TipoVinculo tipo = TipoVinculo.de(usuario.getPapel());
        if (tipo == null) {
            throw ClinicaErros.papelSemClinica();
        }
        if (tipo != convite.getTipo()) {
            throw ClinicaErros.conviteDeOutroTipo();
        }

        MinhaClinicaResponse resposta = vinculador.vincular(convite.getClinica(), usuario, usuario, "pelo convite");
        convite.setUsos(convite.getUsos() + 1);
        return resposta;
    }

    private String codigoNovo() {
        String codigo;
        do {
            StringBuilder sb = new StringBuilder(TAMANHO_CODIGO);
            for (int i = 0; i < TAMANHO_CODIGO; i++) {
                sb.append(ALFABETO[ALEATORIO.nextInt(ALFABETO.length)]);
            }
            codigo = sb.toString();
        } while (convites.existsByCodigo(codigo));
        return codigo;
    }

    private static Permissao permissaoPara(TipoVinculo tipo) {
        return tipo == TipoVinculo.PACIENTE ? Permissao.PACIENTES : Permissao.PROFISSIONAIS;
    }

    private static String rotulo(TipoVinculo tipo) {
        return tipo == TipoVinculo.PACIENTE ? "pacientes" : "a equipe";
    }

}
