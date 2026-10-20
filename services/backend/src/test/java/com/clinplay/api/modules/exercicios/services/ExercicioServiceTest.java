package com.clinplay.api.modules.exercicios.services;

import static com.clinplay.api.modules.clinicas.services.Fixtures.*;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.beans.factory.ObjectProvider;

import com.clinplay.api.modules.clinicas.models.ClinProfissional;
import com.clinplay.api.modules.clinicas.models.Clinica;
import com.clinplay.api.modules.clinicas.models.Permissoes;
import com.clinplay.api.modules.clinicas.models.Permissoes.Permissao;
import com.clinplay.api.modules.clinicas.models.Solicitacao;
import com.clinplay.api.modules.clinicas.services.AcessoClinica;
import com.clinplay.api.modules.clinicas.services.HistoricoService;
import com.clinplay.api.modules.exercicios.dtos.ConfigDto;
import com.clinplay.api.modules.exercicios.dtos.EscritaExercicioResponse;
import com.clinplay.api.modules.exercicios.dtos.ExercicioRequest;
import com.clinplay.api.modules.exercicios.models.Exercicio;
import com.clinplay.api.modules.exercicios.models.Jogo;
import com.clinplay.api.modules.exercicios.models.SolicitacaoExercicio;
import com.clinplay.api.modules.exercicios.repositories.ExercicioRepository;
import com.clinplay.api.modules.exercicios.repositories.SolicitacaoExercicioRepository;
import com.clinplay.api.modules.shared.errors.ApiException;

/**
 * A biblioteca e as propostas (RF14). O que importa provar: sem a permissão, NADA da
 * biblioteca muda até alguém aprovar, e a aprovação faz exatamente o que foi proposto.
 */
@ExtendWith(MockitoExtension.class)
class ExercicioServiceTest {

    @Mock private ExercicioRepository exercicios;
    @Mock private SolicitacaoExercicioRepository propostas;
    @Mock private AcessoClinica acesso;
    @Mock private HistoricoService historico;
    @Mock private ObjectProvider<ContadorDeUso> contador;
    @InjectMocks private ExercicioService servico;

    private final Clinica clinica = clinica();

    private ClinProfissional quem(Permissoes permissoes) {
        ClinProfissional cp = vinculo(clinica, fisio("Ana"), permissoes);
        when(acesso.profissional(clinica.getId(), cp.getProfissional().getId())).thenReturn(cp);
        return cp;
    }

    private static ConfigDto config(int vezes, int repeticoes) {
        return new ConfigDto(vezes, repeticoes, 3.0, 2.0, 5.0, 30.0);
    }

    private static ExercicioRequest pedido(String nome) {
        return new ExercicioRequest(nome, Jogo.PENDULO, "Rotação externa com faixa elástica", "https://youtu.be/exemplo",
                config(3, 15), "Ajuste de carga");
    }

    private Exercicio publicado(String nome) {
        Exercicio e = new Exercicio();
        e.setId(UUID.randomUUID());
        e.setClinica(clinica);
        e.setNome(nome);
        e.setConfigPadrao(config(3, 12).paraModelo());
        when(exercicios.findByIdAndClinicaId(e.getId(), clinica.getId())).thenReturn(Optional.of(e));
        return e;
    }

    @Test
    @DisplayName("com a permissão, criar publica direto na biblioteca")
    void criaPublicado() {
        ClinProfissional cp = quem(Permissoes.nenhuma());
        cp.setPermissoes(so(Permissao.EXERCICIOS));

        EscritaExercicioResponse r = servico.criar(clinica.getId(), cp.getProfissional().getId(), pedido("Rotação externa"));

        assertThat(r.proposta()).isFalse();
        assertThat(r.exercicio().situacao()).isEqualTo(Exercicio.Situacao.PUBLICADO);
        assertThat(r.exercicio().config().tempoIntervalo()).isEqualTo(30.0);
        verify(propostas, never()).save(any());
    }

    @Test
    @DisplayName("sem a permissão, criar vira proposta fora da biblioteca, com o autor na solicitação")
    void criaProposta() {
        ClinProfissional cp = quem(Permissoes.nenhuma());
        when(propostas.save(any())).thenAnswer(i -> i.getArgument(0));

        EscritaExercicioResponse r = servico.criar(clinica.getId(), cp.getProfissional().getId(), pedido("Rotação externa"));

        assertThat(r.proposta()).isTrue();
        assertThat(r.exercicio().situacao()).isEqualTo(Exercicio.Situacao.PROPOSTO);
        ArgumentCaptor<SolicitacaoExercicio> pedido = ArgumentCaptor.forClass(SolicitacaoExercicio.class);
        verify(propostas).save(pedido.capture());
        assertThat(pedido.getValue().getProfissional()).isSameAs(cp.getProfissional());
        assertThat(pedido.getValue().getMensagem()).isEqualTo("Ajuste de carga");
    }

    @Test
    @DisplayName("sem a permissão, editar NÃO toca o original: cria uma proposta apontando para ele")
    void editaPorProposta() {
        ClinProfissional cp = quem(Permissoes.nenhuma());
        Exercicio original = publicado("Rotação externa com faixa");
        when(propostas.save(any())).thenAnswer(i -> i.getArgument(0));

        EscritaExercicioResponse r = servico.atualizar(clinica.getId(), cp.getProfissional().getId(), original.getId(),
                pedido("Rotação externa, versão nova"));

        assertThat(original.getNome()).isEqualTo("Rotação externa com faixa");
        assertThat(r.proposta()).isTrue();
        assertThat(r.exercicio().origemId()).isEqualTo(original.getId());
    }

    @Test
    @DisplayName("uma proposta aberta por pessoa e por exercício")
    void umaPropostaPorVez() {
        ClinProfissional cp = quem(Permissoes.nenhuma());
        Exercicio original = publicado("Rotação externa com faixa");
        when(propostas.existsByExercicioOrigemIdAndProfissionalIdAndSituacao(original.getId(), cp.getProfissional().getId(),
                Solicitacao.Situacao.PENDENTE)).thenReturn(true);

        assertThatThrownBy(() -> servico.atualizar(clinica.getId(), cp.getProfissional().getId(), original.getId(),
                pedido("Outra versão")))
                .isInstanceOf(ApiException.class).hasFieldOrPropertyWithValue("codigo", "PROPOSTA_PENDENTE");
    }

    @Test
    @DisplayName("aprovar uma edição copia a proposta para o original e arquiva a proposta")
    void aprovarEdicao() {
        Exercicio original = new Exercicio();
        original.setNome("Antigo");
        original.setConfigPadrao(config(2, 8).paraModelo());
        Exercicio proposta = new Exercicio();
        proposta.setOrigem(original);
        proposta.setSituacao(Exercicio.Situacao.PROPOSTO);
        pedido("Novo").aplicar(proposta);
        SolicitacaoExercicio pedido = new SolicitacaoExercicio();
        pedido.setExercicio(proposta);

        new PropostaDeExercicio().aprovar(pedido, null);

        assertThat(original.getNome()).isEqualTo("Novo");
        assertThat(original.getJogo()).isEqualTo(Jogo.PENDULO);
        assertThat(original.getConfigPadrao().getRepeticoes()).isEqualTo(15);
        assertThat(proposta.getSituacao()).isEqualTo(Exercicio.Situacao.ARQUIVADO);
    }

    @Test
    @DisplayName("recusar arquiva a proposta e não mexe no original")
    void recusar() {
        Exercicio original = new Exercicio();
        original.setNome("Antigo");
        Exercicio proposta = new Exercicio();
        proposta.setOrigem(original);
        proposta.setNome("Novo");
        proposta.setSituacao(Exercicio.Situacao.PROPOSTO);
        SolicitacaoExercicio pedido = new SolicitacaoExercicio();
        pedido.setExercicio(proposta);

        new PropostaDeExercicio().recusar(pedido, null);

        assertThat(original.getNome()).isEqualTo("Antigo");
        assertThat(proposta.getSituacao()).isEqualTo(Exercicio.Situacao.ARQUIVADO);
    }

    @Test
    @DisplayName("proposta de outra pessoa não aparece para quem não pode aprovar")
    void propostaAlheiaInvisivel() {
        ClinProfissional cp = quem(Permissoes.nenhuma());
        Exercicio proposta = publicado("Proposta de alguém");
        proposta.setSituacao(Exercicio.Situacao.PROPOSTO);
        SolicitacaoExercicio pedido = new SolicitacaoExercicio();
        pedido.setProfissional(fisio("Outra"));
        when(propostas.findFirstByExercicioId(proposta.getId())).thenReturn(Optional.of(pedido));

        assertThatThrownBy(() -> servico.detalhar(clinica.getId(), cp.getProfissional().getId(), proposta.getId()))
                .isInstanceOf(ApiException.class).hasFieldOrPropertyWithValue("codigo", "EXERCICIO_NAO_ENCONTRADO");
    }

    @Test
    @DisplayName("reutilizar cria uma cópia publicada, com origem no original e configuração independente")
    void reutilizar() {
        Exercicio original = new Exercicio();
        original.setNome("Ponte glútea");
        original.setConfigPadrao(config(3, 10).paraModelo());

        Exercicio copia = original.reutilizar();

        assertThat(copia.getOrigem()).isSameAs(original);
        assertThat(copia.getSituacao()).isEqualTo(Exercicio.Situacao.PUBLICADO);
        assertThat(copia.getNome()).isEqualTo("Ponte glútea");
        copia.getConfigPadrao().setVezes(5);
        assertThat(original.getConfigPadrao().getVezes()).as("cópia não compartilha a configuração").isEqualTo(3);
    }

    @Test
    @DisplayName("numa edição, o alvo é o original e a proposta é a versão nova; numa criação, os dois coincidem")
    void alvoEPropostaDaSolicitacao() {
        Exercicio original = new Exercicio();
        original.setId(UUID.randomUUID());
        Exercicio edicao = new Exercicio();
        edicao.setId(UUID.randomUUID());
        edicao.setOrigem(original);
        SolicitacaoExercicio pedidoEdicao = new SolicitacaoExercicio();
        pedidoEdicao.setExercicio(edicao);

        assertThat(pedidoEdicao.getAlvoId()).isEqualTo(original.getId());
        assertThat(pedidoEdicao.getPropostaId()).isEqualTo(edicao.getId());

        Exercicio novo = new Exercicio();
        novo.setId(UUID.randomUUID());
        SolicitacaoExercicio pedidoCriacao = new SolicitacaoExercicio();
        pedidoCriacao.setExercicio(novo);

        assertThat(pedidoCriacao.getAlvoId()).isEqualTo(pedidoCriacao.getPropostaId()).isEqualTo(novo.getId());
    }

}
