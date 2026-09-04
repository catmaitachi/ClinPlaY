import { Callout } from '../../../../components/ui/Callout/Callout';
import { BadgeIcon, CouncilIcon, SpecialtyIcon } from '../../../../components/ui/icons';
import type { DadosProfissionais as DadosProfissionaisTipo } from '../../../auth/types';
import { rotuloConselho } from '../../../auth/utils/conselho';
import { CampoLeitura } from '../CampoLeitura/CampoLeitura';
import { SecaoPerfil } from '../SecaoPerfil/SecaoPerfil';
import styles from './DadosProfissionais.module.css';

type DadosProfissionaisProps = {
  dados: DadosProfissionaisTipo;
};

/**
 * Registro profissional do fisioterapeuta. Só leitura, e de propósito.
 *
 * Registro, conselho e especialidade são o que autoriza a pessoa a prescrever
 * tratamento: deixá-los editáveis pela própria conta esvaziaria a verificação
 * que virá do .GOV. O registro ainda é único no banco, então uma edição livre
 * também poderia colidir com a de outro profissional e falhar com um erro que
 * não diz nada a quem está na tela.
 */
export function DadosProfissionais({ dados }: DadosProfissionaisProps) {
  return (
    <SecaoPerfil
      titulo="Registro profissional"
      icone={<BadgeIcon size={18} />}
      descricao="O que autoriza você a prescrever tratamento na plataforma."
    >
      {/* O mesmo recado que o dashboard dá, e pela mesma razão: a validação é
          automática, demora, e não bloqueia o uso. Sem isto, "não verificado"
          parece uma pendência que a pessoa precisa resolver. */}
      {!dados.verificado && (
        <Callout tom="aviso" className={styles.recado}>
          Seu registro ainda não foi verificado junto ao conselho. A validação acontece
          automaticamente e não bloqueia o uso da plataforma.
        </Callout>
      )}

      <dl className={styles.grade}>
        <CampoLeitura
          rotulo="Conselho"
          icone={<CouncilIcon size={18} />}
          valor={rotuloConselho(dados.conselho)}
        />
        <CampoLeitura rotulo="Registro" icone={<BadgeIcon size={18} />} valor={dados.registro} />
        <CampoLeitura
          rotulo="Especialidade"
          icone={<SpecialtyIcon size={18} />}
          valor={dados.especialidade}
          nota="Para corrigir qualquer dado desta seção, fale com o suporte."
          largo
        />
      </dl>
    </SecaoPerfil>
  );
}
