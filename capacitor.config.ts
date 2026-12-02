import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.ajedrez.app',
  appName: 'AJEDRECEITOR',
  webDir: 'dist',
  // En Android 15 la app va detrás de las barras del sistema; así la WebView queda entre ellas.
  android: { adjustMarginsForEdgeToEdge: 'auto' },
};

export default config;
