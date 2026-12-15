import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { Simbolo } from '../../../../components/ui/Simbolo/Simbolo';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { CalendarIcon, MailIcon, PhoneIcon, UserIcon } from '../../../../components/ui/icons';
import type { Perfil } from '../../../auth/types';
import {
  DATA_NASCIMENTO_MAX_LENGTH,
  DATA_NASCIMENTO_PATTERN,
  TELEFONE_MAX_LENGTH,
  TELEFONE_PATTERN,
  formatarDataNascimento,
  formatarTelefone,
  isoParaData,
} from '../../../auth/utils/masks';
import type { EdicaoPerfil } from '../../hooks/useEditarPerfil';
import { CampoLeitura } from '../CampoLeitura/CampoLeitura';
import { ConfirmarTelefone } from '../ConfirmarTelefone/ConfirmarTelefone';
import { SecaoPerfil } from '../SecaoPerfil/SecaoPerfil';
import styles from './DadosPessoais.module.css';

type DadosPessoaisProps = {
  usuario: Perfil;
  edicao: EdicaoPerfil;
};

/**
 * Os dados que o usuário informou no cadastro, em leitura ou em edição.
 *
 * A edição acontece AQUI, não em outra tela nem em modal: um perfil que manda
 * para outro lugar só para corrigir um telefone perde a pessoa no caminho.
 *
 * A ordem é a do cadastro (nome, nascimento, telefone, e-mail), não a que daria
 * o layout mais compacto: quem confere o próprio perfil procura pelo caminho que
 * já percorreu uma vez. Os campos são os MESMOS do cadastro, com as mesmas
 * máscaras e os mesmos `pattern`, o que garante que a regra do telefone seja uma
 * só; duas cópias divergem na primeira mudança.
 */
export function DadosPessoais({ usuario, edicao }: DadosPessoaisProps) {
  const { editando, valores, erro, aviso, salvo, enviando } = edicao;

  /* O e-mail é leitura nos DOIS modos e no mesmo lugar nos dois: ele é a
     credencial de acesso, e trocá-lo exige reconfirmar o endereço. Escondê-lo em
     edição faria a pessoa procurar o campo que acabou de ver. */
  const email = (
    <CampoLeitura
      rotulo="E-mail"
      icone={<MailIcon size={18} />}
      valor={usuario.email}
      nota="Definido no cadastro. Para trocar, fale com o suporte."
      estado={
        usuario.emailConfirmado && (
          <span className={styles.confirmado}>
            <Simbolo nome="check" tamanho={0.95} />
            Confirmado
          </span>
        )
      }
      largo
    />
  );

  return (
    /* Sem `acao`: o botão de editar mora no cabeçalho, alinhado com o nome, que é
       o dado mais visível que ele altera. Ver `PerfilCabecalho`. */
    <SecaoPerfil
      titulo="Dados pessoais"
      icone={<UserIcon size={18} />}
    >
      {salvo && !editando && (
        <Callout tom="sucesso" className={styles.recado}>
          Alterações salvas.
        </Callout>
      )}

      {!editando ? (
        /* `<dl>`: cada linha é um par de termo e definição, e a semântica sai de
           graça. A grade é `auto-fit`, então se resolve sozinha em qualquer
           largura, sem uma media query por breakpoint. */
        <dl className={styles.grade}>
          <CampoLeitura
            rotulo="Nascimento"
            icone={<CalendarIcon size={18} />}
            valor={isoParaData(usuario.nascimento)}
          />
          <CampoLeitura
            rotulo="Telefone"
            icone={<PhoneIcon size={18} />}
            valor={usuario.telefone}
            estado={usuario.telefoneConfirmado !== undefined && <ConfirmarTelefone telefone={usuario.telefone} confirmado={usuario.telefoneConfirmado} />}
          />
          {email}
        </dl>
      ) : (
        <form className={styles.formulario} onSubmit={(e) => void edicao.handleSubmit(e)}>
          <div className={styles.grade}>
            <TextField
              label="Nascimento"
              icon={<CalendarIcon />}
              inputMode="numeric"
              value={valores.nascimento}
              onChange={(e) => edicao.setNascimento(formatarDataNascimento(e.target.value))}
              pattern={DATA_NASCIMENTO_PATTERN}
              maxLength={DATA_NASCIMENTO_MAX_LENGTH}
              placeholder="dd/mm/aaaa"
              autoComplete="bday"
              required
            />

            <TextField
              label="Telefone"
              icon={<PhoneIcon />}
              type="tel"
              inputMode="tel"
              value={valores.telefone}
              onChange={(e) => edicao.setTelefone(formatarTelefone(e.target.value))}
              pattern={TELEFONE_PATTERN}
              maxLength={TELEFONE_MAX_LENGTH}
              placeholder="(00) 00000-0000"
              autoComplete="tel"
              required
            />

            <dl className={styles.emailEmEdicao}>{email}</dl>
          </div>

          {/* Aparece depois de uma ação, então precisa ser anunciado sem que o
              foco saia do campo em que a pessoa está. */}
          {erro && (
            <Callout tom="erro" role="alert" className={styles.recado}>
              {erro}
            </Callout>
          )}
          {aviso && (
            <Callout tom="aviso" role="alert" className={styles.recado}>
              {aviso}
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
      )}
    </SecaoPerfil>
  );
}
