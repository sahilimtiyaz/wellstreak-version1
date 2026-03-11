import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.wellstreak.ai',
  appName: 'Well Streak AI',
  webDir: 'mobile-shell',
  server: {
    url: 'https://wellstreakai.com',
    cleartext: true,
    allowNavigation: ['wellstreakai.com', '*.wellstreakai.com'],
  },
};

export default config;
