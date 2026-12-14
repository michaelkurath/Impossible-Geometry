// BEGIN GENERATED CATALOGUE
const CATALOGUE = [
  {
    "id": "penrose-triangle",
    "title": "Penrose Triangle",
    "title_de": "Penrose-Dreieck",
    "note": "Three plausible corners. One impossible loop.",
    "note_de": "Drei plausible Ecken. Eine unmögliche Schleife.",
    "kind": "impossible object",
    "ink": "red"
  },
  {
    "id": "impossible-cube",
    "title": "Impossible Cube",
    "title_de": "Unmöglicher Würfel",
    "note": "Follow the upright: a rear edge passes in front of the front face.",
    "note_de": "Folge der senkrechten Kante: Hinten wird plötzlich vorne.",
    "kind": "impossible object",
    "ink": "blue"
  },
  {
    "id": "impossible-trident",
    "title": "Impossible Trident",
    "title_de": "Unmöglicher Dreizack",
    "note": "Three round prongs become two square arms.",
    "note_de": "Drei runde Zinken werden zu zwei eckigen Armen.",
    "kind": "impossible object",
    "ink": "red"
  },
  {
    "id": "reversible-cubes",
    "title": "Reversible Cubes",
    "title_de": "Kippende Würfel",
    "note": "Raised blocks or recessed corners? Let the depth reverse.",
    "note_de": "Würfel oder Vertiefungen? Lass die räumliche Wahrnehmung kippen.",
    "kind": "depth reversal",
    "ink": "blue"
  },
  {
    "id": "kanizsa-triangle",
    "title": "Kanizsa Triangle",
    "title_de": "Kanizsa-Dreieck",
    "note": "The bright triangle has no drawn edges. Your eye supplies them.",
    "note_de": "Die helle Dreiecksfläche hat keine gezeichneten Kanten. Das Auge ergänzt sie.",
    "kind": "illusory contour",
    "ink": "red"
  },
  {
    "id": "necker-cube",
    "title": "Necker Cube",
    "title_de": "Necker-Würfel",
    "note": "Which square is in front? The wireframe flips as you look.",
    "note_de": "Welches Quadrat liegt vorne? Das Drahtbild kippt beim Betrachten.",
    "kind": "depth reversal",
    "ink": "blue"
  },
  {
    "id": "reversible-steps",
    "title": "Reversible Steps",
    "title_de": "Kippende Stufen",
    "note": "The same edges can rise toward you or recede into the page.",
    "note_de": "Dieselben Kanten können auf dich zu steigen oder in die Fläche zurückfallen.",
    "kind": "depth reversal",
    "ink": "green"
  },
  {
    "id": "impossible-square",
    "title": "Impossible Square",
    "title_de": "Unmögliches Quadrat",
    "note": "Four solid beams change depth as you follow the frame.",
    "note_de": "Vier massive Balken wechseln ihre Tiefe, wenn du dem Rahmen folgst.",
    "kind": "impossible object",
    "ink": "red"
  },
  {
    "id": "impossible-colonnade",
    "title": "Impossible Colonnade",
    "title_de": "Unmögliche Kolonnade",
    "note": "A rear pillar passes in front of the upper beam. Follow it down.",
    "note_de": "Eine hintere Säule läuft vor dem oberen Balken. Folge ihr nach unten.",
    "kind": "impossible object",
    "ink": "green"
  },
  {
    "id": "penrose-staircase",
    "title": "Penrose Staircase",
    "title_de": "Penrose-Treppe",
    "note": "Every flight climbs, yet the staircase returns to its beginning.",
    "note_de": "Jeder Treppenlauf steigt an. Trotzdem endet die Treppe an ihrem Anfang.",
    "kind": "impossible object",
    "ink": "blue"
  },
  {
    "id": "impossible-joinery",
    "title": "Impossible Joinery",
    "title_de": "Unmögliche Verbindung",
    "note": "Follow each beam: its joints disagree about which side is nearer.",
    "note_de": "Folge jedem Balken: Seine Verbindungen widersprechen sich in der Tiefe.",
    "kind": "impossible object",
    "ink": "red"
  },
  {
    "id": "block-triangle",
    "title": "Impossible Block Triangle",
    "title_de": "Unmögliches Würfeldreieck",
    "note": "Each row recedes along a different axis. The last cube still meets the first.",
    "note_de": "Jede Reihe folgt einer anderen Raumachse. Trotzdem trifft der letzte Würfel den ersten.",
    "kind": "impossible object",
    "ink": "blue"
  },
  {
    "id": "impossible-hexnut",
    "title": "Impossible Hexnut",
    "title_de": "Unmögliche Sechskantmutter",
    "note": "Follow the bore: the inner wall changes its apparent depth.",
    "note_de": "Folge der Bohrung: Die Innenwand wechselt ihre räumliche Lage.",
    "kind": "impossible object",
    "ink": "green"
  }
];
// END GENERATED CATALOGUE
const normalize = value => typeof value === 'string' ? value.trim().toLowerCase() : '';
function localDay(now, zone) {
  let parts;
  try { parts = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year:'numeric',month:'2-digit',day:'2-digit' }).formatToParts(now); }
  catch { parts = new Intl.DateTimeFormat('en-CA', { timeZone:'UTC',year:'numeric',month:'2-digit',day:'2-digit' }).formatToParts(now); }
  const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));
  return Math.floor(Date.UTC(+p.year,+p.month-1,+p.day)/86400000);
}
function select(input={}, now=new Date()) {
  const fields=input?.trmnl?.plugin_settings?.custom_fields_values || {};
  let mode=normalize(fields.rotation);
  if(mode==='random')mode='hourly'; // Migrate the old refresh-random setting.
  if(!['fixed','hourly','daily'].includes(mode))mode='daily';
  const validDate=now instanceof Date && Number.isFinite(now.getTime()) ? now : new Date('2026-10-08T12:00:00Z');
  const dayEpoch=Date.UTC(2026,9,8)/86400000;
  const bucket=mode==='hourly' ? Math.floor(validDate.getTime()/3600000)-dayEpoch*24 : localDay(validDate,fields.time_zone||input?.trmnl?.user?.time_zone||'Europe/Zurich')-dayEpoch;
  const index=((bucket%CATALOGUE.length)+CATALOGUE.length)%CATALOGUE.length;
  const chosen=mode==='fixed' ? CATALOGUE.find(x=>x.id===normalize(fields.artwork))||CATALOGUE[0] : CATALOGUE[index];
  const de=normalize(fields.language)==='de';
  return {selected_entry:{id:chosen.id,title:de?chosen.title_de:chosen.title,note:de?chosen.note_de:chosen.note,number:String(CATALOGUE.indexOf(chosen)+1).padStart(2,'0'),total:CATALOGUE.length}};
}
function run(input) {return select(input);}
if(typeof module!=='undefined')module.exports={run,select,localDay,CATALOGUE};
