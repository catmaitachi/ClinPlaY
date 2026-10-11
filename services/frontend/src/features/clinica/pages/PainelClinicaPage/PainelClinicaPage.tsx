import { useState } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { Callout } from '../../../../components/ui/Callout/Callout';
import { atualizarClinica } from '../../api';
import { FormularioClinica } from '../../components/FormularioClinica/FormularioClinica';
import { SecaoConvites } from '../../components/SecaoConvites/SecaoConvites';
import { SecaoHistoricoClinica } from '../../components/SecaoHistoricoClinica/SecaoHistoricoClinica';
import { SecaoSolicitacoes } from '../../components/SecaoSolicitacoes/SecaoSolicitacoes';
import { ZonaDeRiscoClinica } from '../../components/ZonaDeRiscoClinica/ZonaDeRiscoClinica';
import { useClinicaAcao, useClinicaAtual } from '../../hooks/useClinica';
import type { ClinicaRequest, TipoVinculo } from '../../types';
import styles from '../../clinica.module.css';

/**
 * Painel da clínica. Cada seção aparece só para quem pode usá-la, e a ausência é a
 * mensagem: quem não aprova pedidos não precisa ver uma fila vazia que não é dele.
 * Paciente vê os dados da clínica e a saída, nada mais.
 */
export function PainelClinicaPage() {
  const { minha, pode, recarregar } = useClinicaAtual();
  const acao = useClinicaAcao();
  const [editando, setEditando] = useState(false);
  const { clinica } = minha;
  const equipe = minha.vinculo === 'PROFISSIONAL';
  const tiposConvite = [pode('adminPacientes') && 'PACIENTE', pode('adminProfissionais') && 'PROFISSIONAL']
    .filter(Boolean) as TipoVinculo[];

  async function salvar(dados: ClinicaRequest) {
    if ((await acao.executar(() => atualizarClinica(clinica.id, dados), 'Dados da clínica atualizados.')).ok) {
      setEditando(false);
      recarregar();
    }
  }

  return (
    <div className={styles.pilha}>
      {equipe && (pode('adminPacientes') || pode('adminProfissionais') || pode('adminExercicios'))
        && <SecaoSolicitacoes clinicaId={clinica.id} aoMudar={recarregar} />}

      {tiposConvite.length > 0 && <SecaoConvites clinicaId={clinica.id} clinicaNome={clinica.nome} tipos={tiposConvite} />}

      <section className={styles.secao} aria-labelledby="titulo-dados">
        <div className={styles.secaoCabecalho}>
          <h2 className={styles.secaoTitulo} id="titulo-dados">Dados da clínica</h2>
          {pode('adminClinica') && !editando && <Button inline size="sm" variant="secondary" onClick={() => { setEditando(true); acao.limpar(); }}>Editar</Button>}
        </div>
        {acao.erro && <Callout tom="erro" role="alert">{acao.erro}</Callout>}
        {acao.sucesso && <Callout tom="sucesso" role="status">{acao.sucesso}</Callout>}
        {editando ? <>
          <FormularioClinica clinica={clinica} enviando={acao.enviando} onSalvar={(d) => void salvar(d)} />
          <div className={styles.acoes}><Button inline variant="ghost" disabled={acao.enviando} onClick={() => setEditando(false)}>Cancelar edição</Button></div>
        </> : (
          <dl className={styles.resumo}>
            <div><dt>Tag</dt><dd>@{clinica.tag}</dd></div>
            <div><dt>Cidade</dt><dd>{clinica.cidade}/{clinica.uf}</dd></div>
            <div><dt>Especialidade</dt><dd>{clinica.especialidade}</dd></div>
            {equipe && <div><dt>CNPJ</dt><dd>{clinica.cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5')}</dd></div>}
          </dl>
        )}
      </section>

      {pode('adminClinica') && <SecaoHistoricoClinica clinicaId={clinica.id} />}

      <ZonaDeRiscoClinica minha={minha} />
    </div>
  );
}
