# Plan: rival humano con Maia-2 (Fase 7)

Estado: **aprobado e implementado** en la rama `maia` (30/11/2026). Falta que Franco lo pruebe en el celular.

## Para qué
Hoy el rival es Stockfish "tonteado" (Skill Level y profundidad baja): juega raro, alterna jugadas perfectas con regalos sin sentido. Franco quiere un rival que juegue **como una persona de su nivel** (chess.com ~600, Lichess ~1100), sobre todo en el celular, una partida por día. Maia-2 (CSSLab, NeurIPS 2024) es una red entrenada con partidas de Lichess que predice qué jugaría un humano de cierto Elo.

## Decidido por Franco
- **Maia-2 con Elo**: una sola red; se le pasa el Elo de quien mueve y el de su rival.
- **Solo Maia**: desaparecen los 5 niveles de Stockfish. Stockfish queda solo para la **pista** (como hoy).
- **Sorteo con probabilidades**: Maia elige al azar según la probabilidad de cada jugada para ese Elo, descartando las de menos de 1 %. Puede equivocarse como una persona.
- **Pausa humana**: espera un tiempo al azar antes de jugar y gasta su reloj.
- **Archivo del modelo**: se genera una vez con `uv` (Python 3.12 aislado) y el exportador de IndieFoundry; el `.onnx` fp16 (42,5 MB; el int8 salió impreciso con onnxruntime actual) se **commitea** en `public/maia/`, como Stockfish en `public/engine/`.
- **Tu Elo**: campo en "Nueva partida", recordado entre partidas.
- **Tablas**: Maia acepta solo si la partida está pareja o va perdiendo (su probabilidad esperada de ganar ≤ 60 %); si no, la rechaza y sigue.

## Mis decisiones (revisalas)
1. **Elo del rival**: lista `1000 (menos de 1100)`, `1100`, `1200`, … `1900`, `2000 (2000 o más)`. Son los tramos que distingue Maia-2; poner 1050 o 1000 da lo mismo para la red. Por defecto **1100**.
2. **Tu Elo**: número entre 400 y 3000, por defecto **1100**. Se recuerda por dispositivo (`localStorage`): el celular y la PC pueden tener valores distintos.
3. **Cabecera PGN**: se usan las etiquetas estándar `WhiteElo` / `BlackElo` (Lichess y chess.com las entienden) y el rival se llama `Maia 1100`. Se deja de escribir `Nivel`. El archivo queda como `…_franco-vs-maia-1100_….pgn`.
4. **Partidas en curso viejas** (contra Stockfish, sin `…Elo`): al retomarlas sigue Maia 1100 contra tu Elo 1100. Hoy hay 14 partidas y ninguna debería estar a medias; si hay, no se rompe nada.
5. **Pausa**: `pausaMs` = (restante / 40 + incremento × 0,8) × azar entre 0,5 y 1,5, acotada entre 0,5 s y 8 s y nunca más del 10 % de lo que le queda. En las primeras 6 jugadas de Maia, entre 0,5 y 1,5 s (la apertura se juega rápido). La pausa corre en paralelo con el cálculo, no se suma.
6. **Tablas**: se calcula sobre la posición actual (sea el turno de quien sea), pasado al punto de vista de Maia. El botón dice "Ofrecer tablas"; si rechaza: "Maia rechazó las tablas".
7. **Código de IndieFoundry** (MIT): copio y adapto `encode`, `decode`, `sample` y el vocabulario de 1880 jugadas a `src/core/` usando **chessops** (que ya usa el proyecto) en vez de chess.js. Así la única dependencia nueva es `onnxruntime-web`. Se guarda su `NOTICE`.
8. **Carga del modelo**: al entrar a la pantalla de juego, en un Web Worker, con un solo hilo (`numThreads = 1`: ni Tauri ni Capacitor mandan las cabeceras que pide el multihilo). Mientras carga: "Cargando a Maia…". Sin internet: el modelo viene dentro de la app.

## Dependencias y herramientas nuevas
| Qué | Por qué | Peso |
|---|---|---|
| `onnxruntime-web` (npm, MIT) | Correr la red en el navegador/WebView, en WebAssembly | ~12 MB de `.wasm` en la app |
| `uv` (en `~/.local/bin`, fuera del repo) | Python 3.12 aislado para exportar el modelo una sola vez (el sistema tiene 3.13 y `maia2` pide < 3.13) | — |
| Pesos de Maia-2 rapid (MIT) | Se bajan ~280 MB al scratch para exportar; solo se commitea el `.int8.onnx` | ~27 MB en el repo |

La app (y el APK) crece ~40 MB.

## Arquitectura
```mermaid
flowchart LR
  ui[ui/juego.ts] --> ses[app/sesion-juego.ts]
  ui --> am[adaptadores/maia.ts: Worker + cola + tiempo máximo]
  am --> w[adaptadores/maia-worker.ts: onnxruntime-web]
  w --> onnx[(public/maia/maia2-rapid.int8.onnx)]
  am --> core[core/maia.ts: codificar, decodificar, sortear]
  ui --> core2[core/humano.ts: pausaMs, aceptaTablas]
  ui --> sf[adaptadores/motor.ts: Stockfish solo para la pista]
```
- `core/` sigue puro (sin DOM ni ONNX): se testea entero.
- El Worker solo recibe los tensores ya armados y devuelve los logits; codificar y decodificar se hace afuera, en `core/maia.ts`.

## Tareas (un commit por tarea, rama `maia`)

**T0. Herramientas y modelo.** Instalar `uv`; en el scratch clonar `maia2-onnx`, `uv run --python 3.12` del exportador `rapid`; verificar `SHA256SUMS`. Copiar `maia2-rapid.int8.onnx` y `NOTICE` a `public/maia/` y el vocabulario a `src/core/maia-vocab.ts`. Copiar 20 posiciones de `fixtures/encoding.json` y `golden-rapid.json` a `tests/fixtures/maia/` (recortadas).

**T1. Spike S5 (descartable, se borra al final).** `spikes/s5.html`: carga el modelo con `onnxruntime-web` en un Worker armado con Vite y hace una predicción. Medir carga y tiempo por jugada en `npx tauri dev` y en el Moto g24 power (APK). **Si en Android no anda o tarda más de ~2 s por jugada, paro y te aviso antes de seguir.**
*Hecho distinto:* sin página aparte; se probó la app real en el navegador (carga + primera jugada 1,6 s) y con el modelo real en Node (30 posiciones iguales a PyTorch). El celular no estaba conectado: queda para la prueba de Franco.

**T2. `core/maia.ts`.** `eloCategoria`, `codificar(fen)` (18×8×8, espejado si mueven negras), `jugadasLegales(fen)` con chessops + índice en el vocabulario, `decodificar(logits, fen)` (softmax sobre las legales), `probGanar(valor, fen)`, `sortear(jugadas, {minP, rng})`.
Tests: paridad de codificación con los fixtures de IndieFoundry; enroque perdido y captura al paso; coronación de negras espejada; `sortear` con RNG fijo; `minP` descarta < 1 % pero conserva la mejor.

**T3. `core/humano.ts`.** `pausaMs({restanteSeg, baseSeg, incSeg, jugadaN, rng})` y `aceptaTablas(probGanarMaia)`.
Tests: límites 0,5–8 s, tope del 10 % con poco reloj, apertura rápida, umbral 0,6.

**T4. `adaptadores/maia.ts` + `maia-worker.ts`.** Clase `Maia` con la misma forma que `Motor`: `predecir(fen, eloPropio, eloRival)` → `{ jugadas, probGanar }`, cola de a una, tiempo máximo 10 s, `cerrar()`.
Tests: con Worker falso (como `motor.test.ts`): respuesta, error, tiempo vencido. Un test de punta a punta en Node con el modelo real y `onnxruntime-web`: la predicción top-1 coincide con `golden-rapid.json` en 5 posiciones.

**T5. `app/sesion-juego.ts`.** `nivel` → `eloMaia` y `miElo`; cabecera con `WhiteElo`/`BlackElo` y `Maia <elo>`; `retomar` lee esas etiquetas (por defecto 1100); `tablas(s, acepta)` que solo termina si `acepta`.
Tests: actualizar `tests-ocultos/sesion-juego.test.ts` y agregar los casos nuevos (cabecera, retomar sin Elo, tablas rechazadas).

**T6. Interfaz.** `lista.ts`: el selector "Nivel" pasa a "Elo de Maia" + campo "Tu Elo" (con `localStorage`). `juego.ts`: "Cargando a Maia…", jugar con `predecir` + `sortear` + pausa en paralelo, etiqueta del reloj "Maia", "Piensa Maia…", tablas con `aceptaTablas`. Borrar `NIVELES` de `motor.ts` (queda `PISTA`).

**T7. Documentación.** README (qué hace, peso, licencias de Maia-2 y onnxruntime), nota de Obsidian y bitácora, tachar en la bitácora el atajo de las tablas. Borrar el spike S5.

Al final: `npm run verificar` verde, `npx tauri build` y APK compilan.

## Cómo lo vas a probar
- **PC**: `npx tauri dev` → Nueva partida → Elo de Maia 1100, Tu Elo 1100, 10+0. Ver que tarde un poco en jugar, que su reloj baje, que a veces regale algo. Ofrecer tablas en la jugada 3 (debería aceptar) y con pieza de más (debería rechazar). Pedir pista (sigue andando). Cerrar a mitad y retomar.
- **Celular**: compilar e instalar el APK (comandos del README), lo mismo que arriba, y fijarse cuánto tarda en cargar Maia y en responder.

## Riesgos
- **Android**: el WebView del Moto g24 power tiene que correr el `.wasm` con SIMD y aguantar ~27 MB de modelo en memoria. Lo mide el spike T1 antes de tocar nada más.
- **Fuerza real**: Maia 1100 en sorteo puede sentirse más fuerte o más débil que tu 600 de chess.com. Se calibra cambiando el Elo en el formulario, sin código.
- **Licencia**: Maia-2 y el exportador son MIT, onnxruntime MIT; la app ya es GPL por Stockfish y chessground.

## Fuera de alcance
Maia para la pista o para analizar, modelo blitz, Maia-3, descargar partidas por usuario (Fase 6), conflictos de Syncthing.
