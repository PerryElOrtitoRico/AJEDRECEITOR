import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { codificar, decodificar, eloCategoria, espejarUci, indicesLegales, probGanarQuienMueve, sortear } from '../src/core/maia';
import { JUGADAS_MAIA } from '../src/core/maia-vocab';
import { aceptaTablas, pausaMs } from '../src/core/humano';
import { jugadasLegales } from '../src/adaptadores/reglas';

const fixtures = JSON.parse(readFileSync('tests/fixtures/maia/codificacion.json', 'utf8')) as { fen: string; unos: number[]; legales: number[] }[];

describe('codificar igual que maia2 (fixtures de IndieFoundry)', () => {
	it.each(fixtures.map((f) => [f.fen, f] as const))('%s', (_fen, f) => {
		const unos: number[] = [];
		codificar(f.fen).forEach((v, i) => v && unos.push(i));
		expect(unos).toEqual(f.unos);
	});
});

// Se saltea una posición inventada (enroque "K" con la torre en g1): chessops lo lee como X-FEN y deja enrocar,
// python-chess no. En las partidas de la app no pasa: los FEN salen de chessops jugando desde el inicio.
const reales = fixtures.filter((f) => f.fen !== '1r2k2r/8/8/8/8/8/8/R3K1R1 b KQkq - 0 1');
describe('jugadas legales de chessops con el índice que espera maia2', () => {
	it.each(reales.map((f) => [f.fen, f] as const))('%s', (_fen, f) => {
		expect(indicesLegales(f.fen, jugadasLegales(f.fen)).sort((a, b) => a - b)).toEqual(f.legales);
	});
});

describe('Maia: piezas sueltas', () => {
	it('tramos de Elo', () => {
		expect([600, 1099, 1100, 1199, 1500, 1999, 2000, 3000].map(eloCategoria)).toEqual([0, 0, 1, 1, 5, 9, 10, 10]);
		expect(() => eloCategoria(NaN)).toThrow();
	});
	it('vocabulario y espejo', () => {
		expect(JUGADAS_MAIA.length).toBe(1880);
		expect(espejarUci('e2e1q')).toBe('e7e8q');
		expect(espejarUci('e8g8')).toBe('e1g1');
	});
	it('coronación de negras se busca espejada', () => {
		const fen = '8/8/8/8/8/8/p6k/7K b - - 0 1';
		expect(indicesLegales(fen, ['a2a1q'])).toEqual([JUGADAS_MAIA.indexOf('a7a8q')]);
	});
	it('decodificar: softmax solo sobre las legales, ordenado', () => {
		const logits = new Float32Array(1880);
		const fen = '8/8/8/8/8/8/8/K6k w - - 0 1';
		const legales = ['a1a2', 'a1b1', 'a1b2'];
		logits[JUGADAS_MAIA.indexOf('a1b2')] = Math.log(3);
		logits[JUGADAS_MAIA.indexOf('h8h7')] = 50; // ilegal: no cuenta
		const r = decodificar(logits, fen, legales);
		expect(r[0]!.uci).toBe('a1b2');
		expect(r[0]!.p).toBeCloseTo(0.6);
		expect(r.reduce((a, j) => a + j.p, 0)).toBeCloseTo(1);
	});
	it('probabilidad de ganar acotada', () => {
		expect(probGanarQuienMueve(0)).toBe(0.5);
		expect(probGanarQuienMueve(3)).toBe(1);
		expect(probGanarQuienMueve(-3)).toBe(0);
	});
	it('sortear respeta minP y siempre deja la mejor', () => {
		const js = [{ uci: 'a', p: 0.7 }, { uci: 'b', p: 0.295 }, { uci: 'c', p: 0.005 }];
		expect(sortear(js, 0.01, () => 0)?.uci).toBe('a');
		expect(sortear(js, 0.01, () => 0.99)?.uci).toBe('b'); // c (<1 %) nunca sale
		expect(sortear([{ uci: 'x', p: 0.001 }], 0.01, () => 0.5)?.uci).toBe('x');
		expect(sortear([])).toBeNull();
	});
});

describe('humano', () => {
	it('apertura rápida', () => {
		expect(pausaMs({ restanteSeg: 600, incSeg: 0, jugadaN: 0, azar: () => 0 })).toBe(500);
		expect(pausaMs({ restanteSeg: 600, incSeg: 0, jugadaN: 5, azar: () => 1 })).toBe(1500);
	});
	it('medio juego entre 0,5 y 8 s', () => {
		expect(pausaMs({ restanteSeg: 600, incSeg: 0, jugadaN: 10, azar: () => 0.5 })).toBe(8000); // 15 s → tope 8
		expect(pausaMs({ restanteSeg: 300, incSeg: 0, jugadaN: 10, azar: () => 0 })).toBe(3750);
		expect(pausaMs({ restanteSeg: 20, incSeg: 0, jugadaN: 10, azar: () => 0 })).toBe(500);
	});
	it('nunca más del 10 % del reloj', () => {
		expect(pausaMs({ restanteSeg: 3, incSeg: 0, jugadaN: 10, azar: () => 1 })).toBe(300);
		expect(pausaMs({ restanteSeg: 1, incSeg: 0, jugadaN: 0, azar: () => 1 })).toBe(100);
	});
	it('tablas solo si está pareja o perdiendo', () => {
		expect(aceptaTablas(0.5)).toBe(true);
		expect(aceptaTablas(0.6)).toBe(true);
		expect(aceptaTablas(0.2)).toBe(true);
		expect(aceptaTablas(0.61)).toBe(false);
	});
});
