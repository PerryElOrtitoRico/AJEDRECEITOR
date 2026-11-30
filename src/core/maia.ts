// Entrada y salida de Maia-2, sin ONNX ni reglas: codificar la posición, convertir logits en probabilidades y sortear.
// Adaptado de IndieFoundry/maia2-onnx (MIT, ver public/maia/NOTICE), que a su vez copia maia2 0.11.
import { JUGADAS_MAIA } from './maia-vocab';

export const TAMANO_TABLERO = 18 * 64;

export interface JugadaMaia {
	uci: string; // en la orientación real (e7e5 si mueven negras)
	p: number; // probabilidad entre las legales (suman 1)
}

const CANAL: Record<string, number> = { p: 0, n: 1, b: 2, r: 3, q: 4, k: 5 };
const INDICE = new Map(JUGADAS_MAIA.map((m, i) => [m, i]));

// Tramos de Elo de Maia-2: <1100 → 0, [1100,1200) → 1, …, ≥2000 → 10.
export function eloCategoria(elo: number): number {
	if (!Number.isFinite(elo)) throw new RangeError(`Elo inválido: ${elo}`);
	if (elo < 1100) return 0;
	if (elo >= 2000) return 10;
	return Math.floor((elo - 1100) / 100) + 1;
}

// a2a4 ↔ a7a5, conserva la coronación.
export const espejarUci = (uci: string) => uci[0]! + (9 - Number(uci[1])) + uci[2]! + (9 - Number(uci[3])) + uci.slice(4);

/**
 * Planos [18,8,8], índice = canal*64 + fila*8 + columna, siempre desde quien mueve (si mueven negras se espeja):
 * 0..5 piezas propias PNBRQK, 6..11 del rival, 12 todo unos, 13..16 enroques K Q k q, 17 casilla al paso.
 */
export function codificar(fen: string): Float32Array {
	const [colocacion = '', turno, enroques = '-', alPaso = '-'] = fen.trim().split(/\s+/);
	const espejo = turno === 'b';
	const tablero: (string | null)[] = new Array(64).fill(null);
	colocacion.split('/').forEach((fila, i) => {
		let col = 0;
		for (const ch of fila) {
			if (ch >= '1' && ch <= '8') col += Number(ch);
			else tablero[(7 - i) * 8 + col++] = ch;
		}
	});
	// Como python-chess: el derecho a enrocar vale solo si rey y torre están en su casilla original.
	const derecho = (f: string) => {
		const blanco = f === f.toUpperCase();
		const base = blanco ? 0 : 56;
		return enroques.includes(f) && tablero[base + 4] === (blanco ? 'K' : 'k') && tablero[base + (f.toLowerCase() === 'k' ? 7 : 0)] === (blanco ? 'R' : 'r');
	};
	const derechos = espejo ? ['k', 'q', 'K', 'Q'] : ['K', 'Q', 'k', 'q'];
	const planos = new Float32Array(TAMANO_TABLERO);
	tablero.forEach((pieza, sq) => {
		if (!pieza) return;
		const propia = (pieza === pieza.toUpperCase()) !== espejo;
		planos[(CANAL[pieza.toLowerCase()]! + (propia ? 0 : 6)) * 64 + (espejo ? sq ^ 56 : sq)] = 1;
	});
	planos.fill(1, 12 * 64, 13 * 64);
	derechos.forEach((f, i) => derecho(f) && planos.fill(1, (13 + i) * 64, (14 + i) * 64));
	if (alPaso !== '-') {
		const sq = (alPaso.charCodeAt(1) - 49) * 8 + alPaso.charCodeAt(0) - 97;
		planos[17 * 64 + (espejo ? sq ^ 56 : sq)] = 1;
	}
	return planos;
}

// Índice en los logits de cada jugada legal (UCI estándar, enroque e1g1).
export function indicesLegales(fen: string, legales: string[]): number[] {
	const espejo = fen.split(' ')[1] === 'b';
	return legales.map((uci) => {
		const i = INDICE.get(espejo ? espejarUci(uci) : uci);
		if (i === undefined) throw new Error(`La jugada ${uci} no está en el vocabulario de Maia`);
		return i;
	});
}

// Softmax restringido a las legales, de la más probable a la menos.
export function decodificar(logits: ArrayLike<number>, fen: string, legales: string[]): JugadaMaia[] {
	const idx = indicesLegales(fen, legales);
	const max = Math.max(...idx.map((i) => logits[i]!));
	const exps = idx.map((i) => Math.exp(logits[i]! - max));
	const suma = exps.reduce((a, b) => a + b, 0);
	return legales.map((uci, k) => ({ uci, p: exps[k]! / suma })).sort((a, b) => b.p - a.p);
}

// Puntaje esperado (ganar + medio empate) de quien mueve, como maia2: clamp(v/2 + 0.5, 0, 1).
export const probGanarQuienMueve = (valor: number) => Math.min(1, Math.max(0, valor / 2 + 0.5));

// Sortea como una persona: según la probabilidad, sin las jugadas de menos de minP (la más probable siempre queda).
export function sortear(jugadas: JugadaMaia[], minP = 0.01, azar: () => number = Math.random): JugadaMaia | null {
	const pool = jugadas.filter((j, i) => i === 0 || j.p >= minP);
	let r = azar() * pool.reduce((a, j) => a + j.p, 0);
	for (const j of pool) if ((r -= j.p) < 0) return j;
	return pool.at(-1) ?? null;
}
