// Worker de Maia: carga el modelo la primera vez y responde cada pedido con los logits y el valor.
import * as ort from 'onnxruntime-web/wasm';
import { correr } from './maia-onnx';

// Un hilo: ni Tauri ni Capacitor mandan las cabeceras COOP/COEP que pide el multihilo de WebAssembly.
ort.env.wasm.numThreads = 1;
let sesion: Promise<ort.InferenceSession> | null = null;

self.onmessage = async (e: MessageEvent) => {
	const { id, url, ...pedido } = e.data;
	try {
		sesion ??= fetch(url)
			.then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`No se pudo leer ${url}: ${r.status}`))))
			.then((b) => ort.InferenceSession.create(new Uint8Array(b)));
		const r = await correr(await sesion, ort.Tensor, pedido);
		self.postMessage({ id, ...r });
	} catch (err) {
		sesion = null; // reintenta la carga en el próximo pedido
		self.postMessage({ id, error: String(err) });
	}
};
