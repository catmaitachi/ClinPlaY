import { useId } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { SelectField } from '../../../../components/ui/SelectField/SelectField';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { BadgeIcon, CouncilIcon, SpecialtyIcon } from '../../../../components/ui/icons';
import { PHYSIO_SPECIALTIES } from '../../../auth/constants/specialties';
import type { DadosProfissionais } from '../../../auth/types';
import { rotuloConselho } from '../../../auth/utils/conselho';
import { REGISTRO_MAX_LENGTH } from '../../../auth/utils/masks';
import type { EdicaoProfissional } from '../../hooks/useEditarProfissional';
import { CampoCpf } from '../../../auth/components/CampoCpf/CampoCpf';
import styles from './DadosProfissionais.module.css';

type FormularioProps = {
  dados: DadosProfissionais;
  edicao: EdicaoProfissional;
};

/**
 * A edição, e com ela TODAS as ramificações da seção: a lista de conselhos que ainda não
 * chegou, o erro do servidor e o botão em envio. A trava de "verificado" saiu em
 * 15/11/2026 (RNF13): o CPF passou a ser digitado e conferido pela conta, e conta certa
 * não confirma registro nenhum.
 *
 * A divisão é a mesma do `LinhaConselho` no admin, e passa no mesmo teste: ela não é uma
 * fatia arbitrária de tela, ela SOME COM RAMIFICAÇÕES — o dono ficou com um `?:` só. E
 * recebe o hook inteiro em vez de uma dúzia de `value`/`onChange`, que é o que torna a
 * divisão vantajosa em vez de piorar o fluxo de dados.
 */
export function Formulario({ dados, edicao }: FormularioProps) {
  const { valores, erro, enviando } = edicao;
  const listaEspecialidades = useId();

  return (
    <form className={styles.formulario} onSubmit={(e) => void edicao.handleSubmit(e)}>
      {/* A ordem é a MESMA da leitura, e não a do cadastro: dado que muda de lugar ao
          virar campo obriga a pessoa a reencontrá-lo no formulário que ela abriu
          justamente para corrigi-lo. */}
      <div className={styles.grade}>
        <SelectField
          label="Conselho"
          icon={<CouncilIcon />}
          value={valores.conselhoId}
          onChange={(e) => edicao.setConselhoId(e.target.value)}
          placeholder={edicao.carregandoConselhos ? 'Carregando conselhos…' : 'Selecione o conselho'}
          disabled={edicao.carregandoConselhos || edicao.conselhos.length === 0}
          /* Enquanto a lista não chega, a única opção é o conselho ATUAL. Sem isso o
             valor selecionado não casa com opção nenhuma e o campo abre em branco por
             um instante, o que num campo obrigatório lê como dado perdido. O
             `disabled` acima é que impede escolher de uma lista de um. */
          options={(edicao.conselhos.length > 0 ? edicao.conselhos : [dados.conselho]).map((conselho) => ({
            value: conselho.id,
            label: rotuloConselho(conselho),
          }))}
          required
        />

        <TextField
          label="Número de registro"
          icon={<BadgeIcon />}
          value={valores.registro}
          onChange={(e) => edicao.setRegistro(e.target.value)}
          maxLength={REGISTRO_MAX_LENGTH}
          placeholder="Ex.: 123456-F"
          required
        />

        {/* RNF13: o mesmo campo do cadastro, com a conta dos dígitos verificadores. Na
            conta de antes do CPF ele abre vazio, e salvar este bloco passa a exigi-lo. */}
        <CampoCpf value={valores.cpf} onChange={edicao.setCpf} />

        <div className={styles.largo}>
          <TextField
            label="Especialidade"
            icon={<SpecialtyIcon />}
            hint="· selecione ou digite"
            list={listaEspecialidades}
            value={valores.especialidade}
            onChange={(e) => edicao.setEspecialidade(e.target.value)}
            placeholder="Fisioterapia..."
            required
          />
          <datalist id={listaEspecialidades}>
            {PHYSIO_SPECIALTIES.map((especialidade) => (
              <option key={especialidade} value={especialidade} />
            ))}
          </datalist>
        </div>
      </div>

      {/* Aparece depois de uma ação, então precisa ser anunciado sem que o foco saia do
          campo em que a pessoa está. */}
      {erro && (
        <Callout tom="erro" role="alert" className={styles.recado}>
          {erro}
        </Callout>
      )}

      <div className={styles.acoes}>
        <Button type="submit" variant="primary" compact inline disabled={enviando}>
          {enviando ? 'Salvando…' : 'Salvar alterações'}
        </Button>
        <Button
          type="button"
          variant="link"
          compact
          inline
          onClick={edicao.cancelar}
          disabled={enviando}
        >
          Cancelar
        </Button>
      </div>
    </form>
  );
}
