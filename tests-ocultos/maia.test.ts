import { readFileSync } from 'node:fs';
import * as ort from 'onnxruntime-web/wasm';
import { Maia, type TrabajadorMaia } from '../src/adaptadores/maia';
import { correr } from '../src/adaptadores/maia-onnx';
import { codificar, decodificar, eloCategoria, probGanarQuienMueve } from '../src/core/maia';
import { JUGADAS_MAIA } from '../src/core/maia-vocab';
import { jugadasLegales, FEN_INICIAL } from '../src/adaptadores/reglas';

// Worker falso: devuelve logits que favorecen `favorita` (en el marco de Maia). modo: 'ok' | 'error' | 'mudo'.
function falso(favorita = 'g1f3', modo: 'ok' | 'error' | 'mudo' = 'ok') {
	const pedidos: any[] = [];
	let terminados = 0;
	const w: TrabajadorMaia = {
		onmessage: null,
		terminate: () => { terminados++; },
		postMessage(m: any) {
			pedidos.push(m);
			if (modo === 'mudo') return;
			const logits = new Float32Array(1880);
			logits[JUGADAS_MAIA.indexOf(favorita)] = 10;
			setTimeout(() => w.onmessage?.({ data: modo === 'error' ? { id: m.id, error: 'falló' } : { id: m.id, logits, valor: 0.4 } }), 2);
		},
	};
	return { w, pedidos, terminados: () => terminados };
}

describe('adaptador Maia con Worker falso', () => {
	it('predice, pasa tramos de Elo y ordena', async () => {
		const f = falso();
		const m = new Maia(() => f.w, 'maia.onnx', 200, 200);
		const p = await m.predecir(FEN_INICIAL, 1000, 1550);
		expect(p!.jugadas[0]!.uci).toBe('g1f3');
		expect(p!.jugadas).toHaveLength(20);
		expect(p!.probGanar).toBeCloseTo(0.7);
		expect(f.pedidos[0]).toMatchObject({ url: 'maia.onnx', eloPropio: 0, eloRival: 5 });
	});
	it('con negras devuelve la jugada en la orientación real', async () => {
		const f = falso('g1f3'); // g8f6 espejada
		const m = new Maia(() => f.w, 'x', 200, 200);
		const p = await m.predecir('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1', 1100, 1100);
		expect(p!.jugadas[0]!.uci).toBe('g8f6');
	});
	it('en cola, en orden', async () => {
		const f = falso();
		const m = new Maia(() => f.w, 'x', 200, 200);
		const r = await Promise.all([m.predecir(FEN_INICIAL, 1100, 1100), m.predecir(FEN_INICIAL, 1900, 1100)]);
		expect(r.every((p) => p !== null)).toBe(true);
		expect(f.pedidos.map((p) => p.eloPropio)).toEqual([1, 9]);
	});
	it('error del Worker → null', async () => {
		const m = new Maia(() => falso('g1f3', 'error').w, 'x', 200, 200);
		expect(await m.predecir(FEN_INICIAL, 1100, 1100)).toBeNull();
	});
	it('sin respuesta → null y reinicia el Worker', async () => {
		const f = falso('g1f3', 'mudo');
		const m = new Maia(() => f.w, 'x', 20, 20);
		expect(await m.predecir(FEN_INICIAL, 1100, 1100)).toBeNull();
		expect(f.terminados()).toBe(1);
	});
	it('sin jugadas legales → null sin preguntar', async () => {
		const f = falso();
		const m = new Maia(() => f.w, 'x');
		expect(await m.predecir('7k/5QQ1/8/8/8/8/8/K7 b - - 0 1', 1100, 1100)).toBeNull();
		expect(f.pedidos).toHaveLength(0);
	});
});

// De punta a punta con el modelo real: el top-1 y el valor coinciden con maia2 en PyTorch (fixtures de IndieFoundry).
const casos = JSON.parse(readFileSync('tests/fixtures/maia/prediccion-rapid.json', 'utf8')) as
	{ fen: string; eloSelf: number; eloOppo: number; top3: { uci: string; p: number }[]; valueLogit: number }[];

describe('modelo real (onnxruntime-web en Node)', () => {
	let sesion: ort.InferenceSession;
	beforeAll(async () => {
		ort.env.wasm.numThreads = 1;
		sesion = await ort.InferenceSession.create(new Uint8Array(readFileSync('public/maia/maia2-rapid.fp16.onnx')));
	}, 60_000);
	it.each(casos.map((c) => [c.fen, c.eloSelf, c] as const))('%s (Elo %d)', async (_f, _e, c) => {
		const r = await correr(sesion, ort.Tensor, { planos: codificar(c.fen), eloPropio: eloCategoria(c.eloSelf), eloRival: eloCategoria(c.eloOppo) });
		const jugadas = decodificar(r.logits, c.fen, jugadasLegales(c.fen));
		expect(jugadas[0]!.uci).toBe(c.top3[0]!.uci);
		expect(jugadas[0]!.p).toBeCloseTo(c.top3[0]!.p, 2);
		expect(probGanarQuienMueve(r.valor)).toBeCloseTo(probGanarQuienMueve(c.valueLogit), 2);
	});
});
