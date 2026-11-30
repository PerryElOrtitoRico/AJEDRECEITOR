import { crearSesion, deshacer, fenActual, jugadas, mover, porTiempo, rendirse, retomar, tablas, turnoDelMotor } from '../src/app/sesion-juego';
import { escribirPgn, leerPgn } from '../src/adaptadores/pgnio';

const nueva = (miColor: 'blancas' | 'negras' = 'blancas') =>
	crearSesion({ miColor, eloMaia: 1200, miElo: 1000, baseSeg: 60, incSeg: 2, miNombre: 'FrancoStechina', ahora: new Date(2026, 10, 8) });

describe('sesion-juego', () => {
	it('cabecera, jugadas, reloj con incremento y [%clk]', () => {
		let s = nueva();
		expect(s.partida.cabecera).toMatchObject({ White: 'FrancoStechina', Black: 'Maia 1200', WhiteElo: '1000', BlackElo: '1200', Date: '2026.11.08', EnCurso: '1', TimeControl: '60+2' });
		s = mover(s, 'e2e4', 0)!;
		expect(turnoDelMotor(s)).toBe(true);
		s = mover(s, 'e7e5', 10_000)!;
		expect(s.reloj.restanteSeg.negras).toBe(52);
		expect(jugadas(s).map((n) => n.relojSeg)).toEqual([62, 52]);
		expect(mover(s, 'e1e3', 11_000)).toBeNull();
	});
	it('mate termina, quita EnCurso y pone Result', () => {
		let s = nueva('negras');
		for (const [i, u] of ['f2f3', 'e7e5', 'g2g4', 'd8h4'].entries()) s = mover(s, u, i * 1000)!;
		expect(s.fin).toEqual({ resultado: '0-1', motivo: 'jaque mate' });
		expect(s.partida.cabecera.EnCurso).toBeUndefined();
		expect(s.partida.cabecera.Result).toBe('0-1');
		expect(mover(s, 'a2a3', 5000)).toBeNull();
	});
	it('deshacer quita mi jugada y la del motor', () => {
		let s = mover(mover(mover(nueva(), 'e2e4', 0)!, 'e7e5', 1000)!, 'g1f3', 2000)!;
		s = deshacer(s, 3000); // motor pensando: quita solo Nf3
		expect(jugadas(s).map((n) => n.san)).toEqual(['e4', 'e5']);
		s = deshacer(s, 4000); // quita e5 y e4
		expect(jugadas(s)).toEqual([]);
		expect(s.reloj.incSeg).toBe(2);
	});
	it('tiempo, rendirse y tablas', () => {
		const s = mover(nueva(), 'e2e4', 0)!;
		expect(porTiempo(s, 61_000).fin).toEqual({ resultado: '1-0', motivo: 'tiempo' });
		expect(mover(s, 'e7e5', 61_000)!.fin?.motivo).toBe('tiempo');
		expect(rendirse(s).fin?.resultado).toBe('0-1');
		expect(tablas(s, false)).toBe(s); // Maia la rechazó: sigue
		expect(tablas(s, true).fin?.resultado).toBe('1/2-1/2');
	});
	it('triple repetición: tablas a la tercera vez de la misma posición, no antes', () => {
		let s = nueva();
		const vaivén = ['g1f3', 'g8f6', 'f3g1', 'f6g8'];
		for (const [i, u] of [...vaivén, ...vaivén.slice(0, 3)].entries()) s = mover(s, u, i * 1000)!;
		expect(s.fin).toBeNull(); // la inicial apareció 2 veces, la de Nf3 Nf6... también 2
		s = mover(s, 'f6g8', 8000)!; // inicial por tercera vez
		expect(s.fin).toEqual({ resultado: '1/2-1/2', motivo: 'triple repetición' });
		expect(s.partida.cabecera.Result).toBe('1/2-1/2');
	});
	it('guardar a mitad de partida y retomar', () => {
		let s = mover(mover(nueva('negras'), 'd2d4', 0)!, 'g8f6', 5000)!;
		const otra = retomar(leerPgn(escribirPgn(s.partida))!, ['francostechina'], 100_000);
		expect(otra.miColor).toBe('negras');
		expect([otra.eloMaia, otra.miElo]).toEqual([1200, 1000]);
		expect(otra.reloj.restanteSeg).toEqual({ blancas: 62, negras: 57 });
		expect(otra.reloj.turno).toBe('blancas');
		expect(fenActual(otra)).toBe(fenActual(s));
	});
	it('retomar una partida vieja contra Stockfish (sin Elo) sigue contra Maia 1100', () => {
		const s = mover(nueva(), 'e2e4', 0)!;
		const cab: Record<string, string> = { ...s.partida.cabecera, Black: 'Stockfish nivel 2', Nivel: '2' };
		delete cab.WhiteElo; delete cab.BlackElo;
		const otra = retomar({ ...s.partida, cabecera: cab }, ['francostechina'], 1000);
		expect([otra.eloMaia, otra.miElo]).toEqual([1100, 1100]);
	});
	it('jugando con negras, mi Elo va en BlackElo', () => {
		expect(nueva('negras').partida.cabecera).toMatchObject({ White: 'Maia 1200', WhiteElo: '1200', BlackElo: '1000' });
	});
});
