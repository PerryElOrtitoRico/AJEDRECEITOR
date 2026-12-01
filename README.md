# Ajedrez

App personal para jugar contra Maia (un rival que juega como una persona de tu nivel) y analizar partidas a mano, con ramas y comentarios, sin que un motor marque errores. Las partidas son archivos PGN en una carpeta que sincroniza Syncthing.

## Qué hace
- **Lista** de partidas con filtro (victoria, derrota, tablas, en curso), avisa si Syncthing dejó copias en conflicto.
- **Importar**: pegar uno o varios PGN (chess.com, Lichess) o elegir archivos `.pgn`/`.txt`. Quita `[%eval]` y los comentarios "Mistake… was best", conserva relojes y comentarios, y saltea repetidas (por `GameId` o por huella de las jugadas).
- **Análisis** sin motor: recorrer con ←/→/Inicio/Fin, hacer jugadas nuevas (quedan como ramas), comentar, hacer línea principal, borrar desde una jugada. Guarda tras cada cambio.
- **Aprender**: botón grande arriba de la lista. Aperturas (149 aperturas y 3.865 variantes en español, alargadas con jugadas de maestros), Medio juego (13 temas tácticos) y Juego final (6 tipos de final), con 200 ejercicios por tema. En la práctica, tenés que hacer la jugada del libro: si fallás, la pieza vuelve; a los 3 errores se habilita la pista; el rival mueve solo. Favoritos, promedio de los últimos 5 intentos y "Repasar lo más flojo".
- **Jugar** contra **Maia-2**: elegís el Elo de Maia (de menos de 1100 a 2000 o más) y el tuyo (se recuerda en cada dispositivo). Maia sortea su jugada según lo que jugaría una persona de ese Elo (puede equivocarse), se toma una pausa y gasta su reloj, y acepta tablas solo si está pareja o perdiendo. Reloj con incremento, pista en dos pasos con Stockfish lite (pieza, después jugada), deshacer y rendirse. Guarda tras cada jugada con `[EnCurso "1"]`; tocar una partida en curso la retoma.

## Requisitos
Node 22, Rust (rustup) y en Debian `libwebkit2gtk-4.1-dev libssl-dev librsvg2-dev build-essential`.

## Comandos
```bash
npm install
npm run verificar      # tsc + todos los tests (visibles y ocultos)
npx tauri dev          # la app de escritorio, con recarga
npx tauri build        # binario en src-tauri/target/release/ajedrez y paquetes .deb/.AppImage
npm run build && npx cap sync android && (cd android && ANDROID_HOME=~/Android/Sdk ./gradlew assembleDebug)
~/Android/Sdk/platform-tools/adb install -r android/app/build/outputs/apk/debug/app-debug.apk   # APK de Android
npm run dev            # solo navegador: las partidas quedan en memoria y se pierden al cerrar
```

## Dónde guarda los datos
PC: `~/Documentos/Carpeta personal/Ajedrez/Partidas/`. Android: `Documents/Ajedrez/partidas` (pide "acceso a todos los archivos" la primera vez). Las sincroniza Syncthing (carpeta `ajedrez-partidas`). En cada uno,, un `.pgn` por partida (`AAAA-MM-DD_HHMMSS_blancas-vs-negras_<id8>.pgn`). Escritura atómica (`.tmp` y renombrar). No hay índice en disco: se rearma al abrir.

Progreso de Aprender (intentos y favoritos): en la misma carpeta, un `aprender-<dispositivo>.json` por dispositivo, para que Syncthing no genere conflictos; la app los junta al leer.

## Estructura
```mermaid
flowchart LR
  ui[src/ui: lista, análisis, juego, tablero] --> app[src/app: repositorio, sesión de juego]
  app --> core[src/core: puro, sin DOM]
  app --> ad[src/adaptadores: reglas y PGN con chessops, motor UCI, almacenes]
  ad --> rust[src-tauri/src/lib.rs: listar, leer, escribir, borrar]
  ad --> maia[maia-worker.ts: onnxruntime-web + public/maia/maia2-rapid.fp16.onnx]
```
`src/core/` lo escribieron qwen y Gemma (ver `docs/llm/README.md`). Tests de adaptadores, repositorio, motor y sesión en `tests-ocultos/`. Spikes en `spikes/` (`s2.html` se abre con `npm run dev` en `/spikes/s2.html`).

## Maia
El modelo `public/maia/maia2-rapid.fp16.onnx` (42,5 MB) es Maia-2 rapid (CSSLab, MIT) exportado una vez con [IndieFoundry/maia2-onnx](https://github.com/IndieFoundry/maia2-onnx) (`python/export_onnx.py rapid` con Python 3.12 vía `uv`; coincide con su `SHA256SUMS`). Se usa la versión fp16 porque el int8 sale impreciso con el onnxruntime actual. Corre en un Web Worker con un solo hilo. Plan y decisiones: `docs/plan-maia.md`.

Rarezas del modelo (no son errores de la app; Maia-2 en PyTorch da lo mismo): con Elo bajo aprendió aperturas en joda de Lichess, por ejemplo 1.Cc3 e5 2.Cb1 (85 %) o 1.e4 e5 2.Re2 (9 %).

## Datos de Aprender
`public/aprender/aperturas.json` y `ejercicios.json` (unos pocos MB, dentro de la app; sin internet). Se arman una vez con `npx vite-node scripts/armar-aprender.ts <carpeta de trabajo>`: baja las aperturas de Lichess, las alarga con el explorador de maestros (con caché en la carpeta de trabajo) y filtra la base de puzzles (`lichess_db_puzzle.csv.zst`, hay que bajarla antes a esa carpeta). Origen y licencias en `public/aprender/LICENCIAS.md`. Plan: `docs/plan-aprender.md`.

## Licencia
Usa chessground y Stockfish (GPL-3.0): si se publica, el código tiene que ser GPL. Maia-2, el exportador y onnxruntime-web son MIT (avisos en `public/maia/`).
