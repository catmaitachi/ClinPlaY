import { useId } from 'react';
import { TextField } from '../../../../components/ui/TextField';
import { SelectField } from '../../../../components/ui/SelectField';
import { Divider } from '../../../../components/ui/Divider';
import { BadgeIcon, SpecialtyIcon, CouncilIcon } from '../../../../components/ui/icons';
import { PHYSIO_SPECIALTIES } from '../../constants/specialties';
import { PHYSIO_COUNCILS } from '../../constants/councils';
import styles from './ProfessionalFields.module.css';

/**
 * Bloco de dados profissionais do fisioterapeuta:
 * número de registro, especialidade (enum aberto via datalist) e conselho.
 */
export function ProfessionalFields() {
  const listId = useId();

  return (
    <div className={styles.group}>
      <Divider label="Dados profissionais" section />

      <TextField
        label="Número de registro"
        placeholder="Ex.: 123456-F"
        icon={<BadgeIcon />}
      />

      <TextField
        label="Especialidade"
        hint="· selecione ou digite"
        placeholder="Fisioterapia..."
        icon={<SpecialtyIcon />}
        list={listId}
      />
      <datalist id={listId}>
        {PHYSIO_SPECIALTIES.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>

      <SelectField
        label="Conselho"
        placeholder="Selecione o conselho"
        icon={<CouncilIcon />}
        options={PHYSIO_COUNCILS}
      />
    </div>
  );
}

/** Aviso exibido no papel de administrador (acesso restrito). */
export function AdminNotice() {
  return (
    <div
      className={styles.adminNotice}
      style={{ display: 'flex', alignItems: 'center', gap: 8 }}
    >
      <span aria-hidden>⚠️</span>
      <p>
        O cadastro de administrador é restrito e está sujeito à aprovação interna.
      </p>
    </div>
  );
}
