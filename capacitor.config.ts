import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'br.com.ordemnocaos.offline',
  appName: 'Ordem no Caos',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
