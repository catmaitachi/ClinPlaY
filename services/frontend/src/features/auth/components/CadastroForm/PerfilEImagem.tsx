import type { ComponentType, SVGProps } from 'react';
import { BadgeIcon, CheckCircleIcon, ShieldIcon, UserIcon } from '../../../../components/ui/icons';
import type { Role } from '../../types';
import { AvatarUpload } from '../AvatarUpload';
import styles from './PerfilEImagem.module.css';

type Icone = ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;

const OPCOES: { valor: Role; rotulo: string; icone: Icone }[] = [
  { valor: 'paciente', rotulo: 'Paciente', icone: UserIcon },
  { valor: 'fisio', rotulo: 'Fisioterapeuta', icone: BadgeIcon },
  { valor: 'admin', rotulo: 'Administrador', icone: ShieldIcon },
];

type PerfilEImagemProps = {
  papel: Role;
  aoMudarPapel: (papel: Role) => void;
  /**
   * Os perfis oferecidos. "Administrador" só entra liberado pelo Konami Code, e
   * com UM perfil só a escolha some e fica a foto.
   */
  papeis: Role[];
  aoEscolherImagem: (arquivo: File | null) => void;
};

/**
 * Primeira parte do cadastro: **qual perfil** e **qual foto**.
 *
 * Os dois respondem à mesma pergunta ("quem é você") e são os únicos campos que
 * não são texto digitado. O perfil vem primeiro porque é ele que decide o que o
 * formulário vai pedir adiante.
 *
 * **A escolha do perfil é feita em fichas, não num switch.** O cartão da landing
 * já tem um switch logo acima, o de "Criar conta / Entrar", e repetir a mesma
 * peça a dois centímetros de distância fazia os dois se confundirem. Aqui cada
 * opção é uma ficha independente, com ícone e marca de selecionada: aparência
 * diferente, para um significado diferente.
 *
 * São `<input type="radio">` de verdade, escondidos visualmente. É o que mantém
 * a navegação por setas do teclado, o agrupamento anunciado pelo leitor de tela
 * e o `fieldset`/`legend` fazendo o trabalho deles.
 */
export function PerfilEImagem({
  papel,
  aoMudarPapel,
  papeis,
  aoEscolherImagem,
}: PerfilEImagemProps) {
  const opcoes = OPCOES.filter((o) => papeis.includes(o.valor));

  return (
    /* O wrapper é o container de consulta: `@container` precisa de um ancestral
       com `container-type`, e a própria linha não pode consultar a si mesma. */
    <div className={styles.wrap}>
      <div className={styles.linha}>
        {opcoes.length > 1 && (
        <fieldset className={styles.grupo}>
          <legend className={styles.rotulo}>Meu perfil é de</legend>

          <div className={styles.fichas}>
            {opcoes.map(({ valor, rotulo, icone: Icone }) => {
              const ativa = papel === valor;
              return (
                <label
                  key={valor}
                  className={[styles.ficha, ativa && styles.fichaAtiva].filter(Boolean).join(' ')}
                >
                  <input
                    type="radio"
                    name="perfil"
                    value={valor}
                    checked={ativa}
                    onChange={() => aoMudarPapel(valor)}
                    className="sr-only"
                  />
                  <Icone size={20} className={styles.fichaIcone} aria-hidden="true" />
                  <span className={styles.fichaRotulo}>{rotulo}</span>
                  {ativa && (
                    <CheckCircleIcon size={17} className={styles.fichaCheck} aria-hidden="true" />
                  )}
                </label>
              );
            })}
          </div>
        </fieldset>
        )}

        <div className={styles.bloco}>
          <span className={styles.rotulo}>Foto de perfil</span>
          <AvatarUpload layout="row" onChange={aoEscolherImagem} />
        </div>
      </div>
    </div>
  );
}
