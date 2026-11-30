// Maia-2 en un Worker: codifica la posición, pide los logits y devuelve las jugadas legales con su probabilidad.
// Un pedido por vez (cola), con tiempo máximo; si vence, reinicia el Worker.
import { codificar, decodificar, eloCategoria, probGanarQuienMueve, type JugadaMaia } from '../core/maia';
import { jugadasLegales } from './reglas';
import type { RespuestaMaia } from './maia-onnx';

export interface TrabajadorMaia {
	postMessage(mensaje: unknown): void;
	onmessage: ((e: { data: unknown }) => void) | null;
	terminate(): void;
}

export interface Prediccion {
	jugadas: JugadaMaia[]; // de la más probable a la menos
	probGanar: number; // puntaje esperado de quien mueve, 0..1
}

type Respuesta = { id: number; error?: string } & Partial<RespuestaMaia>;

export class Maia {
	private w: TrabajadorMaia | null = null;
	cargado = false; // la pantalla avisa "Cargando a Maia…" mientras sea false
	private n = 0;
	private espera: ((r: Respuesta | null) => void) | null = null;
	private cola: Promise<unknown> = Promise.resolve();

	// La primera vez carga el modelo (~40 MB): por eso tiene su propio tiempo máximo.
	constructor(private crear: () => TrabajadorMaia, private url: string, private tiempoMaxMs = 15_000, private tiempoCargaMs = 120_000) {}

	// null si no hay jugadas, la red falló o no respondió a tiempo.
	predecir(fen: string, eloPropio: number, eloRival: number): Promise<Prediccion | null> {
		const tarea = this.cola.then(() => this.pedir(fen, eloPropio, eloRival));
		this.cola = tarea.catch(() => null);
		return tarea;
	}

	cerrar(): void {
		this.espera?.(null);
		this.w?.terminate();
		this.w = null;
		this.cargado = false;
	}

	private async pedir(fen: string, eloPropio: number, eloRival: number): Promise<Prediccion | null> {
		const legales = jugadasLegales(fen);
		if (!legales.length) return null;
		if (!this.w) {
			this.w = this.crear();
			this.w.onmessage = (e) => this.espera?.(e.data as Respuesta);
		}
		const id = ++this.n;
		const r = await new Promise<Respuesta | null>((resolver) => {
			const t = setTimeout(() => fin(null), this.cargado ? this.tiempoMaxMs : this.tiempoCargaMs);
			const fin = (r: Respuesta | null) => {
				if (r && r.id !== id) return; // respuesta vieja de un pedido vencido
				clearTimeout(t);
				this.espera = null;
				resolver(r);
			};
			this.espera = fin;
			this.w!.postMessage({ id, url: this.url, planos: codificar(fen), eloPropio: eloCategoria(eloPropio), eloRival: eloCategoria(eloRival) });
		});
		if (!r) return this.cerrar(), null;
		if (r.error || !r.logits || r.valor === undefined) return null;
		this.cargado = true;
		return { jugadas: decodificar(r.logits, fen, legales), probGanar: probGanarQuienMueve(r.valor) };
	}
}
