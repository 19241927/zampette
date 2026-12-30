// npm run blender → scrive ../modelli/<razza>-<eta>.glb
const { chromium } = require('playwright'), { buildSync } = require('esbuild'), fs = require('fs'), path = require('path');
(async () => {
  const out = path.join(__dirname, '../../modelli'); fs.mkdirSync(out, { recursive: true });
  const js = buildSync({ entryPoints: [path.join(__dirname, 'blender.js')], bundle: true, write: false }).outputFiles[0].text;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
  p.on('pageerror', (e) => console.error(e.stack)); p.on('console', (m) => m.type() === 'error' && console.error(m.text()));
  await p.setContent('<body></body>'); await p.addScriptTag({ content: js });
  for (const d of await p.evaluate(() => window.dogs)) for (const [i, n] of [[0, 'cucciolo'], [2, 'adulto']]) fs.writeFileSync(path.join(out, `${d}-${n}.glb`), Buffer.from(await p.evaluate(([d, i]) => window.make(d, i), [d, i]), 'base64'));
  await b.close();
})();
