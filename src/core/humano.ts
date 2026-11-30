// Lo que hace que Maia se comporte como una persona: cuánto "piensa" y cuándo acepta tablas.

export interface DatosPausa {
	restanteSeg: number; // lo que le queda a Maia
	incSeg: number;
	jugadaN: number; // cuántas jugadas lleva Maia en la partida (0 = la primera)
	azar?: () => number;
}

// Milisegundos de espera antes de jugar. La apertura va rápido; después ~1/40 de lo que queda más casi todo el
// incremento, entre 0,5 y 8 s, y nunca más del 10 % del reloj.
export function pausaMs({ restanteSeg, incSeg, jugadaN, azar = Math.random }: DatosPausa): number {
	const r = azar();
	if (jugadaN < 6) return Math.round(Math.min(500 + r * 1000, restanteSeg * 100));
	const seg = (restanteSeg / 40 + incSeg * 0.8) * (0.5 + r);
	return Math.round(Math.min(Math.max(seg, 0.5), 8, restanteSeg * 0.1) * 1000);
}

// Maia acepta tablas si está pareja o perdiendo: su puntaje esperado (0..1) no pasa de 0,6.
export const aceptaTablas = (probGanarMaia: number) => probGanarMaia <= 0.6;
