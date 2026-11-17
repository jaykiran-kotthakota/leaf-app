import './src/polyfills/crypto';
import { registerRootComponent } from 'expo';

import { Platform } from 'react-native';
import App from './App';

// Home-screen widgets (Android only): headless task for draws and checkbox taps.
if (Platform.OS === 'android') {
  const { registerWidgetTaskHandler } = require('react-native-android-widget');
  registerWidgetTaskHandler(require('./src/widgets/taskHandler').widgetTaskHandler);
}

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
