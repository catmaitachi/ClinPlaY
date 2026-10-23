import { FaixaVerde } from '../../../../components/layout/FaixaVerde/FaixaVerde';
import { Button } from '../../../../components/ui/Button/Button';
import { Tag } from '../../../../components/ui/Tag/Tag';
import { CheckCircleIcon, PencilIcon } from '../../../../components/ui/icons';
import type { Perfil } from '../../../auth/types';
import { NOME_MAX_LENGTH } from '../../../auth/utils/masks';
import { ROTULO_PAPEL, ROTULO_STATUS } from '../../constants';
import type { EdicaoPerfil } from '../../hooks/useEditarPerfil';
import { AvatarPerfil } from './AvatarPerfil';
import styles from './PerfilCabecalho.module.css';

type PerfilCabecalhoProps = {
  usuario: Perfil;
  edicao: EdicaoPerfil;
};

/**
 * O topo do perfil (22/10/2026): a faixa verde do resto do site, com o retrato, o
 * nome, o tipo de conta e o "Editar perfil". A capa com a malha de pontos, a marca
 * d'água do papel e o botão de voltar flutuante saíram: o perfil entrou na casca do
 * app, e o cabeçalho dela (e, no paciente, a barra) já leva para fora.
 *
 * ---- O nome mora AQUI, e só aqui ----
 *
 * Ele já era o título da página; repeti-lo como campo "Nome" na seção de dados
 * dizia a mesma coisa duas vezes na mesma tela, e a segunda sempre parece o dado
 * de verdade. Editar acontece no lugar onde ele aparece: em modo de edição o título
 * vira um campo, no mesmo tamanho e na mesma posição.
 */
export function PerfilCabecalho({ usuario, edicao }: PerfilCabecalhoProps) {
  const rotuloStatus = ROTULO_STATUS[usuario.status];
  const profissional = usuario.dadosProfissionais;
  const { editando } = edicao;

  return (
    <FaixaVerde>
      <div className={`${styles.identidade} ${editando ? styles.identidadeEditando : ''}`}>
        <AvatarPerfil url={usuario.avatar} editavel={editando} onChange={edicao.setAvatarNovo} />

        <div className={styles.textos}>
          {editando ? (
            <input
              className={styles.nomeCampo}
              value={edicao.valores.nome}
              onChange={(e) => edicao.setNome(e.target.value)}
              maxLength={NOME_MAX_LENGTH}
              autoComplete="name"
              aria-label="Nome completo"
              required
            />
          ) : (
            <h1 className={styles.nome}>{usuario.nome}</h1>
          )}

          <p className={styles.papel}>{ROTULO_PAPEL[usuario.papel]}</p>

          {/* Só o que é EXCEÇÃO vira etiqueta: etiquetar o caso normal ensina a
              ignorar as etiquetas, justo as que precisam ser lidas. */}
          {(rotuloStatus || profissional?.verificado) && (
            <div className={styles.etiquetas}>
              {rotuloStatus && <Tag tone="gold">{rotuloStatus}</Tag>}
              {profissional?.verificado && (
                <Tag tone="onDark">
                  <CheckCircleIcon size={14} aria-hidden="true" />
                  Registro verificado
                </Tag>
              )}
            </div>
          )}
        </div>

        {/* Sobre o verde, o botão de apoio é o véu branco (`onColor`), a peça do
            sistema para fundo de cor. */}
        {!editando && (
          <Button type="button" variant="onColor" size="sm" inline onClick={edicao.abrir}>
            <PencilIcon size={16} aria-hidden="true" />
            Editar perfil
          </Button>
        )}
      </div>
    </FaixaVerde>
  );
}
