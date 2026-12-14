// Flat inks, no IDs, fonts, filters, clipping references or raster dependencies.
// Every dark mark is geometry; the middle value prints as ruled lines or one ink.
const n = value => Number(value.toFixed(2));
const xy = p => p.map(n).join(' ');
const add = (a,b) => [a[0]+b[0],a[1]+b[1]];
const scale = (a,t) => [a[0]*t,a[1]*t];
const mix = (a,b,t) => add(scale(a,1-t),scale(b,t));
const move = (pts,d) => pts.map(p=>add(p,d));
const poly = pts => 'M'+pts.map(xy).join(' ')+'Z';
const line = pts => 'M'+pts.map(xy).join(' ');
const klass = k => k ? ' class="'+k+'"' : '';
const stroke = (d,width=5,color='#000',k='') => d
  ? '<path'+klass(k)+' d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+width+'"/>':'';
const fill = (d,color='#fff',k='',attr='') =>
  '<path'+klass(k)+' d="'+d+'" fill="'+color+'"'+attr+'/>';
const plate = (body,label,bounds,transform='') =>
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+bounds.map(n).join(' ')+
  '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="'+label+'">'+
  '<g stroke-linejoin="round"'+(transform?' transform="'+transform+'"':'')+'>'+
  body+'</g></svg>\n';

// Intersect x + slope*y = constant with a simple, possibly concave face.
// Half-open edge tests count each vertex once. Parallel rows are continuous
// across adjacent faces, including the fragments cut by the block triangle.
function hatch(polygon,pitch=18,slope=1) {
  const offsets=polygon.map(([x,y])=>x+slope*y);
  const high=Math.max(...offsets);
  let d='';
  for(let c=Math.ceil(Math.min(...offsets)/pitch)*pitch; c<high; c+=pitch){
    const hits=[];
    for(let i=0;i<polygon.length;i++){
      const j=(i+1)%polygon.length, a=offsets[i], b=offsets[j];
      if((a<=c&&b>c)||(b<=c&&a>c)) hits.push(mix(polygon[i],polygon[j],(c-a)/(b-a)));
    }
    hits.sort((a,b)=>a[1]-b[1]);
    for(let i=1;i<hits.length;i+=2)if(xy(hits[i-1])!==xy(hits[i]))d+=line([hits[i-1],hits[i]]);
  }
  return d;
}
const ruling = (d,width=5) => stroke(d,width,'#000','ig-hatch');
function face(p,ink='paper',width=5,rows=null){
  const d=poly(p);
  const tone=ink==='tone';
  return fill(d,ink==='black'?'#000':'#fff',tone?'ig-plane':'')+
    (tone?(rows??ruling(hatch(p))):'')+(width?stroke(d,width):'');
}
function parallels(a,b,count,margin=0){
  let d='';
  for(let i=1;i<=count;i++){
    const t=margin+(1-2*margin)*i/(count+1);
    d+=line(a.map((p,j)=>mix(p,b[j],t)));
  }
  return d;
}
module.exports={n,xy,add,scale,mix,move,poly,line,stroke,fill,plate,hatch,ruling,face,parallels};
