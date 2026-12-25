// node campus3d/build.mjs            full build, also written into the app
// import { build } to make a solo build with the other modules left empty
import * as esbuild from 'esbuild'; import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import path from 'node:path';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..');
export async function build(out, solo) {
  const stub = { name: 'solo', setup(b) { if (solo) b.onLoad({ filter: /campus3d[\\/](architecture|nature|life)\.js$/ }, a => { const n = path.basename(a.path, '.js'); return solo.includes(n) ? undefined : { contents: `export const build${n[0].toUpperCase() + n.slice(1)} = () => {};` }; }); } };
  const r = await esbuild.build({ entryPoints: [path.join(here, 'core.js')], bundle: true, minify: true, write: false, format: 'iife', target: 'es2020', legalComments: 'none', loader: { '.json': 'json', '.jpg': 'dataurl', '.png': 'dataurl' }, plugins: [stub], logLevel: 'warning', absWorkingDir: root });
  const html = readFileSync(path.join(here, 'page.html'), 'utf8').replace('/*CODE*/', () => r.outputFiles[0].text.replaceAll('</script', '<\\/script')); mkdirSync(path.dirname(out), { recursive: true }); writeFileSync(out, html); return html;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const html = await build(path.join(here, 'dist', 'index.html')); writeFileSync(path.join(root, 'ar-app', 'assets', 'campus3d.js'), '// Built by campus3d/build.mjs\nexport default ' + JSON.stringify(html) + ';\n'); console.log(`${(html.length / 1024).toFixed(0)} KB`);
}
