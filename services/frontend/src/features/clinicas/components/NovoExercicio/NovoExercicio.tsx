import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { FormularioDeExercicio } from '../FormularioDeExercicio/FormularioDeExercicio';

type Props = { clinicaId: string; aoCriar: () => void };

/**
 * "Novo exercício", na barra da biblioteca: a janela larga com o formulário de
 * exercício e a prévia no celular. Criado, a tela dele abre.
 */
export function NovoExercicio({ clinicaId, aoCriar }: Props) {
  const [aberto, setAberto] = useState(false);
  const navigate = useNavigate();
  return (
    <>
      {/* "Novo" na faixa, onde o nome da aba já diz de quê; o nome inteiro vai ao leitor de tela. */}
      <Pilula icone="add" onClick={() => setAberto(true)} aria-label="Novo exercício" title="Novo exercício">
        Novo
      </Pilula>
      <Dialogo aberto={aberto} titulo="Novo exercício" largura="largo" comLado aoFechar={() => setAberto(false)}>
        <FormularioDeExercicio
          modo="criar"
          clinicaId={clinicaId}
          aoCancelar={() => setAberto(false)}
          aoSalvar={(e) => {
            aoCriar();
            void navigate(`/clinicas/${clinicaId}/exercicios/${e.id}`);
          }}
        />
      </Dialogo>
    </>
  );
}
