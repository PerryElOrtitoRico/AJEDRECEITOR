// Arma public/aprender/*.json una sola vez, en la PC (la app después no usa internet).
// Uso: npx vite-node scripts/armar-aprender.ts <carpeta de trabajo>
// La carpeta de trabajo guarda lo bajado y la caché del explorador de maestros, para poder cortar y seguir.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { join } from 'node:path';
import { FEN_INICIAL, jugar } from '../src/adaptadores/reglas';
import { colorDeLinea, traducirNombre } from './aprender-nombres';

const trabajo = process.argv[2] ?? '';
if (!trabajo) throw new Error('Falta la carpeta de trabajo');
mkdirSync(trabajo, { recursive: true });
const SALIDA = 'public/aprender';
mkdirSync(SALIDA, { recursive: true });

// --- Alargar con maestros ---
const MIN_PARTIDAS = 50, MIN_PROPORCION = 0.6, MAX_EXTRA = 20; // medias jugadas
const rutaCache = join(trabajo, 'maestros.json');
const cache: Record<string, { total: number; san: string | null; n: number }> = existsSync(rutaCache) ? JSON.parse(readFileSync(rutaCache, 'utf8')) : {};
let consultas = 0;

async function maestros(fen: string) {
	if (cache[fen]) return cache[fen]!;
	for (;;) {
		const r = await fetch(`https://explorer.lichess.ovh/masters?moves=1&topGames=0&fen=${encodeURIComponent(fen)}`);
		if (r.status === 429) { console.log('429: espero un minuto'); await new Promise((ok) => setTimeout(ok, 61_000)); continue; }
		if (!r.ok) throw new Error(`Explorador: ${r.status}`);
		const j = (await r.json()) as { white: number; draws: number; black: number; moves: { san: string; white: number; draws: number; black: number }[] };
		const m = j.moves[0];
		cache[fen] = { total: j.white + j.draws + j.black, san: m?.san ?? null, n: m ? m.white + m.draws + m.black : 0 };
		if (++consultas % 100 === 0) { writeFileSync(rutaCache, JSON.stringify(cache)); console.log(`${consultas} consultas`); }
		return cache[fen]!;
	}
}

async function alargar(fen: string): Promise<string[]> {
	const extra: string[] = [];
	while (extra.length < MAX_EXTRA) {
		const m = await maestros(fen);
		if (!m.san || m.total < MIN_PARTIDAS || m.n / m.total < MIN_PROPORCION) break;
		const h = jugar(fen, m.san);
		if (!h) break;
		extra.push(h.uci);
		fen = h.fen;
	}
	return extra;
}

// --- Aperturas ---
const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

async function aperturas() {
	const filas: string[][] = [];
	for (const letra of 'abcde') {
		const ruta = join(trabajo, `${letra}.tsv`);
		if (!existsSync(ruta)) {
			const r = await fetch(`https://raw.githubusercontent.com/lichess-org/chess-openings/master/${letra}.tsv`);
			writeFileSync(ruta, await r.text());
		}
		filas.push(...readFileSync(ruta, 'utf8').trim().split('\n').slice(1).map((l) => l.split('\t')));
	}
	const ids = new Set<string>();
	const salida = [];
	let largoLibro = 0, largoTotal = 0;
	for (const [i, [eco, nombreEn, pgn]] of filas.entries()) {
		let fen = FEN_INICIAL;
		const ucis: string[] = [];
		for (const san of pgn!.split(' ').filter((t) => !/^\d+\.$/.test(t))) {
			const h = jugar(fen, san);
			if (!h) throw new Error(`Jugada inválida en ${nombreEn}: ${san}`);
			ucis.push(h.uci);
			fen = h.fen;
		}
		const extra = await alargar(fen);
		let id = `${eco}-${slug(nombreEn!)}`;
		while (ids.has(id)) id += '-2';
		ids.add(id);
		const [familiaEn] = nombreEn!.split(': ');
		const nombre = traducirNombre(nombreEn!);
		salida.push({ id, familia: nombre.split(': ')[0], familiaEn, nombre, nombreEn, eco, pgn, color: colorDeLinea(ucis), ucis: [...ucis, ...extra], libro: ucis.length });
		largoLibro += ucis.length; largoTotal += ucis.length + extra.length;
		if (i % 200 === 0) console.log(`aperturas ${i}/${filas.length}`);
	}
	writeFileSync(rutaCache, JSON.stringify(cache));
	writeFileSync(join(SALIDA, 'aperturas.json'), JSON.stringify(salida));
	console.log(`${salida.length} variantes, largo promedio ${(largoLibro / salida.length).toFixed(1)} → ${(largoTotal / salida.length).toFixed(1)} medias jugadas, ${consultas} consultas nuevas`);
}

// --- Ejercicios ---
const TEMAS: { id: string; fase: 'medio' | 'final'; nombre: string }[] = [
	{ id: 'fork', fase: 'medio', nombre: 'Horquilla' }, { id: 'pin', fase: 'medio', nombre: 'Clavada' },
	{ id: 'skewer', fase: 'medio', nombre: 'Ensartada' }, { id: 'discoveredAttack', fase: 'medio', nombre: 'Ataque a la descubierta' },
	{ id: 'doubleCheck', fase: 'medio', nombre: 'Jaque doble' }, { id: 'deflection', fase: 'medio', nombre: 'Desviación' },
	{ id: 'attraction', fase: 'medio', nombre: 'Atracción' }, { id: 'hangingPiece', fase: 'medio', nombre: 'Pieza colgada' },
	{ id: 'trappedPiece', fase: 'medio', nombre: 'Pieza atrapada' }, { id: 'sacrifice', fase: 'medio', nombre: 'Sacrificio' },
	{ id: 'mateIn1', fase: 'medio', nombre: 'Mate en 1' }, { id: 'mateIn2', fase: 'medio', nombre: 'Mate en 2' },
	{ id: 'backRankMate', fase: 'medio', nombre: 'Mate del pasillo' },
	{ id: 'pawnEndgame', fase: 'final', nombre: 'Finales de peones' }, { id: 'rookEndgame', fase: 'final', nombre: 'Finales de torres' },
	{ id: 'bishopEndgame', fase: 'final', nombre: 'Finales de alfil' }, { id: 'knightEndgame', fase: 'final', nombre: 'Finales de caballo' },
	{ id: 'queenEndgame', fase: 'final', nombre: 'Finales de dama' }, { id: 'queenRookEndgame', fase: 'final', nombre: 'Finales de dama y torre' },
];
const POR_TEMA = 200, CANDIDATOS = 5000;

async function ejercicios() {
	const zst = join(trabajo, 'lichess_db_puzzle.csv.zst');
	if (!existsSync(zst)) throw new Error(`Falta ${zst} (https://database.lichess.org/lichess_db_puzzle.csv.zst)`);
	const candidatos = new Map(TEMAS.map((t) => [t.id, [] as { id: string; fen: string; ucis: string[]; puntaje: number }[]]));
	const zstd = spawn('zstd', ['-dc', zst]);
	let leidas = 0;
	// Columnas: PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags
	for await (const linea of createInterface({ input: zstd.stdout })) {
		if (leidas++ === 0) continue;
		const [id, fen, moves, rating, , pop, plays, temas] = linea.split(',');
		const puntaje = Number(rating);
		if (puntaje < 600 || puntaje > 1600 || Number(pop) < 80 || Number(plays) < 1000) continue;
		const ts = temas!.split(' ');
		for (const t of TEMAS) {
			const lista = candidatos.get(t.id)!;
			if (lista.length < CANDIDATOS && ts.includes(t.id) && ts.includes(t.fase === 'medio' ? 'middlegame' : 'endgame'))
				lista.push({ id: id!, fen: fen!, ucis: moves!.split(' '), puntaje });
		}
	}
	const salida = TEMAS.map((t) => {
		const lista = candidatos.get(t.id)!.sort((a, b) => a.puntaje - b.puntaje);
		// repartidos parejo de fácil a difícil, validando cada jugada
		const elegidos = Array.from({ length: Math.min(POR_TEMA, lista.length) }, (_, i) => lista[Math.floor((i * lista.length) / Math.min(POR_TEMA, lista.length))]!)
			.filter((e) => { let f = e.fen; return e.ucis.every((u) => { const h = jugar(f, u); if (h) f = h.fen; return !!h; }); });
		console.log(`${t.nombre}: ${elegidos.length} de ${lista.length} candidatos`);
		return { ...t, ejercicios: elegidos };
	});
	writeFileSync(join(SALIDA, 'ejercicios.json'), JSON.stringify(salida));
}

const que = process.argv[3] ?? 'todo';
if (que !== 'ejercicios') await aperturas();
if (que !== 'aperturas') await ejercicios();
