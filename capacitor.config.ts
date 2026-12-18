import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: process.env.CAPACITOR_APP_ID || 'com.arcania.magicbloom',
  appName: 'Magic Bloom',
  webDir: 'dist',
  server: { androidScheme: 'https' },
};

export default config;
