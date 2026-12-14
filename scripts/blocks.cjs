const {add:addPoint, mix, poly, line, plate, stroke, fill, ruling, hatch} = require('./print.cjs');
// The three positive-axis runs close in projection only. In model space
// their net displacement is (3,3,3), so the last cube cannot meet the first.
const blockSteps=[[72,24*Math.sqrt(3)],[-72,24*Math.sqrt(3)],[0,-48*Math.sqrt(3)]];
const sideOf=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
const signedArea=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0];},0)/2;
function halfPlane(poly,a,b,sign) {
  const out=[];
  for(let i=0;i<poly.length;i++){
    const u=poly[i],v=poly[(i+1)%poly.length];
    const du=sign*sideOf(a,b,u),dv=sign*sideOf(a,b,v);
    const inside=du>=-1e-7,nextInside=dv>=-1e-7;
    if(inside)out.push(u);
    if(inside!==nextInside){
      const t=du/(du-dv);
      out.push([u[0]+t*(v[0]-u[0]),u[1]+t*(v[1]-u[1])]);
    }
  }
  return out;
}
function minusConvex(poly,mask){
  const pieces=[];
  for(let i=0;i<mask.length&&poly.length;i++){
    const a=mask[i],b=mask[(i+1)%mask.length];
    const outside=halfPlane(poly,a,b,-1);
    if(Math.abs(signedArea(outside))>1e-4)pieces.push(outside);
    poly=halfPlane(poly,a,b,1);
  }
  return pieces;
}
function subtractSegment(segment,mask){
  const [a,b]=segment;
  let low=0,high=1;
  for(let i=0;i<mask.length;i++){
    const u=mask[i],v=mask[(i+1)%mask.length];
    const s=sideOf(u,v,a), t=sideOf(u,v,b);
    if(s<-1e-6&&t<-1e-6)return [segment];
    if(s<-1e-6||t<-1e-6){
      const hit=s/(s-t);
      if(s<0)low=Math.max(low,hit);else high=Math.min(high,hit);
      if(low>=high-1e-7)return [segment];
    }
  }
  const lerp=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  return [...(low>1e-6?[[a,lerp(low)]]:[]),...(high<1-1e-6?[[lerp(high),b]]:[])];
}
function blockGeometry() {
  const cubes=[];
  let o=[0,0];
  const [u,v,w]=blockSteps;
  const neg=p=>p.map(x=>-x);
  // Camera looks down the (+1,+1,+1) model-space diagonal. Coordinates
  // are anchored at each cube's nearest vertex; visible edges go away
  // along the three negative axes. Everything uses unit cube edges.
  const [a,b,d]=[u,v,w].map(neg);
  for(const dir of blockSteps)for(let i=0;i<3;i++){
    const c=o, aa=addPoint(o,a),bb=addPoint(o,b),dd=addPoint(o,d);
    const ab=addPoint(aa,b),ad=addPoint(aa,d),bd=addPoint(bb,d);
    const faces=[[c,aa,ab,bb],[c,aa,ad,dd],[c,bb,bd,dd]];
    const hull=[aa,ab,bb,bd,dd,ad];
    if(signedArea(hull)<0)hull.reverse();
    cubes.push({faces,hull});
    o=addPoint(o,dir);
  }
  return {cubes,end:o};
}

// Build the visible planar fragments first, then engrave their *original*
// edges. Cutting masks never acquire an outline. White joints in the black
// faces keep all nine blocks legible, even with no colour and at small sizes.
function blockTriangle(label){
  const {cubes}=blockGeometry();
  const surface=['','',''],edges=new Map(), black=[];
  let rows='';
  for(const [i,cube] of cubes.entries()){
    const masks=[1,2].map(j=>cubes[(i+j)%cubes.length].hull);
    for(const [j,face] of cube.faces.entries()){
      const pieces=masks.reduce((r,m)=>r.flatMap(p=>minusConvex(p,m)),[face]);
      for(const piece of pieces){
        surface[j]+=poly(piece);
        if(j===0)rows+=hatch(piece,18,0);
        if(j===1)black.push(piece);
      }
      for(let k=0;k<face.length;k++){
        const e=[face[k],face[(k+1)%face.length]];
        const visible=masks.reduce((r,m)=>r.flatMap(l=>subtractSegment(l,m)),[e]);
        for(const segment of visible){
          const key=segment.map(a=>a.map(v=>Math.round(v*100)).join(',')).sort().join(';');
          edges.set(key,segment);
        }
      }
    }
  }
  const inBlack=p=>black.some(face=>face.every((v,i)=>
    sideOf(v,face[(i+1)%face.length],p)*Math.sign(signedArea(face))>-1e-5));
  let outlines='',knockouts='';
  for(const [a,b] of edges.values()){
    const normal=[(b[1]-a[1])/100,(a[0]-b[0])/100];
    const mid=mix(a,b,.5);
    if(inBlack(addPoint(mid,normal)) && inBlack(addPoint(mid,normal.map(x=>-x))))
      knockouts+=line([mix(a,b,.065),mix(a,b,.935)]);
    else outlines+=line([a,b]);
  }
  const body=fill(surface[0],'#fff','ig-plane ig-seal',' stroke="#fff" stroke-width="1.5"')+
    ruling(rows,6)+fill(surface[1],'#000','',' stroke="#000" stroke-width="1.5"')+
    fill(surface[2])+stroke(knockouts,5,'#fff')+'<g stroke-linecap="round">'+stroke(outlines,5.5)+'</g>';
  // A downward point, unlike the upright continuous tribar.
  return plate(body,label,[-98,-87,446,390],'rotate(-30)');
}
module.exports={blockTriangle,blockSteps,blockGeometry,minusConvex,signedArea};
