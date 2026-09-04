import type { Perfil } from '../../../auth/types';
import { useAuth } from '../../../auth/useAuth';
import { DadosPessoais } from '../../components/DadosPessoais/DadosPessoais';
import { DadosProfissionais } from '../../components/DadosProfissionais/DadosProfissionais';
import { PerfilCabecalho } from '../../components/PerfilCabecalho/PerfilCabecalho';
import { ZonaDeRisco } from '../../components/ZonaDeRisco/ZonaDeRisco';
import { useEditarPerfil } from '../../hooks/useEditarPerfil';
import { useEditarProfissional } from '../../hooks/useEditarProfissional';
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
  const { usuario, recarregarPerfil } = useAuth();

  /* A guarda fica AQUI e o conteúdo num componente próprio, porque
     `useEditarPerfil` precisa do perfil para calcular os campos sujos. Com tudo
     numa função só, a chamada do hook ficaria depois de um early return (regra
     dos hooks quebrada) ou receberia um perfil de mentira só para satisfazer o
     tipo. Dividir em dois resolve as duas coisas sem inventar dado nenhum. */
  if (!usuario) return null;

  return <PerfilPageConteudo usuario={usuario} recarregarPerfil={recarregarPerfil} />;
}

/** O perfil já em mãos: daqui para baixo `usuario` nunca é nulo. */
function PerfilPageConteudo({
  usuario,
  recarregarPerfil,
}: {
  usuario: Perfil;
  recarregarPerfil: () => Promise<void>;
}) {
  const edicao = useEditarPerfil(usuario, recarregarPerfil);
  /* Chamado sempre, inclusive para paciente: regra dos hooks. Ele não busca nada
     enquanto a edição não abre, então para quem não é fisioterapeuta ele custa
     três `useState` ociosos. */
  const edicaoProfissional = useEditarProfissional(usuario, recarregarPerfil);
  const troca = useTrocarSenha();

  return (
    <main className={styles.pagina}>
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

        {/* Por último, e é o lugar certo: aqui moram as ações que a pessoa não
            deve encontrar por acidente enquanto confere o telefone. */}
        <ZonaDeRisco troca={troca} />
      </div>
    </main>
  );
}
