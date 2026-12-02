// Arranque: elige el almacén (Tauri o memoria en el navegador) y cambia de pantalla.
import './estilos.css';
import { AlmacenMemoria } from '../adaptadores/almacen-memoria';
import { AlmacenTauri } from '../adaptadores/almacen-tauri';
import { AlmacenCapacitor, Permisos } from '../adaptadores/almacen-capacitor';
import { Capacitor } from '@capacitor/core';
import { Motor, type Trabajador } from '../adaptadores/motor';
import { Maia, type TrabajadorMaia } from '../adaptadores/maia';
import { Repositorio } from '../app/repositorio';
import { pantallaAnalisis } from './analisis';
import { pantallaJuego, type Nueva } from './juego';
import { pantallaLista } from './lista';
import { pantallaAprender, type Seccion } from './aprender';
import { pantallaPractica } from './practica';
import { ProgresoAprender } from '../app/progreso';
import { id8 } from '../app/utiles';

export type Pantalla = { tipo: 'lista' } | { tipo: 'analisis'; archivo: string } | { tipo: 'juego'; archivo?: string; nueva?: Nueva }
	| { tipo: 'aprender'; seccion?: Seccion; grupo?: string } | { tipo: 'practica'; seccion: Seccion; grupo: string; id: string };

export interface Ctx {
	repo: Repositorio;
	motor: Motor;
	maia: Maia;
	progreso: ProgresoAprender;
	carpeta: string;
	misNombres: string[];
	ir: (p: Pantalla) => void;
}

const app = document.getElementById('app')!;
const enTauri = '__TAURI_INTERNALS__' in window;
const enAndroid = Capacitor.isNativePlatform();
const almacen = enTauri ? new AlmacenTauri() : enAndroid ? new AlmacenCapacitor() : new AlmacenMemoria();
// El Worker de verdad cumple Trabajador; solo difiere el tipo del evento.
const motor = new Motor(() => new Worker('engine/stockfish-19-lite-single.js') as unknown as Trabajador);
const maia = new Maia(() => new Worker(new URL('../adaptadores/maia-worker.ts', import.meta.url), { type: 'module' }) as unknown as TrabajadorMaia, new URL('maia/maia2-rapid.fp16.onnx', document.baseURI).href); // absoluta: el Worker resolvería relativo a assets/
// Id de este dispositivo para su archivo de progreso (aprender-<id>.json); sin almacenamiento, uno nuevo por sesión.
function dispositivo(): string {
	try {
		const id = localStorage.getItem('dispositivo') ?? id8();
		localStorage.setItem('dispositivo', id);
		return id;
	} catch { return id8(); }
}
let salir: () => void = () => {};
const navegacion = [...document.querySelectorAll<HTMLAnchorElement>('.lateral [data-ir]')];
for (const a of navegacion) a.onclick = (e) => { e.preventDefault(); ctx.ir({ tipo: a.dataset.ir as 'lista' | 'aprender' }); };

const ctx: Ctx = {
	repo: new Repositorio(almacen),
	motor,
	maia,
	progreso: new ProgresoAprender(almacen, dispositivo()),
	carpeta: enTauri ? await (almacen as AlmacenTauri).carpeta() : enAndroid ? (almacen as AlmacenCapacitor).carpeta : '(navegador: en memoria, se pierde al cerrar)',
	misNombres: ['FrancoStechina', 'Franco_Stechina'],
	ir(p) {
		const seccion = p.tipo === 'aprender' || p.tipo === 'practica' ? 'aprender' : 'lista';
		for (const a of navegacion) a.dataset.ir === seccion ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
		salir();
		app.replaceChildren();
		motor.detener();
		salir =
			p.tipo === 'lista' ? pantallaLista(app, ctx)
			: p.tipo === 'analisis' ? pantallaAnalisis(app, ctx, p.archivo)
			: p.tipo === 'aprender' ? pantallaAprender(app, ctx, p.seccion, p.grupo)
			: p.tipo === 'practica' ? pantallaPractica(app, ctx, p.seccion, p.grupo, p.id)
			: pantallaJuego(app, ctx, p);
	},
};
// En Android, sin "acceso a todos los archivos" no se ven las partidas de Syncthing: se pide antes de entrar.
async function arrancar(): Promise<void> {
	if (!enAndroid || (await Permisos.estado()).concedido) return ctx.ir({ tipo: 'lista' });
	app.innerHTML = `<h1>Dar permiso</h1><div class="caja"><p>Para ver las partidas que sincroniza Syncthing en <b>${ctx.carpeta}</b>, la app necesita el permiso <b>Acceso a todos los archivos</b>.</p><button id="permiso">Dar permiso</button></div>`;
	document.getElementById('permiso')!.onclick = () => void Permisos.pedir();
	document.addEventListener('visibilitychange', async function alVolver() {
		if (document.visibilityState === 'visible' && (await Permisos.estado()).concedido) {
			document.removeEventListener('visibilitychange', alVolver);
			ctx.ir({ tipo: 'lista' });
		}
	});
}
void arrancar();
