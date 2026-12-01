import { ProgresoAprender } from '../src/app/progreso';
import { AlmacenMemoria } from '../src/adaptadores/almacen-memoria';
import { esFavorito, masFlojo, promedio, promedioDe, unir } from '../src/core/progreso';

describe('core/progreso', () => {
	const p = unir([
		{ intentos: [{ clave: 'a', fecha: 1, pct: 50 }, { clave: 'b', fecha: 3, pct: 90 }], favoritos: [{ clave: 'x', activo: true, fecha: 1 }] },
		{ intentos: [{ clave: 'a', fecha: 2, pct: 100 }], favoritos: [{ clave: 'x', activo: false, fecha: 5 }, { clave: 'y', activo: true, fecha: 2 }] },
	]);
	it('une dos dispositivos: intentos sumados en orden, favorito con el último cambio', () => {
		expect(p.intentos.map((i) => i.fecha)).toEqual([1, 2, 3]);
		expect(esFavorito(p, 'x')).toBe(false);
		expect(esFavorito(p, 'y')).toBe(true);
	});
	it('promedio de los últimos 5', () => {
		const muchos = { intentos: [0, 0, 100, 100, 100, 100, 100].map((pct, fecha) => ({ clave: 'a', fecha, pct })), favoritos: [] };
		expect(promedio(muchos, 'a')).toBe(100);
		expect(promedio(p, 'a')).toBe(75);
		expect(promedio(p, 'nunca')).toBeNull();
		expect(promedioDe(p, ['a', 'b', 'nunca'])).toBe(83);
		expect(promedioDe(p, ['nunca'])).toBeNull();
	});
	it('lo más flojo', () => {
		expect(masFlojo(p, ['b', 'a'])).toBe('a');
		expect(masFlojo(p, ['z1', 'z2'])).toBe('z1');
		expect(masFlojo(p, [])).toBeNull();
	});
});

describe('app/progreso en el almacén', () => {
	it('cada dispositivo escribe su archivo y ve los dos', async () => {
		const almacen = new AlmacenMemoria();
		let t = 0;
		const pc = new ProgresoAprender(almacen, 'pc', () => ++t);
		const cel = new ProgresoAprender(almacen, 'cel', () => ++t);
		await pc.cargar(); await cel.cargar();
		await pc.registrar('ap:1', 80);
		await cel.alternarFavorito('ap:1');
		await pc.cargar();
		expect(pc.todo.intentos).toHaveLength(1);
		expect(esFavorito(pc.todo, 'ap:1')).toBe(true);
		expect(await pc.alternarFavorito('ap:1')).toBe(false); // lo saca la PC, después
		await cel.cargar();
		expect(esFavorito(cel.todo, 'ap:1')).toBe(false);
		expect([...almacen.archivos.keys()].sort()).toEqual(['aprender-cel.json', 'aprender-pc.json']);
	});
	it('un archivo roto se saltea y el propio se respalda antes de pisarlo', async () => {
		const almacen = new AlmacenMemoria();
		await almacen.escribir('aprender-pc.json', '{roto');
		await almacen.escribir('aprender-cel.json', JSON.stringify({ intentos: [{ clave: 'a', fecha: 1, pct: 40 }], favoritos: [] }));
		await almacen.escribir('partida.pgn', '[Event "x"]');
		const pc = new ProgresoAprender(almacen, 'pc', () => 7);
		await pc.cargar();
		expect(pc.rotos).toEqual(['aprender-pc.json']);
		expect(pc.todo.intentos).toHaveLength(1);
		expect(await almacen.leer('aprender-pc.json.roto-7')).toBe('{roto');
	});
});
