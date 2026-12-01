// Traducción al español de los nombres de aperturas de Lichess. Solo la usa scripts/armar-aprender.ts al armar la base.
// Regla: "<Algo> Variation" → "Variante <algo>"; los nombres propios quedan igual; los conocidos van en NOMBRES.

// Aperturas con nombre propio en español (lo que se ve en libros y sitios en castellano).
const NOMBRES: Record<string, string> = {
	'Italian Game': 'Apertura Italiana', 'Scotch Game': 'Apertura Escocesa', 'Vienna Game': 'Apertura Vienesa',
	'Center Game': 'Apertura del Centro', 'Center Game Accepted': 'Apertura del Centro Aceptada',
	'Four Knights Game': 'Apertura de los Cuatro Caballos', 'Three Knights Opening': 'Apertura de los Tres Caballos',
	'Ruy Lopez': 'Apertura Española (Ruy López)', 'Sicilian Defense': 'Defensa Siciliana', 'French Defense': 'Defensa Francesa',
	'English Opening': 'Apertura Inglesa', 'English Defense': 'Defensa Inglesa', 'English Orangutan': 'Orangután Inglés',
	"Queen's Gambit": 'Gambito de Dama', "Queen's Gambit Accepted": 'Gambito de Dama Aceptado', "Queen's Gambit Declined": 'Gambito de Dama Rehusado',
	"King's Gambit": 'Gambito de Rey', "King's Gambit Accepted": 'Gambito de Rey Aceptado', "King's Gambit Declined": 'Gambito de Rey Rehusado',
	"King's Indian Defense": 'Defensa India de Rey', "King's Indian Attack": 'Ataque Indio de Rey',
	"Queen's Indian Defense": 'Defensa India de Dama', "Queen's Indian Accelerated": 'India de Dama Acelerada',
	'Pseudo Queen\'s Indian Defense': 'Defensa Pseudo India de Dama', 'Nimzo-Indian Defense': 'Defensa Nimzoindia',
	'Bogo-Indian Defense': 'Defensa Bogoindia', 'Old Indian Defense': 'Defensa India Antigua', 'East Indian Defense': 'Defensa India del Este',
	'Indian Defense': 'Defensa India', 'Slav Defense': 'Defensa Eslava', 'Semi-Slav Defense': 'Defensa Semieslava',
	'Semi-Slav Defense Accepted': 'Defensa Semieslava Aceptada', 'Slav Indian': 'India Eslava', 'Dutch Defense': 'Defensa Holandesa',
	'Scandinavian Defense': 'Defensa Escandinava', 'Petrov\'s Defense': 'Defensa Petrov', 'Grünfeld Defense': 'Defensa Grünfeld',
	'Neo-Grünfeld Defense': 'Defensa Neo-Grünfeld', 'Modern Defense': 'Defensa Moderna', 'Catalan Opening': 'Apertura Catalana',
	"King's Pawn Game": 'Partida de Peón de Rey', "King's Pawn Opening": 'Apertura de Peón de Rey', "Queen's Pawn Game": 'Partida de Peón de Dama',
	"King's Knight Opening": 'Apertura del Caballo de Rey', "Bishop's Opening": 'Apertura de Alfil', 'Danish Gambit': 'Gambito Danés',
	'Danish Gambit Accepted': 'Gambito Danés Aceptado', 'Danish Gambit Declined': 'Gambito Danés Rehusado', 'Latvian Gambit': 'Gambito Letón',
	'Latvian Gambit Accepted': 'Gambito Letón Aceptado', 'Elephant Gambit': 'Gambito del Elefante', 'Irish Gambit': 'Gambito Irlandés',
	'Hungarian Opening': 'Apertura Húngara', 'Vienna Gambit': 'Gambito Vienés', 'Polish Opening': 'Apertura Polaca', 'Polish Defense': 'Defensa Polaca',
	'Portuguese Opening': 'Apertura Portuguesa', 'Czech Defense': 'Defensa Checa', 'Mexican Defense': 'Defensa Mexicana',
	'Australian Defense': 'Defensa Australiana', 'Basque Opening': 'Apertura Vasca', 'Valencia Opening': 'Apertura Valencia',
	'Hippopotamus Defense': 'Defensa Hipopótamo', 'Kangaroo Defense': 'Defensa Canguro', 'Rat Defense': 'Defensa de la Rata',
	'Lion Defense': 'Defensa del León', 'Vulture Defense': 'Defensa del Buitre', 'Pterodactyl Defense': 'Defensa Pterodáctilo',
	'Lemming Defense': 'Defensa Lemming', 'Fried Fox Defense': 'Defensa del Zorro Frito', 'St. George Defense': 'Defensa San Jorge',
	'London System': 'Sistema Londres', 'Colle System': 'Sistema Colle', 'Global Opening': 'Apertura Global', 'Formation': 'Formación',
	'Creepy Crawly Formation': 'Formación Creepy Crawly', 'Queen\'s Pawn, Mengarini Attack': 'Peón de Dama, Ataque Mengarini',
	'Benko Gambit Accepted': 'Gambito Benko Aceptado', 'Benko Gambit Declined': 'Gambito Benko Rehusado',
	'Blackmar-Diemer Gambit Accepted': 'Gambito Blackmar-Diemer Aceptado', 'Blackmar-Diemer Gambit Declined': 'Gambito Blackmar-Diemer Rehusado',
	'Blumenfeld Countergambit Accepted': 'Contragambito Blumenfeld Aceptado', 'Englund Gambit Declined': 'Gambito Englund Rehusado',
};

// Primera palabra al traducir "X <Tipo>": [español, género del sustantivo].
const TIPOS: Record<string, [string, 'm' | 'f']> = {
	Variation: ['Variante', 'f'], Attack: ['Ataque', 'm'], Gambit: ['Gambito', 'm'], Countergambit: ['Contragambito', 'm'],
	Defense: ['Defensa', 'f'], Line: ['Línea', 'f'], System: ['Sistema', 'm'], Opening: ['Apertura', 'f'], Game: ['Partida', 'f'],
	Formation: ['Formación', 'f'], Counterattack: ['Contraataque', 'm'], Trap: ['Trampa', 'f'], Setup: ['Esquema', 'm'],
	Structure: ['Estructura', 'f'], Complex: ['Complejo', 'm'], Expansion: ['Expansión', 'f'],
};

// Palabras comunes. Si tiene dos formas, la segunda es la femenina.
const PALABRAS: Record<string, string | [string, string]> = {
	Classical: ['Clásico', 'Clásica'], Modern: ['Moderno', 'Moderna'], Closed: ['Cerrado', 'Cerrada'], Open: ['Abierto', 'Abierta'],
	Main: 'Principal', Normal: 'Normal', Orthodox: ['Ortodoxo', 'Ortodoxa'], Symmetrical: ['Simétrico', 'Simétrica'],
	Accelerated: ['Acelerado', 'Acelerada'], Reversed: ['Invertido', 'Invertida'], Deferred: ['Diferido', 'Diferida'],
	Quiet: ['Tranquilo', 'Tranquila'], Traditional: ['Tradicional', 'Tradicional'], Double: ['Doble', 'Doble'], Old: ['Antiguo', 'Antigua'],
	Accepted: ['Aceptado', 'Aceptada'], Declined: ['Rehusado', 'Rehusada'], Refused: ['Rehusado', 'Rehusada'], Improved: ['Mejorado', 'Mejorada'],
	Exchange: 'del Cambio', Advance: 'del Avance', Fianchetto: 'Fianchetto', Spanish: ['Español', 'Española'], English: ['Inglés', 'Inglesa'],
	Scotch: ['Escocés', 'Escocesa'], Italian: ['Italiano', 'Italiana'], French: ['Francés', 'Francesa'], Sicilian: ['Siciliano', 'Siciliana'],
	Dutch: ['Holandés', 'Holandesa'], Indian: ['Indio', 'India'], Hungarian: ['Húngaro', 'Húngara'], Polish: ['Polaco', 'Polaca'],
	Russian: ['Ruso', 'Rusa'], Swiss: ['Suizo', 'Suiza'], Danish: ['Danés', 'Danesa'], Wing: 'del Flanco', Central: ['Central', 'Central'],
	Dragon: 'del Dragón', Hedgehog: 'del Erizo', Knight: 'del Caballo', Knights: 'Caballos', Pawn: 'de Peón', Pawns: 'Peones',
	Bishop: 'del Alfil', "Bishop's": 'de Alfil', "King's": 'de Rey', "Queen's": 'de Dama', Queen: 'Dama', King: 'Rey', Rook: 'Torre',
	Two: 'Dos', Three: 'Tres', Four: 'Cuatro', Five: 'Cinco', with: 'con', and: 'y', Anti: 'Anti', Countergambit: 'Contragambito',
	Gambit: 'Gambito', Defense: 'Defensa', Attack: 'Ataque', Variation: 'Variante', Line: 'Línea', System: 'Sistema', Opening: 'Apertura',
	Formation: 'Formación', Mainline: 'Principal', Sideline: 'Secundaria', Counterattack: 'Contraataque',
};

const palabra = (p: string, g: 'm' | 'f') => {
	const t = PALABRAS[p];
	if (t === undefined) return p.replace(/'s$/, ''); // "Anderssen's" → "Anderssen"
	return typeof t === 'string' ? t : t[g === 'f' ? 1 : 0];
};

// Un tramo sin comas: "Najdorf Variation" → "Variante Najdorf", "Exchange Variation" → "Variante del Cambio".
function tramo(t: string): string {
	t = t.trim();
	if (NOMBRES[t]) return NOMBRES[t]!;
	if (t.startsWith('with ')) return `con ${tramo(t.slice(5))}`; // "with Max Lange Defense" → "con Defensa Max Lange"
	const ps = t.split(' ');
	// "X Gambit Accepted": el tipo puede venir antes de Accepted/Declined
	let fin = ps.length;
	const cola: string[] = [];
	while (fin > 1 && ['Accepted', 'Declined', 'Refused'].includes(ps[fin - 1]!)) cola.unshift(ps[--fin]!);
	const tipo = TIPOS[ps[fin - 1]!];
	if (!tipo || fin === 1) return ps.map((p) => palabra(p, 'f')).join(' ');
	const [nombre, g] = tipo;
	const resto = ps.slice(0, fin - 1).map((p) => palabra(p, g));
	return [nombre, ...resto, ...cola.map((p) => palabra(p, g))].join(' ');
}

// "Sicilian Defense: Najdorf Variation, English Attack" → "Defensa Siciliana: Variante Najdorf, Ataque Inglés".
export function traducirNombre(en: string): string {
	const [familia, ...resto] = en.split(': ');
	const variantes = resto.join(': ');
	const fam = NOMBRES[familia!] ?? familia!.split(', ').map(tramo).join(', ');
	return variantes ? `${fam}: ${variantes.split(', ').map(tramo).join(', ')}` : fam;
}

// Quién "elige" la línea: el que hizo la última jugada. Cantidad de medias jugadas impar → blancas.
export const colorDeLinea = (ucis: string[]): 'blancas' | 'negras' => (ucis.length % 2 === 1 ? 'blancas' : 'negras');
