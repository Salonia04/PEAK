/**
 * Deja las dos librerías nativas "viejas" (widget e ícono por rango) con un build.gradle
 * compatible con Expo SDK 58 / React Native 0.88 / Android Gradle Plugin 9.
 * Se ejecuta solo después de `npm install` (postinstall) y en EAS (eas-build-post-install).
 * Es idempotente: si ya está parcheado no toca nada.
 */
const fs = require('fs');
const path = require('path');

const nm = path.join(__dirname, '..', 'node_modules');

function patch(rel, fn) {
  const file = path.join(nm, rel);
  if (!fs.existsSync(file)) return;
  const before = fs.readFileSync(file, 'utf8');
  const after = fn(before);
  if (after !== before) {
    fs.writeFileSync(file, after);
    console.log('[peak] parcheado', rel);
  }
}

// 1) expo-dynamic-app-icon: usaba kotlin 1.6.10 fijo, "kotlin-android" y maven-publish a mano.
//    Lo pasamos al plugin oficial de módulos de Expo (igual que expo-haptics, expo-keep-awake, etc.)
patch('expo-dynamic-app-icon/android/build.gradle', (s) =>
  s.includes('expo-module-gradle-plugin')
    ? s
    : `plugins {
  id 'com.android.library'
  id 'expo-module-gradle-plugin'
}

group = 'expo.modules.dynamicappicon'
version = '1.2.0'

android {
  namespace "expo.modules.dynamicappicon"
  defaultConfig {
    versionCode 1
    versionName "1.2.0"
  }
}
`);

// 2) react-native-android-widget: saca el classpath fijo de AGP 8.6.0 (choca con el AGP 9 del proyecto)
//    y el bloque lintOptions viejo.
patch('react-native-android-widget/android/build.gradle', (s) => {
  let out = s;
  out = out.replace(/^buildscript\s*\{[\s\S]*?\r?\n\}\r?\n/m, '');
  out = out.replace(/lintOptions\s*\{/g, 'lint {');
  return out;
});
