package com.clinplay.api.modules.clinicas.services;

import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

import org.hibernate.Hibernate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.acompanhamentos.repositories.AcompanhamentoRepository;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.DadosDaClinica;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.DetalheDoProfissional;
import com.clinplay.api.modules.clinicas.dtos.PainelDtos.MinhaClinica;
import com.clinplay.api.modules.clinicas.errors.ClinicaErros;
import com.clinplay.api.modules.clinicas.models.ClinPaciente;
import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.Clinica;
import com.clinplay.api.modules.clinicas.models.Convite;
import com.clinplay.api.modules.clinicas.models.EventoHistorico.Tipo;
import com.clinplay.api.modules.clinicas.models.EventoHistorico.TipoDeAlvo;
import com.clinplay.api.modules.clinicas.models.Permissoes;
import com.clinplay.api.modules.clinicas.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinicas.models.Solicitacao;
import com.clinplay.api.modules.clinicas.models.SolicitacaoPaciente;
import com.clinplay.api.modules.clinicas.models.SolicitacaoProfissional;
import com.clinplay.api.modules.clinicas.models.TipoVinculo;
import com.clinplay.api.modules.clinicas.repositories.ClinPacienteRepository;
import com.clinplay.api.modules.clinicas.repositories.ClinProfissionalRepository;
import com.clinplay.api.modules.clinicas.repositories.ClinicaRepository;
import com.clinplay.api.modules.clinicas.repositories.ConviteRepository;
import com.clinplay.api.modules.clinicas.repositories.SolicitacaoRepository;
import com.clinplay.api.modules.profiles.models.Fisioterapeuta;
import com.clinplay.api.modules.profiles.models.Paciente;
import com.clinplay.api.modules.profiles.models.Usuario;
import com.clinplay.api.modules.shared.errors.ApiException;
import com.clinplay.api.modules.shared.validation.Cnpj;

import lombok.RequiredArgsConstructor;

/**
 * As escritas da área clínica no contrato do painel: criar e editar a clínica, pedir
 * vínculo e responder ao pedido, convidar por e-mail, desativar e reativar vínculos e mudar
 * permissões. As frases de erro são as da demo, que a tela mostra embaixo de cada campo.
 */
@Service
@RequiredArgsConstructor
public class GestaoService {

    private static final Pattern TAG = Pattern.compile("[a-z0-9-]{3,30}");
    private static final Pattern EMAIL = Pattern.compile("[^\\s@]+@[^\\s@]+\\.[^\\s@]+");
    private static final Set<String> UFS = Set.of("AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS",
            "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO");
    private static final char[] ALFABETO = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789".toCharArray();
    private static final SecureRandom ALEATORIO = new SecureRandom();
    /** Convite e pedido valem 30 dias (CLI-Q8). */
    private static final Duration VALIDADE_DO_CONVITE = Duration.ofDays(30);

    private final AcessoClinica acesso;
    private final ClinicaRepository clinicas;
    private final ClinProfissionalRepository profissionais;
    private final ClinPacienteRepository pacientes;
    private final SolicitacaoRepository solicitacoes;
    private final ConviteRepository convites;
    private final AcompanhamentoRepository acompanhamentos;
    private final Vinculador vinculador;
    private final HistoricoService historico;
    private final PainelService painel;
    private final Clock relogio;

    public record DadosPedidos(String nome, String cnpj, String tag, String uf, String cidade, String especialidade,
            Boolean publica) {
    }

    public record PedidoDeVinculo(String clinicaId) {
    }

    public record PedidoDeConvite(String email, String papel) {
    }

    public record PedidoDePermissoes(List<String> permissoes) {
    }

    /* ---- A clínica ---- */

    /** Clínica é do profissional (CLI-01); quem cria nasce responsável, com todas as permissões. */
    @Transactional
    public MinhaClinica criar(UUID usuarioId, DadosPedidos pedido) {
        if (!(usuario(usuarioId) instanceof Fisioterapeuta criador)) {
            throw ClinicaErros.semPermissao("Só profissionais criam clínicas.");
        }
        Clinica clinica = new Clinica();
        aplicar(clinica, pedido, null);
        clinicas.save(clinica);
        ClinProfissional dono = new ClinProfissional(clinica, criador, Permissoes.deDono());
        dono.setDesde(LocalDate.now(relogio.withZone(clinica.zona())));
        profissionais.save(dono);
        historico.registrar(clinica, dono, Tipo.CLINICA_CRIADA, "criou a clínica");
        return painel.minhasClinicas(usuarioId).stream().filter(c -> c.id().equals(clinica.getId().toString()))
                .findFirst().orElseThrow();
    }

    @Transactional
    public DadosDaClinica editar(UUID clinicaId, UUID usuarioId, DadosPedidos pedido) {
        ClinProfissional quem = acesso.exigir(clinicaId, usuarioId, Permissao.CLINICA);
        Clinica clinica = quem.getClinica();
        aplicar(clinica, pedido, clinicaId);
        clinica.setPublica(pedido != null && Boolean.TRUE.equals(pedido.publica()));
        historico.registrar(clinica, quem, Tipo.CLINICA_EDITADA, "editou os dados da clínica");
        clinicas.flush();
        return painel.dados(clinica, acompanhamentos.daClinica(clinicaId));
    }

    /** Nome, CNPJ (opcional), tag, UF, cidade e especialidade (CLI-04). */
    private void aplicar(Clinica clinica, DadosPedidos pedido, UUID excetoId) {
        DadosPedidos p = pedido == null ? new DadosPedidos(null, null, null, null, null, null, null) : pedido;
        Map<String, String> campos = new LinkedHashMap<>();
        String nome = p.nome() == null ? "" : p.nome().trim();
        String cnpj = Cnpj.normalizar(p.cnpj() == null ? "" : p.cnpj());
        String tag = p.tag() == null ? "" : p.tag().trim().toLowerCase(Locale.ROOT);
        String cidade = p.cidade() == null ? "" : p.cidade().trim();
        String especialidade = p.especialidade() == null ? "" : p.especialidade().trim();
        if (nome.length() < 2) {
            campos.put("nome", "Diga o nome da clínica.");
        } else if (nome.length() > Clinica.NOME_TAMANHO_MAXIMO) {
            campos.put("nome", "Até " + Clinica.NOME_TAMANHO_MAXIMO + " caracteres.");
        }
        if (!cnpj.isEmpty() && cnpj.length() != 14) {
            campos.put("cnpj", "O CNPJ tem 14 números.");
        } else if (!cnpj.isEmpty() && !Cnpj.valido(cnpj)) {
            campos.put("cnpj", "Confira o CNPJ.");
        } else if (!cnpj.isEmpty() && (excetoId == null ? clinicas.existsByCnpj(cnpj) : clinicas.existsByCnpjAndIdNot(cnpj, excetoId))) {
            campos.put("cnpj", "Esse CNPJ já é de outra clínica.");
        }
        if (!TAG.matcher(tag).matches()) {
            campos.put("tag", "De 3 a 30 letras, números ou hífen.");
        } else if (excetoId == null ? clinicas.existsByTag(tag) : clinicas.existsByTagAndIdNot(tag, excetoId)) {
            campos.put("tag", "Essa tag já é de outra clínica.");
        }
        if (p.uf() == null || !UFS.contains(p.uf())) {
            campos.put("uf", "Escolha o estado.");
        }
        if (cidade.isEmpty() || cidade.length() > 80) {
            campos.put("cidade", "Diga a cidade.");
        }
        if (especialidade.isEmpty() || especialidade.length() > 80) {
            campos.put("especialidade", "Diga a especialidade.");
        }
        if (!campos.isEmpty()) {
            throw ApiException.campos(campos);
        }
        clinica.setNome(nome);
        clinica.setCnpj(cnpj.isEmpty() ? null : cnpj);
        clinica.setTag(tag);
        clinica.setUf(p.uf());
        clinica.setCidade(cidade);
        clinica.setEspecialidade(especialidade);
    }

    /* ---- Pedido de vínculo ---- */

    /** Pedir para entrar numa clínica PÚBLICA de que a pessoa ainda não faz parte. */
    @Transactional
    public Map<String, String> pedirVinculo(UUID usuarioId, PedidoDeVinculo pedido) {
        Usuario usuario = usuario(usuarioId);
        UUID clinicaId = id(pedido == null ? null : pedido.clinicaId());
        Clinica clinica = clinicaId == null ? null : clinicas.findById(clinicaId).filter(Clinica::isPublica).orElse(null);
        if (clinica == null || vinculador.jaVinculado(clinica.getId(), usuario)) {
            throw ClinicaErros.vinculoNaoEncontrado();
        }
        if (painel.meusPedidosPendentes(usuarioId).stream().anyMatch(s -> s.getClinica().getId().equals(clinica.getId()))) {
            throw ClinicaErros.pedidoDuplicado();
        }
        Solicitacao novo;
        if (usuario instanceof Paciente paciente) {
            SolicitacaoPaciente s = new SolicitacaoPaciente();
            s.setPaciente(paciente);
            novo = s;
        } else if (usuario instanceof Fisioterapeuta profissional) {
            SolicitacaoProfissional s = new SolicitacaoProfissional();
            s.setProfissional(profissional);
            novo = s;
        } else {
            throw ClinicaErros.papelSemClinica();
        }
        novo.setClinica(clinica);
        novo.setSolicitadoEm(Instant.now(relogio));
        solicitacoes.save(novo);
        return Map.of("id", novo.getId().toString());
    }

    /** Aprovado, o pedido vira vínculo; recusado, só fica no histórico. */
    @Transactional
    public void responder(UUID clinicaId, UUID usuarioId, UUID solicitacaoId, boolean aprovar) {
        Solicitacao s = solicitacoes.findByIdAndClinicaId(solicitacaoId, clinicaId)
                .filter(x -> x.getTipo() != Solicitacao.Tipo.EXERCICIO)
                .orElseThrow(ClinicaErros::vinculoNaoEncontrado);
        Permissao permissao = s.getTipo() == Solicitacao.Tipo.PACIENTE ? Permissao.PACIENTES : Permissao.PROFISSIONAIS;
        ClinProfissional quem = acesso.exigir(clinicaId, usuarioId, permissao);
        if (!s.isPendente()) {
            throw ClinicaErros.solicitacaoJaRespondida();
        }
        if (aprovar) {
            s.aprovar(null);
            vinculador.vincular(quem.getClinica(), s.getSolicitante(), quem);
        } else {
            s.recusar(null);
            historico.registrar(quem.getClinica(), quem, Tipo.VINCULO_RECUSADO, "recusou o pedido de",
                    new HistoricoService.Alvo(s.getTipo() == Solicitacao.Tipo.PACIENTE ? TipoDeAlvo.PACIENTE : TipoDeAlvo.PROFISSIONAL,
                            null, s.getSolicitante().getNome()));
        }
    }

    /* ---- Convite por e-mail ---- */

    /**
     * Convidar pelo e-mail (CLI-08, CLI-10, D19): quem tem a permissão do papel convida. A
     * resposta não diz se a conta existe, para o convite não servir de sonda. Vale 30 dias.
     */
    @Transactional
    public Map<String, String> convidar(UUID clinicaId, UUID usuarioId, PedidoDeConvite pedido) {
        String papel = pedido == null ? null : pedido.papel();
        if (!"PACIENTE".equals(papel) && !"PROFISSIONAL".equals(papel)) {
            throw ApiException.dadosInvalidos("Diga quem você convida.");
        }
        TipoVinculo tipo = TipoVinculo.valueOf(papel);
        ClinProfissional quem = acesso.exigir(clinicaId, usuarioId,
                tipo == TipoVinculo.PACIENTE ? Permissao.PACIENTES : Permissao.PROFISSIONAIS);
        String email = pedido.email() == null ? "" : pedido.email().trim().toLowerCase(Locale.ROOT);
        if (!EMAIL.matcher(email).matches() || email.length() > 255) {
            throw ApiException.campos(Map.of("email", "Confira o e-mail."));
        }
        Instant agora = Instant.now(relogio);
        Convite convite = new Convite();
        convite.setClinica(quem.getClinica());
        convite.setCodigo(codigoNovo());
        convite.setTipo(tipo);
        convite.setEmail(email);
        convite.setCriadoPor(quem.getProfissional());
        convite.setCriadoEm(agora);
        convite.setExpiraEm(agora.plus(VALIDADE_DO_CONVITE));
        convite.setUsosMaximos(1);
        convites.save(convite);
        LocalDate expira = agora.plus(VALIDADE_DO_CONVITE).atZone(quem.getClinica().zona()).toLocalDate();
        return Map.of("email", email, "expiraEm", expira.toString());
    }

    private String codigoNovo() {
        String codigo;
        do {
            StringBuilder sb = new StringBuilder(10);
            for (int i = 0; i < 10; i++) {
                sb.append(ALFABETO[ALEATORIO.nextInt(ALFABETO.length)]);
            }
            codigo = sb.toString();
        } while (convites.existsByCodigo(codigo));
        return codigo;
    }

    /* ---- Vínculos e permissões ---- */

    /** Desativar não apaga (D20): o histórico e os acompanhamentos ficam, o acesso não. */
    @Transactional
    public void alterarPaciente(UUID clinicaId, UUID usuarioId, UUID vinculoId, boolean ativar) {
        ClinProfissional quem = acesso.exigir(clinicaId, usuarioId, Permissao.PACIENTES);
        ClinPaciente v = pacientes.daClinica(clinicaId, vinculoId).orElseThrow(ClinicaErros::vinculoNaoEncontrado);
        v.setAtivo(ativar);
        historico.registrar(quem.getClinica(), quem, ativar ? Tipo.VINCULO_REATIVADO : Tipo.VINCULO_DESATIVADO,
                ativar ? "reativou o vínculo de" : "desativou o vínculo de",
                new HistoricoService.Alvo(TipoDeAlvo.PACIENTE, v.getId(), v.getPaciente().getNome()));
    }

    @Transactional
    public void alterarProfissional(UUID clinicaId, UUID usuarioId, UUID vinculoId, boolean ativar) {
        Editavel e = editavel(clinicaId, usuarioId, vinculoId);
        e.alvo().setAtivo(ativar);
        historico.registrar(e.quem().getClinica(), e.quem(), ativar ? Tipo.VINCULO_REATIVADO : Tipo.VINCULO_DESATIVADO,
                ativar ? "reativou o vínculo de" : "desativou o vínculo de",
                new HistoricoService.Alvo(TipoDeAlvo.PROFISSIONAL, e.alvo().getId(), e.alvo().getProfissional().getNome()));
    }

    /**
     * As permissões de outro profissional (CLI-11): nunca as do responsável nem as próprias, e
     * só o responsável dá e tira a de profissionais (a que concede as outras). Com isso as três
     * travas de escalada da branch da clínica continuam: ninguém se promove, ninguém rebaixa o
     * dono, e a clínica nunca fica sem responsável.
     */
    @Transactional
    public DetalheDoProfissional alterarPermissoes(UUID clinicaId, UUID usuarioId, UUID vinculoId, PedidoDePermissoes pedido) {
        Editavel e = editavel(clinicaId, usuarioId, vinculoId);
        Set<Permissao> pedidas = EnumSet.noneOf(Permissao.class);
        for (String nome : pedido == null || pedido.permissoes() == null ? List.<String>of() : pedido.permissoes()) {
            for (Permissao p : Permissao.values()) {
                if (p.name().equals(nome)) {
                    pedidas.add(p);
                }
            }
        }
        Permissoes atuais = e.alvo().getPermissoes();
        if (!e.quem().getPermissoes().isDono()
                && pedidas.contains(Permissao.PROFISSIONAIS) != atuais.permite(Permissao.PROFISSIONAIS)) {
            throw ClinicaErros.semPermissao("Só o responsável dá e tira a permissão de profissionais.");
        }
        e.alvo().setPermissoes(new Permissoes(false, pedidas.contains(Permissao.EXERCICIOS), pedidas.contains(Permissao.PACIENTES),
                pedidas.contains(Permissao.PROFISSIONAIS), pedidas.contains(Permissao.CLINICA),
                pedidas.contains(Permissao.ACOMPANHAMENTOS), pedidas.contains(Permissao.AGENDA), pedidas.contains(Permissao.FOLHA)));
        historico.registrar(e.quem().getClinica(), e.quem(), Tipo.PERMISSAO_ALTERADA, "mudou as permissões de",
                new HistoricoService.Alvo(TipoDeAlvo.PROFISSIONAL, e.alvo().getId(), e.alvo().getProfissional().getNome()));
        profissionais.flush();
        return painel.detalheDoProfissional(clinicaId, usuarioId, vinculoId);
    }

    private record Editavel(ClinProfissional quem, ClinProfissional alvo) {
    }

    private Editavel editavel(UUID clinicaId, UUID usuarioId, UUID vinculoId) {
        ClinProfissional quem = acesso.exigir(clinicaId, usuarioId, Permissao.PROFISSIONAIS);
        ClinProfissional alvo = profissionais.vinculoDaClinica(clinicaId, vinculoId).orElseThrow(ClinicaErros::vinculoNaoEncontrado);
        if (alvo.getPermissoes().isDono() || alvo.getProfissional().getId().equals(usuarioId)) {
            throw ClinicaErros.semPermissao("O responsável e as próprias permissões não se mudam por aqui.");
        }
        return new Editavel(quem, alvo);
    }

    /* ---- O modo seguro (IDE-18) ---- */

    @Transactional
    public Map<String, Boolean> modoSeguro(UUID usuarioId, Boolean ligado) {
        if (!(usuario(usuarioId) instanceof Fisioterapeuta fisio)) {
            throw ClinicaErros.semPermissao("O modo seguro é do profissional.");
        }
        fisio.setModoSeguro(Boolean.TRUE.equals(ligado));
        return Map.of("ligado", fisio.isModoSeguro());
    }

    /* ---- apoio ---- */

    private Usuario usuario(UUID usuarioId) {
        return (Usuario) Hibernate.unproxy(acesso.usuario(usuarioId));
    }

    private static UUID id(String texto) {
        try {
            return texto == null ? null : UUID.fromString(texto);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }
}
