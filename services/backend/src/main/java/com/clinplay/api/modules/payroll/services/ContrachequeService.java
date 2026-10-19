package com.clinplay.api.modules.payroll.services;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.clinics.models.Clinica;
import com.clinplay.api.modules.clinics.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinics.services.AcessoClinica;
import com.clinplay.api.modules.payroll.errors.FolhaErros;
import com.clinplay.api.modules.payroll.models.CalculoDoSalario;
import com.clinplay.api.modules.payroll.models.Contracheque;
import com.clinplay.api.modules.payroll.models.FolhaPagamento;
import com.clinplay.api.modules.payroll.models.LancamentoFolha;
import com.clinplay.api.modules.payroll.repositories.ContrachequeRepository;
import com.clinplay.api.modules.payroll.repositories.LancamentoFolhaRepository;

import lombok.RequiredArgsConstructor;

/**
 * O contracheque como documento (RF29): o {@code gerarPDF()} do diagrama.
 *
 * <p>O PDF não é guardado: é desenhado a cada pedido, a partir do mesmo cálculo que a tela
 * mostra. Folha fechada não muda, então o documento de um mês fechado sai sempre igual (só
 * a hora em que foi gerado muda); folha aberta sai como prévia.
 *
 * <p>As portas são as da folha: a pessoa administra a folha DESTA clínica, e o contracheque é
 * buscado pelo par, para um UUID de outra clínica responder como inexistente.
 */
@Service
@RequiredArgsConstructor
public class ContrachequeService {

    /** Regra R14: a hora no rodapé é a de São Paulo, como a competência da folha. */
    private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");

    private final AcessoClinica acesso;
    private final ContrachequeRepository contracheques;
    private final LancamentoFolhaRepository lancamentos;

    /** O arquivo pronto para baixar. */
    public record Documento(String nomeDoArquivo, byte[] conteudo) {
    }

    @Transactional(readOnly = true)
    public Documento pdf(UUID clinicaId, UUID usuarioId, UUID contrachequeId) {
        acesso.exigir(clinicaId, usuarioId, Permissao.FOLHA);
        Contracheque c = contracheques.paraDocumento(contrachequeId, clinicaId)
                .orElseThrow(FolhaErros::contrachequeNaoEncontrado);
        List<LancamentoFolha> linhas = lancamentos.findByContrachequeId(c.getId());

        CalculoDoSalario calculo = c.calcular(linhas);
        FolhaPagamento folha = c.getFolha();
        Clinica clinica = folha.getClinica();
        String nome = c.getContrato().getClinProfissional().getProfissional().getNome();

        byte[] pdf = ContrachequePdf.gerar(new ContrachequePdf.Dados(clinica.getNome(), clinica.getCnpj(),
                folha.getCompetencia(), folha.isFechada(), nome, c.getCargo(), c.getContrato().getAdmissao(),
                c.getSalarioBase(), linhas, calculo, c.totais(calculo), LocalDateTime.now(FUSO)));
        return new Documento(ContrachequePdf.nomeDoArquivo(folha.getCompetencia(), nome), pdf);
    }

}
