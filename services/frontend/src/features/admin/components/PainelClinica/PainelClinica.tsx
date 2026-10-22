import { useState } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { AcoesDoDialogo, Dialogo } from '../../../../components/ui/Dialogo/Dialogo';
import { Pilula } from '../../../../components/ui/Pilula/Pilula';
import { Valor } from '../../../../components/ui/Valor/Valor';
import { api } from '../../../../lib/api';
import { Bento, Celula, Chip, Ficha, Numeros } from '../../../clinicas/components/MoldeDoDetalhe/MoldeDoDetalhe';
import { dataAbreviada } from '../../../clinicas/tempo';
import { ROTULO_ASSINATURA } from '../../constants';
import { useAdminAcao } from '../../hooks/useAdminAcao';
import type { ClinicaAdmin } from '../../types';
import styles from './PainelClinica.module.css';

type Props = {
  clinica: ClinicaAdmin | null;
  /** Desativar e reativar já estão ligados no servidor? Sem eles, a janela só mostra. */
  gestaoDisponivel: boolean;
  aoFechar: () => void;
  /** Depois de desativar ou reativar: a lista relê, e a janela mostra a clínica nova. */
  aoMudar: () => void;
};

const formatarCnpj = (cnpj: string) => (/^\d{14}$/.test(cnpj) ? cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5') : cnpj);

/**
 * A janela de uma clínica na administração: as etiquetas (a @tag, a situação e se aparece
 * na busca), as contagens, o cadastro e a assinatura, em bento; embaixo, a ação.
 *
 * Desativar pede confirmação no lugar e diz a consequência (ADM-Q3): a equipe e os
 * pacientes perdem o acesso, os acompanhamentos ficam suspensos e a clínica sai da busca,
 * mas a assinatura não é cancelada. A pílula em perigo abre a pergunta; a tecla vermelha
 * confirma. Reativar devolve tudo, então é direto.
 */
export function PainelClinica({ clinica, gestaoDisponivel, aoFechar, aoMudar }: Props) {
  const [confirmando, setConfirmando] = useState(false);
  const acao = useAdminAcao();

  function fechar() {
    setConfirmando(false);
    acao.limpar();
    aoFechar();
  }

  async function mudar(para: 'desativar' | 'reativar') {
    if (!clinica) return;
    const ok = await acao.executar(
      () => api(`/api/admin/clinicas/${clinica.id}/${para}`, { method: 'POST' }),
      para === 'desativar' ? `${clinica.nome} foi desativada.` : `${clinica.nome} foi reativada.`,
    );
    if (ok) {
      setConfirmando(false);
      aoMudar();
    }
  }

  return (
    <Dialogo aberto={clinica !== null} titulo={clinica?.nome ?? 'Clínica'} largura="largo" aoFechar={fechar}>
      {clinica && (
        <div className={styles.painel}>
          <div className={styles.chips}>
            <Chip>@{clinica.tag}</Chip>
            <Chip tom={clinica.desativadaEm ? undefined : 'ok'}>{clinica.desativadaEm ? 'Desativada' : 'Ativa'}</Chip>
            <Chip tom={clinica.publica ? 'ok' : undefined}>{clinica.publica ? 'Aparece na busca' : 'Fora da busca'}</Chip>
          </div>

          {acao.erro && (
            <Callout tom="erro" role="alert">
              {acao.erro}
            </Callout>
          )}
          {acao.sucesso && <Callout tom="sucesso">{acao.sucesso}</Callout>}

          <Bento className={styles.areas}>
            <Celula area="numeros" id="clinica-admin-numeros" icone="monitoring" titulo="Hoje">
              <Numeros
                itens={[
                  { rotulo: 'Profissionais', valor: clinica.contagens.profissionais, icone: 'badge', detalhe: 'na equipe' },
                  { rotulo: 'Pacientes', valor: clinica.contagens.pacientes, icone: 'groups', detalhe: 'vinculados' },
                  { rotulo: 'Acompanhamentos', valor: clinica.contagens.acompanhamentosAtivos, icone: 'clinical_notes', detalhe: clinica.desativadaEm ? 'suspensos' : 'ativos' },
                  { rotulo: 'Exercícios', valor: clinica.contagens.exercicios, icone: 'physical_therapy', detalhe: 'na biblioteca' },
                ]}
              />
            </Celula>

            <Celula area="dados">
              <Ficha
                titulo="Cadastro"
                icone="domain"
                itens={[
                  { rotulo: 'Especialidade', valor: clinica.especialidade },
                  { rotulo: 'Cidade', valor: `${clinica.cidade}, ${clinica.uf}` },
                  { rotulo: 'CNPJ', valor: clinica.cnpj ? formatarCnpj(clinica.cnpj) : 'Sem CNPJ' },
                  { rotulo: 'Responsável', valor: clinica.responsavel ? <span className={styles.pessoa}>{clinica.responsavel.nome}<span>{clinica.responsavel.email}</span></span> : 'Sem responsável ativo' },
                  { rotulo: 'Na plataforma desde', valor: clinica.criadaEm ? dataAbreviada(clinica.criadaEm) : 'Sem data' },
                ]}
              />
            </Celula>

            <Celula area="assinatura">
              <Ficha
                titulo="Assinatura"
                icone="payments"
                itens={
                  clinica.assinatura
                    ? [
                        { rotulo: 'Plano', valor: clinica.assinatura.plano },
                        { rotulo: 'Preço mensal', valor: <Valor valor={clinica.assinatura.precoMensal} /> },
                        { rotulo: 'Situação', valor: ROTULO_ASSINATURA[clinica.assinatura.situacao] },
                      ]
                    : [{ rotulo: 'Plano', valor: 'Sem assinatura' }]
                }
              />
            </Celula>
          </Bento>

          {clinica.desativadaEm && (
            <Callout tom="aviso">
              Desativada em {dataAbreviada(clinica.desativadaEm)}. A equipe e os pacientes não acessam nada dela, e ela está fora da busca. A assinatura segue como estava.
            </Callout>
          )}

          {confirmando && !clinica.desativadaEm ? (
            <div className={styles.confirmacao} role="group" aria-label={`Confirmar a desativação de ${clinica.nome}`}>
              <p>
                Desativar <strong>{clinica.nome}</strong>? A equipe e os pacientes perdem o acesso na hora, os acompanhamentos ficam suspensos e a clínica
                sai da busca. A assinatura não é cancelada.
              </p>
              <AcoesDoDialogo>
                <Button type="button" variant="link" inline disabled={acao.enviando} onClick={() => setConfirmando(false)}>
                  Cancelar
                </Button>
                <Button type="button" variant="perigo" size="sm" inline disabled={acao.enviando} onClick={() => void mudar('desativar')}>
                  {acao.enviando ? 'Desativando…' : 'Desativar clínica'}
                </Button>
              </AcoesDoDialogo>
            </div>
          ) : (
            <AcoesDoDialogo>
              {!gestaoDisponivel && <p className={styles.nota}>Desativar e reativar ainda não estão ligados no servidor.</p>}
              <Button type="button" variant="link" inline onClick={fechar}>
                Fechar
              </Button>
              {gestaoDisponivel &&
                (clinica.desativadaEm ? (
                  <Button type="button" variant="primary" size="sm" inline disabled={acao.enviando} onClick={() => void mudar('reativar')}>
                    {acao.enviando ? 'Reativando…' : 'Reativar clínica'}
                  </Button>
                ) : (
                  <Pilula icone="block" tom="perigo" onClick={() => setConfirmando(true)}>
                    Desativar
                  </Pilula>
                ))}
            </AcoesDoDialogo>
          )}
        </div>
      )}
    </Dialogo>
  );
}
