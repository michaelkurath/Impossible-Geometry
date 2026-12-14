const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Liquid}=require('liquidjs');
const fs=require('node:fs');
const {select,CATALOGUE,localDay}=require('../src/transform');
const epoch=new Date('2026-10-08T12:00:00Z');
const inputFor=fields=>({trmnl:{plugin_settings:{custom_fields_values:fields}}});
const {build,cubeRegions}=require('../scripts/build-art.cjs');
const shared=fs.readFileSync('src/shared.liquid','utf8');
for(const input of [undefined,null,{}, {trmnl:{plugin_settings:{custom_fields_values:{language:' DE ',show_explanation:'YES'}}}}]) {
 test(`safe rendering ${JSON.stringify(input)}`,async()=>{
  assert.equal(select(input,epoch).selected_entry.id,'penrose-triangle');
  const html=await new Liquid().parseAndRender(shared+fs.readFileSync('src/full.liquid','utf8'),input||{});
  assert.match(html, /<svg /);
  assert.doesNotMatch(html, /<img\b|<image\b|<script\b|\shref=|url\(/);
  if(input?.trmnl) { assert.match(html,/Penrose-Dreieck/); assert.match(html,/unmögliche Schleife/); }
  else assert.doesNotMatch(html,/<span class="description/);
 });
}
test('standalone and embedded vectors agree with source',()=>build(true));
test('two plugin instances have no shared SVG IDs',async()=>{
 const markup=shared+fs.readFileSync('src/quadrant.liquid','utf8');
 const html=await new Liquid().parseAndRender(markup+markup,{});
 assert.equal((html.match(/<svg /g)||[]).length,2);
 assert.doesNotMatch(html,/\bid=|url\(#/);
});

test('fixed selection renders every catalogue entry in both languages',async()=>{
 for(const artwork of CATALOGUE) for(const language of ['en','de']) {
  const input=inputFor({rotation:' FIXED ',artwork:' '+artwork.id.toUpperCase()+' ',language,show_explanation:'yes'});
  const result=select(input,epoch);
  assert.equal(result.selected_entry.id,artwork.id);
  const html=await new Liquid().parseAndRender(shared+fs.readFileSync('src/full.liquid','utf8'),{...input,...result});
  assert.ok(html.includes(language==='de'?artwork.title_de:artwork.title));
  assert.ok(html.includes(language==='de'?artwork.note_de:artwork.note));
  assert.equal((html.match(/<svg /g)||[]).length,1);
 }
});
test('daily cycle respects local midnight and wraps',()=>{
 const pick=(date,fields={})=>select(inputFor({rotation:'daily',time_zone:'Europe/Zurich',...fields}),new Date(date)).selected_entry.id;
 assert.equal(pick('2026-10-08T21:59:59Z'),'penrose-triangle');
 assert.equal(pick('2026-10-08T22:00:00Z'),'impossible-cube');
 assert.equal(pick('2026-10-21T12:00:00Z'),'penrose-triangle');
 assert.equal(pick('2026-10-07T12:00:00Z'),'impossible-hexnut');
 assert.equal(pick('2026-10-08T22:00:00Z',{time_zone:'invalid'}),'penrose-triangle');
 assert.equal(localDay(new Date('2026-10-25T00:30:00Z'),'Europe/Zurich'),localDay(new Date('2026-10-25T01:30:00Z'),'Europe/Zurich'));
});
test('hourly slots are stable within an hour and migrate random mode',()=>{
 for(const rotation of ['hourly','random']) {
  assert.equal(select(inputFor({rotation}),new Date('2026-10-08T01:00:00Z')).selected_entry.id,'impossible-cube');
  assert.equal(select(inputFor({rotation}),new Date('2026-10-08T01:59:59Z')).selected_entry.id,'impossible-cube');
  assert.equal(select(inputFor({rotation}),new Date('2026-10-08T02:00:00Z')).selected_entry.id,'impossible-trident');
 }
});
test('invalid artwork and missing transform output retain visible fallback',async()=>{
 assert.equal(select(inputFor({rotation:'fixed',artwork:'missing'}),epoch).selected_entry.id,'penrose-triangle');
 const html=await new Liquid().parseAndRender(shared+fs.readFileSync('src/full.liquid','utf8'),{selected_entry:{id:'missing'}});
 assert.match(html,/Penrose Triangle/); assert.match(html,/<svg /);
});

test('block triangle has exact local contacts, with overlap only at neighboring cubes',()=>{
 const {blockSteps,blockGeometry,minusConvex,signedArea}=require('../scripts/build-art.cjs');
 const figure=CATALOGUE.find(x=>x.id==='block-triangle');
 assert.equal(figure.kind,'impossible object');
 assert.equal(figure.title,'Impossible Block Triangle');
 const {cubes,end}=blockGeometry();
 assert.equal(cubes.length,9);
 assert.ok(end.every(x=>Math.abs(x)<1e-8));
 assert.ok(blockSteps.every(([x,y])=>Math.abs(Math.hypot(x,y)-Math.hypot(...blockSteps[0]))<1e-8));
 for(const [i,c] of cubes.entries()){
  const area=signedArea(c.hull);
  assert.ok(area>0);
  for(const [j,{hull}] of cubes.entries()){
   if(i===j)continue;
   const overlap=area-minusConvex(c.hull,hull).reduce((sum,p)=>sum+Math.abs(signedArea(p)),0);
   const distance=(j-i+9)%9;
   if(distance===1||distance===8)assert.ok(overlap>area/4);
   if(distance>=3&&distance<=6)assert.ok(overlap<1e-5,'nonlocal overlap');
  }
 }
});
test('Frame ink has an explicit monochrome override',async()=>{
 const layout=fs.readFileSync('src/full.liquid','utf8');
 const render=opts=>new Liquid().parseAndRender(shared+layout,inputFor(opts));
 assert.match(await render({}),/class="ig-art ig-art--ink-red"/);
 assert.match(await render({frame_finish:' MONO '}),/class="ig-art"/);
 assert.doesNotMatch(await render({frame_finish:' MONO '}),/class="ig-art ig-art--ink-/);
 assert.match(await render({}),/01 \/ 13/);
});

test('cube contours are simple closed faces with no zero-length edges',()=>{
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
  const segmentsIntersect=(a,b,c,d)=>{
    const v=[cross(a,b,c),cross(a,b,d),cross(c,d,a),cross(c,d,b)];
    // Reject non-adjacent proper crossings. Collinear overlaps are rejected
    // separately by uniqueness of vertices and non-zero edge lengths.
    return v[0]*v[1]<0 && v[2]*v[3]<0;
  };
  // The new cage is built from two pierced rims and four posts. The
  // hand-traced lobes formerly split into 15 faces are gone: test every
  // projected quadrilateral, including all eight sides of the rim tops.
  let count=0;
  for(const kind of ['front','side','top']){
    assert.equal(cubeRegions[kind].length,8);
    for(const polygon of cubeRegions[kind]){
      count++;
      assert.equal(polygon.length,4);
      const turns=polygon.map((p,i)=>Math.sign(cross(p,polygon[(i+1)%4],polygon[(i+2)%4])));
      assert.ok(turns[0] && turns.every(t=>t===turns[0]),'non-convex or collinear face');
      const uniq=new Set(polygon.map(p=>p.join(',')));
      assert.equal(uniq.size,polygon.length,'repeated vertex after normalization');
      for(let i=0;i<polygon.length;i++){
        const a=polygon[i],b=polygon[(i+1)%polygon.length];
        assert.ok(!same(a,b),'zero-length segment');
        for(let j=i+1;j<polygon.length;j++){
          if(j===i+1||(i===0&&j===polygon.length-1))continue;
          assert.ok(!segmentsIntersect(a,b,polygon[j],polygon[(j+1)%polygon.length]),'self-crossing face');
        }
      }
    }
  }
  assert.equal(count,24,'unexpected number of projected cage surfaces');
});
