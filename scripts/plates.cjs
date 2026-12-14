// Impossible Geometry · cut-paper edition. One reversible or contradictory
// reading per plate. Geometry first; all edges and ink follow its construction.
const {n,xy,add,scale,mix,move,poly,line,stroke,fill,plate,hatch,ruling,face,parallels}=require('./print.cjs');
const {blockTriangle}=require('./blocks.cjs');
const root3=Math.sqrt(3);

// I · Project a 60° tribar. Each face is an elbow: match its three outer
// points to its three inner points. The stripes have to bend at the elbow;
// running straight hatching across this corner loses the depth reversal.
function tribar(span=7.5,unit=32){
  const s=span,p=(x,y)=>[x*unit,y*root3*unit];
  const A=p(-1,0), B=p(1,0), C=p(s+1,s), D=p(s,s+1), E=p(-s,s+1), F=p(-s-1,s);
  const G=p(-1,2), H=p(s-4,s-1), I=p(s-2,s-1), J=p(-s+4,s-1), K=p(-s+3,s), L=p(0,3);
  return [[F,A,I,H,G,E],[B,C,K,J,I,A],[C,D,E,G,L,K]];
}
const faces=tribar();
function triangle(label){
  const [shade,light,dark]=faces;
  // Real inner and outer boundaries of the lower band, in traversal order.
  const [c,d,e,g,l,k]=dark;
  const elbow=mix(e,k,.25);
  const pinline=[mix(mix(d,c,.25),elbow,.026),elbow,mix(mix(g,l,.25),elbow,.05)];
  const stripes=parallels(shade.slice(0,3),shade.slice(3).reverse(),5);
  return plate(face(shade,'tone',6,ruling(stripes,5))+face(light,'paper',6)+
    face(dark,'black',6)+stroke(line(pinline),4.5,'#fff'),label,[-290,-18,580,507]);
}

// II · A square-section cage in an oblique axonometric projection. The rear
// upright *starts* under the two inner lintels and *ends* on the rear sill.
// In between it is printed across the near beam rather than behind it.
function cubePlan(size=7.5){
  const u=[46,-12],v=[-26,-18],z=42;
  const p=(x,y,h)=>[x*u[0]+y*v[0],x*u[1]+y*v[1]+z*h];
  const l=size,t=l-1;
  function rim(h){
    const loop=d=>[[d,d],[l-d,d],[l-d,l-d],[d,l-d]].map(([x,y])=>p(x,y,h));
    const a=loop(0),b=loop(1);
    const wall=(x,y)=>[x,y,add(y,[0,z]),add(x,[0,z])];
    const front=[wall(b[3],b[2]),wall(a[0],a[1])];
    const side=[wall(b[2],b[1]),wall(a[3],a[0])];
    const top=a.map((point,i)=>[point,a[(i+1)%4],b[(i+1)%4],b[i]]);
    return {front,side,top};
  }
  function column(x,y,returns=false){
    const anchor=p(x,y,returns?1:0);
    // For the far corner, the inside of the lintel crops each vertical face.
    // Its outer arrises intersect the *other* lintel one post-width away.
    const cut=(d,offset)=>add(anchor,scale(d,offset[0]/d[0]));
    const first=returns?cut(v,u):p(x+1,y,0);
    const second=returns?cut(u,v):p(x,y+1,0);
    return {front:[[anchor,first,p(x+1,y,t),p(x,y,t)]],
      side:[[anchor,second,p(x,y+1,t),p(x,y,t)]],top:[]};
  }
  return {base:rim(t),posts:[column(t,0),column(0,t),column(0,0)],cap:rim(0),returnPost:column(t,t,true),p};
}
const cube=cubePlan();
const pieces=[cube.base,...cube.posts,cube.cap,cube.returnPost];
const cubeRegions=Object.fromEntries(['front','side','top'].map(k=>[k,pieces.flatMap(x=>x[k])]));
function impossibleCube(label){
  function beam(part){
    const vertical=part.front.map((p,i)=>{
      const rows=part.top.length?hatch(p,15):parallels([p[0],p[3]],[p[1],p[2]],3);
      return face(p,'tone',5,ruling(rows,4.5))+face(part.side[i],'black');
    }).join('');
    if(!part.top.length)return vertical;
    const rim=poly(part.top.map(p=>p[0]))+poly(part.top.map(p=>p[3]));
    return vertical+fill(rim,'#fff','',' fill-rule="evenodd"')+stroke(rim);
  }
  return plate(pieces.map(beam).join(''),label,[-214,-244,578,578]);
}

// III · Three tangential ellipses. Over here the blank interval between two
// rods is air; at the return it is the front of a rectangular beam.
function trident(label){
  const length=482, diameter=44, shear=22, throat=length-78;
  let body=face([[0,0],[length-shear,0],[length,diameter],[shear,diameter]],'tone',5,
    ruling(parallels([[0,0],[length-shear,0]],[[shear,diameter],[length,diameter]],4),4));
  body+=face([[throat,88],[throat,176],[throat-shear,132],[throat-shear,88]],'black');
  body+=stroke('M0 88H'+throat+'V176H0M22 132H'+(throat-shear)+'M22 220H482V44',5.5);
  // Axial rules taper away before the same surface changes its reading.
  for(const y of [22,110,198]){
    body+=fill('M17 '+(y+9)+'l236 7H20Z','#000');
    body+='<g transform="translate(11 '+y+') skewX(26.56505)">'+
      '<ellipse class="ig-ink-fill" rx="15" ry="22" fill="#000" stroke="#000" stroke-width="5"/>'+
      '<ellipse rx="7" ry="13" fill="none" stroke="#fff" stroke-width="3.5"/></g>';
  }
  return plate(body,label,[-50,-131,570,490],'rotate(-32 241 110)');
}

// IV · An open ring of rhombille tiles. Six outward lobes surround a second,
// smaller hexagon of untouched paper. Adjacent tiles share exact vertices.
function rosette(r=64){
  const a=r*root3/2, tiles=[];
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    if(Math.max(Math.abs(i),Math.abs(j),Math.abs(i+j))!==2)continue;
    const pos=[(2*i+j)*a,1.5*j*r];
    const [o,t,l,b,q,v,w]=move([[0,0],[0,-r],[-a,-r/2],[-a,r/2],[0,r],[a,r/2],[a,-r/2]],pos);
    tiles.push([[o,l,t,w],[o,w,v,q],[o,q,b,l]]);
  }
  return tiles;
}
function cubes(label){
  let white='',shade='',black='',rows='';
  for(const [top,right,left] of rosette()){
    white+=poly(top);shade+=poly(right);black+=poly(left);
    rows+=parallels([right[0],right[1]],[right[3],right[2]],4);
  }
  return plate(fill(black,'#000')+fill(shade,'#fff','ig-plane')+ruling(rows,5.5)+
    stroke(white+shade+black,4.5),label,[-297,-274,594,548]);
}

// V · Two equilateral triangles in opposition. The contour in front is never
// stroked. The other vanishes exactly between the trisection points.
function kanizsa(radius=209){
  const tri=[[0,-radius],[root3*radius/2,radius/2],[-root3*radius/2,radius/2]];
  const inv=tri.map(p=>scale(p,-1));
  // Clip both edges of the stroke, not just its centreline. The slanted
  // cuts sit on the *absent* outline; square linecaps would give it away.
  const arms=inv.map((v,i)=>{
    const signed=p=>p[0]*tri[i][0]+p[1]*tri[i][1]+radius*radius/2;
    const chevron=factor=>{
      const a=scale(v,factor);
      const end=j=>{
        const b=scale(inv[(i+j)%3],factor);
        return mix(a,b,signed(a)/(signed(a)-signed(b)));
      };
      return [end(1),a,end(2)];
    };
    return [...chevron(1+13/radius),...chevron(1-13/radius).reverse()];
  });
  return {tri,arms,radius};
}
function kanizsaTriangle(label){
  const {tri,arms,radius}=kanizsa();
  const r=87;
  const arc=tri.map((c,i)=>{
    const tip=j=>xy(mix(c,tri[(i+j)%3],r/(radius*root3)));
    return 'M'+xy(c)+'L'+tip(1)+'A'+r+' '+r+' 0 1 0 '+tip(2)+'Z';
  }).join('');
  return plate(fill(arc,'#000')+fill(arms.map(poly).join(''),'#000','ig-ink-fill'),
    label,[-288,-314,576,548]);
}

// VI · Equal treatment at both crossings; only the eight vertices get hubs.
// Neither of the overlapping squares receives a front/back cue.
function necker(){
  const f=[[-200,-78],[66,-78],[66,188],[-200,188]],b=move(f,[134,-110]);
  return {f,b};
}
function neckerCube(label){
  const {f,b}=necker();
  const edges=poly(f)+poly(b)+f.map((v,i)=>line([v,b[i]])).join('');
  const hubs=[...f,...b].map(v=>'<circle cx="'+v[0]+'" cy="'+v[1]+'" r="18"/>').join('');
  return plate(stroke(edges,13,'#000','ig-ink-stroke')+'<g fill="#fff" stroke="#000" stroke-width="7">'+hubs+'</g>'+
    stroke([...f,...b].map(v=>'M'+xy(add(v,[-5,0]))+'h10').join(''),10),
    label,[-275,-265,550,530],'rotate(12)');
}

// VII · The two handrails and the two flank walls exchange exactly under a
// half-turn. No cast shadows or line weight changes can select a viewpoint.
function schroeder(){
  const path=[[0,0]];
  for(let i=0;i<=5;i++){
    path.push([48*(i+1),i*48]);
    if(i!==5)path.push([48*(i+1),(i+1)*48]);
  }
  const back=move(path,[132,-87]);
  const near=[...path,[288,286],[0,286]];
  const far=near.map(([x,y])=>[420-x,153-y]);
  return {path,back,near,far};
}
function reversibleSteps(label){
  const {path,back,near,far}=schroeder();
  let body=face(near,'black')+face(far,'black');
  for(let i=1;i<path.length;i++){
    const step=[path[i-1],path[i],back[i],back[i-1]];
    const rows=ruling(parallels(step.slice(0,2),step.slice(2).reverse(),8),4);
    body+=face(step,i%2?'paper':'tone',4.5,rows);
  }
  return plate(body,label,[-17,-150,454,453]);
}

// VIII · A sharp four-bar inside its opposite-handed counterpart. The two
// apparent frames never touch. The long side of one face turns into the short
// side of the next at the mitre, rather than forming a valid square tube.
function square(r=208,d=48){
  const a=-r,b=-r+d,c=b+d,f=r,e=r-d,g=e-d;
  return [[[a,b],[b,a],[b,g+d],[g,g+d],[g,c],[e,b],[e,f],[a,f]],
    [[b,a],[f,a],[f,e],[e,f],[e,b],[c,b],[c,g],[b,g+d]],
    [[c,b],[e,b],[g,c],[c,c]],[[b,g+d],[c,g],[g,g],[g,g+d]]];
}
function impossibleSquare(label){
  const box=(r,d)=>{
    const [front,side,cap,base]=square(r,d);
    return face(front,'tone',5,ruling(hatch(front,19,-1),5))+face(side)+face(cap,'black')+face(base);
  };
  return plate(box(208,48)+'<g transform="scale(-1 1)">'+box(83,21)+'</g>',
    label,[-290,-290,580,580],'rotate(-21)');
}

// IX · A long, almost frontal colonnade. A rear row and a nearer row share
// one moulded plinth. Only the middle shaft crosses the near entablature.
// Elliptic bases are centred on their own row, not on the front rail.
function colonnade(){
  // Project the two long sides along (-100,-110). All five pillars have
  // identical dimensions; their bases and upper seats differ only in depth.
  const seat=(x,t)=>[x-100*t,325-110*t];
  const far=[80,234,388].map(x=>seat(x,.84));
  const near=[80,388].map(x=>seat(x,.16));
  return {far,near,top:6,base:325};
}
function impossibleColonnade(label){
  const {far,near,top,base}=colonnade();
  function drum(x,y,r,h){
    const arc='a'+r+' 8 0 0 0 '+(r*2)+' 0';
    return fill('M'+(x-r)+' '+n(y)+'v'+h+arc+'v-'+h+'Z','#000')+
      '<ellipse cx="'+x+'" cy="'+n(y)+'" rx="'+r+'" ry="8" fill="#fff" stroke="#000" stroke-width="4"/>';
  }
  function pillar([x,y]){
    const first=y-258;
    let body=drum(x,y-14,34,12)+drum(x,y-22,27,8);
    const shaft=[[x-21,first],[x+21,first],[x+21,y-24],[x-21,y-24]];
    body+=face(shaft,'tone',4,ruling(parallels([shaft[0],shaft[3]],[shaft[1],shaft[2]],4),4));
    body+=stroke('M'+(x-15)+' '+n(first)+'v234',12)+stroke('M'+(x+12)+' '+n(first)+'v234',7,'#fff');
    return body+drum(x,first-11,26,11)+drum(x,first-33,33,22);
  }
  // Only the visible part of the back wall; the side walls clip the rest.
  const hole=[[37,-22],[400,-22],[351,-76],[-12,-76]];
  const bottom=mix(hole[3],hole[0],28/54);
  const returnEdge=mix(hole[1],hole[0],(49*28/54)/363);
  const inside=face([hole[3],hole[2],hole[1],returnEdge,[351,-48],bottom],'black');
  const ledge=(y,upper)=>{
    const edge=[[0,y],[488,y],[388,y-110],[-100,y-110]];
    const front=[[0,y],[488,y],[488,y+28],[0,y+28]];
    const end=[edge[0],edge[3],add(edge[3],[0,28]),add(edge[0],[0,28])];
    const slab=poly(edge)+(upper?poly(hole):'');
    return face(end,'black')+face(front,'black')+stroke('M0 '+(y+8)+'h488',4,'#fff')+
      fill(slab,'#fff','',' fill-rule="evenodd"')+stroke(slab);
  };
  return plate(ledge(base,false)+pillar(far[0])+pillar(far[2])+near.map(pillar).join('')+
    ledge(top,true)+pillar(far[1])+inside,label,[-122,-126,632,501]);
}

// X · Every tread is one diamond. A circuit of +U, +V, −U, −V gains the
// same rise on *every* move. Its residual horizontal displacement has just
// enough projected height to cancel the rise; the plan cannot close in 3D.
function staircase(){
  const a=36,b=21;
  const runs=[8,7,4,3],total=runs.reduce((s,r)=>s+r,0);
  const dirs=[[a,b],[-a,b],[-a,-b],[a,-b]];
  const rise=2*b*(runs[0]-runs[2])/total;
  const flights=[];
  const diamond=[[0,-b],[a,0],[0,b],[-a,0]];
  let centre=[0,0];
  for(let i=0;i<4;i++){
    const treads=[];
    for(let k=0;k<runs[i];k++){
      treads.push(move(diamond,centre));
      centre=add(centre,[dirs[i][0],dirs[i][1]-rise]);
    }
    flights.push(treads);
  }
  return {flights,rise,end:centre,dirs,a,b};
}
function penroseStaircase(label){
  const {flights,a,b}=staircase();
  const [u,v,x,y]=flights, [south]=x;
  const floor=south[2][1]+138;
  const base=([x])=>[x,floor-Math.abs(x-south[2][0])*b/a];
  const wall=(course,from,to,ink)=>{
    const profile=course.flatMap(t=>[t[from],t[to]]);
    const facePts=[...profile,base(profile.at(-1)),base(profile[0])];
    return face(facePts,ink,4,ruling(hatch(facePts,12,0),4.5));
  };
  let body='';
  // Far courses first. Project the sole of every tread to the *same*
  // plinth baseline so that no receding wall can jut below the silhouette.
  const tower=t=>face([t[3],t[2],t[1],base(t[1]),base(t[3])],'black',3.5)+face(t,'paper',4);
  for(const t of u)body+=tower(t);
  body+=wall(u.slice(1),3,2,'tone');
  for(const t of [...y.slice().reverse(),...v,...x.slice().reverse()])body+=tower(t);
  body+=wall([y[0],...x.slice().reverse()],3,2,'tone')+wall([...v,south],1,2,'black');
  // Cut the long right wall with a receding gallery; all four cut-outs
  // start on the same projected datum, clear of the alternating rise.
  const angle=-Math.atan2(b,a)*180/Math.PI;
  for(let i=0;i<4;i++){
    const dx=(2*i+.35)*a,w=1.26*a,h=29;
    const o=[south[2][0]+dx,floor-dx*b/a-15];
    const cut='M0 0V-'+h+'a'+w/2+' '+w/2+' 0 0 1 '+w+' 0V0Z';
    body+='<g transform="translate('+xy(o)+') skewY('+n(angle)+')">'+fill(cut)+'</g>';
  }
  return plate(body,label,[-162,-40,504,417]);
}

// XI · Two standing posts, joined on their faces by two locally horizontal
// rails. They span the same pair of posts along *perpendicular* plan axes.
// Extending each tenon beyond the post keeps the contact planes visible.
function joinery(){
  const U=[44,24],V=[44,-24],span=7,extra=1.32,thickness=49;
  const beam=(o,width,depth,h)=>{
    const a=add(o,scale(U,-width)),b=add(o,scale(V,depth)),c=add(a,scale(V,depth));
    return {front:[a,o,add(o,[0,h]),add(a,[0,h])],
      side:[o,b,add(b,[0,h]),add(o,[0,h])],top:[o,a,c,b]};
  };
  const fall=[0,-span*U[1]/2-thickness/2],rise=[0,span*U[1]/2-thickness/2];
  const posts=[0,span*U[0]].map(x=>beam([x,-195],1,1,390));
  const forward=beam(add(add(fall,scale(U,span+extra)),scale(V,-1)),span+1+2*extra,1,thickness);
  const backward=beam(add(add(rise,scale(V,-extra)),U),1,span+1+2*extra,thickness);
  return {U,V,span,posts,forward,backward};
}
function impossibleJoinery(label){
  const {posts,forward,backward}=joinery();
  function timber(block){
    const {front,side,top}=block;
    return face(front,'tone',5,ruling(hatch(front,15),4.5))+face(side,'black')+face(top);
  }
  const seam=p=>stroke(line([mix(p[0],p[3],.24),mix(p[1],p[2],.24)]),4,'#fff');
  return plate(posts.map(timber).join('')+timber(backward)+seam(backward.side)+
    timber(forward)+seam(forward.side),label,[-164,-263,636,479]);
}

// XIII · Draw half the solid and turn it exactly 180° for its contradictory
// twin. The two mouth curves and both returns share *the same* endpoints.
// The bore's ellipse is an affine image of a circle, split at opposite ends.
function nutPlan(){
  const u=[252,0],v=[-46,198],w=[34,-78];
  const neg=p=>scale(p,-1);
  const a=neg(add(add(u,v),scale(w,.5))),b=add(a,w),c=add(b,u),j=add(a,u);
  const e=neg(a),f=neg(b),g=neg(c),k=neg(j),r=add(c,add(u,v)),l=neg(r);
  const p=[-116,-100],q=neg(p),t=[87,-55];
  // Quarter-circles: at most 0.028% radial error. Match tangents at their
  // midpoints and where the sweep merges into the return.
  const c4=4*(Math.SQRT2-1)/3;
  const side=(a,b,d)=>[add(a,scale(d,c4)),add(d,scale(a,c4)),d,add(d,scale(b,c4)),add(b,scale(d,c4)),b];
  const half=side(p,q,t);
  const sweep=[[-222,85],add(p,scale(t,-1.36)),p];
  return {u,v,w,a,b,c,j,e,f,g,k,r,l,p,q,half,sweep};
}
function impossibleHexnut(label){
  const {a,b,c,j,e,f,g,k,r,l,p,half,sweep}=nutPlan();
  const neg=p=>scale(p,-1);
  const arc=pts=>'C'+pts.map(xy).join(' ');
  const opening=line([p])+arc(half)+arc(half.map(neg))+'Z';
  const wall=line([a,l,g,k])+arc(sweep)+arc(half)+arc([neg(sweep[1]),neg(sweep[0]),j])+'Z';
  const dark=line([e,r,c,j])+arc(sweep.map(neg))+arc(half.map(neg))+arc([sweep[1],sweep[0],k])+'Z';
  const crown=[a,b,c,j],foot=[e,f,g,k];
  const band=pts=>face(pts,'tone',5,ruling(parallels([pts[0],pts[3]],[pts[1],pts[2]],6),5));
  return plate(fill(dark,'#000')+stroke(dark)+fill(wall)+stroke(wall)+fill(opening)+stroke(opening)+
    band(crown)+band(foot),label,[-324,-317,648,634],'rotate(25)');
}
const renderers={
  'penrose-triangle':triangle, 'impossible-cube':impossibleCube, 'impossible-trident':trident,
  'reversible-cubes':cubes, 'kanizsa-triangle':kanizsaTriangle, 'necker-cube':neckerCube,
  'reversible-steps':reversibleSteps, 'impossible-square':impossibleSquare,
  'impossible-colonnade':impossibleColonnade, 'penrose-staircase':penroseStaircase,
  'impossible-joinery':impossibleJoinery, 'block-triangle':blockTriangle,
  'impossible-hexnut':impossibleHexnut
};
module.exports={
  renderers,cubeRegions,cube,pieces,faces,tribar,rosette,kanizsa,necker,
  schroeder,square,colonnade,staircase,joinery,nutPlan
};
