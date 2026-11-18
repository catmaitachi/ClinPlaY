import type { Perfil, Preferencias } from '../../../auth/types';
import { useAuth } from '../../../auth/useAuth';
import { SecaoDeLembretes } from '../../../notificacoes/components/SecaoDeLembretes/SecaoDeLembretes';
import { DadosPessoais } from '../../components/DadosPessoais/DadosPessoais';
import { DadosProfissionais } from '../../components/DadosProfissionais/DadosProfissionais';
import { Dispositivos } from '../../components/Dispositivos/Dispositivos';
import { PerfilCabecalho } from '../../components/PerfilCabecalho/PerfilCabecalho';
import { PreferenciasSecao } from '../../components/PreferenciasSecao/PreferenciasSecao';
import { ZonaDeRisco } from '../../components/ZonaDeRisco/ZonaDeRisco';
import { useDesabilitarConta } from '../../hooks/useDesabilitarConta';
import { useDispositivos } from '../../hooks/useDispositivos';
import { useEditarPerfil } from '../../hooks/useEditarPerfil';
import { useEditarProfissional } from '../../hooks/useEditarProfissional';
import { usePreferencias } from '../../hooks/usePreferencias';
import { useTrocarSenha } from '../../hooks/useTrocarSenha';
import styles from './PerfilPage.module.css';

/**
 * Perfil do próprio usuário: leitura de tudo que o cadastro coletou e edição na
 * mesma página.
 *
 * Ver o perfil de OUTRAS pessoas não passa por aqui, por decisão de produto: a
 * tela lê o perfil da sessão, sem id na rota. Quando houver perfil público de
 * terceiro, ele nasce como outra rota, com outro endpoint e outro recorte de
 * dados — telefone e nascimento não podem sair para quem não é o dono.
 *
 * A página está dentro do `ProtectedRoute`, que já garantiu sessão, e-mail
 * confirmado, perfil provisionado e conta liberada.
 */
export function PerfilPage() {
  const { usuario, recarregarPerfil, aplicarPreferencias } = useAuth();

  /* A guarda fica AQUI e o conteúdo num componente próprio, porque
     `useEditarPerfil` precisa do perfil para calcular os campos sujos. Com tudo
     numa função só, a chamada do hook ficaria depois de um early return (regra
     dos hooks quebrada) ou receberia um perfil de mentira só para satisfazer o
     tipo. Dividir em dois resolve as duas coisas sem inventar dado nenhum. */
  if (!usuario) return null;

  return (
    <PerfilPageConteudo
      usuario={usuario}
      recarregarPerfil={recarregarPerfil}
      aplicarPreferencias={aplicarPreferencias}
    />
  );
}

/** O perfil já em mãos: daqui para baixo `usuario` nunca é nulo. */
function PerfilPageConteudo({
  usuario,
  recarregarPerfil,
  aplicarPreferencias,
}: {
  usuario: Perfil;
  recarregarPerfil: () => Promise<void>;
  aplicarPreferencias: (preferencias: Preferencias) => void;
}) {
  const edicao = useEditarPerfil(usuario, recarregarPerfil);
  /* Chamado sem condição, inclusive para paciente e administrador: pô-lo atrás do
     `usuario.dadosProfissionais` quebraria a regra dos hooks. Sem dados profissionais
     ele nunca abre, e é `editando` que segura a lista de conselhos parada. */
  const edicaoProfissional = useEditarProfissional(usuario, recarregarPerfil);
  const troca = useTrocarSenha();
  /* Não recebe `recarregarPerfil`: desabilitar encerra a sessão, e recarregar um
     perfil que a sessão acabou de perder pediria uma requisição que só pode
     falhar. Ver o comentário do hook. */
  const desabilitacao = useDesabilitarConta();
  /* Recebe o aplicador do contexto em vez de `recarregarPerfil`: a preferência
     precisa valer no mesmo quadro do clique, e um GET inteiro entre o clique e o
     efeito leria como o controle não ter funcionado. */
  const preferencias = usePreferencias(usuario.preferencias, aplicarPreferencias);
  const dispositivos = useDispositivos();

  return (
    <div className={styles.pagina}>
      {/* Pula a capa e o avatar, que são identidade e não conteúdo acionável. */}
      <a href="#dados-do-perfil" className="skip-link">
        Pular para os dados
      </a>

      <PerfilCabecalho usuario={usuario} edicao={edicao} />

      <div id="dados-do-perfil" className={styles.corpo}>
        <DadosPessoais usuario={usuario} edicao={edicao} />

        {/* Presente somente para fisioterapeuta, e é a API que decide pela
            ausência do campo, não a tela pelo papel. */}
        {usuario.dadosProfissionais && (
          <DadosProfissionais dados={usuario.dadosProfissionais} edicao={edicaoProfissional} />
        )}

        {/* Depois dos dados e antes da zona de risco: preferência é ajuste de uso
            corrente, e quem vem mexer nela não deve passar pelas ações que
            encerram a conta para chegar lá. */}
        <PreferenciasSecao preferencias={preferencias} />
        {/* Os lembretes de exercício são do paciente (RF06; NOT-Q4: o profissional
            não recebe push, e a API responde 403 a ele). */}
        {usuario.papel === 'PACIENTE' && <SecaoDeLembretes />}

        {/* Conferência de uso, como as preferências, mas a ação dela tira acesso:
            por isso fica logo antes da zona de risco. */}
        <Dispositivos estado={dispositivos} />

        {/* Por último, e é o lugar certo: aqui moram as ações que a pessoa não
            deve encontrar por acidente enquanto confere o telefone. */}
        <ZonaDeRisco troca={troca} desabilitacao={desabilitacao} />
      </div>
    </div>
  );
}
