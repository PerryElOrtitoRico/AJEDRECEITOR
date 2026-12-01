import { avanzarRival, crearPractica, esperada, jugar, pistaHabilitada, porcentaje, terminado, turnoRival } from '../src/core/practica';

describe('práctica de una línea', () => {
	const linea = ['d2d4', 'd7d5', 'c2c4', 'e7e6', 'b1c3'];
	it('acierto avanza, error no', () => {
		let p = crearPractica(linea, 'blancas');
		expect(turnoRival(p)).toBe(false);
		let r = jugar(p, 'e2e4');
		expect(r.acierto).toBe(false);
		expect(r.practica.i).toBe(0);
		expect(r.practica.errores).toBe(1);
		r = jugar(r.practica, 'd2d4');
		expect(r.acierto).toBe(true);
		p = r.practica;
		expect([p.i, p.errores, p.aciertos, p.fallos]).toEqual([1, 0, 0, 1]); // acertó al segundo intento: cuenta como fallo
		expect(turnoRival(p)).toBe(true);
		expect(jugar(p, 'd7d5').acierto).toBe(false); // no se juega por el rival
		p = avanzarRival(p);
		expect(esperada(p)).toBe('c2c4');
	});
	it('pista a los 3 errores', () => {
		let p = crearPractica(linea, 'blancas');
		for (let k = 0; k < 2; k++) p = jugar(p, 'a2a3').practica;
		expect(pistaHabilitada(p)).toBe(false);
		p = jugar(p, 'a2a3').practica;
		expect(pistaHabilitada(p)).toBe(true);
	});
	it('línea completa con negras que empieza el rival y porcentaje', () => {
		let p = crearPractica(linea, 'negras');
		expect(turnoRival(p)).toBe(true);
		p = avanzarRival(p);
		p = jugar(p, 'd7d5').practica;
		p = avanzarRival(p);
		p = jugar(jugar(p, 'g8f6').practica, 'e7e6').practica;
		p = avanzarRival(p);
		expect(terminado(p)).toBe(true);
		expect(porcentaje(p)).toBe(50);
	});
	it('ejercicio: el primero en mover es el de la posición', () => {
		let p = crearPractica(['h7h6', 'd1h5'], 'blancas', 'negras');
		expect(turnoRival(p)).toBe(true);
		p = avanzarRival(p);
		p = jugar(p, 'd1h5').practica;
		expect(terminado(p)).toBe(true);
		expect(porcentaje(p)).toBe(100);
	});
	it('sin jugadas mías el porcentaje es 100', () => {
		expect(porcentaje(crearPractica([], 'blancas'))).toBe(100);
	});
});
