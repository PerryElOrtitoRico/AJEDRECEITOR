// Progreso de Aprender en la carpeta de Syncthing: un aprender-<dispositivo>.json por dispositivo (así nunca chocan).
// Se leen todos y se juntan; solo se escribe el propio.
import { esFavorito, unir, type Progreso } from '../core/progreso';
import type { Almacen } from '../core/tipos';

const ARCHIVO = /^aprender-[a-z0-9]+\.json$/;
const vacio = (): Progreso => ({ intentos: [], favoritos: [] });

export class ProgresoAprender {
	propio: Progreso = vacio();
	todo: Progreso = vacio();
	rotos: string[] = []; // archivos que no se pudieron leer (se avisan, no se pisan)

	constructor(private almacen: Almacen, private dispositivo: string, private ahora = () => Date.now()) {}

	private get nombre() { return `aprender-${this.dispositivo}.json`; }

	async cargar(): Promise<Progreso> {
		const otros: Progreso[] = [];
		this.rotos = [];
		for (const { nombre } of (await this.almacen.listar()).filter((a) => ARCHIVO.test(a.nombre))) {
			let texto = '';
			try {
				texto = await this.almacen.leer(nombre);
				const p = JSON.parse(texto) as Progreso;
				if (!Array.isArray(p.intentos) || !Array.isArray(p.favoritos)) throw new Error('formato');
				if (nombre === this.nombre) this.propio = p;
				else otros.push(p);
			} catch {
				this.rotos.push(nombre);
				// el propio roto se respalda antes de que el próximo guardado lo pise
				if (nombre === this.nombre && texto) await this.almacen.escribir(`${nombre}.roto-${this.ahora()}`, texto);
			}
		}
		this.todo = unir([this.propio, ...otros]);
		return this.todo;
	}

	async registrar(clave: string, pct: number): Promise<void> {
		this.propio = { ...this.propio, intentos: [...this.propio.intentos, { clave, fecha: this.ahora(), pct }] };
		await this.guardar();
	}

	async alternarFavorito(clave: string): Promise<boolean> {
		const activo = !esFavorito(this.todo, clave);
		this.propio = { ...this.propio, favoritos: [...this.propio.favoritos.filter((f) => f.clave !== clave), { clave, activo, fecha: this.ahora() }] };
		await this.guardar();
		return activo;
	}

	private async guardar(): Promise<void> {
		await this.almacen.escribir(this.nombre, JSON.stringify(this.propio));
		await this.cargar(); // suma lo que haya llegado de otros dispositivos
	}
}
