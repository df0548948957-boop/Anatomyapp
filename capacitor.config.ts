import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'il.medtech.anatomylab3d',
  appName: 'מעבדת גוף האדם 3D',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#090D16',
    webContentsDebuggingEnabled: false,
  },
};

export default config;
