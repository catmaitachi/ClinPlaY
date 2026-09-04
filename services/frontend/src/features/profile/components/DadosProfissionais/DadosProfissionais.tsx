import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { SelectField } from '../../../../components/ui/SelectField/SelectField';
import { TextField } from '../../../../components/ui/TextField/TextField';
import {
  BadgeIcon,
  CouncilIcon,
  PencilIcon,
  SpecialtyIcon,
} from '../../../../components/ui/icons';
import { PHYSIO_SPECIALTIES } from '../../../auth/constants/specialties';
import type { DadosProfissionais as DadosProfissionaisTipo } from '../../../auth/types';
import { rotuloConselho } from '../../../auth/utils/conselho';
import { REGISTRO_MAX_LENGTH } from '../../../auth/utils/masks';
import type { EdicaoProfissional } from '../../hooks/useEditarProfissional';
import { CampoLeitura } from '../CampoLeitura/CampoLeitura';
import { SecaoPerfil } from '../SecaoPerfil/SecaoPerfil';
import styles from './DadosProfissionais.module.css';

type DadosProfissionaisProps = {
  dados: DadosProfissionaisTipo;
  edicao: EdicaoProfissional;
};

/** Id do `datalist` de especialidades. Constante de módulo, não `useId`: o
    componente é único na página e o valor precisa apenas ser estável. */
const LISTA_ESPECIALIDADES = 'perfil-especialidades';

/**
 * Registro profissional do fisioterapeuta, em leitura ou em edição.
 *
 * ---- Ele já foi só leitura, e a justificativa venceu ----
 *
 * A versão anterior travava a seção inteira e mandava falar com o suporte. Os
 * dois motivos escritos ali eram bons e hoje estão resolvidos noutro lugar:
 *
 * - "editar esvaziaria a verificação do .GOV": agora registro e conselho travam
 *   assim que o CPF chega, e quem trava é o SERVIDOR. A especialidade continua
 *   livre nos dois casos, porque é declaração de atuação e ninguém a verifica.
 * - "o registro é único e a colisão falharia com um erro que não diz nada": o
 *   backend devolve `REGISTRO_EM_USO`, e a seção traduz esse código numa frase
 *   que diz o que fazer.
 *
 * O que sobrava era um erro de digitação no cadastro condenando a pessoa a abrir
 * um chamado. **Mandar falar com o suporte é aceitável quando o sistema não pode
 * permitir a mudança, não quando ele apenas não a implementou.**
 *
 * A ação de editar mora no ÍNDICE da seção, e não no cabeçalho da página: o botão
 * de lá abre nome, foto e dados pessoais, que são identidade. Credencial é outro
 * assunto, e proximidade é o que diz a que uma ação se aplica.
 */
export function DadosProfissionais({ dados, edicao }: DadosProfissionaisProps) {
  const { editando, valores, erro, salvo, enviando, conselhos, carregandoConselhos } = edicao;

  return (
    <SecaoPerfil
      titulo="Registro profissional"
      icone={<BadgeIcon size={18} />}
      acao={
        !editando && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            inline
            onClick={edicao.abrir}
            className={styles.acao}
          >
            <PencilIcon size={16} aria-hidden="true" />
            Editar
          </Button>
        )
      }
    >
      {salvo && !editando && (
        <Callout tom="sucesso" className={styles.recado}>
          Dados profissionais salvos.
        </Callout>
      )}

      {/* O mesmo recado que o dashboard dá, e pela mesma razão: a validação é
          automática, demora, e não bloqueia o uso. Sem isto, "não verificado"
          parece uma pendência que a pessoa precisa resolver. */}
      {!dados.verificado && (
        <Callout tom="aviso" className={styles.recado}>
          Seu registro ainda não foi verificado junto ao conselho. A validação acontece
          automaticamente e não bloqueia o uso da plataforma.
        </Callout>
      )}

      {!editando ? (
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
            largo
          />
        </dl>
      ) : (
        <form className={styles.formulario} onSubmit={(e) => void edicao.handleSubmit(e)}>
          {/* Verificado, conselho e registro viram leitura, e o aviso explica por
              quê ANTES de a pessoa procurar o campo que sumiu. Campo escondido
              sem explicação é o que gera o chamado que a edição veio evitar. */}
          {dados.verificado && (
            <Callout tom="info" className={styles.recado}>
              Conselho e número de registro já foram verificados e não podem mais ser
              alterados por aqui. A especialidade continua editável.
            </Callout>
          )}

          <div className={styles.grade}>
            {dados.verificado ? (
              <>
                <CampoLeitura
                  rotulo="Conselho"
                  icone={<CouncilIcon size={18} />}
                  valor={rotuloConselho(dados.conselho)}
                />
                <CampoLeitura
                  rotulo="Registro"
                  icone={<BadgeIcon size={18} />}
                  valor={dados.registro}
                />
              </>
            ) : (
              <>
                <SelectField
                  label="Conselho"
                  name="conselhoId"
                  icon={<CouncilIcon />}
                  placeholder={carregandoConselhos ? 'Carregando conselhos…' : 'Selecione o conselho'}
                  required
                  disabled={carregandoConselhos || conselhos.length === 0}
                  value={valores.conselhoId}
                  onChange={(e) => edicao.setConselhoId(e.target.value)}
                  options={conselhos.map((c) => ({ value: c.id, label: rotuloConselho(c) }))}
                />

                <TextField
                  label="Número de registro"
                  name="registro"
                  icon={<BadgeIcon />}
                  placeholder="Ex.: 123456-F"
                  required
                  maxLength={REGISTRO_MAX_LENGTH}
                  value={valores.registro}
                  onChange={(e) => edicao.setRegistro(e.target.value)}
                />
              </>
            )}

            {/* Os mesmos `datalist` e a mesma lista do cadastro: especialidade é
                enum aberto, e duas cópias da lista divergem na primeira adição. */}
            <div className={styles.largo}>
              <TextField
                label="Especialidade"
                name="especialidade"
                hint="· selecione ou digite"
                icon={<SpecialtyIcon />}
                list={LISTA_ESPECIALIDADES}
                required
                value={valores.especialidade}
                onChange={(e) => edicao.setEspecialidade(e.target.value)}
              />
              <datalist id={LISTA_ESPECIALIDADES}>
                {PHYSIO_SPECIALTIES.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>
          </div>

          {erro && (
            <Callout tom="erro" role="alert" className={styles.recado}>
              {erro}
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
    </SecaoPerfil>
  );
}
