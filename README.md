# Ajedrez

App personal para jugar contra Maia (un rival que juega como una persona de tu nivel) y analizar partidas a mano, con ramas y comentarios, sin que un motor marque errores. Las partidas son archivos PGN en una carpeta que sincroniza Syncthing.

## Qué hace
- **Lista** de partidas con filtro (victoria, derrota, tablas, en curso), avisa si Syncthing dejó copias en conflicto.
- **Importar**: pegar uno o varios PGN (chess.com, Lichess) o elegir archivos `.pgn`/`.txt`. Quita `[%eval]` y los comentarios "Mistake… was best", conserva relojes y comentarios, y saltea repetidas (por `GameId` o por huella de las jugadas).
- **Análisis** sin motor: recorrer con ←/→/Inicio/Fin, hacer jugadas nuevas (quedan como ramas), comentar, hacer línea principal, borrar desde una jugada. Guarda tras cada cambio.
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

## Licencia
Usa chessground y Stockfish (GPL-3.0): si se publica, el código tiene que ser GPL. Maia-2, el exportador y onnxruntime-web son MIT (avisos en `public/maia/`).
