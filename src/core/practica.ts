// Un intento de práctica sobre una línea fija (variante o ejercicio). Inmutable y sin reglas: la validez de las
// jugadas ya viene garantizada por la línea; acá solo se compara con la jugada que toca.
import type { Color } from './tipos';

export interface Practica {
	ucis: string[]; // la línea completa, las dos partes
	i: number; // índice de la próxima jugada
	miColor: Color;
	colorInicial: Color; // quién mueve en ucis[0]
	errores: number; // en la jugada actual
	aciertos: number; // jugadas mías acertadas al primer intento sin pista
	fallos: number; // jugadas mías con algún error o con pista
}

export const crearPractica = (ucis: string[], miColor: Color, colorInicial: Color = 'blancas'): Practica =>
	({ ucis, i: 0, miColor, colorInicial, errores: 0, aciertos: 0, fallos: 0 });

const quienMueve = (p: Practica): Color => (p.i % 2 === 0 ? p.colorInicial : p.colorInicial === 'blancas' ? 'negras' : 'blancas');
export const terminado = (p: Practica) => p.i >= p.ucis.length;
export const turnoRival = (p: Practica) => !terminado(p) && quienMueve(p) !== p.miColor;
export const esperada = (p: Practica) => p.ucis[p.i] ?? null;
// La pista llega recién tras 3 errores, así que esa jugada ya cuenta como fallada.
export const pistaHabilitada = (p: Practica) => p.errores >= 3;

// Mi jugada: si es la del libro avanza; si no, suma un error y queda donde estaba.
export function jugar(p: Practica, uci: string): { practica: Practica; acierto: boolean } {
	if (terminado(p) || turnoRival(p)) return { practica: p, acierto: false };
	if (uci !== esperada(p)) return { practica: { ...p, errores: p.errores + 1 }, acierto: false };
	const limpia = p.errores === 0;
	return { practica: { ...p, i: p.i + 1, errores: 0, aciertos: p.aciertos + (limpia ? 1 : 0), fallos: p.fallos + (limpia ? 0 : 1) }, acierto: true };
}

export const avanzarRival = (p: Practica): Practica => (turnoRival(p) ? { ...p, i: p.i + 1 } : p);

export function porcentaje(p: Practica): number {
	const total = p.aciertos + p.fallos;
	return total ? Math.round((100 * p.aciertos) / total) : 100;
}
