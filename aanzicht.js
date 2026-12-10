const modelRails={"2567":[[0.2531,0.7438],[]],"2414":[[0.5],[]],"487":[[],[]],"3776":[[],[0.1656]],"2442":[[0.3375,0.65],[]],"1847":[[],[0.4781,0.6969]],"1183":[[],[]],"3317":[[0.5031],[]],"1740":[[0.3375,0.6625],[]],"1789":[[],[0.2781,0.6375,0.75]],"3276":[[0.3312,0.6531],[]],"3504":[[0.5],[]],"3262":[[0.3531],[]],"1167":[[0.3438,0.6562],[]],"1056":[[0.4969],[]],"3359":[[0.3406,0.6594],[0.2594]],"3445":[[],[]],"3337":[[0.3406,0.6625],[]],"1852":[[],[0.35,0.5125,0.675]],"1230":[[0.5],[]],"3309":[[0.4906],[]],"1741":[[],[]],"3799":[[],[0.1562]],"3807":[[0.1844,0.8156],[0.2344]],"2120":[[0.4969],[]],"3476":[[],[0.5062]],"3396":[[0.5031],[0.2875]],"2673":[[],[0.2625]],"3325":[[0.5062],[]],"3794":[[0.3312,0.6312],[]],"2451":[[0.4969],[]],"3382":[[0.5],[]],"3681":[[0.5219],[0.1562]],"3297":[[],[0.2969]],"1744":[[0.35,0.6469],[]],"1845":[[],[0.2687,0.4281,0.5906,0.75]],"1181":[[],[]],"3253":[[0.4969],[]],"1851":[[],[0.3937,0.625]],"3664":[[0.3031,0.7094],[]],"3791":[[0.3312],[]],"1331":[[0.2812,0.4969,0.7156],[]],"1325":[[0.4969],[]],"3345":[[],[0.275]],"3810":[[0.4031,0.7531],[]],"1742":[[],[0.2969]],"1719":[[],[]],"3416":[[],[0.3375]],"2446":[[],[0.5]],"3657":[[0.5938],[]],"1244":[[0.3375,0.6625],[]],"3369":[[0.3406,0.6594],[0.2594]],"3775":[[],[0.1625]],"1849":[[],[]],"1745":[[0.5],[]],"3518":[[0.2031,0.5,0.7937],[]],"3803":[[0.5],[0.1812]],"3754":[[0.5938],[]],"3424":[[0.4906],[]],"1850":[[],[]],"1844":[[],[0.325,0.5125,0.7]],"3650":[[0.4969],[]],"1262":[[0.35,0.6469],[]],"2441":[[0.3438,0.6562],[]],"3737":[[],[]],"1743":[[0.3531],[]],"1177":[[0.4969],[]],"3621":[[0.4531],[]],"1720":[[0.4969],[]],"3548":[[],[]],"1701":[[],[]],"3289":[[0.2594,0.4938,0.7312],[]]};
const doorPanels={Buren:1845,Hattem:1849,Kampen:1789,Meppel:1850,Muiden:1847,Urk:1851,Workum:1844,Zutphen:1852};
function paneFinish(choice,color){
  if(/sandwich/i.test(choice))return 'fill="'+color+'"';
  if(/rabat/i.test(choice))return 'fill="url(#'+(/verticaal/i.test(choice)?'latV':'latH')+')"';
  if(/geen glas/i.test(choice))return 'fill="#e8e5de"';
  if(/mat/i.test(choice))return 'fill="#e8ece8" opacity=".9"';
  if(/chinchilla/i.test(choice))return 'fill="url(#textuur)"';
  return '';
}
function componentDoor(product,controls,W,H,color,sashColor,frameGrain,leafGrain,inside,maskUrl){
  const read=k=>controls.get(k)?.value||'';
  const id=doorPanels[read('door_types')];
  const hasSide=controls.has('positie_van_zijlicht'),hasTop=controls.has('hoogte_bovenlicht');
  const height=Math.max(1,Number(read('prod_external_height_in_mm')));
  const top=hasTop?H*Math.max(.06,Math.min(.7,Number(read('hoogte_bovenlicht'))/height)):0;
  const side=hasSide?W*.32:0,doorW=W-side;
  const sideLeft=hasSide&&(read('positie_van_zijlicht').startsWith('Links')===inside);
  const doorX=sideLeft?side:0;
  const direction=read('prod_draairichting__volgorde').toLowerCase();
  const reverse=direction.includes('rechts')!==direction.includes('naar buiten');
  function panel(key,model,x,y,w,h,choice,leaf){
    const mask=type=>'<mask id="'+key+type+'" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000"><image href="'+maskUrl(type,model)+'" width="1000" height="1000" preserveAspectRatio="none"/></mask>';
    const fill=paneFinish(choice,color);
    const flip=leaf&&(inside!==reverse);
    return '<svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" viewBox="0 0 1000 1000" preserveAspectRatio="none"><defs>'+mask('mask')+mask('pane')+'</defs><g transform="'+(flip?'translate(1000 0) scale(-1 1)':'translate(0 0)')+'"><g mask="url(#'+key+'mask)"><rect width="1000" height="1000" fill="'+color+'"/>'+(frameGrain?'<rect width="1000" height="1000" fill="url(#grain)"/>':'')+(leaf?'<rect x="32" y="20" width="936" height="960" fill="'+sashColor+'"/>':'')+(leaf&&leafGrain?'<rect x="32" y="20" width="936" height="960" fill="url(#grain)"/>':'')+'</g><image href="assets/productstudio/'+model+'-light.webp" width="1000" height="1000" preserveAspectRatio="none"/>'+(fill?'<rect width="1000" height="1000" '+fill+' mask="url(#'+key+'pane)"/>':'')+'</g></svg>';
  }
  let result=panel('deur',id,doorX,top,doorW,H-top,read('type_of_glass'),true);
  if(hasSide)result+=panel('zij',487,sideLeft?0:doorW,0,side,H,read('bottom_type_of_glass'),false);
  if(hasTop)result+=panel('boven',487,doorX,0,doorW,top,read(hasSide?'third_type_of_glass':'bottom_type_of_glass'),false);
  return result;
}
function modelAanzicht(product,controls,color,maskUrl,view="config",prefix="main",sashColor=color,frameGrain=false,leafGrain=frameGrain){
  const value=k=>controls.get(k)?.value||'';
  const w=Math.max(1,Number(value('prod_external_width_in_mm'))||1000), h=Math.max(1,Number(value('prod_external_height_in_mm'))||1000);
  const W=320*Math.min(1,w/h),H=320*Math.min(1,h/w);
  const [xs,ys]=modelRails[product.id]||[[],[]];
  const sx=[0,...xs,1],sy=[0,...ys,1],dx=[...sx],dy=[...sy];
  const division=value('prod_verdeling').match(/(\d+)\s*mm/i);
  const band=Number(value('hoogte_bovenlicht')),bar=Number(value('hart_stijl_vanaf_onderzijde_X'));
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  if(division && xs.length){
    const part=clamp(Number(division[1])/w,.1,.9);
    if(xs.length===1)dx[1]=part;
    else if(/vast.draai|vast\s*\/\s*draai/i.test(product.name)){
      dx[1]=(1-part)/2;dx[2]=1-dx[1];
    }else if(xs.length===2){dx[1]=Math.min(.44,part);dx[2]=1-dx[1];}
    else{dx[1]=Math.min(.38,part);dx[dx.length-2]=1-dx[1];}
  }
  if(ys.length && band>0)dy[1]=clamp(band/h,.08,dy[2]-.05);
  if(ys.length && bar>0)dy[dy.length-2]=clamp(1-bar/h,dy[dy.length-3]+.05,.94);
  const dir=value('prod_draairichting__volgorde').toLowerCase(),side=value('positie_van_zijlicht').toLowerCase();
  const first=(controls.get('prod_draairichting__volgorde')?.options[0]?.value||'').toLowerCase();
  const handed=s=>s.match(/links|rechts/)?.[0];
  const flip=side?side.includes('rechts'):Boolean(handed(first)&&handed(dir)&&handed(first)!==handed(dir));
  const root='assets/productstudio/'+product.id+'-';
  const rect='<rect width="1000" height="1000" ';
  const img=url=>'<image href="'+url+'" width="1000" height="1000" preserveAspectRatio="none"/>';
  const firstPane=value('type_of_glass'),secondPane=value('bottom_type_of_glass');
  const topLight=[3791,3799,3803].includes(product.id);
  const boundary=topLight?(ys[0]||.2):bar>0?clamp(1-bar/h,.05,.95):(ys.at(-1)||.55);
  const coating=(choice,y,height)=>{
    const finish=paneFinish(choice,sashColor);
    return finish?'<rect width="1000" y="'+y+'" height="'+height+'" '+finish+' mask="url(#ruit)"/>':'';
  };
  const panes=secondPane?coating(topLight?secondPane:firstPane,0,boundary*1000)+coating(topLight?firstPane:secondPane,boundary*1000,(1-boundary)*1000):coating(firstPane,0,1000);
  // Position the moving leaves in the original model, before applying divisions or mirroring.
  const leafColumns={1177:[0],1244:[0,2],1262:[1],2567:[0,2],1325:[0],1331:[1,2],3621:[1],3794:[1],3664:[1],3791:[1],3657:[1],3518:[1,2],3807:[1,2],3810:[0,1],3754:[1]};
  const cols=leafColumns[product.id]||xs.map((_,i)=>i).concat(xs.length);
  const sashTop=/bovenlicht/i.test(product.name)&&ys.length?(product.id===2673?0:ys[0]):0;
  const sashBottom=product.id===2673&&ys.length?ys[0]:1;
  const leaves=sashColor===color&&leafGrain===frameGrain?'':cols.map(i=>{
    const inset=16,left=sx[i]*1000+inset,top=sashTop*1000+inset;
    const area='<rect x="'+left+'" y="'+top+'" width="'+((sx[i+1]-sx[i])*1000-2*inset)+'" height="'+((sashBottom-sashTop)*1000-2*inset)+'" ';
    return area+'fill="'+sashColor+'"/>'+(leafGrain?area+'fill="url(#grain)"/>':'');
  }).join('');
  const grain='<pattern id="grain" patternUnits="userSpaceOnUse" width="13" height="128"><path d="M2 0q4 35 0 64t0 64M8 0q-2 42 1 77t-1 51" fill="none" stroke="#483823" opacity=".22" stroke-width="1.1"/></pattern>';
  const texture='<pattern id="textuur" width="11" height="8" patternUnits="userSpaceOnUse"><rect width="11" height="8" fill="#d7e2dd" opacity=".82"/><path d="M0 5q4-6 7-1t6-2" stroke="#f8fbf6" fill="none" stroke-width="1.8"/></pattern>';
  const boards=['latH','latV'].map(key=>'<pattern id="'+key+'" width="60" height="60" patternUnits="userSpaceOnUse"><rect width="60" height="60" fill="'+sashColor+'"/><path d="'+(key==='latH'?'M0 1h60':'M1 0v60')+'" stroke="#575b56" stroke-width="2"/></pattern>').join('');
  const helper='<defs>'+boards+texture+grain+'<mask id="profiel" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000">'+img(maskUrl('mask'))+'</mask><mask id="ruit" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000">'+img(maskUrl('pane'))+'</mask><g id="basis">'+'<g mask="url(#profiel)">'+rect+'fill="'+color+'"/>'+(frameGrain?rect+'fill="url(#grain)"/>':'')+leaves+'</g>'+img(root+'light.webp')+panes+'</g></defs>';
  let cells='';
  for(let y=0;y<sy.length-1;y++)for(let x=0;x<sx.length-1;x++){
    cells+='<svg x="'+dx[x]*W+'" y="'+dy[y]*H+'" width="'+(dx[x+1]-dx[x])*W+'" height="'+(dy[y+1]-dy[y])*H+'" viewBox="'+[sx[x]*1000,sy[y]*1000,(sx[x+1]-sx[x])*1000,(sy[y+1]-sy[y])*1000].join(' ')+'" preserveAspectRatio="none"><use href="#basis"/></svg>';
  }
  const motion=dir && /binnen|buiten/.test(dir)?'<text x="'+W/2+'" y="'+(H+31)+'" text-anchor="middle" fill="#404a44" font-size="9">'+(/buitendraaiend|naar buiten/.test(dir)?'Buitenwaarts':/binnendraaiend|naar binnen/.test(dir)?'Binnenwaarts':'')+'</text>':'';
  const model=Object.hasOwn(doorPanels,value('door_types'))?componentDoor(product,controls,W,H,color,sashColor,frameGrain,leafGrain,view==='interior',maskUrl):'<g transform="'+(flip!==(view==='interior')?'translate('+W+' 0) scale(-1 1)':'translate(0 0)')+'">'+cells+'</g>';
  const facade=view==='facade', measured=view==='config';
  const bounds=measured?'-25 -8 '+(W+38)+' '+(H+43):[(W-380)/2,(H-380)/2,380,380].join(' ');
  let wall='';
  if(facade){
    // Fit the photograph's stone surround to the new opening on all four sides.
    const left=(W-380)/2,top=(H-380)/2;
    const px=[0,68,251,320],py=[0,25,293,320];
    const x=[left,-2,W+2,left+380],y=[top,-2,H+2,top+380];
    for(let row=0;row<3;row++)for(let col=0;col<3;col++){
      if(row===1&&col===1)continue;
      wall+='<svg x="'+x[col]+'" y="'+y[row]+'" width="'+(x[col+1]-x[col]+.2)+'" height="'+(y[row+1]-y[row]+.2)+'" viewBox="'+[px[col],py[row],px[col+1]-px[col],py[row+1]-py[row]].join(' ')+'" preserveAspectRatio="none"><image href="assets/gevelmodellen/487.webp" width="320" height="320"/></svg>';
    }
    wall+='<rect x="-2" y="-2" width="'+(W+4)+'" height="'+(H+4)+'" fill="#948674"/>';
  }
  const dimensions='<g stroke="#8c8063" fill="none" stroke-width=".8"><path d="M0 '+(H+6)+'v6 m0 -3 H'+W+' m0 -3 v6 M-8 0h-6 m3 0 V'+H+' m-3 0 h6"/></g><g fill="#4a514c" font-size="10" text-anchor="middle"><text x="'+W/2+'" y="'+(H+23)+'">'+w+' mm</text><text transform="translate(-15 '+H/2+') rotate(-90)">'+h+' mm</text></g>'+motion;
  const contents=(helper+wall+model+(measured?dimensions:'')).replace(/(id="|url\(#|href="#)(profiel|ruit|basis|grain|latH|latV|textuur|(?:deur|zij|boven)(?:mask|pane))/g,'$1'+prefix+'-$2');
  return '<svg class="liveSvg" xmlns="http://www.w3.org/2000/svg" viewBox="'+bounds+'" role="img" aria-label="'+escapeText(product.name+' · '+w+' bij '+h+' mm · '+dir)+'">'+contents+'</svg>';

}
