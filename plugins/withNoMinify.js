// Apaga R8/minify en el build release: evita errores de "missing class" con las librerías del widget.
// El APK pesa un poco más, pero es más seguro. (Config plugin de Expo.)
const { withGradleProperties } = require('expo/config-plugins');

module.exports = (config) =>
  withGradleProperties(config, (cfg) => {
    cfg.modResults = cfg.modResults.filter((i) => !(i.type === 'property' && i.key === 'android.enableMinifyInReleaseBuilds'));
    cfg.modResults.push({ type: 'property', key: 'android.enableMinifyInReleaseBuilds', value: 'false' });
    return cfg;
  });
