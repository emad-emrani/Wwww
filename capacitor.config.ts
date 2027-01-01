import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.rahatpost.rahatbus',
  appName: 'حافلات رهط',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
