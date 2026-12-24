// Genera la web lista para subir a GitHub Pages en ./dist
// Uso:  node scripts/build-web.js NOMBRE-DEL-REPO      (si la web va en https://usuario.github.io/NOMBRE-DEL-REPO/)
//       node scripts/build-web.js                      (si el repo se llama usuario.github.io, va en la raíz)
const fs = require('fs');
const { execSync } = require('child_process');
const repo = (process.argv[2] || '').replace(/^\/+|\/+$/g, '');
const raw = fs.readFileSync('app.json', 'utf8');
const app = JSON.parse(raw);
if (repo) app.expo.experiments = { ...(app.expo.experiments || {}), baseUrl: '/' + repo };
try {
  fs.writeFileSync('app.json', JSON.stringify(app, null, 2));
  execSync('npx expo export --platform web', { stdio: 'inherit' });
} finally {
  fs.writeFileSync('app.json', raw); // deja app.json como estaba
}
fs.writeFileSync('dist/.nojekyll', '');
fs.copyFileSync('dist/index.html', 'dist/404.html');
console.log('\nListo: subí el contenido de la carpeta dist a GitHub Pages' + (repo ? ` (ruta /${repo}/)` : '') + '.');
