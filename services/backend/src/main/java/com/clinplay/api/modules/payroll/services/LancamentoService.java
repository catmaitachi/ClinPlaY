package com.clinplay.api.modules.payroll.services;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.clinics.models.ClinProfissional;
import com.clinplay.api.modules.clinics.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinics.services.AcessoClinica;
import com.clinplay.api.modules.payroll.dtos.ContrachequeResponse;
import com.clinplay.api.modules.payroll.dtos.LancamentoRequest;
import com.clinplay.api.modules.payroll.errors.FolhaErros;
import com.clinplay.api.modules.payroll.models.Contracheque;
import com.clinplay.api.modules.payroll.models.LancamentoFolha;
import com.clinplay.api.modules.payroll.models.enums.NaturezaLancamento;
import com.clinplay.api.modules.payroll.models.enums.TipoLancamento;
import com.clinplay.api.modules.payroll.repositories.ContrachequeRepository;
import com.clinplay.api.modules.payroll.repositories.LancamentoFolhaRepository;

import lombok.RequiredArgsConstructor;

/**
 * Os lançamentos de um contracheque, de uma natureza por vez: o endpoint de descontos (RF25)
 * chama com {@code DESCONTO}, e o de benefícios e adicionais (RF24) com {@code PROVENTO}.
 *
 * <p><b>Toda escrita passa pelas mesmas quatro portas, nesta ordem</b>, e a ordem é a regra:
 *
 * <ol>
 *   <li>a pessoa administra a folha DESTA clínica ({@link AcessoClinica});</li>
 *   <li>o contracheque é desta clínica, e fica travado até o fim da transação;</li>
 *   <li>a folha dele está aberta;</li>
 *   <li>depois da mudança, o líquido não fica negativo.</li>
 * </ol>
 *
 * <p>As duas primeiras são autorização e vêm antes de qualquer leitura de dado: recusar por
 * "folha fechada" a quem nem é da clínica confirmaria que o contracheque existe.
 */
@Service
@RequiredArgsConstructor
public class LancamentoService {

    private static final Locale BRASIL = Locale.of("pt", "BR");

    /**
     * O teto do percentual depende do lado: desconto acima de 100% da base não existe, e
     * provento vai até 300% (a hora extra de domingo paga 200% da hora, com folga).
     */
    private static int tetoPercentual(NaturezaLancamento natureza) {
        return natureza == NaturezaLancamento.DESCONTO ? 100 : 300;
    }

    private final AcessoClinica acesso;
    private final ContrachequeRepository contracheques;
    private final LancamentoFolhaRepository lancamentos;
    private final HistoricoDaFolha historico;

    @Transactional
    public ContrachequeResponse criar(UUID clinicaId, UUID usuarioId, UUID contrachequeId,
            NaturezaLancamento natureza, LancamentoRequest requisicao) {
        ClinProfissional quem = acesso.exigir(clinicaId, usuarioId, Permissao.FOLHA);
        Contracheque contracheque = paraEscrita(clinicaId, contrachequeId);

        LancamentoFolha novo = new LancamentoFolha(contracheque);
        aplicar(novo, natureza, requisicao);

        /* A soma é conferida ANTES do insert, com o novo ainda só em memória: assim o
           lançamento recusado nem chega a ser escrito. */
        List<LancamentoFolha> linhas = new ArrayList<>(lancamentos.findByContrachequeId(contrachequeId));
        linhas.add(novo);
        recalcular(contracheque, linhas, novo, false);
        lancamentos.save(novo);

        registrar(quem, contracheque);
        return ContrachequeResponse.de(contracheque, linhas);
    }

    @Transactional
    public ContrachequeResponse atualizar(UUID clinicaId, UUID usuarioId, UUID contrachequeId, UUID lancamentoId,
            NaturezaLancamento natureza, LancamentoRequest requisicao) {
        ClinProfissional quem = acesso.exigir(clinicaId, usuarioId, Permissao.FOLHA);
        Contracheque contracheque = paraEscrita(clinicaId, contrachequeId);
        LancamentoFolha lancamento = buscar(lancamentoId, contrachequeId, natureza);

        aplicar(lancamento, natureza, requisicao);

        /* A instância alterada é a mesma que volta nesta lista: as duas vêm do mesmo
           contexto de persistência. Se a soma for recusada, a exceção desfaz a transação e a
           alteração some junto. */
        List<LancamentoFolha> linhas = lancamentos.findByContrachequeId(contrachequeId);
        recalcular(contracheque, linhas, lancamento, false);

        registrar(quem, contracheque);
        return ContrachequeResponse.de(contracheque, linhas);
    }

    @Transactional
    public ContrachequeResponse excluir(UUID clinicaId, UUID usuarioId, UUID contrachequeId, UUID lancamentoId,
            NaturezaLancamento natureza) {
        ClinProfissional quem = acesso.exigir(clinicaId, usuarioId, Permissao.FOLHA);
        Contracheque contracheque = paraEscrita(clinicaId, contrachequeId);
        LancamentoFolha lancamento = buscar(lancamentoId, contrachequeId, natureza);

        /* A soma vem antes do delete, e sem a linha: tirar um provento pode deixar o líquido
           negativo, e a recusa tem de chegar antes de a linha sair. */
        List<LancamentoFolha> linhas = lancamentos.findByContrachequeId(contrachequeId).stream()
                .filter(l -> !l.getId().equals(lancamentoId)).toList();
        recalcular(contracheque, linhas, lancamento, true);
        lancamentos.delete(lancamento);

        registrar(quem, contracheque);
        return ContrachequeResponse.de(contracheque, linhas);
    }

    /** As portas 2 e 3. Ver o cabeçalho da classe para a razão da ordem. */
    private Contracheque paraEscrita(UUID clinicaId, UUID contrachequeId) {
        Contracheque contracheque = contracheques.paraEscrita(contrachequeId, clinicaId)
                .orElseThrow(FolhaErros::contrachequeNaoEncontrado);
        if (contracheque.getFolha().isFechada()) {
            throw FolhaErros.folhaFechada();
        }
        return contracheque;
    }

    private LancamentoFolha buscar(UUID lancamentoId, UUID contrachequeId, NaturezaLancamento natureza) {
        return lancamentos.findByIdAndContrachequeIdAndNatureza(lancamentoId, contrachequeId, natureza)
                .orElseThrow(FolhaErros::lancamentoNaoEncontrado);
    }

    /**
     * As regras que dependem de mais de um campo, e por isso moram aqui e não em anotação do
     * DTO: a categoria tem de ser da natureza do endpoint, a categoria "outro" pede descrição,
     * e o teto do percentual depende do tipo ({@code valor = 150} é um desconto válido em
     * reais e um absurdo em porcentagem).
     */
    private static void aplicar(LancamentoFolha lancamento, NaturezaLancamento natureza, LancamentoRequest requisicao) {
        if (requisicao.categoria().getNatureza() != natureza) {
            throw FolhaErros.categoriaInvalida();
        }
        String descricao = requisicao.descricao() == null ? "" : requisicao.descricao().trim();
        if (descricao.isEmpty() && requisicao.categoria().exigeDescricao()) {
            throw FolhaErros.descricaoObrigatoria();
        }
        int teto = tetoPercentual(natureza);
        if (requisicao.tipo() == TipoLancamento.PERCENTUAL && requisicao.valor().compareTo(BigDecimal.valueOf(teto)) > 0) {
            throw FolhaErros.percentualInvalido(teto);
        }

        lancamento.setCategoria(requisicao.categoria());
        lancamento.setNatureza(natureza);
        lancamento.setDescricao(descricao.isEmpty() ? null : descricao);
        lancamento.setTipo(requisicao.tipo());
        lancamento.setValor(requisicao.valor());
        lancamento.setQuantidade(requisicao.quantidade());
    }

    /**
     * A quarta porta: soma de novo e recusa o que deixaria o líquido negativo.
     *
     * <p>Contracheque com líquido negativo diria que o funcionário DEVE à clínica por ter
     * trabalhado. Não é um estado que a folha possa fechar, então não é um estado que se
     * deixe gravar.
     *
     * <p>Quando quem estoura é um desconto, a recusa diz quanto cabe: o líquido do
     * contracheque SEM ele, com os descontos legais refeitos. É o número exato para o
     * adiantamento; para a falta, o atraso e a pensão é um teto seguro, porque eles também
     * baixam o INSS ou o IRRF, e um pouco mais caberia.
     */
    private static void recalcular(Contracheque contracheque, List<LancamentoFolha> linhas, LancamentoFolha alterado,
            boolean removido) {
        contracheque.recalcular(linhas);
        if (contracheque.getValorLiquido().signum() >= 0) {
            return;
        }
        if (alterado.getNatureza() == NaturezaLancamento.DESCONTO && !removido) {
            BigDecimal disponivel = contracheque.calcular(linhas.stream().filter(l -> l != alterado).toList())
                    .valorLiquido();
            if (disponivel.signum() > 0) {
                throw FolhaErros.descontoExcedeProventos(String.format(BRASIL, "%,.2f", disponivel));
            }
        }
        throw FolhaErros.liquidoNegativo(HistoricoDaFolha.nome(contracheque.getFolha().getCompetencia()));
    }

    private void registrar(ClinProfissional quem, Contracheque contracheque) {
        historico.contracheque(quem, contracheque.getFolha().getCompetencia(),
                contracheque.getContrato().getClinProfissional().getProfissional().getNome());
    }

}
