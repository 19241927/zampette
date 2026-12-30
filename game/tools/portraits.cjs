// npm run portraits → scrive src/portraits.js: una figurina per ogni razza, per l'album.
const { chromium } = require('playwright'), { buildSync } = require('esbuild'), fs = require('fs'), path = require('path');
(async () => {
  const js = buildSync({ entryPoints: [path.join(__dirname, 'portraits.js')], bundle: true, write: false }).outputFiles[0].text;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
  p.on('pageerror', (e) => console.error(e.stack)); await p.setContent('<body></body>'); await p.addScriptTag({ content: js });
  const [all, wears] = await p.evaluate(() => [window.portraits, window.wears]), rows = (o) => Object.entries(o).map(([k, v]) => `  ${k}: '${v}',`).join('\n');
  fs.writeFileSync(path.join(__dirname, '../src/portraits.js'), `// Generato da tools/portraits.cjs: non modificare a mano.\nexport const PORTRAITS = {\n${rows(all)}\n};\nexport const WEARS = {\n${rows(wears)}\n};\n`);
  await b.close();
})();
