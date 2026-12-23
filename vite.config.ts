import fs from 'node:fs';
import path from 'path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const ORT_FILES = [
  'ort-wasm-simd-threaded.asyncify.wasm',
  'ort-wasm-simd-threaded.asyncify.mjs',
];

function ortFile(name: string): string {
  return path.resolve(__dirname, 'node_modules/onnxruntime-web/dist', name);
}

/** Serve the ONNX runtime from this origin so search-by-meaning does not need a CDN. */
function copyOrtRuntime(): Plugin {
  return {
    name: 'copy-ort-runtime',
    configureServer(server) {
      server.middlewares.use('/ort', (req, res, next) => {
        const name = (req.url ?? '').replace(/^\//, '').split('?')[0];
        if (!ORT_FILES.includes(name)) {
          next();
          return;
        }
        const file = ortFile(name);
        res.setHeader('Content-Type', name.endsWith('.wasm') ? 'application/wasm' : 'text/javascript');
        fs.createReadStream(file).pipe(res);
      });
    },
    closeBundle() {
      const dest = path.resolve(__dirname, 'dist/ort');
      fs.mkdirSync(dest, { recursive: true });
      for (const name of ORT_FILES) fs.copyFileSync(ortFile(name), path.join(dest, name));
    },
  };
}

export default defineConfig({
  plugins: [react(), copyOrtRuntime()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  optimizeDeps: {
    exclude: ['@huggingface/transformers'],
  },
  worker: {
    format: 'es',
  },
});
