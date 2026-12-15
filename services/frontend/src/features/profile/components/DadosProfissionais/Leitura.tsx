import { BadgeIcon, CouncilIcon, IdCardIcon, SpecialtyIcon } from '../../../../components/ui/icons';
import type { DadosProfissionais } from '../../../auth/types';
import { rotuloConselho } from '../../../auth/utils/conselho';
import { CampoLeitura } from '../CampoLeitura/CampoLeitura';
import styles from './DadosProfissionais.module.css';

/**
 * Os quatro dados em leitura. Sem uma ramificação sequer, e é isso que justifica o
 * arquivo: ele TIRA do dono o `<dl>` inteiro e não leva branch nenhum consigo.
 *
 * Componente interno, então mora na pasta do dono e divide o CSS module dele. No
 * design system entra só o que outra feature for usar.
 */
export function Leitura({ dados }: { dados: DadosProfissionais }) {
  return (
    <dl className={styles.grade}>
      <CampoLeitura
        rotulo="Conselho"
        icone={<CouncilIcon size={18} />}
        valor={rotuloConselho(dados.conselho)}
      />
      <CampoLeitura rotulo="Registro" icone={<BadgeIcon size={18} />} valor={dados.registro} />
      {/* Sem CPF (conta de antes do RNF13), o traço de "Não informado" do `CampoLeitura`. */}
      <CampoLeitura rotulo="CPF" icone={<IdCardIcon size={18} />} valor={dados.cpf ?? ''} />
      <CampoLeitura
        rotulo="Especialidade"
        icone={<SpecialtyIcon size={18} />}
        valor={dados.especialidade}
        largo
      />
    </dl>
  );
}
