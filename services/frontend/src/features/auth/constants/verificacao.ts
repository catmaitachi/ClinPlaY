/**
 * Dígitos do código de confirmação enviado pelo Supabase.
 * Precisa acompanhar o *OTP length* configurado em Authentication → Emails.
 */
export const CODIGO_TAMANHO = 8;

/**
 * `pattern` do campo de código, derivado do tamanho acima.
 *
 * Mora aqui, e não no JSX, porque lá era um template com tag (`String.raw`) e o
 * React Compiler ainda não sabe compilar interpolação em template com tag: uma
 * linha só desligava a otimização da página inteira. Como constante de módulo
 * ela é calculada uma vez e some do caminho do compilador. `String.raw` continua
 * sendo o jeito certo de escrever a barra invertida sem duplicá-la.
 */
export const CODIGO_PATTERN = String.raw`\d{${CODIGO_TAMANHO}}`;

/** Espera antes de liberar um novo reenvio, alinhada ao rate limit do Supabase. */
export const SEGUNDOS_PARA_REENVIAR = 60;
