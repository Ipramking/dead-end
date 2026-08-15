import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.ipramking.deadend',
  appName: 'DEAD END',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
