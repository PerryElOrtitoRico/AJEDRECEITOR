import { defineConfig } from 'vite';

export default defineConfig({
	base: './',
	build: { target: 'es2022' },
	worker: { format: 'es' }, // el Worker de Maia es un módulo que importa onnxruntime-web
	optimizeDeps: { exclude: ['onnxruntime-web'] }, // el prebundle rompe la ruta del .wasm (import.meta.url)
});
