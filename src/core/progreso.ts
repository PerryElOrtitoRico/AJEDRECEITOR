// Progreso de Aprender: intentos y favoritos de todos los dispositivos, juntos. Funciones puras.

export interface Intento { clave: string; fecha: number; pct: number }
export interface Favorito { clave: string; activo: boolean; fecha: number }
export interface Progreso { intentos: Intento[]; favoritos: Favorito[] }

// Junta los archivos de cada dispositivo: intentos sumados; de cada favorito vale el último cambio.
export function unir(archivos: Progreso[]): Progreso {
	const favs = new Map<string, Favorito>();
	for (const f of archivos.flatMap((a) => a.favoritos)) if ((favs.get(f.clave)?.fecha ?? -1) < f.fecha) favs.set(f.clave, f);
	return { intentos: archivos.flatMap((a) => a.intentos).sort((a, b) => a.fecha - b.fecha), favoritos: [...favs.values()] };
}

export const esFavorito = (p: Progreso, clave: string) => p.favoritos.some((f) => f.clave === clave && f.activo);

// Promedio de los últimos n intentos de esa clave; null si nunca se practicó.
export function promedio(p: Progreso, clave: string, n = 5): number | null {
	const ultimos = p.intentos.filter((i) => i.clave === clave).slice(-n);
	return ultimos.length ? Math.round(ultimos.reduce((s, i) => s + i.pct, 0) / ultimos.length) : null;
}

// Promedio de un grupo (una apertura o un tema): el de sus claves practicadas.
export function promedioDe(p: Progreso, claves: string[]): number | null {
	const ps = claves.map((c) => promedio(p, c)).filter((x): x is number => x !== null);
	return ps.length ? Math.round(ps.reduce((a, b) => a + b, 0) / ps.length) : null;
}

// Lo más flojo entre las practicadas; si no hay ninguna practicada, la primera sin practicar.
export function masFlojo(p: Progreso, claves: string[]): string | null {
	let peor: string | null = null, min = Infinity;
	for (const c of claves) {
		const x = promedio(p, c);
		if (x !== null && x < min) { min = x; peor = c; }
	}
	return peor ?? claves[0] ?? null;
}
