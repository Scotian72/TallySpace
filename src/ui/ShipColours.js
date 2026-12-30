import { COLOURS,BADGES,validColours } from '../data/shipColours.js';

// Twelve original 16-pixel patches. The field stays dark on every hull.
const flags={
  petrel:'M1 4h3v1h2v1h4V5h2V4h3v2h-2v2h-2v1H9v2H8v2H6v-3H5V8H3V6H1Z',
  sun:'M1 10h14v2H1ZM3 9V7h2V5h6v2h2v2ZM7 1h2v3H7ZM2 3h2v2H2ZM12 3h2v2h-2ZM5 13h6v1H5Z',
  wrench:'M2 3h2v3h2V3h2v4H6v2H5v5H3v-5H2ZM10 2h2v2h2v3h-2V6h-1v8H9V4h1Z',
  shield:'M2 3h4V2h4v1h4v6h-1v2h-2v2H9v1H7v-1H5v-2H3V9H2ZM5 5v4h2v2h2V9h2V5Z',
  star:'M7 1h2v4h2V3h2v2h-2v2h4v2h-4v2h2v2h-2v-2H9v4H7v-4H5v2H3v-2h2V9H1V7h4V5H3V3h2v2h2Z',
  pike:'M7 1h2v2h1v2h1v2h1v2h2v3h-3v-2H9v4H7v-4H5v2H2V9h2V7h1V5h1V3h1Z',
  ore:'M5 2h6v2h2v2h2v3h-2v2h-2v2H9v1H7v-1H5v-2H3V9H1V6h2V4h2ZM6 5v2H4v2h2V7h3V5Z',
  anchor:'M6 2h4v3H9v1h3v2H9v4h2v-2h2V9h2v3h-2v1h-2v1H5v-1H3v-1H1V9h2v1h2v2h2V8H4V6h3V5H6Z',
  rescue:'M6 2h4v4h4v4h-4v4H6v-4H2V6h4Z',
  harvest:'M7 14v-2H5v-1H3V8h2v1h2V7H5V6H3V3h2v1h2V2h2v2h2V3h2v3h-2v1H9v2h2V8h2v3h-2v1H9v2Z',
  sail:'M7 2h1v9H2V9h1V7h1V5h2V3h1ZM9 4h1v2h2v2h1v2H9ZM1 12h14v1h-2v1H3v-1H1Z',
  crown:'M2 4h2v2h2V5h1V3h2v2h1v1h2V4h2v5h-1v1H3V9H2ZM3 11h10v2H3Z'
};
function glyph(mark,fill){
  return '<svg class="hull-badge" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><path fill="'+fill+'" fill-rule="evenodd" d="'+flags[mark]+'"/></svg>';
}
export function badge(ship){
  const {mark,colour}=ship?.insignia??{};
  if(!validColours(mark,colour))return '';
  return `<span class="hull-patch" role="img" aria-label="${colour} ${BADGES[mark]}">${glyph(mark,COLOURS[colour])}</span>`;
}
export function coloursForm(ship){
  const {mark,colour}=ship.insignia??{mark:'none',colour:'amber'};
  return `<fieldset class="ship-colours"><legend>Ship insignia</legend>
    <div class="patch-gallery">${Object.entries(BADGES).map(([id,name])=>
      `<label><input type="radio" name="mark" value="${id}" ${mark===id?'checked':''}><span>${glyph(id,'currentColor')}${name}</span></label>`).join('')}
      <label><input type="radio" name="mark" value="none" ${mark==='none'?'checked':''}><span>None</span></label>
    </div><div class="patch-swatches">${Object.entries(COLOURS).map(([id,tone])=>
      `<label><input type="radio" name="colour" value="${id}" ${colour===id?'checked':''}><span style="--tone:${tone}">${id}</span></label>`).join('')}</div>
    <small>Appears on reports, the Bridge and ship profiles. Cosmetic only.</small></fieldset>`;
}
