import { defineConfig } from 'vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'

// https://vite.dev/config/
export default defineConfig({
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
