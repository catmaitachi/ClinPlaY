/**
 * Perfil do próprio usuário.
 *
 * Este barril descreve a pasta; ninguém importa dele. Alcançado tanto pelas
 * rotas preguiçosas quanto por qualquer import estático, o módulo do barril cai
 * no pacote de entrada e arrasta consigo tudo o que reexporta — importe o
 * arquivo (`pages/PerfilPage/PerfilPage`), não isto.
 */
export { PerfilPage } from './pages/PerfilPage/PerfilPage';
export { ROTULO_PAPEL, ROTULO_STATUS } from './constants';
