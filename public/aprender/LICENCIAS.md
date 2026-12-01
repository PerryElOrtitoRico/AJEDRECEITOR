# Origen de los datos de Aprender

- `aperturas.json`: nombres y jugadas de [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings) (CC0, dominio público), traducidos al español. Las jugadas después de `libro` salen del explorador de partidas de maestros de Lichess (`explorer.lichess.ovh/masters`): la jugada más jugada cuando la elige el 60 % o más, en posiciones con al menos 50 partidas.
- `ejercicios.json`: ejercicios de la [base de puzzles de Lichess](https://database.lichess.org/#puzzles) (dominio público).

Se arman con `npx vite-node scripts/armar-aprender.ts <carpeta de trabajo>`.
