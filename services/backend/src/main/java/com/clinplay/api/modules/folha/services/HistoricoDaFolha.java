package com.clinplay.api.modules.folha.services;

import java.time.YearMonth;
import java.time.format.TextStyle;
import java.util.Locale;

import org.springframework.stereotype.Component;

import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.EventoHistorico.TipoEvento;
import com.clinplay.api.modules.clinicas.services.HistoricoService;

import lombok.RequiredArgsConstructor;

/**
 * O que a folha registra no histórico da clínica (regra R8: ação de gestão entra no
 * histórico).
 *
 * <p><b>O texto não carrega valor nem categoria, e é de propósito.</b> O histórico é lido
 * por quem tem a permissão de CLÍNICA, que não é a de FOLHA: "pensão alimentícia de R$ 900
 * para a Ana" no histórico entregaria salário e vida familiar de alguém a quem só cuida do
 * cadastro da clínica. O evento diz QUE o contracheque de alguém mudou, e quem pode ver o
 * quê abre a folha.
 */
@Component
@RequiredArgsConstructor
public class HistoricoDaFolha {

    /** Valores de {@code EventoHistorico.entidade}, que é texto no diagrama. */
    public static final String CONTRATO = "CONTRATO";
    public static final String FOLHA = "FOLHA";
    public static final String RESCISAO = "RESCISAO";

    private static final Locale BRASIL = Locale.of("pt", "BR");

    private final HistoricoService historico;

    /** "outubro de 2026". */
    public static String nome(YearMonth competencia) {
        return competencia.getMonth().getDisplayName(TextStyle.FULL, BRASIL) + " de " + competencia.getYear();
    }

    public void contrato(ClinProfissional autor, TipoEvento tipo, String pessoa) {
        String acao = switch (tipo) {
            case CRIOU -> "cadastrado";
            case EXCLUIU -> "excluído";
            default -> "atualizado";
        };
        historico.registrar(autor.getClinica(), autor, tipo, CONTRATO, "Contrato de trabalho de " + pessoa + " " + acao + ".");
    }

    public void rescisao(ClinProfissional autor, TipoEvento tipo, String pessoa) {
        String acao = switch (tipo) {
            case CRIOU -> "registrada";
            case EXCLUIU -> "desfeita";
            default -> "recalculada";
        };
        historico.registrar(autor.getClinica(), autor, tipo, RESCISAO, "Rescisão de " + pessoa + " " + acao + ".");
    }

    public void folha(ClinProfissional autor, TipoEvento tipo, String descricao) {
        historico.registrar(autor.getClinica(), autor, tipo, FOLHA, descricao);
    }

    public void contracheque(ClinProfissional autor, YearMonth competencia, String pessoa) {
        folha(autor, TipoEvento.EDITOU, "Folha de " + nome(competencia) + ": contracheque de " + pessoa + " alterado.");
    }

}
