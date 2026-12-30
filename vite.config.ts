import preact from '@preact/preset-vite';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `--mode demo`는 서버 없이 혼자 해볼 수 있는 HTML 파일 하나를 만든다
export default defineConfig(({ mode }) => ({
  plugins: mode === 'demo' ? [preact(), viteSingleFile()] : [preact()],
  build: { outDir: mode === 'demo' ? 'dist-demo' : 'dist', chunkSizeWarningLimit: 1500 },
  server: { host: true, proxy: { '/ws': { target: 'ws://localhost:3000', ws: true } } },
}));
