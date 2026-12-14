// All 13 standalone prints and inline Liquid are made from the same plates.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const catalogue=JSON.parse(fs.readFileSync(path.join(root,'data/artworks.json'),'utf8'));
const {renderers,cubeRegions,faces}=require('./plates.cjs');
const {hatch}=require('./print.cjs');
const {blockSteps,blockGeometry,minusConvex,signedArea}=require('./blocks.cjs');
function svg(id,label) {return renderers[id](label);}
function build(check=false){
  if(!catalogue.length||new Set(catalogue.map(x=>x.id)).size!==catalogue.length)throw Error('Empty or duplicate catalogue');
  for(const entry of catalogue){
    if(!renderers[entry.id])throw Error('Missing artwork '+entry.id);
    if(!['red','blue','green'].includes(entry.ink))throw Error('Missing curated ink '+entry.id);
  }
  const write=(file,contents)=>{if(check){if(!fs.existsSync(file)||fs.readFileSync(file,'utf8')!==contents)throw Error('Generated file out of date: '+file);}else fs.writeFileSync(file,contents);};
  const metadata=[`{% assign artwork_total = '${String(catalogue.length).padStart(2,'0')}' %}`,"{% assign artwork_id = selected_entry.id | default: 'penrose-triangle' %}","{% case artwork_id %}"];
  const art=['{% case artwork_id %}'];
  for(const [index,entry] of catalogue.entries()){
    const condition=index===0?'{% else %}':`{% when '${entry.id}' %}`;
    const block=[condition,`{% assign artwork_id = '${entry.id}' %}`,`{% assign artwork_ink = '${entry.ink}' %}`,`{% assign artwork_number = '${String(index+1).padStart(2,'0')}' %}`,`{% assign artwork_title = '${entry.title}' %}`,`{% assign artwork_note = '${entry.note}' %}`,"{% if language == 'de' %}",`{% assign artwork_title = '${entry.title_de}' %}`,`{% assign artwork_note = '${entry.note_de}' %}`,'{% endif %}'].join('\n');
    if(index===0){metadata.fallback=block;art.fallback=condition+'\n'+svg(entry.id,'{{ artwork_title | escape }}');}
    else {metadata.push(block);art.push(condition+'\n'+svg(entry.id,'{{ artwork_title | escape }}'));}
    write(path.join(root,`assets/artwork/${entry.id}.svg`),svg(entry.id,entry.title));
  }
  metadata.push(metadata.fallback,'{% endcase %}');art.push(art.fallback,'{% endcase %}');
  const sharedPath=path.join(root,'src/shared.liquid');
  let shared=fs.readFileSync(sharedPath,'utf8');
  shared=shared.replace(/<!-- BEGIN GENERATED METADATA -->[\s\S]*?<!-- END GENERATED METADATA -->/,'<!-- BEGIN GENERATED METADATA -->\n'+metadata.join('\n')+'\n<!-- END GENERATED METADATA -->');
  shared=shared.replace(/<!-- BEGIN GENERATED ART -->[\s\S]*?<!-- END GENERATED ART -->/,'<!-- BEGIN GENERATED ART -->\n'+art.join('\n')+'<!-- END GENERATED ART -->');
  write(sharedPath,shared);
  const transformPath=path.join(root,'src/transform.js');
  const transform=fs.readFileSync(transformPath,'utf8').replace(/\/\/ BEGIN GENERATED CATALOGUE[\s\S]*?\/\/ END GENERATED CATALOGUE/,'// BEGIN GENERATED CATALOGUE\nconst CATALOGUE = '+JSON.stringify(catalogue,null,2)+';\n// END GENERATED CATALOGUE');
  write(transformPath,transform);
}
if(require.main===module)build(process.argv.includes('--check'));
module.exports={faces,hatch,svg,build,catalogue,cubeRegions,blockSteps,blockGeometry,minusConvex,signedArea};
