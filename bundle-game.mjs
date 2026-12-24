import { readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { SourceTextModule } from 'node:vm';

const [repo, out] = process.argv.slice(2);
const main = 'src/main.js';
const alias = id => 'tallyspace/' + id;
const read = id => readFile(path.join(repo, id), 'utf8');
const imports = {};
const included = new Set();
const dependencies = code => new SourceTextModule(code).dependencySpecifiers;
const sorted = values => [...values].sort().join('\n');

async function add(id) {
  if (included.has(id)) return;
  included.add(id);
  const source = await read(id);
  const mapped = new Map(dependencies(source).map(specifier => {
    if (!specifier.startsWith('./') && !specifier.startsWith('../')) {
      throw new Error('External module: ' + specifier);
    }
    const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(id), specifier));
    if (!resolved.startsWith('src/') || !resolved.endsWith('.js')) {
      throw new Error('Module outside the game source: ' + resolved);
    }
    return [specifier, resolved];
  }));
  const rewritten = source.replace(/(\bfrom[ \t]+|^[ \t]*import[ \t]+)(['"])([^'"\r\n]+)\2/gm,
    (original, prefix, quote, specifier) => mapped.has(specifier)
      ? prefix + quote + alias(mapped.get(specifier)) + quote
      : original);
  if (sorted(dependencies(rewritten)) !== sorted([...mapped.values()].map(alias))) {
    throw new Error('Could not map each import in ' + id);
  }
  imports[alias(id)] = 'data:text/javascript;base64,' + Buffer.from(rewritten).toString('base64');
  for (const dependency of mapped.values()) await add(dependency);
}

const [html, styles, constants] = await Promise.all([read('index.html'), read('style.css'), read('src/constants.js')]);
const version = constants.match(/GAME_VERSION = '([^']+)'/)?.[1];
if (!version || !html.includes('<link rel="stylesheet" href="./style.css" />')
  || !html.includes('<script type="module" src="./src/main.js"></script>') || /<\/style/i.test(styles)) {
  throw new Error('Offline packaging needs the version and the expected page entry points.');
}
await add(main);
const standalone = html
  .replace('<title>TallySpace</title>', '<title>TallySpace ' + version + ' — Offline</title>')
  .replace('<head>', '<head>\n    <meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\' data:; style-src \'unsafe-inline\'; img-src data:; connect-src \'none\'; base-uri \'none\'; form-action \'none\'">')
  .replace('<link rel="stylesheet" href="./style.css" />', () => '<style>\n' + styles + '\n</style>')
  .replace('<script type="module" src="./src/main.js"></script>', () =>
    '<script type="importmap">' + JSON.stringify({ imports }) + '</script>\n'
    + '<script type="module">import "' + alias(main) + '";</script>');
await mkdir(out, { recursive: true });
await writeFile(path.join(out, 'Play TallySpace.html'), standalone, 'utf8');
console.log(JSON.stringify({ version, modules: included.size, htmlBytes: Buffer.byteLength(standalone) }));
