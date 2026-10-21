package com.clinplay.api.modules.folha.services;

import java.time.YearMonth;
import java.time.format.TextStyle;
import java.util.Locale;

import org.springframework.stereotype.Component;

import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.EventoHistorico.Tipo;
import com.clinplay.api.modules.clinicas.models.EventoHistorico.TipoDeAlvo;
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

    /**
     * O que aconteceu, do ponto de vista da folha. O histórico da clínica não tem tipos de
     * folha (o painel mostra os eventos dela com o ícone de "editou a clínica"); a frase da
     * ação é que diz o que foi.
     */
    public enum TipoEvento { CRIOU, EDITOU, EXCLUIU, FINALIZOU }

    private static final Locale BRASIL = Locale.of("pt", "BR");

    private final HistoricoService historico;

    /** "outubro de 2026". */
    public static String nome(YearMonth competencia) {
        return competencia.getMonth().getDisplayName(TextStyle.FULL, BRASIL) + " de " + competencia.getYear();
    }

    /** "Ana cadastrou o contrato de trabalho de Bruno". */
    public void contrato(ClinProfissional autor, TipoEvento tipo, String pessoa) {
        String acao = switch (tipo) {
            case CRIOU -> "cadastrou o contrato de trabalho de";
            case EXCLUIU -> "excluiu o contrato de trabalho de";
            default -> "atualizou o contrato de trabalho de";
        };
        historico.registrar(autor.getClinica(), autor, Tipo.CLINICA_EDITADA, acao, alvo(pessoa));
    }

    public void rescisao(ClinProfissional autor, TipoEvento tipo, String pessoa) {
        String acao = switch (tipo) {
            case CRIOU -> "registrou a rescisão de";
            case EXCLUIU -> "desfez a rescisão de";
            default -> "recalculou a rescisão de";
        };
        historico.registrar(autor.getClinica(), autor, Tipo.CLINICA_EDITADA, acao, alvo(pessoa));
    }

    /** {@code acao} é a frase inteira depois do nome de quem fez: "abriu a folha de outubro de 2026". */
    public void folha(ClinProfissional autor, TipoEvento tipo, String acao) {
        historico.registrar(autor.getClinica(), autor, Tipo.CLINICA_EDITADA, acao);
    }

    public void contracheque(ClinProfissional autor, YearMonth competencia, String pessoa) {
        historico.registrar(autor.getClinica(), autor, Tipo.CLINICA_EDITADA,
                "alterou o contracheque de " + nome(competencia) + " de", alvo(pessoa));
    }

    private static HistoricoService.Alvo alvo(String pessoa) {
        return new HistoricoService.Alvo(TipoDeAlvo.PROFISSIONAL, null, pessoa);
    }

}
