const modelRails={"2567":[[0.2531,0.7438],[]],"2414":[[0.5],[]],"487":[[],[]],"3776":[[],[0.1656]],"2442":[[0.3375,0.65],[]],"1847":[[],[0.4781,0.6969]],"1183":[[],[]],"3317":[[0.5031],[]],"1740":[[0.3375,0.6625],[]],"1789":[[],[0.2781,0.6375,0.75]],"3276":[[0.3312,0.6531],[]],"3504":[[0.5],[]],"3262":[[0.3531],[]],"1167":[[0.3438,0.6562],[]],"1056":[[0.4969],[]],"3359":[[0.3406,0.6594],[0.2594]],"3445":[[],[]],"3337":[[0.3406,0.6625],[]],"1852":[[],[0.35,0.5125,0.675]],"1230":[[0.5],[]],"3309":[[0.4906],[]],"1741":[[],[]],"3799":[[],[0.1562]],"3807":[[0.1844,0.8156],[0.2344]],"2120":[[0.4969],[]],"3476":[[],[0.5062]],"3396":[[0.5031],[0.2875]],"2673":[[],[0.2625]],"3325":[[0.5062],[]],"3794":[[0.3312,0.6312],[]],"2451":[[0.4969],[]],"3382":[[0.5],[]],"3681":[[0.5219],[0.1562]],"3297":[[],[0.2969]],"1744":[[0.35,0.6469],[]],"1845":[[],[0.2687,0.4281,0.5906,0.75]],"1181":[[],[]],"3253":[[0.4969],[]],"1851":[[],[0.3937,0.625]],"3664":[[0.3031,0.7094],[]],"3791":[[0.3312],[]],"1331":[[0.2812,0.4969,0.7156],[]],"1325":[[0.4969],[]],"3345":[[],[0.275]],"3810":[[0.4031,0.7531],[]],"1742":[[],[0.2969]],"1719":[[],[]],"3416":[[],[0.3375]],"2446":[[],[0.5]],"3657":[[0.5938],[]],"1244":[[0.3375,0.6625],[]],"3369":[[0.3406,0.6594],[0.2594]],"3775":[[],[0.1625]],"1849":[[],[]],"1745":[[0.5],[]],"3518":[[0.2031,0.5,0.7937],[]],"3803":[[0.5],[0.1812]],"3754":[[0.5938],[]],"3424":[[0.4906],[]],"1850":[[],[]],"1844":[[],[0.325,0.5125,0.7]],"3650":[[0.4969],[]],"1262":[[0.35,0.6469],[]],"2441":[[0.3438,0.6562],[]],"3737":[[],[]],"1743":[[0.3531],[]],"1177":[[0.4969],[]],"3621":[[0.4531],[]],"1720":[[0.4969],[]],"3548":[[],[]],"1701":[[],[]],"3289":[[0.2594,0.4938,0.7312],[]]};
function modelAanzicht(product,controls,color,maskUrl){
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
  const matte=/mat/i.test(value('type_of_glass')),empty=/geen glas/i.test(value('type_of_glass'));
  const helper='<defs><mask id="profiel" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000">'+img(maskUrl('mask'))+'</mask><mask id="ruit" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000">'+img(maskUrl('pane'))+'</mask><g id="basis">'+rect+'fill="'+color+'" mask="url(#profiel)"/>'+img(root+'light.webp')+((matte||empty)?rect+'fill="#e1e6e3" opacity="'+(empty?1:.78)+'" mask="url(#ruit)"/>':'')+'</g></defs>';
  let cells='';
  for(let y=0;y<sy.length-1;y++)for(let x=0;x<sx.length-1;x++){
    cells+='<svg x="'+dx[x]*W+'" y="'+dy[y]*H+'" width="'+(dx[x+1]-dx[x])*W+'" height="'+(dy[y+1]-dy[y])*H+'" viewBox="'+[sx[x]*1000,sy[y]*1000,(sx[x+1]-sx[x])*1000,(sy[y+1]-sy[y])*1000].join(' ')+'" preserveAspectRatio="none"><use href="#basis"/></svg>';
  }
  const motion=dir && /binnen|buiten/.test(dir)?'<text x="'+W/2+'" y="'+(H+31)+'" text-anchor="middle" fill="#404a44" font-size="9">'+(/buitendraaiend|naar buiten/.test(dir)?'Buitenwaarts':/binnendraaiend|naar binnen/.test(dir)?'Binnenwaarts':'')+'</text>':'';
  return '<svg class="liveSvg" xmlns="http://www.w3.org/2000/svg" viewBox="-25 -8 '+(W+38)+' '+(H+43)+'" role="img" aria-label="'+escapeText(product.name+' · '+w+' bij '+h+' mm · '+dir)+'">'+helper+'<g transform="'+(flip?'translate('+W+' 0) scale(-1 1)':'translate(0 0)')+'">'+cells+'</g><g stroke="#8c8063" fill="none" stroke-width=".8"><path d="M0 '+(H+6)+'v6 m0 -3 H'+W+' m0 -3 v6 M-8 0h-6 m3 0 V'+H+' m-3 0 h6"/></g><g fill="#4a514c" font-size="10" text-anchor="middle"><text x="'+W/2+'" y="'+(H+23)+'">'+w+' mm</text><text transform="translate(-15 '+H/2+') rotate(-90)">'+h+' mm</text></g>'+motion+'</svg>';
}
