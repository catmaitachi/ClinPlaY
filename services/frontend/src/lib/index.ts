export { supabase } from './supabase';
export { api, ApiError } from './api';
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
