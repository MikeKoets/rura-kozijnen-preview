/* RAL Classic display values from ral-colors.
MIT License

Copyright (c) 2022 Ibon Eskudero

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
const ralPalette={"1000":"#CDBA88","1001":"#D0B084","1002":"#D2AA6D","1003":"#F9A800","1004":"#E49E00","1005":"#CB8E00","1006":"#E29000","1007":"#E88C00","1011":"#AF804F","1012":"#DDAF27","1013":"#E3D9C6","1014":"#DDC49A","1015":"#E6D2B5","1016":"#F1DD38","1017":"#F6A950","1018":"#FACA30","1019":"#A48F7A","1020":"#A08F65","1021":"#F6B600","1023":"#F7B500","1024":"#BA8F4C","1026":"#FFFF00","1027":"#A77F0E","1028":"#FF9B00","1032":"#E2A300","1033":"#F99A1C","1034":"#EB9C52","1035":"#908370","1036":"#80643F","1037":"#F09200","2000":"#DD7907","2001":"#BE4E20","2002":"#C63927","2003":"#FA842B","2004":"#E75B12","2005":"#FF2300","2007":"#FFA421","2008":"#F3752C","2009":"#E15501","2010":"#D4652F","2011":"#EC7C25","2012":"#DB6A50","2013":"#954527","2017":"#FA4402","3000":"#AB2524","3001":"#A02128","3002":"#A1232B","3003":"#8D1D2C","3004":"#701F29","3005":"#5E2028","3007":"#402225","3009":"#703731","3011":"#7E292C","3012":"#CB8D73","3013":"#9C322E","3014":"#D47479","3015":"#E1A6AD","3016":"#AC4034","3017":"#D3545F","3018":"#D14152","3020":"#C1121C","3022":"#D56D56","3024":"#F70000","3026":"#FF0000","3027":"#B42041","3028":"#E72512","3031":"#AC323B","3032":"#711521","3033":"#B24C43","4001":"#8A5A83","4002":"#933D50","4003":"#D15B8F","4004":"#691639","4005":"#83639D","4006":"#992572","4007":"#4A203B","4008":"#904684","4009":"#A38995","4010":"#C63678","4011":"#8773A1","4012":"#6B6880","5000":"#384C70","5001":"#1F4764","5002":"#2B2C7C","5003":"#2A3756","5004":"#1D1F2A","5005":"#154889","5007":"#41678D","5008":"#313C48","5009":"#2E5978","5010":"#13447C","5011":"#232C3F","5012":"#3481B8","5013":"#232D53","5014":"#6C7C98","5015":"#2874B2","5017":"#0E518D","5018":"#21888F","5019":"#1A5784","5020":"#0B4151","5021":"#07737A","5022":"#2F2A5A","5023":"#4D668E","5024":"#6A93B0","5025":"#296478","5026":"#102C54","6000":"#327662","6001":"#28713E","6002":"#276235","6003":"#4B573E","6004":"#0E4243","6005":"#0F4336","6006":"#40433B","6007":"#283424","6008":"#35382E","6009":"#26392F","6010":"#3E753B","6011":"#68825B","6012":"#31403D","6013":"#797C5A","6014":"#444337","6015":"#3D403A","6016":"#026A52","6017":"#468641","6018":"#48A43F","6019":"#B7D9B1","6020":"#354733","6021":"#86A47C","6022":"#3E3C32","6024":"#008754","6025":"#53753C","6026":"#005D52","6027":"#81C0BB","6028":"#2D5546","6029":"#007243","6032":"#0F8558","6033":"#478A84","6034":"#7FB0B2","6035":"#1B542C","6036":"#005D4C","6037":"#25E712","6038":"#00F700","7000":"#7E8B92","7001":"#8F999F","7002":"#817F68","7003":"#7A7B6D","7004":"#9EA0A1","7005":"#6B716F","7006":"#756F61","7008":"#746643","7009":"#5B6259","7010":"#575D57","7011":"#555D61","7012":"#596163","7013":"#555548","7015":"#51565C","7016":"#373F43","7021":"#2E3234","7022":"#4B4D46","7023":"#818479","7024":"#474A50","7026":"#374447","7030":"#939388","7031":"#5D6970","7032":"#B9B9A8","7033":"#818979","7034":"#939176","7035":"#CBD0CC","7036":"#9A9697","7037":"#7C7F7E","7038":"#B4B8B0","7039":"#6B695F","7040":"#9DA3A6","7042":"#8F9695","7043":"#4E5451","7044":"#BDBDB2","7045":"#91969A","7046":"#82898E","7047":"#CFD0CF","7048":"#888175","8000":"#887142","8001":"#9C6B30","8002":"#7B5141","8003":"#80542F","8004":"#8F4E35","8007":"#6F4A2F","8008":"#6F4F28","8011":"#5A3A29","8012":"#673831","8014":"#49392D","8015":"#633A34","8016":"#4C2F26","8017":"#44322D","8019":"#3F3A3A","8022":"#211F20","8023":"#A65E2F","8024":"#79553C","8025":"#755C49","8028":"#4E3B2B","8029":"#773C27","9001":"#EFEBDC","9002":"#DDDED4","9003":"#F4F8F4","9004":"#2E3032","9005":"#0A0A0D","9006":"#A5A8A6","9007":"#8F8F8C","9010":"#F7F9EF","9011":"#292C2F","9012":"#FFFDE6","9016":"#F7FBF5","9017":"#2A2D2F","9018":"#CFD3CD","9022":"#9C9C9C","9023":"#7E8182"};
function profileColor(label){
  const ral=label.match(/RAL\s*(\d{4})/i);
  if(ral)return ralPalette[ral[1]];
  const palette={wit:'#e9e7df',creme:'#daceb1',antraciet:'#394045',zwart:'#272829',donkergroen:'#233c32',donkerblauw:'#29384a'};
  return palette[label.toLowerCase().split(' ')[0]];
}
function configuredImage(product,controls,view,prefix){
  const read=k=>controls.get(k)?.value;
  const inside=view==='interior';
  const label=(inside?read('prod_color_inside')||read('aluminum_product_interior_color'):read('prod_color_profile_exterior')||read('aluminum_product_extirior_color'))||'Wit glad';
  const leaf=(!inside&&read('prod_color_moving_part_profile_exterior'))||label;
  const maskUrl=(kind,id=product.id)=>location.protocol==='file:'&&typeof lokaleMaskers!=='undefined'?'data:image/webp;base64,'+lokaleMaskers[id+'-'+kind]:'assets/productstudio/'+id+'-'+kind+'.webp';
  return modelAanzicht(product,controls,profileColor(label)||'#bebbb2',maskUrl,view,prefix,profileColor(leaf)||'#bebbb2',/houtnerf/i.test(label),/houtnerf/i.test(leaf));
}
function glassSection(controls){
  const text=controls.get('type_of_glass').value,spacer=controls.get('spouwbreedte')?.value||'';
  const triple=text.startsWith('HR+++'),double=!triple&&text.startsWith('HR++');
  const spec=text.replace(/^HR\+{2,3}( Isolatieglas)?|^Gelaagd|^Enkel glas/g,'');
  const panes=spec.trim().split(triple?/-sp-/:double?/\s*-\s*/:/^$/).map(section=>{
    const n=section.match(/(\d+)(?:[/.](\d+))?/);
    if(!n)return [4];
    if(n[2])return [Number(n[1][0]),Number(n[2])*.38,Number(n[1][1])];
    return [Number(n[1])];
  });
  const gap=parseInt(spacer)||0;
  let x=0,parts='';
  panes.forEach((layers,i)=>{
    if(i){parts+='<rect x="'+x+'" y="73" width="'+gap+'" height="4" fill="'+(/zwart/i.test(spacer)?'#272b2c':'#818b8c')+'"/>';x+=gap;}
    layers.forEach((width,j)=>{parts+='<rect x="'+x+'" y="21" width="'+width+'" height="58" fill="'+(j===1?(/mat/i.test(text)?'#fff':'#9baea5'):'#bcd9d6')+'" stroke="#79918e" stroke-width=".25"/>';x+=width;});
  });
  return '<svg class="liveSvg" viewBox="0 0 100 100" role="img" aria-label="'+escapeText(text+' '+spacer)+'"><g transform="translate('+((100-x)/2)+' 0)">'+parts+'</g></svg>';
}
// Profile contours in the original square compositions, before presentation cropping.
// The inner path excludes the glass and the gasket. The corner detail is indoors.
const frameContours={
  studio:'M56.5 43.5L340 30 348 33V349L340 350 56.5 339Z M75 62L321 52V327L75 319Z',
  gevel:'M68 49H332V310.5H68Z M87 68H312.5V292H87Z',
  binnen:'M73.5 36H347.5V320H73.5Z M90 52H331V302H90Z',
  detail:'M51 0H171V173L400 197V343L49.5 302Z',
  'studio-2000':'M26 126.5L373 126 377 128V278.5L26 277Z M36 137H363V266.5H36Z',
  'gevel-2000':'M21 109H378.5V274H21Z M33 121.5H366V262H33Z',
  'binnen-2000':'M31 107H374V260H31Z M41.5 117H365.5V250H41.5Z'
};
const tiltMasks={
  studio:['M56 41.6L341 30 348 33V347L341 349.5 56 340Z','M72.5 58L323.5 49V330L72.5 324Z','M90 74.6L307 67.5V311L90 307Z'],
  gevel:['M68 49H332V312.5H68Z','M81 63.5H319V300.5H81Z','M95 77.8H305V287H95Z'],
  binnen:['M72.5 37H348V319.5H72.5Z','M97 61.5H322.5V293H97Z'],
  detail:['M48 0H175V170L400 187V337L48 303Z']
};
function tiltPhoto(view,id,controls){
  const read=key=>controls.get(key).value;
  const [name,label]={exterior:['studio','Draaikiepkozijn'],facade:['gevel','Draaikiepkozijn in de gevel'],interior:['binnen','Draaikiepraam van binnen'],source:['detail','Onderscharnier aan de binnenzijde']}[view];
  const [outer,seam,pane]=tiltMasks[name],inside=!pane;
  const frame=read(inside?'prod_color_inside':'prod_color_profile_exterior');
  const leaf=inside?frame:read('prod_color_moving_part_profile_exterior');
  const flip=inside&&read('prod_draairichting__volgorde').startsWith('Rechts');
  const src='assets/draaikiep/'+name+'.webp';
  const title=escapeText(label+' · '+frame+(frame!==leaf?' · vleugel '+leaf:''));
  const grip=name==='binnen'&&read('prod_kruk').includes('aluminium');
  const handle='M328 165Q333 159 337 165L337.5 206H331V186L328 184Z';
  const layers=inside?[[outer+(seam||'')+(grip?handle:''),frame]]:[[outer+seam,frame],[seam+pane,leaf]];
  if(grip)layers.push([handle,'Aluminium']);
  return framePhoto(src,title,id,layers,1,flip);
}
function fixedFramePhoto(name,alt,finish,id){
  const crop={'studio-2000':1.15,'gevel-2000':1.085,'binnen-2000':1.065}[name]||1;
  return framePhoto('assets/vast/'+name+'.webp',escapeText(alt+' · '+finish),id,[[frameContours[name],finish]],crop);
}
function framePhoto(src,title,prefix,layers,crop=1,flip=false){
  const photo='<image href="'+src+'" width="400" height="400"/>';
  const overlay=layers.map(([path,finish],i)=>{
    if(finish==='Wit glad')return '';
    const id=prefix+i,color=finish==='Aluminium'?'#aab0b2':profileColor(finish);
    if(!color)return '';
    // Preserve photographic shading and brighter bevels while remapping the white profile.
    const channels=['R','G','B'].map((channel,i)=>{
      const value=parseInt(color.slice(1+i*2,3+i*2),16)/255;
      const curve=Array.from({length:17},(_,j)=>{
        const x=j/16;
        return Math.min(1,value*Math.pow(x/.88,1.55)+Math.max(0,x-.92)*1.6).toFixed(3);
      });
      return '<feFunc'+channel+' type="table" tableValues="'+curve.join(' ')+'"/>';
    }).join('');
    return `    <defs>
      <clipPath id="${id}-frame"><path clip-rule="evenodd" d="${path}"/></clipPath>
      <filter id="${id}-finish" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%">
        <feColorMatrix type="saturate" values="0"/><feComponentTransfer>${channels}</feComponentTransfer>
      </filter>
      <pattern id="${id}-grain" patternUnits="userSpaceOnUse" width="6" height="51">
        <path d="M1 0Q3 12 1 25T1 51M4 0Q3 16 4 25T4 51" stroke="#382611" stroke-width=".55" fill="none" opacity=".19"/>
      </pattern>
    </defs>
      <g clip-path="url(#${id}-frame)"><g filter="url(#${id}-finish)">${photo}</g>
      ${/houtnerf/i.test(finish)?'<rect width="400" height="400" fill="url(#'+id+'-grain)"/>':''}</g>
`;
  }).join('');
  if(!overlay&&!flip)return '<img class="galleryRaster fixedPhoto" src="'+src+'" alt="'+title+'">';
  return `<svg class="galleryRaster fixedPhoto" viewBox="0 0 400 400" role="img" aria-label="${title}">
    <g transform="translate(${flip?400:0} ${200*(1-crop)}) scale(${flip?-1:1} ${crop})">${photo}${overlay}</g></svg>`;
}
function studioModel(id){return id===487||id===1181;}
function openProductGallery(views,initial,render,onReturn){
  const dialog=document.createElement('dialog');
  dialog.className='photoDialog';
  dialog.setAttribute('aria-labelledby','photoTitle');
  dialog.innerHTML=`
    <div class="photoSheet">
      <button class="photoClose" type="button" aria-label="Galerij sluiten" autofocus></button>
      <div class="photoStrip" tabindex="0" role="group" aria-label="Productafbeeldingen"></div>
      <div class="photoDots"></div>
      <div class="photoFooter">
        <div><strong id="photoTitle"></strong><span class="photoCount" aria-live="polite"></span></div>
        <div class="photoNav">
          <button type="button" aria-label="Vorige afbeelding"></button>
          <button type="button" aria-label="Volgende afbeelding"></button>
        </div>
        <button type="button" class="photoReturn">Terug naar product</button>
      </div>
    </div>`;
  const strip=dialog.querySelector('.photoStrip'),dots=dialog.querySelector('.photoDots');
  const [prev,next]=dialog.querySelectorAll('.photoNav button');
  dialog.querySelector('#photoTitle').textContent=document.querySelector('.productTitle').textContent;
  let index=initial;
  function update(i,move=true){
    const previous=strip.children[index];
    if(previous&&i!==index){
      previous.classList.remove('magnified');
      previous.setAttribute('aria-pressed','false');
      previous.scrollTo(0,0);
    }
    index=(i+views.length)%views.length;
    if(move)strip.scrollLeft=index*strip.clientWidth;
    for(let n=0;n<views.length;n++){
      dots.children[n].setAttribute('aria-current',String(n===index));
      strip.children[n].setAttribute('aria-hidden',String(n!==index));
      strip.children[n].tabIndex=n===index?0:-1;
    }
    dialog.querySelector('.photoCount').textContent=views[index][1]+' · '+(index+1)+' / '+views.length;
  }
  views.forEach(([key,title],i)=>{
    const slide=document.createElement('div');slide.className='photoPane';
    slide.innerHTML=render(key,'large-'+key);
    slide.setAttribute('role','button');slide.setAttribute('aria-label',title+' inzoomen');
    slide.setAttribute('aria-pressed','false');
    slide.onclick=e=>{
      const r=slide.getBoundingClientRect();
      const magnified=slide.classList.toggle('magnified');
      slide.setAttribute('aria-pressed',String(magnified));
      const x=e.detail?e.clientX-r.left:r.width/2,y=e.detail?e.clientY-r.top:r.height/2;
      slide.scrollTo(magnified?2*x-r.width/2:0,magnified?2*y-r.height/2:0);
    };
    slide.onkeydown=e=>{
      if(e.key==='Enter'||e.key===' '){e.preventDefault();slide.click();}
    };
    strip.append(slide);
    const dot=document.createElement('button');dot.type='button';
    dot.setAttribute('aria-label',title+' tonen');dot.onclick=()=>update(i);dots.append(dot);
  });
  prev.onclick=()=>update(index-1);next.onclick=()=>update(index+1);
  strip.onscroll=()=>{
    if(!strip.clientWidth)return;
    const i=Math.round(strip.scrollLeft/strip.clientWidth);
    if(i!==index&&i>=0&&i<views.length)update(i,false);
  };
  dialog.onkeydown=e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      const paneFocused=document.activeElement===strip.children[index];
      e.preventDefault();update(index+(e.key==='ArrowRight'?1:-1));
      if(paneFocused)strip.children[index].focus({preventScroll:true});
    }
  };
  dialog.querySelector('.photoClose').onclick=dialog.querySelector('.photoReturn').onclick=()=>dialog.close();
  dialog.onclick=e=>{if(e.target===dialog)dialog.close();};
  const resize=new ResizeObserver(()=>{if(dialog.open)update(index);});
  dialog.onclose=()=>{
    resize.disconnect();dialog.remove();document.documentElement.classList.remove('viewingPhotos');
    onReturn(index);
  };
  document.body.append(dialog);document.documentElement.classList.add('viewingPhotos');
  dialog.showModal();update(initial);resize.observe(strip);
}
function productViewer(product,controls){
  const fig=document.querySelector('.productPhoto'),drawing=fig.querySelector('.drawing'),caption=$('measures');
  const arch=architecture(product);
  const special=studioModel(product.id);
  if(special)document.body.classList.add('studioModel');
  const views=special?[['exterior','Product'],['facade','In de gevel'],['interior','Binnen'],['source','Detail'],['config','Op maat']]:arch?[['exterior','Studio'],['facade','In de gevel'],['interior','Binnen'],['source','Detail'],['config','Op maat']]:[['photo','Product'],['section','Glasopbouw'],['scene','Glasdetail']];
  const tabs=document.createElement('div');
  tabs.className='imageTabs galleryViews finishViews';
  tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Productaanzicht kiezen');
  tabs.innerHTML=views.map(([key,title])=>'<button type="button" data-view="'+key+'"><span class="viewImage" aria-hidden="true"></span><span>'+title+'</span></button>').join('');
  fig.append(tabs);
  const stack=document.createElement('div');stack.className='modelStack';
  drawing.querySelector('img').hidden=true;drawing.append(stack);
  let mode=arch?(query.has('bewerken')?'config':'exterior'):'photo';
  stack.classList.add('galleryTrack');
  stack.id='productImages';
  stack.setAttribute('role','group');stack.setAttribute('aria-label','Productafbeeldingen');
  stack.tabIndex=0;
  const slides=views.map(([key,title])=>{
    const slide=document.createElement('div');slide.className='gallerySlide';slide.dataset.shot=key;slide.setAttribute('role','group');slide.setAttribute('aria-label',title);stack.append(slide);return slide;
  });
  const pager=document.createElement('div');pager.className='galleryPager';
  pager.innerHTML='<button type="button" aria-controls="productImages" aria-label="Vorige afbeelding"></button><span aria-live="polite"></span><button type="button" aria-controls="productImages" aria-label="Volgende afbeelding"></button>';
  tabs.before(pager);
  const [previous,next]=pager.querySelectorAll('button');
  let captions={};
  function show(index,scroll=true){
    mode=views[index][0];drawing.dataset.view=mode;
    if(scroll)stack.scrollLeft=index*stack.clientWidth;
    const active=tabs.children[index];
    for(const [i,button] of Array.from(tabs.children).entries()){
      button.setAttribute('aria-pressed',String(i===index));
      slides[i].setAttribute('aria-hidden',String(i!==index));
    }
    const rect=active.getBoundingClientRect(),rail=tabs.getBoundingClientRect();
    if(rect.left<rail.left)tabs.scrollLeft+=rect.left-rail.left-2;
    else if(rect.right>rail.right)tabs.scrollLeft+=rect.right-rail.right+2;
    previous.disabled=index===0;next.disabled=index===views.length-1;
    pager.querySelector('span').textContent=(index+1)+' / '+views.length;
    caption.textContent=captions[mode]||'';caption.hidden=!caption.textContent;
  }
  const current=()=>views.findIndex(([key])=>key===mode);
  previous.onclick=()=>show(Math.max(0,current()-1));
  next.onclick=()=>show(Math.min(views.length-1,current()+1));
  stack.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    e.preventDefault();
    show(e.key==='Home'?0:e.key==='End'?views.length-1:Math.max(0,Math.min(views.length-1,current()+(e.key==='ArrowRight'?1:-1))));
  };
  stack.onscroll=()=>{
    if(!stack.clientWidth)return;
    const index=Math.max(0,Math.min(views.length-1,Math.round(stack.scrollLeft/stack.clientWidth)));
    if(index!==current())show(index,false);
  };
  new ResizeObserver(()=>show(current())).observe(stack);
  let renderLarge;
  drawing.addEventListener('open-gallery',()=>{
    if(renderLarge&&!drawing.classList.contains('inDepth')&&!document.querySelector('.photoDialog')){
      openProductGallery(views,current(),renderLarge,i=>show(i));
    }
  });
  stack.onclick=()=>drawing.dispatchEvent(new Event('open-gallery'));
  function paint(){
    const [width,height]=special?dimensionKeys.map(k=>Number(controls.get(k).value)):[];
    const standard=special&&height===1000&&[1000,2000].includes(width)&&
      !/mat|geen glas|rabat|sandwich|chinchilla/i.test(controls.get('type_of_glass').value)&&controls.get('prod_profile_types').value==='Vlak profiel'&&controls.get('ventilation_grille').value==='Nee';
    function render(view,prefix){
      if(prefix.startsWith('large-')&&drawing.studioShot?.(view))return drawing.studioShot(view);
      const inside=view==='interior'||view==='source';
      const finish=controls.get(inside?'prod_color_inside':'prod_color_profile_exterior')?.value;
      if(product.id===1181&&view!=='config'){
        const clearGlass=!/mat|geen glas|rabat|sandwich|chinchilla/i.test(controls.get('type_of_glass').value);
        const matching=width===1000&&height===1000&&clearGlass&&controls.get('ventilation_grille').value==='Nee'&&controls.get('prod_profile_types').value==='Vlak profiel';
        if(view==='source'||(matching&&profileColor(finish)&&(inside||profileColor(controls.get('prod_color_moving_part_profile_exterior').value))))return tiltPhoto(view,prefix,controls);
      }
      if(product.id===487&&view!=='config'&&(standard||view==='source')&&profileColor(finish)){
        const [name,alt]={exterior:['studio','Vast kozijn van buiten gezien'],facade:['gevel','Vast kozijn in een lichte bakstenen gevel'],interior:['binnen','Binnenzijde met uitzicht op de tuin'],source:['detail','Profielhoek en glasafdichting aan de binnenzijde']}[view];
        const wide=width===2000&&view!=='source';
        return fixedFramePhoto(name+(wide?'-2000':''),alt+(wide?' · 2000 × 1000 mm':''),finish,prefix);
      }
      if(view==='section')return glassSection(controls);
      if(view==='source')return configuredImage(product,controls,'detail',prefix);
      if(view==='scene'||view==='photo'){
        const src=productImage(product);
        if(view==='scene')return '<svg class="liveSvg" viewBox="22 38 56 56" role="img" aria-label="Detail van '+escapeText(product.name)+'"><image width="100" height="100" href="'+src+'"/></svg>';
        return '<img class="galleryRaster '+view+'" src="'+src+'" alt="'+escapeText(product.name)+'">';
      }
      return configuredImage(product,controls,view,prefix);
    }
    renderLarge=render;
    for(const [i,button] of Array.from(tabs.children).entries()){
      const key=button.dataset.view;
      slides[i].innerHTML=render(key,'slide-'+key);
      button.firstElementChild.innerHTML=render(key,'thumb-'+key);
    }
    captions={scene:'Glasdetail · '+product.name,source:'Profielhoek · buitenzijde',section:[controls.get('type_of_glass')?.value,controls.get('spouwbreedte')?.value].filter(Boolean).join(' · ')};
    if(special)captions.source='Profielhoek binnen · '+controls.get('prod_color_inside').value;
    const unknown='De kleur op aanvraag wordt met u afgestemd.';
    if(/in overleg/i.test(controls.get('prod_color_inside')?.value||''))captions.interior=unknown;
    if([controls.get('prod_color_profile_exterior'),controls.get('prod_color_moving_part_profile_exterior')].some(c=>/in overleg/i.test(c?.value)))for(const view of ['exterior','facade','config'])captions[view]=unknown;
    show(current());drawing.dispatchEvent(new Event('studio-update'));
  }
  tabs.onclick=event=>{const b=event.target.closest('button[data-view]');if(b)show(views.findIndex(([key])=>key===b.dataset.view));};
  return field=>{
    if(field&&field.name!=='qty'){
      if(!arch)mode='section';
      else if((/draairichting|prod_kruk/.test(field.name))||/color_inside|interior_color/.test(field.name))mode='interior';
      else if(mode==='scene'||mode==='source'||(mode==='interior'&&/exterior|extirior/.test(field.name)))mode='exterior';
    }
    paint();
  };
}

// Non-configurable products share the same zoom dialog and keyboard controls.
function staticProductGallery(p){
  const figure=document.querySelector('.productLayout .productPhoto');
  if(architecture(p)){
    // This catalogue model has no orderable configuration. Its sample is view-only.
    const controls=new Map(Object.entries({prod_external_width_in_mm:'1600',prod_external_height_in_mm:'1200',prod_color_profile_exterior:'Wit glad',prod_color_inside:'Wit glad',type_of_glass:'Dubbel glas HR++'}).map(([k,value])=>[k,{value}]));
    figure.classList.add('sampleGallery');
    figure.innerHTML='<div class="drawing"><img src="'+productImage(p)+'" alt=""></div><figcaption id="measures"></figcaption><p class="sampleNote">Modelvoorbeeld · uitvoering en maten in overleg</p>';
    const paint=productViewer(p,controls),drawing=figure.querySelector('.drawing');
    const bar=document.createElement('div');bar.className='viewerTools';
    bar.innerHTML='<button type="button" aria-haspopup="dialog">Vergroten</button><button type="button" aria-pressed="false">Bekijk in 3D</button>';
    figure.querySelector('.galleryPager').after(bar);
    bar.firstElementChild.onclick=()=>drawing.dispatchEvent(new Event('open-gallery'));
    installStudio(p,controls,drawing,bar.lastElementChild,bar);paint();return;
  }
  const views=[['product','Product'],architecture(p)?['facade','In de gevel']:['detail','Detail']];
  const render=key=>{
    const alt=escapeText(productHeading(p));
    if(key==='detail')return '<svg viewBox="50 28 50 50" role="img" aria-label="'+alt+' · detail"><image href="'+productImage(p)+'" width="100" height="100"/></svg>';
    const src=key==='facade'?'assets/gevelmodellen/'+p.id+'.webp?v=70':productImage(p);
    return '<img src="'+src+'" alt="'+alt+'">';
  };
  figure.classList.add('staticGallery');
  figure.innerHTML='<button class="staticShot" type="button" aria-label="Productafbeelding vergroten" aria-haspopup="dialog">'+render('product')+'</button><div class="viewerTools"><button type="button" aria-haspopup="dialog">Vergroten</button><button type="button" aria-haspopup="dialog">'+views[1][1]+'</button></div>';
  for(const [i,button] of [...figure.querySelectorAll('button')].entries()){
    button.onclick=()=>openProductGallery(views,i===2?1:0,render,()=>button.focus({preventScroll:true}));
  }
}
