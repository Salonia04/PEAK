import { registerRootComponent } from 'expo';

import { Platform } from 'react-native';
import App from './App';
import { hasWidgetModule } from './src/lib/env';

// Widget de racha (solo existe en la app instalada, no en Expo Go ni en la web)
if (hasWidgetModule()) {
  try {
    const { registerWidgetTaskHandler } = require('react-native-android-widget');
    registerWidgetTaskHandler(require('./src/widget/task').widgetTaskHandler);
  } catch { /* sin módulo nativo */ }
}

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
