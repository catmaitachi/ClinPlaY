import { defineConfig } from 'vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'

// https://vite.dev/config/
export default defineConfig({
  // As variáveis moram em `docker/.env`, e não numa cópia aqui dentro: é o MESMO arquivo
  // que o `docker-compose` passa para o container e que o backend lê pelo
  // `spring.config.import`. Uma segunda cópia da URL e da chave divergiria na primeira
  // troca de projeto no Supabase, e o sintoma seria o front falando com um projeto e o
  // Spring validando o token de outro — 401 em tudo, sem nada dizendo por quê.
  //
  // Só o que começa com `VITE_` chega ao navegador; a senha do Postgres, que mora no
  // mesmo arquivo, continua fora do pacote.
  envDir: '../../docker',
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] })
  ],
  server: {
    // Porta fixa: se o Vite migrasse para 5174, o CORS do backend e as redirect URLs
    // do Supabase (ambos presos a 5173) passariam a recusar o app sem aviso claro.
    port: 5173,
    strictPort: true,
  },
})
