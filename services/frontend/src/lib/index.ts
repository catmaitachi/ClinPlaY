export { supabase } from './supabase';
export { api, apiArquivo, ApiError } from './api';
export { salvarArquivo } from './arquivo';
export {
  enviarAvatar,
  avatarEmAltaResolucao,
  removerAvatarPorUrl,
  validarAvatar,
  formatarMegabytes,
  BUCKET_AVATARES,
  AVATAR_MAX_BYTES,
  AVATAR_TIPOS_ACEITOS,
} from './storage';
