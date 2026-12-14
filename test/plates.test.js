const {test}=require('node:test');
const assert=require('node:assert/strict');
const {CATALOGUE}=require('../src/transform');
const {svg,signedArea}=require('../scripts/build-art.cjs');
const {add,mix,scale}=require('../scripts/print.cjs');
const {
  cube,pieces,tribar,rosette,kanizsa,necker,schroeder,square,colonnade,staircase,joinery,nutPlan
}=require('../scripts/plates.cjs');
const diff=(a,b)=>add(a,scale(b,-1));
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' ≠ '+b);
const same=(a,b)=>a.forEach((v,i)=>close(v,b[i]));
const area=p=>Math.abs(signedArea(p));

test('each plate is finite, unique, local, and has a named ink layer',()=>{
  const drawings=CATALOGUE.map(({id})=>svg(id,'test'));
  assert.equal(new Set(drawings).size,13);
  for(const xml of drawings){
    assert.match(xml,/ig-(plane|ink-fill|ink-stroke)/);
    assert.doesNotMatch(xml,/NaN|Infinity|undefined|<image|<script|\sid=|\shref=|url\(/);
    for(const [,d] of xml.matchAll(/ d="([^"]*)"/g))assert.ok(d.length>4,'empty path');
  }
});

test('tribar: exact lattice, no overdraw or gap in the area budget',()=>{
  for(const span of [6,7.5,9]){
    const plates=tribar(span),[[F,A,,H,,E],[B,C,,J],[,D,,,L]]=plates;
    for(const p of plates)for(const [i,a] of p.entries()){
      const [x,y]=diff(a,p[(i+1)%p.length]);
      assert.ok(Math.abs(x)>0);
      if(y)close(Math.abs(y/x),Math.sqrt(3));
    }
    close(plates.reduce((s,p)=>s+area(p),0),area([A,B,C,D,E,F])-area([H,L,J]));
  }
});

test('the back upright crosses the near cap continuously and lands on the back sill',()=>{
  const {base,cap,returnPost}=cube;
  assert.ok(pieces.indexOf(returnPost)>pieces.indexOf(cap));
  const [a,b,c,d]=cap.front[1];
  for(const face of [returnPost.front[0],returnPost.side[0]]){
    same(face[0],cap.front[0][2]);
    same(face[3],base.front[0][1]);
    for(const [top,bottom] of [[face[0],face[3]],[face[1],face[2]]]){
      const t=(top[0]-a[0])/(b[0]-a[0]);
      assert.ok(t>0 && t<1);
      close(top[0],bottom[0]);
      assert.ok(top[1]<mix(a,b,t)[1] && bottom[1]>mix(d,c,t)[1]);
    }
  }
});

test('trident: the three sheared caps touch all six lines of the two-arm return',()=>{
  const xml=svg('impossible-trident','test');
  const caps=[...xml.matchAll(/translate\(11 (\d+)\) skewX\(([0-9.]+)\)/g)];
  assert.equal(caps.length,3);
  for(const [,y,angle] of caps){
    assert.ok(Math.abs(22*Math.tan(angle*Math.PI/180)-11)<1e-4);
    assert.ok(xml.includes('M0 '+(Number(y)-22))||xml.includes('V'+(Number(y)-22)+'H0'));
    assert.ok(xml.includes('M22 '+(Number(y)+22))||xml.includes('22 '+(Number(y)+22)+'Z'));
  }
});

test('rosette: twelve congruent neighbours close the hexagonal ring',()=>{
  const tiles=rosette(),centres=tiles.map(t=>t[0][0]);
  assert.equal(tiles.length,12);
  for(const p of tiles.flat())for(let i=0;i<4;i++)close(Math.hypot(...diff(p[i],p[(i+1)%4])),64);
  for(const c of centres){
    const adjacent=centres.filter(d=>Math.abs(Math.hypot(...diff(c,d))-64*Math.sqrt(3))<1e-7);
    assert.equal(adjacent.length,2);
  }
});

test('Kanizsa: inner and outer cut points lie exactly on the implied contour',()=>{
  const {tri,arms,radius}=kanizsa();
  for(const [i,v] of tri.entries()){
    close(Math.hypot(...diff(v,tri[(i+1)%3])),radius*Math.sqrt(3));
    for(const j of [0,2,3,5]){
      const [x,y]=arms[i][j];
      close(x*v[0]+y*v[1],-radius*radius/2);
    }
  }
});

test('Necker squares and Schroeder profiles remain interchangeable',()=>{
  const {f,b}=necker();
  for(let i=0;i<4;i++){
    same(diff(b[i],f[i]),[134,-110]);
    close(Math.hypot(...diff(f[i],f[(i+1)%4])),266);
  }
  const {near,far,path,back}=schroeder();
  for(const [i,v] of path.entries()){
    same(diff(back[i],v),[132,-87]);
    same(back.at(-i-1),far[i]);
  }
  for(const [i,v] of near.entries())same(add(v,far[i]),[420,153]);
});

test('each sharp four-bar covers its band; the nested frame fits with a gap',()=>{
  for(const [r,d] of [[208,48],[83,21]]){
    const ring=square(r,d),opening=2*(r-2*d);
    close(ring.reduce((s,p)=>s+area(p),0),4*r*r-d*d-opening*opening);
  }
  const innerExtent=Math.max(...square(83,21).flat(2).map(Math.abs));
  assert.ok(innerExtent<208-2*48-5);
});

test('all five colonnade feet sit on two projected rows',()=>{
  const {far,near,top,base}=colonnade();
  for(const i of [0,1])same(diff(far[2*i],near[i]),[-68,-74.8]);
  same(far[1],mix(far[0],far[2],.5));
  assert.ok(far[1][1]<near[0][1] && far[1][1]<base);
  assert.ok(far[1][1]-258<top && far[1][1]-24>top+28);
});

test('22 equal rises: one lap closes in the print, never in plan or height',()=>{
  const {flights,rise,dirs,end,b}=staircase(),run=flights.flat();
  const counts=flights.map(f=>f.length);
  assert.deepEqual(counts,[8,7,4,3]);
  assert.ok(rise>0 && rise<b);
  same(end,[0,0]);
  let i=0;
  for(const [j,flight] of flights.entries())for(const tread of flight){
    const next=run[(++i)%run.length];
    for(let k=0;k<4;k++)same(diff(next[k],tread[k]),add(dirs[j],[0,-rise]));
    close(area(tread),area(run[0]));
  }
  same([counts[0]-counts[2],counts[1]-counts[3]],[4,4]);
  close(rise*run.length,8*b);
});

test('joinery rails follow different plan axes but each spans both uprights',()=>{
  const {U,V,posts,forward,backward,span}=joinery();
  const centre=post=>mix(post.top[0],post.top[2],.5);
  const gap=diff(centre(posts[1]),centre(posts[0]));
  for(const [rail,axis] of [[forward.front,U],[backward.side,V]]){
    const direction=diff(rail[1],rail[0]);
    close(direction[1]/direction[0],axis[1]/axis[0]);
    close(span*axis[0],gap[0]);
    assert.ok(direction[0]>gap[0]);
  }
  assert.ok(U[1]*V[1]<0);
});

test('hexnut: half-turn pairs of vertices, closed aperture, tangent returns',()=>{
  const {a,b,c,e,f,g,j,k,l,r,p,q,half,sweep}=nutPlan();
  for(const [x,y] of [[a,e],[b,f],[c,g],[j,k],[l,r],[p,q]])same(add(x,y),[0,0]);
  same(half.at(-1),q);same(sweep.at(-1),p);
  const before=diff(p,sweep[1]),after=diff(half[0],p);
  close(before[0]*after[1]-before[1]*after[0],0);
  assert.ok(before[0]*after[0]+before[1]*after[1]>0);
});
