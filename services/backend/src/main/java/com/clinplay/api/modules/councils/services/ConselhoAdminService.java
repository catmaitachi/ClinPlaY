package com.clinplay.api.modules.councils.services;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.clinplay.api.modules.councils.dtos.ConselhoAdminResponse;
import com.clinplay.api.modules.councils.dtos.ConselhoRequest;
import com.clinplay.api.modules.councils.models.Conselho;
import com.clinplay.api.modules.councils.repositories.ConselhoRepository;
import com.clinplay.api.modules.profiles.dtos.ContagemPorConselho;
import com.clinplay.api.modules.profiles.repositories.FisioterapeutaRepository;
import com.clinplay.api.modules.shared.errors.ApiException;

import lombok.RequiredArgsConstructor;

/**
 * Manutenção dos conselhos profissionais pelo administrador.
 *
 * <p>Ele depende do repositório de fisioterapeutas, e essa dependência entre módulos é
 * deliberada: a contagem por conselho é dado do módulo de perfis, e trazê-la para cá em
 * vez de duplicar uma coluna de total no conselho evita o pior defeito possível desta
 * tela, que é um número que envelhece sem ninguém perceber. Contado na hora, ele não tem
 * como divergir.
 */
@Service
@RequiredArgsConstructor
public class ConselhoAdminService {

    private final ConselhoRepository conselhos;
    private final FisioterapeutaRepository fisioterapeutas;

    /**
     * Lista com a contagem, em DUAS consultas: a lista completa e o agrupamento.
     *
     * <p>Conselho sem nenhum fisioterapeuta não aparece no agrupamento, então o zero vem
     * do {@code getOrDefault}. Sem isso, um conselho recém-criado sumiria da tela em vez
     * de aparecer vazio, que é justamente o estado que o administrador precisa ver.
     */
    @Transactional(readOnly = true)
    public List<ConselhoAdminResponse> listar() {
        Map<UUID, Long> porConselho = fisioterapeutas.contarPorConselho().stream()
                .collect(Collectors.toMap(
                        ContagemPorConselho::conselhoId, ContagemPorConselho::total));

        return conselhos.findAll().stream()
                .sorted(Conselho.POR_NOME_E_REGIAO)
                .map(conselho -> ConselhoAdminResponse.de(
                        conselho, porConselho.getOrDefault(conselho.getId(), 0L)))
                .toList();
    }

    @Transactional
    public ConselhoAdminResponse criar(ConselhoRequest requisicao) {
        garantirNaoDuplicado(requisicao, null);

        Conselho conselho = new Conselho();
        aplicar(conselho, requisicao);

        return ConselhoAdminResponse.de(conselhos.save(conselho), 0L);
    }

    @Transactional
    public ConselhoAdminResponse atualizar(UUID id, ConselhoRequest requisicao) {
        Conselho conselho = conselhos.findById(id).orElseThrow(ApiException::conselhoNaoEncontrado);
        garantirNaoDuplicado(requisicao, id);
        aplicar(conselho, requisicao);

        return ConselhoAdminResponse.de(conselho, fisioterapeutas.countByConselhoId(id));
    }

    /**
     * Excluir só o que não está em uso.
     *
     * <p>A chave estrangeira já impediria a remoção, mas o erro que ela produz é uma
     * violação de integridade genérica, e o administrador leria "estes dados já estão em
     * uso por outro cadastro" sem saber quantos profissionais dependem daquela linha. A
     * checagem explícita existe para a mensagem, não para a proteção.
     */
    @Transactional
    public void excluir(UUID id) {
        Conselho conselho = conselhos.findById(id).orElseThrow(ApiException::conselhoNaoEncontrado);

        long vinculados = fisioterapeutas.countByConselhoId(id);
        if (vinculados > 0) {
            throw ApiException.conselhoEmUso(vinculados);
        }

        conselhos.delete(conselho);
    }

    /**
     * O par nome + número é a identidade do conselho, e é a chave única da tabela. A
     * checagem antecede o insert para a resposta poder dizer O QUE colidiu; sem ela, a
     * violação chegaria ao flush e viraria o conflito genérico do handler.
     *
     * <p>{@code idAtual} é nulo na criação e é o próprio id na edição: sem excluir a
     * própria linha, salvar um conselho sem mexer no nome acusaria conflito consigo
     * mesmo, que é o mesmo erro já corrigido no registro do fisioterapeuta.
     */
    private void garantirNaoDuplicado(ConselhoRequest requisicao, UUID idAtual) {
        boolean existe = idAtual == null
                ? conselhos.existsByNomeIgnoreCaseAndNumeroIgnoreCase(
                        requisicao.nome(), requisicao.numero())
                : conselhos.existsByNomeIgnoreCaseAndNumeroIgnoreCaseAndIdNot(
                        requisicao.nome(), requisicao.numero(), idAtual);

        if (existe) {
            throw ApiException.conselhoDuplicado();
        }
    }

    private void aplicar(Conselho conselho, ConselhoRequest requisicao) {
        conselho.setNome(requisicao.nome().trim());
        conselho.setNumero(requisicao.numero().trim());
        conselho.setUf(requisicao.uf().trim().toUpperCase());
    }

}
