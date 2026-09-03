import { LavaLamp } from '../../../../components/background/LavaLamp/LavaLamp';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { Tag } from '../../../../components/ui/Tag/Tag';
import { ArrowLeftIcon, CheckCircleIcon } from '../../../../components/ui/icons';
import type { Perfil } from '../../../auth/types';
import { ROTULO_PAPEL, ROTULO_STATUS } from '../../constants';
import { AvatarPerfil } from './AvatarPerfil';
import styles from './PerfilCabecalho.module.css';

type PerfilCabecalhoProps = {
  usuario: Perfil;
  /** Em edição o avatar aceita troca de foto. */
  editavel: boolean;
  onAvatarChange: (arquivo: File | null) => void;
};

/**
 * Faixa da lava lamp de borda a borda, avatar cruzando a borda de baixo, nome e
 * etiquetas ao lado.
 *
 * A faixa é a única peça da página que ignora o container: ela vai de ponta a
 * ponta da janela, e é o contraste entre a largura dela e a coluna estreita do
 * conteúdo que dá a leitura de "capa". O que está DENTRO dela, porém, continua
 * alinhado à mesma coluna do resto (a `.faixaConteudo`), senão o botão de
 * voltar flutuaria em um alinhamento que nada mais da página respeita.
 *
 * O banner NÃO carrega texto, e isso não é arranjo: contraste não pode depender
 * de onde a bolha está no momento. Sobre o efeito fica só o botão de voltar,
 * com superfície branca própria; nome e etiquetas moram abaixo da borda. É a
 * mesma regra que permitiu trocar o fundo do hero duas vezes sem tocar em uma
 * linha de conteúdo.
 *
 * O avatar é filho DESTE componente, e não da seção seguinte, porque ele cruza
 * a fronteira entre as duas: posicioná-lo de fora exigiria margem negativa em
 * dois lugares que não sabem um do outro.
 */
export function PerfilCabecalho({ usuario, editavel, onAvatarChange }: PerfilCabecalhoProps) {
  const rotuloStatus = ROTULO_STATUS[usuario.status];
  const profissional = usuario.dadosProfissionais;

  return (
    <header className={styles.cabecalho}>
      <div className={styles.faixa}>
        {/* A escala de render cai em relação à do hero: o custo do raymarching
            é linear no número de pixels, e aqui o efeito é capa, não assunto. */}
        <LavaLamp className={styles.lava} escala={0.5} />

        <div className={styles.faixaConteudo}>
          {/* `secondary`, não `ghost`: o fantasma escurece o rótulo no hover, e
              sobre uma bolha verde isso apaga o botão justo quando o usuário
              aponta para ele. O secundário traz superfície branca própria, então
              o contraste do texto não depende de onde a bolha está. Corrigir a
              cor do ghost por CSS local não funcionaria:
              `.ghost:hover:not(:disabled)` ganha de uma classe da página. */}
          <ButtonLink to="/dashboard" variant="secondary" size="sm" inline>
            <ArrowLeftIcon size={17} aria-hidden="true" />
            Voltar
          </ButtonLink>
        </div>
      </div>

      <div className={styles.identidade}>
        <AvatarPerfil url={usuario.avatar} editavel={editavel} onChange={onAvatarChange} />

        <div className={styles.textos}>
          <h1 className={styles.nome}>{usuario.nome}</h1>

          <div className={styles.etiquetas}>
            <Tag tone="green">{ROTULO_PAPEL[usuario.papel]}</Tag>

            {/* Só aparece quando há o que dizer: etiquetar o caso normal ensina
                a ignorar as etiquetas, justo as que precisam ser lidas. */}
            {rotuloStatus && <Tag tone="gold">{rotuloStatus}</Tag>}

            {profissional?.verificado && (
              <Tag tone="green">
                <CheckCircleIcon size={14} aria-hidden="true" />
                Registro verificado
              </Tag>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
