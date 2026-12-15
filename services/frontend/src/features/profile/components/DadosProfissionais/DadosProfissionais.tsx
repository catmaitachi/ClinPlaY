import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { BadgeIcon, PencilIcon } from '../../../../components/ui/icons';
import type { DadosProfissionais as DadosProfissionaisTipo } from '../../../auth/types';
import type { EdicaoProfissional } from '../../hooks/useEditarProfissional';
import { SecaoPerfil } from '../SecaoPerfil/SecaoPerfil';
import { Formulario } from './Formulario';
import { Leitura } from './Leitura';
import styles from './DadosProfissionais.module.css';

type DadosProfissionaisProps = {
  dados: DadosProfissionaisTipo;
  edicao: EdicaoProfissional;
};

/**
 * Registro profissional do fisioterapeuta, em leitura ou em edição.
 *
 * A seção já foi só leitura, mandando falar com o suporte, e os dois motivos escritos ali
 * eram bons: editar esvaziaria a verificação do .GOV, e o registro é único, então uma
 * colisão falharia com um erro que não diz nada. A verificação por gov.br saiu da spec, e
 * a colisão volta como `REGISTRO_EM_USO`, traduzido numa frase que diz o que fazer. O que sobrava era um erro de digitação condenando a
 * pessoa a abrir um chamado. **Mandar falar com o suporte é aceitável quando o sistema
 * não pode permitir a mudança, não quando ele apenas não a implementou.**
 *
 * É um modo de edição SEPARADO do de dados pessoais, e a ação dele mora na fenda `acao`
 * do `SecaoPerfil`: nome, telefone e foto são identidade; registro e conselho são
 * credencial. Num formulário só, quem quisesse trocar o telefone entraria em modo de
 * edição de credencial.
 *
 * **Só o `Formulario` carrega ramificações** — a lista que ainda não chegou, o erro, o
 * envio. Este arquivo ficou com um `?:` e o `Leitura` com nenhum. A divisão saiu
 * de um achado de complexidade do React Doctor e segue a receita que o `LinhaConselho` já
 * usa: os dois pedaços SOMEM COM RAMIFICAÇÕES, não são fatias de tela, e recebem o hook
 * inteiro em vez de uma dúzia de props.
 */
export function DadosProfissionais({ dados, edicao }: DadosProfissionaisProps) {
  return (
    <SecaoPerfil
      titulo="Registro profissional"
      icone={<BadgeIcon size={18} />}
      acao={
        !edicao.editando && (
          <Button type="button" variant="secondary" size="sm" inline onClick={edicao.abrir}>
            <PencilIcon size={16} aria-hidden="true" />
            Editar registro
          </Button>
        )
      }
    >
      {/* RNF13: a conta criada antes de o CPF ser pedido não o tem. O recado diz o que
          fazer, e some sozinho quando o número é salvo. Some também em edição: lá o
          campo vazio já é o pedido. */}
      {!dados.cpf && !edicao.editando && (
        <Callout tom="aviso" className={styles.recado}>
          Falta o seu CPF. Toque em Editar registro para informar: ele é conferido pelos
          dígitos verificadores, e o registro continua editável.
        </Callout>
      )}

      {edicao.salvo && !edicao.editando && (
        <Callout tom="sucesso" className={styles.recado}>
          Dados profissionais salvos.
        </Callout>
      )}

      {edicao.editando ? (
        <Formulario dados={dados} edicao={edicao} />
      ) : (
        <Leitura dados={dados} />
      )}
    </SecaoPerfil>
  );
}
