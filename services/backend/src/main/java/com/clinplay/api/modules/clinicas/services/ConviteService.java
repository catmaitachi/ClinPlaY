package com.clinplay.api.modules.clinicas.services;

import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;

import org.hibernate.Hibernate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.acompanhamentos.models.Acompanhamento;
import com.clinplay.api.modules.acompanhamentos.models.SituacaoDoAcompanhamento;
import com.clinplay.api.modules.acompanhamentos.repositories.AcompanhamentoRepository;
import com.clinplay.api.modules.clinicas.dtos.ConviteDtos.AcompanhamentoQueEspera;
import com.clinplay.api.modules.clinicas.dtos.ConviteDtos.ClinicaDoConvite;
import com.clinplay.api.modules.clinicas.dtos.ConviteDtos.ConviteAceitoDto;
import com.clinplay.api.modules.clinicas.dtos.ConviteDtos.ConviteDto;
import com.clinplay.api.modules.clinicas.dtos.ConviteDtos.PaginaDoConvite;
import com.clinplay.api.modules.clinicas.dtos.ConviteDtos.PedidoDeConvite;
import com.clinplay.api.modules.clinicas.errors.ClinicaErros;
import com.clinplay.api.modules.clinicas.models.ClinPaciente;
import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.Clinica;
import com.clinplay.api.modules.clinicas.models.Convite;
import com.clinplay.api.modules.clinicas.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinicas.models.TipoVinculo;
import com.clinplay.api.modules.clinicas.publico.ConviteAceito;
import com.clinplay.api.modules.clinicas.publico.ConviteCriado;
import com.clinplay.api.modules.clinicas.repositories.ClinPacienteRepository;
import com.clinplay.api.modules.clinicas.repositories.ConviteRepository;
import com.clinplay.api.modules.profiles.models.Paciente;
import com.clinplay.api.modules.profiles.models.Usuario;
import com.clinplay.api.modules.shared.errors.ApiException;

/**
 * O convite da clínica (CLI-L1, 22/10/2026): um link com código, enviado pelo sistema para o
 * contato da pessoa e aceito na página do convite. Vale para paciente e para profissional.
 *
 * <p>O convite não envia nada sozinho: ele publica {@link ConviteCriado}, e
 * {@link EnvioDeConvites} manda o link depois do commit pelo serviço genérico de mensagens.
 * Assim uma falha no envio nunca desfaz o convite, e o mesmo caminho serve ao reenviar.
 *
 * <p>O convite de paciente sempre aponta para um paciente da clínica sem conta: aceitar liga
 * a conta a ele, e o que estava no nome dele passa a ser da conta.
 */
@Service
public class ConviteService {

    /** Convite e pedido valem 30 dias (CLI-Q8); reenviar renova. */
    static final Duration VALIDADE = Duration.ofDays(30);
    private static final Pattern EMAIL = Pattern.compile("[^\\s@]+@[^\\s@]+\\.[^\\s@]+");
    private static final char[] ALFABETO = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789".toCharArray();
    private static final SecureRandom ALEATORIO = new SecureRandom();

    private final AcessoClinica acesso;
    private final ConviteRepository convites;
    private final ClinPacienteRepository pacientes;
    private final PacientesDaClinica pacientesDaClinica;
    private final AcompanhamentoRepository acompanhamentos;
    private final Vinculador vinculador;
    private final ApplicationEventPublisher eventos;
    private final Clock relogio;
    private final String frontend;

    public ConviteService(AcessoClinica acesso, ConviteRepository convites, ClinPacienteRepository pacientes,
            PacientesDaClinica pacientesDaClinica, AcompanhamentoRepository acompanhamentos, Vinculador vinculador,
            ApplicationEventPublisher eventos, Clock relogio,
            @Value("${FRONTEND_URL:http://localhost:5173}") String frontend) {
        this.acesso = acesso;
        this.convites = convites;
        this.pacientes = pacientes;
        this.pacientesDaClinica = pacientesDaClinica;
        this.acompanhamentos = acompanhamentos;
        this.vinculador = vinculador;
        this.eventos = eventos;
        this.relogio = relogio;
        this.frontend = frontend.endsWith("/") ? frontend.substring(0, frontend.length() - 1) : frontend;
    }

    /** O endereço que a pessoa abre. */
    public String link(String codigo) {
        return frontend + "/convite/" + codigo;
    }

    /* ---- Convidar ---- */

    /**
     * Convidar pela tela de equipe ou de pacientes (CLI-08): paciente vira paciente da clínica
     * sem conta (ou reaproveita o que já existe com o mesmo contato) e o convite aponta para
     * ele; profissional leva só nome e contato. A resposta não diz se o contato já tem conta
     * (CLI-A04): ninguém consulta contas aqui.
     */
    @Transactional
    public ConviteDto convidar(UUID clinicaId, UUID usuarioId, PedidoDeConvite pedido) {
        String papel = pedido == null ? null : pedido.papel();
        if (!"PACIENTE".equals(papel) && !"PROFISSIONAL".equals(papel)) {
            throw ApiException.dadosInvalidos("Diga quem você convida.");
        }
        if (TipoVinculo.valueOf(papel) == TipoVinculo.PACIENTE) {
            ClinProfissional quem = acesso.exigir(clinicaId, usuarioId, Permissao.PACIENTES);
            Map<String, String> campos = new LinkedHashMap<>();
            PacientesDaClinica.Contato contato = PacientesDaClinica.conferir(
                    new PacientesDaClinica.NovoPaciente(pedido.nome(), pedido.telefone(), pedido.email()), campos);
            if (contato == null) {
                throw ApiException.campos(campos);
            }
            ClinPaciente cp = pacientesDaClinica.semConta(quem.getClinica(), contato);
            return dto(convidarPaciente(cp, quem));
        }
        ClinProfissional quem = acesso.exigir(clinicaId, usuarioId, Permissao.PROFISSIONAIS);
        Map<String, String> campos = new LinkedHashMap<>();
        String nome = pedido.nome() == null ? "" : pedido.nome().trim().replaceAll("\\s+", " ");
        String email = pedido.email() == null ? "" : pedido.email().trim().toLowerCase(Locale.ROOT);
        String telefone = pedido.telefone() == null ? "" : pedido.telefone().replaceAll("\\D", "");
        if (nome.length() > PacientesDaClinica.NOME_MAXIMO) {
            campos.put("nome", "Use até 120 letras no nome.");
        }
        if (email.isEmpty() && telefone.isEmpty()) {
            campos.put("contato", "Informe um e-mail ou um telefone.");
        } else if (!email.isEmpty() && (email.length() > 254 || !EMAIL.matcher(email).matches())) {
            campos.put("contato", "Confira o e-mail.");
        } else if (!telefone.isEmpty() && (telefone.length() < 10 || telefone.length() > 13)) {
            campos.put("contato", "Confira o telefone, com o DDD.");
        }
        if (!campos.isEmpty()) {
            throw ApiException.campos(campos);
        }
        Convite convite = novo(quem.getClinica(), TipoVinculo.PROFISSIONAL, quem);
        convite.setNome(nome.isEmpty() ? null : nome);
        convite.setEmail(email.isEmpty() ? null : email);
        convite.setTelefone(telefone.isEmpty() ? null : telefone);
        convites.save(convite);
        eventos.publishEvent(new ConviteCriado(convite.getId()));
        return dto(convite);
    }

    /**
     * O convite de um paciente sem conta: o pendente que já existe (o mesmo link), ou um novo.
     * Usado ao criar um acompanhamento para quem não tem conta (ACO-L1) e pelo "Convidar" da
     * agenda e de Pacientes. {@code autor} é quem convida; quem já conferiu o acesso é quem
     * chama.
     */
    @Transactional
    public Convite convidarPaciente(ClinPaciente semConta, ClinProfissional autor) {
        if (!semConta.isSemConta()) {
            throw ClinicaErros.jaVinculado();
        }
        Optional<Convite> pendente = pendenteDe(semConta);
        if (pendente.isPresent()) {
            return pendente.get();
        }
        Convite convite = novo(semConta.getClinica(), TipoVinculo.PACIENTE, autor);
        convite.setClinPaciente(semConta);
        convite.setNome(semConta.getNome());
        convite.setEmail(semConta.getEmail());
        convite.setTelefone(semConta.getTelefone());
        convites.save(convite);
        eventos.publishEvent(new ConviteCriado(convite.getId()));
        return convite;
    }

    /**
     * "Convidar" ou "Reenviar" no paciente sem conta: qualquer profissional ativo da clínica
     * (o convite não liga ninguém sem o aceite da pessoa). Reenviar manda o mesmo link para o
     * contato de agora e renova o prazo.
     */
    @Transactional
    public ConviteDto convidarPacienteDaClinica(UUID clinicaId, UUID usuarioId, UUID vinculoId) {
        ClinProfissional quem = acesso.profissional(clinicaId, usuarioId);
        ClinPaciente cp = pacientes.daClinica(clinicaId, vinculoId).orElseThrow(ClinicaErros::vinculoNaoEncontrado);
        if (!cp.isSemConta()) {
            throw ClinicaErros.jaVinculado();
        }
        Optional<Convite> pendente = pendenteDe(cp);
        if (pendente.isPresent()) {
            return dto(reenviar(pendente.get(), cp));
        }
        return dto(convidarPaciente(cp, quem));
    }

    /** Reenviar um convite da lista de convites da clínica (paciente ou profissional). */
    @Transactional
    public ConviteDto reenviar(UUID clinicaId, UUID usuarioId, UUID conviteId) {
        Convite convite = convites.findByIdAndClinicaId(conviteId, clinicaId).orElseThrow(ClinicaErros::conviteNaoEncontrado);
        acesso.exigir(clinicaId, usuarioId,
                convite.getTipo() == TipoVinculo.PACIENTE ? Permissao.PACIENTES : Permissao.PROFISSIONAIS);
        if (convite.getAceitoEm() != null || convite.getRevogadoEm() != null) {
            throw ClinicaErros.conviteIndisponivel();
        }
        return dto(reenviar(convite, convite.getClinPaciente()));
    }

    /** O convite pendente deste paciente sem conta, se houver (para mostrar o estado e o link). */
    @Transactional(readOnly = true)
    public Optional<ConviteDto> pendente(ClinPaciente cp) {
        return pendenteDe(cp).map(this::dto);
    }

    private Convite reenviar(Convite convite, ClinPaciente cp) {
        if (cp != null) {
            convite.setNome(cp.getNome());
            convite.setEmail(cp.getEmail());
            convite.setTelefone(cp.getTelefone());
        }
        convite.setExpiraEm(relogio.instant().plus(VALIDADE));
        eventos.publishEvent(new ConviteCriado(convite.getId()));
        return convite;
    }

    private Optional<Convite> pendenteDe(ClinPaciente cp) {
        Instant agora = relogio.instant();
        return convites.doPacienteDaClinica(cp.getId()).stream()
                .filter(c -> c.getAceitoEm() == null && c.getRevogadoEm() == null)
                .filter(c -> c.estado(agora) == Convite.Estado.VALIDO || c.estado(agora) == Convite.Estado.EXPIRADO)
                .findFirst();
    }

    private Convite novo(Clinica clinica, TipoVinculo tipo, ClinProfissional autor) {
        Instant agora = relogio.instant();
        Convite convite = new Convite();
        convite.setClinica(clinica);
        convite.setCodigo(codigoNovo());
        convite.setTipo(tipo);
        convite.setCriadoPor(autor == null ? null : autor.getProfissional());
        convite.setCriadoEm(agora);
        convite.setExpiraEm(agora.plus(VALIDADE));
        convite.setUsosMaximos(1);
        return convite;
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

    /* ---- A página do convite e o aceite ---- */

    /**
     * A página que o link abre. Pública: sem sessão ela mostra a clínica, quem convidou e
     * quantos acompanhamentos esperam; com a sessão de um paciente, mostra também os títulos
     * deles (o título de um tratamento é dado de saúde e não sai para quem só tem o link).
     */
    @Transactional(readOnly = true)
    public PaginaDoConvite pagina(String codigo, UUID usuarioIdOuNulo) {
        Convite c = convites.porCodigo(codigo).orElseThrow(ClinicaErros::conviteNaoEncontrado);
        Clinica clinica = c.getClinica();
        List<Acompanhamento> esperando = c.getClinPaciente() == null ? List.of()
                : acompanhamentos.doPacienteDaClinica(c.getClinPaciente().getId()).stream()
                        .filter(a -> a.getSituacao() == SituacaoDoAcompanhamento.AGUARDANDO_PACIENTE).toList();
        boolean comSessaoDePaciente = usuarioIdOuNulo != null && ehPaciente(usuarioIdOuNulo);
        List<AcompanhamentoQueEspera> titulos = comSessaoDePaciente
                ? esperando.stream().map(a -> new AcompanhamentoQueEspera(a.getTitulo(),
                        a.getClinProfissional().getProfissional().getNome(),
                        a.getValor() != null && a.getValor().signum() > 0)).toList()
                : List.of();
        return new PaginaDoConvite(c.getCodigo(), c.getTipo().name(), situacao(c),
                new ClinicaDoConvite(clinica.getId().toString(), clinica.getNome(), clinica.getCidade(), clinica.getUf(),
                        clinica.getEspecialidade()),
                c.getCriadoPor() == null ? null : c.getCriadoPor().getNome(), c.getNome(),
                c.getExpiraEm() == null ? null : c.getExpiraEm().atZone(clinica.zona()).toLocalDate().toString(),
                esperando.size(), titulos);
    }

    /**
     * Aceitar (CLI-10): o papel da conta tem de ser o do convite (CLI-A18), e o convite tem de
     * estar valendo. Paciente: a conta é ligada ao paciente sem conta do convite, ou fundida
     * com a ficha que já tinha na clínica (CLI-A17). Profissional: entra na equipe, sem
     * permissão nenhuma. Depois, {@link ConviteAceito} faz o acompanhamento que esperava andar.
     */
    @Transactional
    public ConviteAceitoDto aceitar(String codigo, UUID usuarioId) {
        Convite c = convites.porCodigoParaUso(codigo).orElseThrow(ClinicaErros::conviteNaoEncontrado);
        if (c.getAceitoEm() != null || c.estado(relogio.instant()) != Convite.Estado.VALIDO) {
            throw ClinicaErros.conviteIndisponivel();
        }
        Usuario usuario = (Usuario) Hibernate.unproxy(acesso.usuario(usuarioId));
        if (TipoVinculo.de(usuario.getPapel()) != c.getTipo()) {
            throw ClinicaErros.conviteDeOutroTipo();
        }
        Clinica clinica = c.getClinica();
        UUID clinPacienteId = null;
        if (c.getTipo() == TipoVinculo.PACIENTE) {
            ClinPaciente semConta = c.getClinPaciente();
            if (semConta == null || !semConta.isSemConta()) {
                // Convite antigo, só com e-mail, ou o paciente já foi ligado por outro convite.
                if (vinculador.jaVinculado(clinica.getId(), usuario)) {
                    throw ClinicaErros.jaVinculado();
                }
                clinPacienteId = vinculador.vincular(clinica, usuario, null);
            } else {
                ClinPaciente ficou = vinculador.ligarPaciente(semConta, (Paciente) usuario);
                // Na fusão o registro sem conta é apagado, e o convite com ele (cascata): ele
                // passa a apontar para o que ficou antes de o apagamento chegar ao banco.
                c.setClinPaciente(ficou);
                clinPacienteId = ficou.getId();
            }
        } else {
            vinculador.vincular(clinica, usuario, null);
        }
        Instant agora = relogio.instant();
        c.setUsos(c.getUsos() + 1);
        c.setAceitoEm(agora);
        c.setAceitoPor(usuario);
        eventos.publishEvent(new ConviteAceito(clinica.getId(), clinPacienteId));
        return new ConviteAceitoDto(clinica.getId().toString(), c.getTipo().name());
    }

    /** Quem acabou de criar a conta pode ainda não ter perfil: aí não é paciente ainda. */
    private boolean ehPaciente(UUID usuarioId) {
        try {
            return Hibernate.unproxy(acesso.usuario(usuarioId)) instanceof Paciente;
        } catch (ApiException semPerfil) {
            return false;
        }
    }

    /* ---- Leitura ---- */

    public ConviteDto dto(Convite c) {
        return new ConviteDto(c.getId().toString(), c.getCodigo(), link(c.getCodigo()), c.getTipo().name(), c.getNome(),
                c.getEmail(), c.getTelefone(), situacao(c),
                c.getExpiraEm() == null ? null : c.getExpiraEm().atZone(c.getClinica().zona()).toLocalDate().toString(),
                c.getEnviadoEm() == null ? null : c.getEnviadoEm().toString(), c.getEnvio());
    }

    private String situacao(Convite c) {
        if (c.getAceitoEm() != null) {
            return "ACEITO";
        }
        return switch (c.estado(relogio.instant())) {
            case VALIDO -> "PENDENTE";
            case EXPIRADO -> "EXPIRADO";
            case ESGOTADO -> "ACEITO";
            case REVOGADO -> "REVOGADO";
        };
    }
}
