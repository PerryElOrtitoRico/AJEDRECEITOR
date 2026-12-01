# Plan: Aprender (aperturas, medio juego y finales)

Estado: **aprobado e implementado** en la rama `aprender` (01/12/2026). Falta la prueba de Franco en PC y celular. Resultado del armado: 3.865 variantes, 1.472 alargadas con maestros (promedio 9,8 → 11,2 medias jugadas); 19 temas × 200 ejercicios; 1,9 MB.

## Para qué
Franco no sabe aperturas: contra alguien que conoce la teoría pierde por diferencia de conocimiento. Quiere practicar las jugadas "de libro" de cada variante hasta sabérselas, y también patrones de medio juego y finales, concentrándose en lo que elige y en lo que le sale peor.

## Decidido por Franco
- **Pantalla:** arriba de la lista de partidas, un botón grande **"Aprender"**. Al tocarlo, tres partes iguales (un tercio de pantalla cada una, nombre al centro): **Aperturas**, **Medio juego**, **Juego final**. Después la lista de nombres y la de variantes (o ejercicios), y se elige qué practicar.
- **Práctica:** el tablero arranca con las piezas puestas. Cada variante tiene sus jugadas fijas; si la tuya no es la del libro, la pieza vuelve a su lugar. **Después de 3 errores** en la misma jugada se habilita la pista. El rival mueve solo con la jugada del libro. La variante dura **hasta donde llega la teoría**.
- **Favoritos:** se marcan aperturas, variantes y temas, para practicar solo esos.
- **Aciertos:** se guarda el porcentaje de cada intento y la app muestra dónde estás más débil.
- **Contenido:** aperturas de Lichess (`lichess-org/chess-openings`, dominio público): 149 aperturas y 3.870 variantes con sus jugadas. **Alargadas con jugadas de maestros** mientras haya una respuesta clara. Medio juego y finales son **temas con ejercicios** de la base de puzzles de Lichess (dominio público).
- **Todo dentro de la app, sin internet.** Internet se usa solo al armar la base, una vez, en la PC.
- **Progreso compartido** entre PC y celular **por Syncthing**.
- **Nombres en español**, con el inglés chico debajo.

## Mis decisiones (revisalas)
1. **Color en aperturas:** jugás con el color de quien hizo la última jugada de la línea con nombre (Siciliana `1.e4 c5` → negras; Gambito de Dama `1.d4 d5 2.c4` → blancas).
2. **Ejercicios:** como en Lichess, la primera jugada es del rival y después te toca a vos. Jugás con el color contrario al del turno de la posición inicial.
3. **Porcentaje del intento:** jugadas tuyas acertadas al primer intento sobre el total de jugadas tuyas. Una jugada en la que usaste la pista cuenta como error.
4. **Pista:** la misma de dos pasos que en el juego (primero marca la pieza, después la jugada), pero con la jugada del libro, sin Stockfish.
5. **Alargar con maestros:** desde donde termina la línea de Lichess, se agrega la jugada más jugada por maestros si la juega el **60 % o más** y la posición tiene **al menos 50 partidas**, hasta **10 jugadas (20 medias jugadas) extra**. Fuente: el explorador de maestros de Lichess (`explorer.lichess.ovh/masters`, responde sin cuenta), con caché en disco y una consulta por segundo. Si la estimación pasa de 2 horas, se usa una base de partidas descargada (KingBase en archive.org) procesada en local. En la lista se ve hasta dónde llega el nombre y desde dónde es la continuación de maestros.
6. **Ejercicios por tema:** unos 200 por tema, de puntaje Lichess entre 600 y 1600, populares (popularidad ≥ 80 y ≥ 1000 intentos), ordenados de fácil a difícil.
   - **Medio juego** (puzzles con la etiqueta `middlegame`): Horquilla, Clavada, Ensartada, Ataque a la descubierta, Jaque doble, Desviación, Atracción, Pieza colgada, Pieza atrapada, Sacrificio, Mate en 1, Mate en 2, Mate del pasillo.
   - **Juego final** (etiqueta `endgame`): Finales de peones, de torres, de alfil, de caballo, de dama, de dama y torre.
7. **Progreso en Syncthing:** en la misma carpeta de las partidas (el almacén solo maneja nombres simples, no subcarpetas), un archivo **`aprender-<dispositivo>.json`** por dispositivo, así Syncthing nunca choca. El id de dispositivo se crea al azar la primera vez y se guarda en `localStorage`. Al leer se juntan todos: los intentos se suman y para cada favorito vale el último cambio (por fecha). La lista de partidas los ignora porque no terminan en `.pgn`.
8. **"Más débil":** al lado de cada variante y tema, el promedio de tus **últimos 5 intentos** (o "—" si nunca lo hiciste). En las aperturas y temas, el promedio de sus variantes o ejercicios. Arriba de cada lista hay dos botones: **"Solo favoritos"** y **"Repasar lo más flojo"** (abre la variante o el ejercicio con peor promedio entre los ya practicados de esa lista, o uno sin practicar si no hay ninguno).
9. **Traducción:** a mano en el script que arma la base: las 149 aperturas y un diccionario de palabras comunes (Variation → Variante, Attack → Ataque, Gambit → Gambito, Declined → Rehusado, Accepted → Aceptado, Defense → Defensa, Line → Línea, System → Sistema…). Los apellidos y nombres propios quedan igual.
10. **Rama:** `aprender`, que sale de `maia` (que todavía no está en `main`).

## Fuera de alcance
Explicaciones en texto de cada jugada (Lichess no las trae), repaso espaciado tipo flashcards, finales clásicos con nombre armados a mano, practicar con los dos colores la misma variante.

## Datos dentro de la app
`public/aprender/` (se commitea, como el modelo de Maia):
- `aperturas.json`: `[{ id, familia, familiaEn, nombre, nombreEn, eco, color, ucis, libro }]`. `ucis` es la línea completa en UCI y `libro` cuántas medias jugadas vienen de Lichess (el resto es de maestros).
- `ejercicios.json`: `[{ id, fase: 'medio' | 'final', nombre, ejercicios: [{ id, fen, ucis, puntaje }] }]`.
- `LICENCIAS.md`: origen de cada dato (Lichess, dominio público).

Estimado: menos de 3 MB en total.

## Arquitectura
```mermaid
flowchart LR
  script[scripts/armar-aprender.ts: baja, alarga, filtra, traduce] --> datos[(public/aprender/*.json)]
  ui1[ui/aprender.ts: menú, listas, favoritos] --> datos
  ui1 --> ui2[ui/practica.ts: tablero]
  ui2 --> core1[core/practica.ts: puro]
  ui1 --> core2[core/progreso.ts: puro]
  core2 --> repo[app/progreso.ts: lee y escribe aprender-*.json con el Almacen]
```
- `core/practica.ts` y `core/progreso.ts` son puros: se testean enteros.
- El tablero es el de siempre (`crearTablero`), la pista reusa `core/pista.ts` y las jugadas se validan con `adaptadores/reglas.ts`.

## Tareas (un commit por tarea)

**T1. Script de armado (`scripts/armar-aprender.ts`, corre con `npx vite-node`).** Baja los 5 TSV de Lichess y la base de puzzles (`lichess_db_puzzle.csv.zst`, ~250 MB, al scratch). Pasa las líneas a UCI con chessops, decide el color, alarga con maestros (caché en el scratch), filtra los ejercicios, traduce y escribe los dos JSON.
Tests: la traducción (`traducirNombre`) y el color (`colorDeLinea`) con casos fijos. Al final imprime un resumen (variantes, largo promedio antes y después, ejercicios por tema) para revisar a ojo.

**T2. `core/practica.ts`.** Estado de un intento: línea, posición en la línea, color propio, errores en la jugada actual, aciertos y fallos. Funciones: `crearPractica`, `jugar(estado, uci)` → acierto (avanza) o error (no avanza, suma error), `turnoRival`, `avanzarRival`, `pistaHabilitada` (errores ≥ 3), `usarPista` (marca la jugada como fallada), `terminado`, `porcentaje`.
Tests: acierto y error, la pista a los 3 errores, que la pista cuente como error, una línea que empieza con el rival, el porcentaje, una línea de una sola jugada.

**T3. `core/progreso.ts` + `app/progreso.ts`.** Tipos `Intento { clave, fecha, pct }` y `Favorito { clave, activo, fecha }`. `unir(archivos)`, `promedio(intentos, clave, n = 5)`, `promedioDe(intentos, claves)`, `esFavorito`, `masFlojo(intentos, claves)`. `app/progreso.ts` lee todos los `aprender-*.json`, escribe solo el propio (atómico, con el `Almacen`) y, si un archivo no se puede leer, lo saltea y avisa sin pisarlo.
Tests: la unión de dos dispositivos, el favorito que se saca en otro dispositivo después, el promedio de los últimos 5, lo más flojo con y sin práctica, un archivo roto (con `AlmacenMemoria`).

**T4. Pantallas (`ui/aprender.ts`, `ui/practica.ts`, `ui/main.ts`, `ui/lista.ts`, `estilos.css`).** El botón grande "Aprender" en la lista de partidas. Las tres partes iguales. Las listas con estrella de favorito, el promedio y los botones "Solo favoritos" y "Repasar lo más flojo". La práctica: tablero, mensajes ("Correcto", "Esa no es: probá de nuevo", "Terminaste: 80 %"), botón Pista (habilitado a los 3 errores), "Otra vez" y "Volver". Al terminar se guarda el intento. Pantallas nuevas en `Pantalla`: `{ tipo: 'aprender', ruta? }` y `{ tipo: 'practica', … }`.

**T5. Documentación.** README (qué hace Aprender, de dónde salen los datos, dónde se guarda el progreso), licencias, bitácora de Obsidian.

Al final: `npm run verificar` verde, `npm run build`, `npx tauri build` y APK compilan.

## Cómo lo vas a probar
- **PC** (`npx tauri dev`): Aprender → Aperturas → Gambito de Dama → una variante. Hacé mal una jugada (la pieza vuelve), tres veces mal (se habilita la pista), terminá y mirá el porcentaje. Marcá favoritos y probá "Solo favoritos" y "Repasar lo más flojo". Lo mismo con un tema de Medio juego y uno de Juego final.
- **Celular** (APK): lo mismo, y fijate que el progreso de la PC aparezca después de que sincronice Syncthing.

## Riesgos
- **Alargar con maestros** puede tardar horas por la cantidad de consultas: el script estima antes y, si pasa de 2 horas, usa una base descargada (te aviso antes de algo largo).
- **Calidad de la continuación de maestros:** en líneas raras casi no hay partidas y no se alarga; en las principales sí. Es teoría práctica (lo que juegan los maestros), no un libro comentado.
- **Traducción:** con 3.870 nombres puede quedar alguna palabra rara en inglés; se corrige agregándola al diccionario.
