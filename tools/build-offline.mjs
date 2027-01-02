// Produce a self-contained HTML build using browser-native ES module imports.
// Run from the repo root. No network, server, external dependencies or eval.
import fs from 'node:fs';
import path from 'node:path';
import { flagBook } from './flag-book.mjs';
import { fieldGuide } from './field-guide.mjs';
import { GAME_VERSION } from '../src/constants.js';

const out = process.argv[2];
if (!out) throw Error('Supply the output directory, e.g. node tools/build-offline.mjs ../TallySpace-Offline');
const read = file => fs.readFileSync(file,'utf8');
const imports = {};
function visit(file) {
  const key = 'tally/' + file;
  if (key in imports) return key;
  if (!file.startsWith('src/')) throw Error('Unexpected dependency ' + file);
  imports[key] = null;
  const source = read(file);
  const js = source.replaceAll('assets/Tessel.png', () => 'data:image/png;base64,'+fs.readFileSync('assets/Tessel.png').toString('base64')).replace(/(\b(?:from|import)\s*['"])(\.{1,2}\/[^'"\s]+\.js)(['"])/g,
    (_,before,dep,after) => before + visit(path.posix.join(path.posix.dirname(file),dep)) + after);
  imports[key] = js;
  return key;
}
const main = visit('src/main.js');
const css = '<link rel="stylesheet" href="./style.css" />';
const entry = '<script type="module" src="./src/main.js"></script>';
const template = read('index.html');
if (!template.includes(css) || !template.includes(entry)) throw Error('Check HTML entry points');
const sheet=read('style.css').replace(/assets\/(ClusterPortraits|PimiWorkshop|Council310|Ports310|Operators310|Unregistered310)\.png/g,
  file=>'data:image/png;base64,'+fs.readFileSync(file).toString('base64'));
const html = template.replace(css,() => '<style>\n'+sheet+'\n</style>')
  .replace(entry,() => '<script>\n{\nconst imports = '+JSON.stringify(imports).replaceAll('<','\\u003c')+';\n'+
    'for(const name in imports) imports[name] = URL.createObjectURL(new Blob([imports[name]],{type:"text/javascript"}));\n'+
    'const map = document.createElement("script"); map.type="importmap"; map.textContent=JSON.stringify({imports}); document.head.append(map);\n'+
    '}\n</script>\n<script type="module">import "' + main + '";</script>');
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'Play TallySpace.html'),html);
fs.writeFileSync(path.join(out,'Flight manual.html'),fieldGuide());
fs.writeFileSync(path.join(out,'Flag book.html'),flagBook());
fs.writeFileSync(path.join(out,'Cluster-Lore.html'),read('docs/Cluster-Lore.html'));
fs.writeFileSync(path.join(out,'Read me.txt'),[
  'TallySpace '+GAME_VERSION+' | Offline playtest','',
  'Extract the zip first. Open Play TallySpace.html in a current Chrome or Edge browser.',
  'Open Flight manual.html to browse the ships, equipment and illustrated controls without a save.',
  'Bridge > Cockpit or Bridge. Tap a name to talk. Use arrows and Enter while the deck has focus.',
  'Console or Quarters holds delivered messages. Hail a captain and allow time for the reply.',
  'Use Compare ways to save her to check funding and repair time. Choose a name when you assume command.',
  'Open Regions > Cluster atlas. Select your port flag for local trade. Eight units earn toll relief.',
  'Flag book.html shows the public flags, leaders, dock designs and company marks. It works offline.',
  'You can play offline. Autosaves belong to your browser and may depend on the file location.',
  'Use Download to keep your own save. Copy that save to the memory stick, then use Import on the next computer.',
  'Back up any existing career before importing or starting a new one.','',
  'On a narrow screen, open Menu & saves, then scroll to the top for Download and Import.', '',
  'Cluster-Lore.html includes species portraits and optional lore questions. Save answers separately from your game.',
  'Try a Normal Derelict start. Pick portraits for both founders. Inspect the numbered repairs on the abandoned cruiser.',
  'Contracts > Ready to fly compares all desks. Try Civilian only and rank by cash if the job fails.',
  'Crew > The Forge lets you underbid a rival ship, subcontract its captain or leave it to take the job.',
  'Crew > Ownership & succession previews settlements. Check wages, crew choices and the next payment before signing.',
  'Crew > Training lets you pick the next skill to develop. Buy a kit in Company locker.',
  'Equip it from the person’s Equipment panel. Keep cash for repairs, fuel and wages.',
  'After disabling a ship, look for equipment in the wreck. A rare find might fund your next voyage.',
  'At a shipyard, select a mount on the hull. Keep up to three drafts in your company save.',
  'Compare designs against the same posted work. Check the empty return and delay costs.',
  'On a carrier, compare fuel on immediate recall with fuel after completing the sortie.',
  'Supply watch compares colony bills with sales. Opening the supply agreement allows new return loads.'
].join('\r\n'));
console.log(GAME_VERSION, Object.keys(imports).length, 'modules,', Buffer.byteLength(html),'bytes');
