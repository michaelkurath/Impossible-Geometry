// Framework-backed Liquid/Chromium QA, usable when Ruby/trmnlp is unavailable.
const fs=require('node:fs');
const path=require('node:path');
const {Liquid}=require('liquidjs');
const {chromium}=require('playwright');
const {run,CATALOGUE}=require('../src/transform');
const root=path.resolve(__dirname,'..');
const cache=path.join(root,'.cache');
const output=process.env.PREVIEW_DIR?path.resolve(process.env.PREVIEW_DIR):path.join(root,'previews');
const engine=new Liquid();
const read=name=>fs.readFileSync(path.join(root,'src',name),'utf8');
const layouts=['full','half_horizontal','half_vertical','quadrant'];
const profiles=[
  {name:'og',device:'og'},{name:'x',device:'v2'},{name:'x-portrait',device:'v2',portrait:true},
  {name:'frame',device:'frame',color:true},{name:'frame-portrait',device:'frame',portrait:true,color:true},
];

async function asset(url,file){
  if(fs.existsSync(file))return;
  fs.mkdirSync(path.dirname(file),{recursive:true});
  const result=await fetch(url);
  if(!result.ok)throw new Error(`${url}: ${result.status}`);
  fs.writeFileSync(file,Buffer.from(await result.arrayBuffer()));
}
async function main(){
  fs.mkdirSync(output,{recursive:true});
  await asset('https://trmnl.com/css/3.3.1/plugins.css',path.join(cache,'plugins.css'));
  await asset('https://trmnl.com/js/3.3.1/plugins.js',path.join(cache,'plugins.js'));
  for(const size of [12,16,21])for(const weight of ['Regular','Bold'])
    await asset(`https://trmnl.com/fonts/TRMNL${size}-${weight}.woff2`,path.join(cache,'fonts',`TRMNL${size}-${weight}.woff2`));
  // Relative font URLs become local paths in the QA copy, never plugin source.
  let css=fs.readFileSync(path.join(cache,'plugins.css'),'utf8');
  css=css.replaceAll('url("/fonts/','url("fonts/');
  fs.writeFileSync(path.join(cache,'qa.css'),css);
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--single-process','--no-zygote']});
  const page=await browser.newPage({viewport:{width:2700,height:2700}});
  // Load the large pinned framework once, then re-run its layout pass on
  // each fresh view. This is the same runtime used for the initial render.
  const filename=path.join(cache,'render-'+process.pid+'.html');
  fs.writeFileSync(filename,'<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="qa.css"><script src="plugins.js"></script></head><body class="trmnl" style="margin:0"><div class="screen"></div></body></html>');
  await page.goto('file://'+filename,{waitUntil:'load'});
  const report=[];
  for(const profile of profiles.filter(x=>!process.env.DEVICE_PROFILE||x.name===process.env.DEVICE_PROFILE))for(const layout of layouts)for(const entry of CATALOGUE.filter(x=>!process.env.ARTWORK_ID||x.id===process.env.ARTWORK_ID))for(const language of ['en','de'])for(const note of ['yes','no']){
    const trmnl={plugin_settings:{custom_fields_values:{rotation:'fixed',artwork:entry.id,language,show_explanation:note,frame_finish:process.env.FRAME_FINISH}}};
    const vars={...run({trmnl}),trmnl};
    const markup=await engine.parseAndRender(read('shared.liquid')+read(layout+'.liquid'),vars);
    const view=`<div class="view view--${layout}" id="subject">${markup}</div>`;
    const modifiers={half_vertical:'1Lx1R',half_horizontal:'1Tx1B',quadrant:'2x2'};
    const count=layout==='quadrant'?3:1;
    const blank=`<div class="view view--${layout}"><div class="layout"></div></div>`;
    const content=layout==='full'?view:`<div class="mashup mashup--${modifiers[layout]}">${view}${blank.repeat(count)}</div>`;
    const screenClass=['screen','screen--'+profile.device,
      profile.portrait?'screen--portrait':'',profile.color?'screen--color-6a':''].filter(Boolean).join(' ');
    await page.evaluate(async ({screenClass,content})=>{
      const screen=document.querySelector('.screen');
      screen.className=screenClass;
      screen.innerHTML=content;
      await document.fonts.ready;
      await window.terminalize();
    },{screenClass,content});
    const bounds=await page.evaluate(({expectsColor,frameFull,portrait})=>{
      const root=document.querySelector('#subject');
      const r=root.getBoundingClientRect();
      const art=root.querySelector('.ig-art').getBoundingClientRect();
      const failures=[];
      for(const el of root.querySelectorAll('.layout,.title_bar,.ig-art,.ig-art > svg,.title,.instance,.description,.label')){
        const b=el.getBoundingClientRect();
        if(b.width&&b.height&&(b.top<r.top-1||b.left<r.left-1||b.bottom>r.bottom+1||b.right>r.right+1))failures.push(el.className);
      }
      if(art.height<60||art.width<100)failures.push('art too small');
      const svg=root.querySelector('.ig-art svg');
      if(!svg || !svg.querySelector('polygon,path'))failures.push('SVG missing');
      if(svg){
        const marks=Array.from(svg.querySelectorAll('.ig-plane,.ig-ink-fill,.ig-ink-stroke'));
        if(!marks.length)failures.push('no designated spot ink');
        const chromatic=marks.some(el=>{
          const style=getComputedStyle(el);
          const paint=el.classList.contains('ig-ink-stroke')?style.stroke:style.fill;
          const rgb=(paint.match(/[0-9]+/g)||[]).slice(0,3);
          return rgb.length===3&&new Set(rgb).size>1;
        });
        if(chromatic!==expectsColor)failures.push('wrong ink mode');
        for(const hatch of svg.querySelectorAll('.ig-hatch')){
          if((getComputedStyle(hatch).visibility==='hidden')!==expectsColor)failures.push('wrong hatch mode');
        }
      }
      const label=root.querySelector('.ig-frame-label');
      if(frameFull){
        if(!label||getComputedStyle(label).display==='none')failures.push('missing gallery label');
        else {
          const b=label.getBoundingClientRect();
          if(b.top<r.top||b.left<r.left||b.bottom>r.bottom||b.right>r.right)failures.push('label outside view');
          if(portrait?b.bottom>art.top:b.right>art.left)failures.push('label overlaps art');
          if(label.querySelector('.ig-work').scrollWidth>label.clientWidth+1)failures.push('gallery title clipped');
        }
      }else if(label&&getComputedStyle(label).display!=='none')failures.push('Frame label on another layout/device');
      if(root.querySelector('img'))failures.push('external image dependency');
      for(const el of root.querySelectorAll('.title_bar .title,.title_bar .instance')) {
        if(el.scrollWidth>el.clientWidth+1)failures.push('footer text clipped');
      }
      return {width:r.width,height:r.height,artHeight:art.height,failures};
    },{expectsColor:!!profile.color&&process.env.FRAME_FINISH!=='mono',
       frameFull:profile.device==='frame'&&layout==='full',portrait:!!profile.portrait});
    const name=`${profile.name}-${layout}-${entry.id}-${language}-${note}`;
    report.push({name,...bounds});
    if(language==='en'&&note==='no'&&!process.env.NO_SCREENSHOTS)await page.locator('#subject').screenshot({path:path.join(output,name+'.png')});
  }
  await browser.close();
  fs.rmSync(path.join(cache,'render-'+process.pid+'.html'),{force:true});
  fs.writeFileSync(path.join(output,'render-report.json'),JSON.stringify(report,null,2));
  const failures=report.filter(x=>x.failures.length);
  console.log(`Rendered ${report.length} combinations; ${failures.length} bounds failures.`);
  if(failures.length){console.log(JSON.stringify(failures,null,2));process.exitCode=1;}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
