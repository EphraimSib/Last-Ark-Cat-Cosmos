import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.lastark.catcosmos',
  appName: 'Last Ark: Cat & Cosmos',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#08101f',
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
