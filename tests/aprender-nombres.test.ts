import { colorDeLinea, traducirNombre } from '../scripts/aprender-nombres';

describe('traducción de nombres de aperturas', () => {
	it.each([
		['Sicilian Defense', 'Defensa Siciliana'],
		['Sicilian Defense: Najdorf Variation', 'Defensa Siciliana: Variante Najdorf'],
		['Sicilian Defense: Najdorf Variation, English Attack', 'Defensa Siciliana: Variante Najdorf, Ataque Inglés'],
		["Queen's Gambit Declined: Exchange Variation", 'Gambito de Dama Rehusado: Variante del Cambio'],
		['Italian Game: Classical Variation', 'Apertura Italiana: Variante Clásica'],
		['Ruy Lopez: Closed', 'Apertura Española (Ruy López): Cerrada'],
		['Caro-Kann Defense: Advance Variation', 'Defensa Caro-Kann: Variante del Avance'],
		['Amar Opening: Paris Gambit', 'Apertura Amar: Gambito Paris'],
		['Sicilian Defense: Smith-Morra Gambit Accepted', 'Defensa Siciliana: Gambito Smith-Morra Aceptado'],
		["King's Indian Defense: Classical Variation", 'Defensa India de Rey: Variante Clásica'],
		['French Defense: Classical Variation', 'Defensa Francesa: Variante Clásica'],
		['Scotch Game: Classical Attack', 'Apertura Escocesa: Ataque Clásico'],
		["Anderssen's Opening", 'Apertura Anderssen'],
		['London System, with Bd3', 'Sistema Londres, con Bd3'],
		['Vienna Gambit, with Max Lange Defense: Pierce Gambit', 'Gambito Vienés, con Defensa Max Lange: Gambito Pierce'],
	])('%s', (en, es) => expect(traducirNombre(en)).toBe(es));
});

describe('color de la línea', () => {
	it('quien hizo la última jugada', () => {
		expect(colorDeLinea(['e2e4', 'c7c5'])).toBe('negras');
		expect(colorDeLinea(['d2d4', 'd7d5', 'c2c4'])).toBe('blancas');
	});
});
