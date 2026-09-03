import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { TextField } from '../../../../components/ui/TextField/TextField';
import { CalendarIcon, MailIcon, PhoneIcon, UserIcon } from '../../../../components/ui/icons';
import type { Perfil } from '../../../auth/types';
import {
  DATA_NASCIMENTO_MAX_LENGTH,
  DATA_NASCIMENTO_PATTERN,
  NOME_MAX_LENGTH,
  TELEFONE_MAX_LENGTH,
  TELEFONE_PATTERN,
  formatarDataNascimento,
  formatarTelefone,
  isoParaData,
} from '../../../auth/utils/masks';
import type { EdicaoPerfil } from '../../hooks/useEditarPerfil';
import { CampoLeitura } from '../CampoLeitura/CampoLeitura';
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
 * A ordem é a do cadastro — nome, nascimento, telefone, e-mail — e não a que
 * daria o layout mais compacto. Quem confere o próprio perfil procura pelo
 * caminho que já percorreu uma vez.
 *
 * Os campos são os MESMOS do cadastro, com as mesmas máscaras e os mesmos
 * `pattern`. Isso não é economia de digitação: é o que garante que a regra do
 * telefone seja uma só. Duas cópias divergem na primeira mudança, e é sempre a
 * que ninguém lembrou de abrir.
 *
 * O `<form>` real é o que faz a validação nativa do navegador funcionar de
 * graça, incluindo o foco no primeiro campo inválido.
 */
export function DadosPessoais({ usuario, edicao }: DadosPessoaisProps) {
  const { editando, valores, erro, aviso, salvo, enviando } = edicao;

  /* O e-mail é leitura nos dois modos: ele é a credencial de acesso, e trocá-lo
     exige reconfirmar o endereço. Fica no mesmo lugar de sempre, no fim da
     lista, senão a pessoa procuraria em modo de edição o campo que acabou de
     ver em modo de leitura. */
  const email = (
    <CampoLeitura
      rotulo="E-mail"
      icone={<MailIcon size={18} />}
      valor={usuario.email}
      nota="Definido no cadastro. Para trocar, fale com o suporte."
      largo
    />
  );

  return (
    /* `aria-labelledby` no lugar de nada: uma `<section>` sem nome acessível
       vira uma "região" anônima na lista de landmarks, e três delas seguidas
       não dizem ao leitor de tela para onde ele está indo. */
    <section className={styles.secao} aria-labelledby="perfil-dados-pessoais">
      <div className={styles.topo}>
        <h2 id="perfil-dados-pessoais" className={styles.titulo}>
          Dados pessoais
        </h2>
        {!editando && (
          /* `secondary`, não `neu`: o neomórfico precisa de `--cp-bg` por baixo,
             e sobre o branco da página a sombra clara some e sobra meia sombra
             suja. O secundário é a mesma peça manipulável, desenhada para
             claro. */
          <Button type="button" variant="secondary" size="sm" inline onClick={edicao.abrir}>
            Editar
          </Button>
        )}
      </div>

      {salvo && !editando && (
        <Callout tom="sucesso" className={styles.recado}>
          Alterações salvas.
        </Callout>
      )}

      {!editando ? (
        /* `<dl>`: cada linha é um par de termo e definição, e a semântica sai de
           graça. A grade é `auto-fit`, então ela se resolve sozinha em qualquer
           largura, sem uma media query por breakpoint. */
        <dl className={styles.grade}>
          <CampoLeitura rotulo="Nome" icone={<UserIcon size={18} />} valor={usuario.nome} largo />
          <CampoLeitura
            rotulo="Nascimento"
            icone={<CalendarIcon size={18} />}
            valor={isoParaData(usuario.nascimento)}
          />
          <CampoLeitura rotulo="Telefone" icone={<PhoneIcon size={18} />} valor={usuario.telefone} />
          {email}
        </dl>
      ) : (
        <form className={styles.formulario} onSubmit={(e) => void edicao.handleSubmit(e)}>
          <div className={styles.grade}>
            {/* O wrapper existe para a célula da grade: o `className` do
                `TextField` desce para o próprio `<input>` e apagaria o estilo
                do campo. */}
            <div className={styles.largo}>
              <TextField
                label="Nome completo"
                icon={<UserIcon />}
                value={valores.nome}
                onChange={(e) => edicao.setNome(e.target.value)}
                maxLength={NOME_MAX_LENGTH}
                autoComplete="name"
                required
              />
            </div>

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
              variant="ghost"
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
    </section>
  );
}
