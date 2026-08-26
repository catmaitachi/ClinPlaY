/**
 * Dígitos do código de confirmação enviado pelo Supabase.
 * Precisa acompanhar o *OTP length* configurado em Authentication → Emails.
 */
export const CODIGO_TAMANHO = 8;

/** Espera antes de liberar um novo reenvio, alinhada ao rate limit do Supabase. */
export const SEGUNDOS_PARA_REENVIAR = 60;
