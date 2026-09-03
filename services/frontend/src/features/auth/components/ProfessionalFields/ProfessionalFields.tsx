import { useId } from 'react';
import { TextField } from '../../../../components/ui/TextField';
import { SelectField } from '../../../../components/ui/SelectField';
import { Divider } from '../../../../components/ui/Divider';
import { BadgeIcon, SpecialtyIcon, CouncilIcon } from '../../../../components/ui/icons';
import { PHYSIO_SPECIALTIES } from '../../constants/specialties';
import { REGISTRO_MAX_LENGTH } from '../../utils/masks';
import type { Conselho } from '../../types';
import styles from './ProfessionalFields.module.css';

type ProfessionalFieldsProps = {
  registro: string;
  onRegistroChange: (valor: string) => void;
  especialidade: string;
  onEspecialidadeChange: (valor: string) => void;
  conselhoId: string;
  onConselhoChange: (valor: string) => void;
  /** Vem de `GET /api/conselhos` — o admin é quem mantém essa lista. */
  conselhos: readonly Conselho[];
  carregando?: boolean;
};

/** Rótulo do conselho como o profissional o reconhece: "CREFITO-4 (MG)". */
function rotuloConselho(conselho: Conselho) {
  return `${conselho.nome}-${conselho.numero} (${conselho.uf})`;
}

/**
 * Bloco de dados profissionais do fisioterapeuta:
 * número de registro, especialidade (enum aberto via datalist) e conselho.
 */
export function ProfessionalFields({
  registro,
  onRegistroChange,
  especialidade,
  onEspecialidadeChange,
  conselhoId,
  onConselhoChange,
  conselhos,
  carregando = false,
}: ProfessionalFieldsProps) {
  const listId = useId();

  return (
    <div className={styles.group}>
      <Divider label="Dados profissionais" section />

      <TextField
        label="Número de registro"
        name="registro"
        placeholder="Ex.: 123456-F"
        icon={<BadgeIcon />}
        required
        maxLength={REGISTRO_MAX_LENGTH}
        value={registro}
        onChange={(e) => onRegistroChange(e.target.value)}
      />

      <TextField
        label="Especialidade"
        name="especialidade"
        hint="· selecione ou digite"
        placeholder="Fisioterapia..."
        icon={<SpecialtyIcon />}
        list={listId}
        required
        value={especialidade}
        onChange={(e) => onEspecialidadeChange(e.target.value)}
      />
      <datalist id={listId}>
        {PHYSIO_SPECIALTIES.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>

      <SelectField
        label="Conselho"
        name="conselhoId"
        placeholder={carregando ? 'Carregando conselhos…' : 'Selecione o conselho'}
        icon={<CouncilIcon />}
        required
        disabled={carregando || conselhos.length === 0}
        value={conselhoId}
        onChange={(e) => onConselhoChange(e.target.value)}
        options={conselhos.map((c) => ({ value: c.id, label: rotuloConselho(c) }))}
      />
    </div>
  );
}

/** Aviso exibido no papel de administrador (acesso restrito). */
export function AdminNotice() {
  return (
    <div className={styles.adminNotice}>
      <span aria-hidden>⚠️</span>
      <p>
        A conta de administrador é criada bloqueada e só é liberada após aprovação interna.
        Você poderá entrar, mas o acesso fica limitado até lá.
      </p>
    </div>
  );
}
