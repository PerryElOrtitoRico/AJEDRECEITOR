// Práctica de una variante o un ejercicio: la jugada tiene que ser la del libro; a los 3 errores se habilita la pista.
import * as P from '../core/practica';
import { casillasAResaltar, siguientePista, type EstadoPista } from '../core/pista';
import type { Color } from '../core/tipos';
import { FEN_INICIAL, jugar, turno } from '../adaptadores/reglas';
import type { Ctx } from './main';
import { cargarDatos, claveEjercicio, claveVariante, type Seccion } from './aprender';
import { esc } from './jugadas';
import { crearTablero } from './tablero';

export function pantallaPractica(app: HTMLElement, ctx: Ctx, seccion: Seccion, grupo: string, id: string): () => void {
	app.innerHTML = `
		<header class="barra"><button id="volver" aria-label="Volver">←</button><strong id="titulo"></strong></header>
		<div class="con-tablero">
			<div><div class="tablero" id="tablero"></div></div>
			<div class="caja">
				<p id="sub" class="suave"></p>
				<p id="mensaje"></p>
				<p id="avance" class="suave"></p>
				<div class="fila"><button id="pista" disabled>Pista</button><button id="otra">Otra vez</button></div>
			</div>
		</div>`;
	const $ = <T extends HTMLElement>(s: string) => app.querySelector<T>(s)!;
	let fens: string[] = []; // fens[i] = posición antes de la jugada i
	let p: P.Practica | null = null;
	let clave = '';
	let libro = Infinity; // desde esta jugada es continuación de maestros
	let pista: EstadoPista | null = null;
	let marcas: string[] = [];
	let espera: ReturnType<typeof setTimeout> | undefined;

	const tablero = crearTablero($('#tablero'), (uci) => {
		if (!p) return;
		const r = P.jugar(p, uci);
		p = r.practica;
		if (r.acierto) { pista = null; marcas = []; }
		$('#mensaje').textContent = r.acierto ? 'Correcto.' : P.pistaHabilitada(p) ? 'Esa no es. Podés pedir una pista.' : 'Esa no es: probá de nuevo.';
		seguir();
	});

	const pintar = () => {
		if (!p) return;
		const fin = P.terminado(p);
		tablero.mostrar({ fen: fens[p.i]!, orientacion: p.miColor, movible: !fin && !P.turnoRival(p), ultima: p.i ? p.ucis[p.i - 1] : '', marcas });
		$<HTMLButtonElement>('#pista').disabled = fin || !P.pistaHabilitada(p);
		const mias = p.ucis.filter((_, k) => (k % 2 === 0) === (turno(fens[0]!) === p!.miColor)).length;
		$('#avance').textContent = `Jugada ${Math.min(p.aciertos + p.fallos + 1, mias)} de ${mias}${p.i >= libro && !fin ? ' · continuación de maestros' : ''}`;
	};

	// Después de cada jugada: si le toca al rival, mueve solo; si terminó, se guarda el intento.
	const seguir = () => {
		pintar();
		if (!p) return;
		if (P.turnoRival(p)) {
			espera = setTimeout(() => { p = P.avanzarRival(p!); $('#mensaje').textContent = 'Te toca.'; seguir(); }, 450);
		} else if (P.terminado(p)) {
			const pct = P.porcentaje(p);
			$('#mensaje').textContent = `Terminaste: ${pct} % de aciertos.`;
			ctx.progreso.registrar(clave, pct).catch((e) => ($('#mensaje').textContent += ` (no se pudo guardar: ${e})`));
		}
	};

	const empezar = (ucis: string[], miColor: Color, fen: string) => {
		clearTimeout(espera);
		fens = [fen];
		for (const u of ucis) fens.push(jugar(fens.at(-1)!, u)!.fen);
		p = P.crearPractica(ucis, miColor, turno(fen));
		pista = null; marcas = [];
		$('#mensaje').textContent = P.turnoRival(p) ? 'Mirá la jugada del rival.' : 'Te toca.';
		seguir();
	};

	$('#volver').onclick = () => ctx.ir({ tipo: 'aprender', seccion, grupo });
	$('#pista').onclick = () => {
		if (!p) return;
		pista = siguientePista(pista, fens[p.i]!, P.esperada(p)!);
		marcas = casillasAResaltar(pista);
		pintar();
	};

	cargarDatos().then(({ aperturas, temas }) => {
		let reiniciar: () => void;
		if (seccion === 'aperturas') {
			const v = aperturas.find((x) => x.id === id);
			if (!v) throw new Error('No encontré esa variante');
			$('#titulo').textContent = v.nombre;
			$('#sub').textContent = `${v.nombreEn} · ${v.eco} · jugás con ${v.color}`;
			clave = claveVariante(v.id);
			libro = v.libro;
			reiniciar = () => empezar(v.ucis, v.color, FEN_INICIAL);
		} else {
			const t = temas.find((x) => x.id === grupo);
			const k = t?.ejercicios.findIndex((x) => x.id === id) ?? -1;
			const e = t?.ejercicios[k];
			if (!t || !e) throw new Error('No encontré ese ejercicio');
			$('#titulo').textContent = `${t.nombre} · Ejercicio ${k + 1}`;
			$('#sub').textContent = `Dificultad ${e.puntaje}. La primera jugada es del rival.`;
			clave = claveEjercicio(e.id);
			reiniciar = () => empezar(e.ucis, turno(e.fen) === 'blancas' ? 'negras' : 'blancas', e.fen);
		}
		$('#otra').onclick = reiniciar;
		reiniciar();
	}).catch((e) => ($('#mensaje').innerHTML = `<span class="error">${esc(String(e))}</span>`));

	return () => { clearTimeout(espera); tablero.destruir(); };
}
