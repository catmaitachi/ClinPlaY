package com.clinplay.api.modules.payroll.services;

import java.time.DateTimeException;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.clinics.models.ClinProfissional;
import com.clinplay.api.modules.clinics.models.EventoHistorico.TipoEvento;
import com.clinplay.api.modules.clinics.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinics.services.AcessoClinica;
import com.clinplay.api.modules.payroll.dtos.AbrirFolhaRequest;
import com.clinplay.api.modules.payroll.dtos.ContrachequeResponse;
import com.clinplay.api.modules.payroll.dtos.FolhaResponse;
import com.clinplay.api.modules.payroll.errors.FolhaErros;
import com.clinplay.api.modules.payroll.models.Contracheque;
import com.clinplay.api.modules.payroll.models.ContratoTrabalho;
import com.clinplay.api.modules.payroll.models.FolhaPagamento;
import com.clinplay.api.modules.payroll.models.LancamentoFolha;
import com.clinplay.api.modules.payroll.repositories.ContrachequeRepository;
import com.clinplay.api.modules.payroll.repositories.ContratoTrabalhoRepository;
import com.clinplay.api.modules.payroll.repositories.FolhaPagamentoRepository;
import com.clinplay.api.modules.payroll.repositories.LancamentoFolhaRepository;

import lombok.RequiredArgsConstructor;

/**
 * As folhas de pagamento de uma clínica: listar, abrir e ler.
 *
 * <p>É o chão em que os lançamentos do RF25 (e do RF24) acontecem, o cálculo do RF26 (o
 * detalhe traz, em cada contracheque, os descontos legais e a memória de cálculo, e na folha
 * os totais do mês) e o fechamento do RF28.
 */
@Service
@RequiredArgsConstructor
public class FolhaService {

    /** Regra R14: o que depende de "mês" usa o fuso da clínica, que ainda não tem campo próprio. */
    private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");
    private static final YearMonth PRIMEIRA_COMPETENCIA = YearMonth.of(2000, 1);

    private final AcessoClinica acesso;
    private final FolhaPagamentoRepository folhas;
    private final ContratoTrabalhoRepository contratos;
    private final ContrachequeRepository contracheques;
    private final LancamentoFolhaRepository lancamentos;
    private final HistoricoDaFolha historico;

    /** O resultado da abertura, e se ela CRIOU a folha (201) ou completou uma existente (200). */
    public record Abertura(FolhaResponse folha, boolean criada) {
    }

    @Transactional(readOnly = true)
    public List<FolhaResponse> listar(UUID clinicaId, UUID usuarioId) {
        acesso.exigir(clinicaId, usuarioId, Permissao.FOLHA);
        return folhas.findByClinicaIdOrderByCompetenciaDesc(clinicaId).stream().map(FolhaResponse::resumo).toList();
    }

    /**
     * Abre a folha da competência, com um contracheque para cada contrato que vigora nela.
     *
     * <p><b>Abrir de novo uma folha aberta COMPLETA a folha</b>, em vez de recusar: quem foi
     * contratado depois da abertura entra com o mesmo gesto, sem um segundo botão para a
     * mesma ideia. O que já estava lá não muda. Folha fechada recusa, porque é registro.
     */
    @Transactional
    public Abertura abrir(UUID clinicaId, UUID usuarioId, AbrirFolhaRequest requisicao) {
        ClinProfissional quem = acesso.exigir(clinicaId, usuarioId, Permissao.FOLHA);
        YearMonth competencia = competencia(requisicao.competencia());

        /* Travada: completar e fechar a mesma folha ao mesmo tempo poria um contracheque sem
           salário gravado numa folha fechada. */
        Optional<FolhaPagamento> existente = folhas.findParaEscritaByClinicaIdAndCompetencia(clinicaId, competencia);
        if (existente.isPresent() && existente.get().isFechada()) {
            throw FolhaErros.folhaFechada();
        }
        List<ContratoTrabalho> vigentes = contratos.daClinica(clinicaId).stream()
                .filter(c -> c.vigenteEm(competencia)).toList();

        boolean criada = existente.isEmpty();
        if (criada && vigentes.isEmpty()) {
            throw FolhaErros.semContratos();
        }
        FolhaPagamento folha = existente.orElseGet(() -> folhas.save(new FolhaPagamento(quem.getClinica(), competencia)));

        Set<UUID> jaNaFolha = criada ? Set.of() : contracheques.daFolha(folha.getId()).stream()
                .map(c -> c.getContrato().getId()).collect(Collectors.toSet());
        int novos = 0;
        for (ContratoTrabalho contrato : vigentes) {
            if (!jaNaFolha.contains(contrato.getId())) {
                Contracheque contracheque = new Contracheque(folha, contrato);
                contracheque.recalcular(List.of());
                contracheques.save(contracheque);
                novos++;
            }
        }

        String nome = HistoricoDaFolha.nome(competencia);
        if (criada) {
            historico.folha(quem, TipoEvento.CRIOU, "Folha de " + nome + " aberta com " + contagem(novos) + ".");
        } else if (novos > 0) {
            historico.folha(quem, TipoEvento.EDITOU, "Folha de " + nome + " recebeu " + contagem(novos) + " a mais.");
        }
        return new Abertura(detalhe(folha), criada);
    }

    @Transactional(readOnly = true)
    public FolhaResponse detalhar(UUID clinicaId, UUID usuarioId, UUID folhaId) {
        acesso.exigir(clinicaId, usuarioId, Permissao.FOLHA);
        FolhaPagamento folha = folhas.findByIdAndClinicaId(folhaId, clinicaId).orElseThrow(FolhaErros::folhaNaoEncontrada);
        return detalhe(folha);
    }

    /**
     * Fecha a folha do mês (RF28): o {@code fechar()} do diagrama. Depois disso nenhum
     * lançamento entra, muda ou sai, nem pelo dono, e o contracheque vira o registro do que
     * foi pago.
     *
     * <p>Cada contracheque grava o salário e o cargo do contrato e faz a conta uma última vez,
     * com as linhas que estão no banco: é o {@code calcular()} do diagrama, e é o que deixa
     * um reajuste posterior sem efeito nenhum sobre um mês fechado. A folha e os
     * contracheques ficam travados durante o fechamento, para nenhum lançamento entrar no
     * meio da conta.
     *
     * <p><b>Não há reabertura.</b> Folha fechada é o que foi pago, e a tela pede confirmação
     * antes. Se o grupo quiser desfazer um fechamento por engano, é uma decisão de produto à
     * parte (quem pode, e o que acontece com o comprovante já baixado).
     */
    @Transactional
    public FolhaResponse fechar(UUID clinicaId, UUID usuarioId, UUID folhaId) {
        ClinProfissional quem = acesso.exigir(clinicaId, usuarioId, Permissao.FOLHA);
        FolhaPagamento folha = folhas.findParaEscritaByIdAndClinicaId(folhaId, clinicaId)
                .orElseThrow(FolhaErros::folhaNaoEncontrada);
        if (folha.isFechada()) {
            throw FolhaErros.folhaFechada();
        }
        List<Contracheque> lista = contracheques.daFolhaParaEscrita(folhaId);
        if (lista.isEmpty()) {
            throw FolhaErros.folhaVazia();
        }

        Map<UUID, List<LancamentoFolha>> porContracheque = lancamentos.findByContrachequeFolhaId(folhaId).stream()
                .collect(Collectors.groupingBy(l -> l.getContracheque().getId()));
        String nome = HistoricoDaFolha.nome(folha.getCompetencia());
        for (Contracheque contracheque : lista) {
            contracheque.fechar(porContracheque.getOrDefault(contracheque.getId(), List.of()));
            /* Toda escrita já recusa líquido negativo; esta conferência só pega um contracheque
               que tenha ficado assim por um caminho que não passou por ela. */
            if (contracheque.getValorLiquido().signum() < 0) {
                throw FolhaErros.liquidoNegativo(nome);
            }
        }
        folha.setFechada(true);

        historico.folha(quem, TipoEvento.FINALIZOU, "Folha de " + nome + " fechada com " + contagem(lista.size()) + ".");
        return detalhe(folha);
    }

    /**
     * A folha com os contracheques e os lançamentos de cada um, em duas consultas além da
     * folha: os contracheques com o funcionário, e todos os lançamentos de uma vez.
     *
     * <p>Contracheque sem lançamento não aparece no agrupamento, e o vazio vem do
     * {@code getOrDefault}: sem ele, quem ainda não tem lançamento nenhum sumiria da tela, que
     * é justamente a linha em que o primeiro vai ser lançado.
     */
    private FolhaResponse detalhe(FolhaPagamento folha) {
        Map<UUID, List<LancamentoFolha>> porContracheque = lancamentos.findByContrachequeFolhaId(folha.getId()).stream()
                .collect(Collectors.groupingBy(l -> l.getContracheque().getId()));
        List<ContrachequeResponse> lista = contracheques.daFolha(folha.getId()).stream()
                .map(c -> ContrachequeResponse.de(c, porContracheque.getOrDefault(c.getId(), List.of())))
                .toList();
        return FolhaResponse.detalhe(folha, lista);
    }

    /** Do começo de 2000 até o mês que vem: folha de um futuro distante seria um erro de digitação. */
    private static YearMonth competencia(String texto) {
        YearMonth competencia;
        try {
            competencia = YearMonth.parse(texto);
        } catch (DateTimeException e) {
            throw FolhaErros.competenciaInvalida();
        }
        if (competencia.isBefore(PRIMEIRA_COMPETENCIA) || competencia.isAfter(YearMonth.now(FUSO).plusMonths(1))) {
            throw FolhaErros.competenciaInvalida();
        }
        return competencia;
    }

    private static String contagem(int contracheques) {
        return contracheques == 1 ? "1 contracheque" : contracheques + " contracheques";
    }

}
