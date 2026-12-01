// Aprender: las tres secciones, la lista de aperturas o temas y la de variantes o ejercicios, con favoritos y promedios.
import { esFavorito, masFlojo, promedio, promedioDe } from '../core/progreso';
import type { Color } from '../core/tipos';
import type { Ctx } from './main';
import { esc } from './jugadas';

export type Seccion = 'aperturas' | 'medio' | 'final';
export interface Variante { id: string; familia: string; familiaEn: string; nombre: string; nombreEn: string; eco: string; pgn: string; color: Color; ucis: string[]; libro: number }
export interface Ejercicio { id: string; fen: string; ucis: string[]; puntaje: number }
export interface Tema { id: string; fase: 'medio' | 'final'; nombre: string; ejercicios: Ejercicio[] }

// Los datos vienen dentro de la app (public/aprender); se leen una vez.
let datos: Promise<{ aperturas: Variante[]; temas: Tema[] }> | null = null;
export function cargarDatos() {
	const leer = (a: string) => fetch(`aprender/${a}`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`No se pudo leer ${a}`))));
	datos ??= Promise.all([leer('aperturas.json'), leer('ejercicios.json')]).then(([aperturas, temas]) => ({ aperturas, temas }));
	datos.catch(() => (datos = null));
	return datos;
}

// Claves del progreso
export const claveVariante = (id: string) => `ap:${id}`;
export const claveEjercicio = (id: string) => `ej:${id}`;
const claveGrupo = (s: Seccion, g: string) => (s === 'aperturas' ? `fam:${g}` : `tema:${g}`);

const TITULOS: Record<Seccion, string> = { aperturas: 'Aperturas', medio: 'Medio juego', final: 'Juego final' };
const pct = (x: number | null) => (x === null ? '—' : `${x} %`);
let soloFavoritos = false; // se recuerda mientras la app esté abierta

export function pantallaAprender(app: HTMLElement, ctx: Ctx, seccion?: Seccion, grupo?: string): () => void {
	if (!seccion) {
		app.innerHTML = `
			<div class="fila"><button id="volver">← Partidas</button><strong>Aprender</strong></div>
			<div class="secciones">${(Object.keys(TITULOS) as Seccion[]).map((s) => `<button data-s="${s}">${TITULOS[s]}</button>`).join('')}</div>`;
		app.querySelector<HTMLElement>('.secciones')!.onclick = (e) => {
			const s = (e.target as HTMLElement).closest('button')?.dataset.s as Seccion | undefined;
			if (s) ctx.ir({ tipo: 'aprender', seccion: s });
		};
		app.querySelector<HTMLElement>('#volver')!.onclick = () => ctx.ir({ tipo: 'lista' });
		return () => {};
	}

	app.innerHTML = `
		<div class="fila"><button id="volver">←</button><strong id="titulo"></strong></div>
		<div class="fila"><button id="favoritos" aria-pressed="false">★ Solo favoritos</button><button id="flojo">Repasar lo más flojo</button><span id="msg" class="suave"></span></div>
		<div id="lista" class="lista-aprender"></div>`;
	const $ = <T extends HTMLElement>(s: string) => app.querySelector<T>(s)!;
	$('#volver').onclick = () => ctx.ir(grupo ? { tipo: 'aprender', seccion } : { tipo: 'aprender' });

	// Una fila es una apertura/tema (con muchas hojas) o una variante/ejercicio (hoja de sí misma).
	type Hoja = { clave: string; practicar: () => void };
	type Fila = { fav: string; nombre: string; sub: string; promedio: number | null; abrir: () => void; hojas: Hoja[] };
	let filas: Fila[] = [];

	const pintar = () => {
		const p = ctx.progreso.todo;
		const visibles = soloFavoritos ? filas.filter((f) => esFavorito(p, f.fav) || f.hojas.some((h) => esFavorito(p, h.clave))) : filas;
		$('#favoritos').setAttribute('aria-pressed', String(soloFavoritos));
		$('#lista').innerHTML = visibles.map((f) => `
			<div class="item" data-i="${filas.indexOf(f)}">
				<button class="estrella${esFavorito(p, f.fav) ? ' activa' : ''}" aria-label="Favorito">★</button>
				<div class="nombre">${esc(f.nombre)}<small>${esc(f.sub)}</small></div>
				<span class="promedio">${pct(f.promedio)}</span>
			</div>`).join('') || `<p class="suave">${soloFavoritos ? 'No marcaste favoritos acá. Tocá la estrella de alguno.' : 'Nada para mostrar.'}</p>`;
		$<HTMLButtonElement>('#flojo').disabled = visibles.length === 0;
		$('#flojo').onclick = () => {
			const hojas = visibles.flatMap((f) => f.hojas);
			const c = masFlojo(p, hojas.map((h) => h.clave));
			hojas.find((h) => h.clave === c)?.practicar();
		};
	};

	$('#lista').onclick = async (e) => {
		const el = e.target as HTMLElement;
		const fila = filas[Number(el.closest<HTMLElement>('.item')?.dataset.i)];
		if (!fila) return;
		if (!el.closest('.estrella')) return fila.abrir();
		try { await ctx.progreso.alternarFavorito(fila.fav); } catch (err) { $('#msg').textContent = `No se pudo guardar: ${err}`; }
		pintar();
	};
	$('#favoritos').onclick = () => { soloFavoritos = !soloFavoritos; pintar(); };

	const armar = async () => {
		const { aperturas, temas } = await cargarDatos();
		const p = ctx.progreso.todo;
		const hoja = (s: Seccion, g: string, id: string, clave: string): Hoja => ({ clave, practicar: () => ctx.ir({ tipo: 'practica', seccion: s, grupo: g, id }) });
		if (seccion === 'aperturas') {
			const hojaV = (v: Variante) => hoja(seccion, v.familiaEn, v.id, claveVariante(v.id));
			if (!grupo) {
				$('#titulo').textContent = 'Aperturas';
				const familias = new Map<string, Variante[]>();
				for (const v of aperturas) familias.set(v.familiaEn, [...(familias.get(v.familiaEn) ?? []), v]);
				filas = [...familias].map(([en, vs]) => ({
					fav: claveGrupo(seccion, en), nombre: vs[0]!.familia, sub: `${en} · ${vs.length} variantes`, hojas: vs.map(hojaV),
					promedio: promedioDe(p, vs.map((v) => claveVariante(v.id))), abrir: () => ctx.ir({ tipo: 'aprender', seccion, grupo: en }),
				})).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
			} else {
				const vs = aperturas.filter((v) => v.familiaEn === grupo);
				$('#titulo').textContent = vs[0]?.familia ?? grupo;
				filas = vs.map((v) => {
					const h = hojaV(v);
					return {
						fav: h.clave, nombre: v.nombre.split(': ').slice(1).join(': ') || 'Línea principal', hojas: [h], abrir: h.practicar,
						sub: `${v.pgn}${v.ucis.length > v.libro ? ' …' : ''} · ${v.eco} · con ${v.color} · ${Math.ceil(v.ucis.length / 2)} jugadas`, promedio: promedio(p, h.clave),
					};
				});
			}
		} else if (!grupo) {
			$('#titulo').textContent = TITULOS[seccion];
			filas = temas.filter((t) => t.fase === seccion).map((t) => ({
				fav: claveGrupo(seccion, t.id), nombre: t.nombre, sub: `${t.ejercicios.length} ejercicios`,
				hojas: t.ejercicios.map((x) => hoja(seccion, t.id, x.id, claveEjercicio(x.id))),
				promedio: promedioDe(p, t.ejercicios.map((x) => claveEjercicio(x.id))), abrir: () => ctx.ir({ tipo: 'aprender', seccion, grupo: t.id }),
			}));
		} else {
			const t = temas.find((x) => x.id === grupo);
			$('#titulo').textContent = t?.nombre ?? grupo;
			filas = (t?.ejercicios ?? []).map((x, i) => {
				const h = hoja(seccion, grupo, x.id, claveEjercicio(x.id));
				return { fav: h.clave, nombre: `Ejercicio ${i + 1}`, sub: `dificultad ${x.puntaje}`, promedio: promedio(p, h.clave), hojas: [h], abrir: h.practicar };
			});
		}
		pintar();
	};

	ctx.progreso.cargar()
		.then(() => { if (ctx.progreso.rotos.length) $('#msg').textContent = `No se pudo leer: ${ctx.progreso.rotos.join(', ')}`; })
		.catch((e) => ($('#msg').textContent = `No se pudo leer el progreso: ${e}`))
		.then(armar)
		.catch((e) => ($('#lista').innerHTML = `<p class="error">${esc(String(e))}</p>`));
	return () => {};
}
