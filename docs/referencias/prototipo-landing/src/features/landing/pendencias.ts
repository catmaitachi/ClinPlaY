/* Lembrete interno da landing (spec/frontend/landing.md, LAN-07 e LAN-P8).
   Tudo o que a página mostra de provisório está aqui, com o que é e pelo que
   deve ser trocado. O visitante não vê esta lista; em desenvolvimento ela sai
   no console do navegador. Ao trocar um item pelo definitivo, apague a linha. */

interface Pendencia {
  oQueE: string;
  trocarPor: string;
}

export const PENDENCIAS: Record<string, Pendencia> = {
  'criar-conta': {
    oQueE: 'Os botões Criar conta apontam para DESTINO_CRIAR_CONTA, que hoje não leva a lugar nenhum.',
    trocarPor: 'A rota de cadastro do módulo identidade, já com o papel de profissional escolhido.',
  },
  'previa-bolha': {
    oQueE: 'A prévia da abertura tem roteiro e desenho próprios da landing (abertura/roteiro.ts, Esfera).',
    trocarPor: 'O minijogo Bolha do módulo minijogos, em modo de prévia, quando ele existir.',
  },
  'vidro-fora-do-chromium': {
    oQueE: 'A distorção na borda do vidro só liga no Chromium (motor/preferencias.ts, DISTORCE_NA_BORDA).',
    trocarPor: 'Conferir o filtro no Safari e no Firefox e ligar onde ele funcionar.',
  },
  'trechos-2-a-8': {
    oQueE: 'Só o trecho 1 (Abertura) está construído. A navegação ainda não tem links de seção nem Entrar.',
    trocarPor: 'Os trechos 2 a 8 da sequência de spec/frontend/landing.md.',
  },
};

/** Para onde vai o Criar conta. Ver a pendência "criar-conta". */
export const DESTINO_CRIAR_CONTA = '#criar-conta';
