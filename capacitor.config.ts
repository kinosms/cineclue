import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {

  appId: 'com.cineclue.app',

  appName: 'CineClue',

  webDir: 'out',

  plugins: {

    SystemBars: {

      insetsHandling: 'css'

    },

    Keyboard: {

      resize: 'none'

    }

  }

};

export default config;