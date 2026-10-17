import babel from '@rolldown/plugin-babel';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
  /* PORT deixa quem sobe o servidor escolher a porta quando a 5173 está ocupada. */
  server: { port: Number(process.env.PORT) || 5173 },
});
