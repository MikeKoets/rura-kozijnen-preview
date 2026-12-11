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
// The same glass masks are shared by the live preview, gallery and order summary.
function glassLighting(mask,view,w,h){
  if(view==='overlay')return '<rect width="1000" height="1000" fill="#00ff00" mask="url(#'+mask+')"/>';
  const indoor=view==='interior',room=view==='facade';
  const src=indoor?'tuinlicht':'woonlicht';
  const cw=Math.max(1000,1000*h/w),ch=Math.max(1000,1000*w/h);
  const scene=indoor||room?'<image href="assets/sfeer/'+src+'.webp" x="'+(1000-cw)/2+'" y="'+(1000-ch)/2+'" width="'+cw+'" height="'+ch+'" preserveAspectRatio="none"/>':'<rect width="1000" height="1000" fill="#dad6cf"/>';
  return '<g mask="url(#'+mask+')">'+scene+'<rect width="1000" height="1000" fill="url(#glans)" opacity="'+(indoor?.13:room?.28:1)+'"/></g>';
}
function componentDoor(product,controls,W,H,color,sashColor,frameGrain,leafGrain,inside,maskUrl,view){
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
    return '<svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" viewBox="0 0 1000 1000" preserveAspectRatio="none"><defs>'+mask('mask')+mask('pane')+'</defs><g transform="'+(flip?'translate(1000 0) scale(-1 1)':'translate(0 0)')+'"><g mask="url(#'+key+'mask)"><rect width="1000" height="1000" fill="'+color+'"/>'+(frameGrain?'<rect width="1000" height="1000" fill="url(#grain)"/>':'')+(leaf?'<rect x="32" y="20" width="936" height="960" fill="'+sashColor+'"/>':'')+(leaf&&leafGrain?'<rect x="32" y="20" width="936" height="960" fill="url(#grain)"/>':'')+'</g><image href="assets/productstudio/'+model+'-light.webp" width="1000" height="1000" preserveAspectRatio="none"/>'+glassLighting(key+'pane',view,w,h)+(fill?'<rect width="1000" height="1000" '+fill+' mask="url(#'+key+'pane)"/>':'')+'</g></svg>';
  }
  let result=panel('deur',id,doorX,top,doorW,H-top,read('type_of_glass'),true);
  if(hasSide)result+=panel('zij',487,sideLeft?0:doorW,0,side,H,read('bottom_type_of_glass'),false);
  if(hasTop)result+=panel('boven',487,doorX,0,doorW,top,read(hasSide?'third_type_of_glass':'bottom_type_of_glass'),false);
  return result;
}
// Each column reads from top to bottom, as seen from the room.
// f = fixed, l/r = hinge side, t = top handle, s = sliding, b = bottom panel.
const windowLayouts={
  487:['f'],1181:['l'],1183:['t'],2673:['tf'],3345:['tl'],3445:['lb'],3297:['fl'],
  3476:['ff'],1056:['f','f'],1177:['l','f'],1230:['l','r'],3396:['fl','ff'],3262:['l','f'],
  3382:['t','t'],3309:['t','f'],3416:['fl','fr'],3424:['tl','f'],3325:['fl','f'],3317:['tf','f'],
  1167:['f','f','f'],1244:['l','f','r'],1262:['f','l','f'],3369:['ff','fl','ff'],
  3359:['fl','ff','fr'],3276:['l','f','f'],3253:['l','r'],3337:['l','l','r'],
  2567:['l','f','f','r'],3289:['l','r','l','r'],1325:['f','s'],1331:['f','s','s','f'],
  1701:['f'],1719:['l'],1742:['fl'],1741:['t'],2446:['ff'],2451:['f','f'],1720:['l','f'],
  2414:['l','r'],1745:['l','r'],1743:['l','f'],2441:['f','f','f'],1740:['l','f','r'],
  1744:['f','l','f'],2442:['l','l','r'],2120:['f','s']
};
function renderFrame(product,value,W,H,color,sash,frameGrain,leafGrain,dx,dy,flip,view){
  const layout=windowLayouts[product.id],inside=view==='interior',room=view==='facade';
  const backwards=inside===flip,deep=/verdiept/i.test(value('prod_profile_types'));
  const joint=/HVL/i.test(value('prod_profile_types'));
  const scale=W/Math.max(1,Number(value('prod_external_width_in_mm'))||1000);
  const border=Math.min(W*.11,H*.11,Math.max(4,scale*(product.cat==='aluminium'?55:68)));
  const cuts=dx.length===layout.length+1?dx:layout.map((_,i)=>i/layout.length).concat(1);
  function ventilated(c,row,kind,column){
    const option=value('ventilation_grille').toLowerCase();
    if(!option.startsWith('ja'))return false;
    const pos=flip?layout.length-1-c:c;
    if(/linker/.test(option)&&pos!==0||/rechter/.test(option)&&pos!==layout.length-1||/middelste/.test(option)&&pos!==1)return false;
    if(/bovenlicht/.test(option))return column.length>1&&row===0;
    if(/vast/.test(option)&&kind!=='f'||/kiep/.test(option)&&!['l','r','t'].includes(kind))return false;
    if(/grote/.test(option)&&!row&&column.length>1)return false;
    return row===0||kind!=='b'&&column.length>1&&!/alle|beide/.test(option);
  }
  const rect=(x,y,w,h,fill,attr='')=>'<rect x="'+x+'" y="'+y+'" width="'+Math.max(.01,w)+'" height="'+Math.max(.01,h)+'" fill="'+fill+'" '+attr+'/>';
  function surround(x,y,w,h,finish,grain){
    return rect(x,y,w,h,finish,'stroke="#14211e" stroke-opacity=".48" stroke-width=".7"')+
      (grain?rect(x,y,w,h,'url(#grain)'):'')+rect(x,y,w,h,'url(#frameShade)')+
      '<path d="M'+x+' '+(y+h)+'v-'+h+'h'+w+'" fill="none" stroke="#fff" opacity=".58"/>'+
      '<path d="M'+x+' '+(y+h)+'h'+w+'v-'+h+'" fill="none" stroke="#161d18" opacity=".34"/>';
  }
  let result='<defs><linearGradient id="frameShade" x2=".28" y2="1"><stop stop-color="white" stop-opacity=".16"/><stop offset=".48" stop-opacity="0"/><stop offset="1" stop-opacity=".09"/></linearGradient>'+
    '<linearGradient id="edgeShade" x2=".32" y2="1"><stop stop-color="#000" stop-opacity=".37"/><stop offset=".6" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".28"/></linearGradient>'+
    '<linearGradient id="lever"><stop stop-color="#555955"/><stop offset=".38" stop-color="#f8f6f1"/><stop offset="1" stop-color="#71726c"/></linearGradient>'+
    '<g id="scenery">'+(inside||room?'<image href="assets/sfeer/'+(inside?'tuinlicht':'woonlicht')+'.webp" width="'+W+'" height="'+H+'" preserveAspectRatio="xMidYMid slice"/>':'')+
    (view==='overlay'?rect(0,0,W,H,'#00ff00'):rect(0,0,W,H,'url(#glans)','opacity="'+(inside?.12:room?.24:1)+'"'))+'</g></defs>';
  result+=surround(0,0,W,H,color,frameGrain);
  for(const x of [0,W])for(const y of [0,H]){
    const a=x?-border:border,b=y?-border:border;
    result+='<path d="M'+(x+(joint?a:0))+' '+y+'l'+(joint?0:a)+' '+b+'" stroke="#393d35" opacity=".32" stroke-width=".65"/>';
  }
  layout.forEach((column,c)=>{
    const start=cuts[c]*W+(c?border*.49:border),end=cuts[c+1]*W-(c===layout.length-1?border:border*.49);
    const left=backwards?W-end:start,width=end-start;
    const split=dy.length>2?dy[1]:Number(value('hoogte_bovenlicht'))/Number(value('prod_external_height_in_mm'))||.26;
    [...column].forEach((kind,row)=>{
      let x=left,y=row?split*H+border*.48:border,w=width,h=(row===column.length-1?H-border:split*H-border*.48)-y;
      if(w<=0||h<=0)return;
      const moving=!['b','f'].includes(kind),edge=Math.min(border*.84,w*.19,h*.19);
      const inset=n=>{x+=n;y+=n;w-=2*n;h-=2*n};
      if(moving){
        result+=surround(x,y,w,h,sash,leafGrain);
        if(inside){
          const top=kind==='t',right=kind==='s'?c===1&&layout.length>2:(kind==='l')!==flip;
          const cx=top?x+w/2:right?x+w-edge*.5:x+edge*.5,cy=top?y+edge*.5:y+h*.47;
          const size=Math.min(edge*.38,5);
          result+='<g transform="translate('+cx+' '+cy+') rotate('+(top?-90:0)+')">'+rect(-size*.8,-size,size*1.6,size*2.7,'#575b57','rx="1"')+rect(-size*.5,-size*.5,size,size*4.6,'url(#lever)','rx="1"')+'</g>';
        }
        inset(edge);
      }
      const bevel=Math.min((deep&&!inside?.34:.14)*border,w*.12,h*.12);
      result+=rect(x,y,w,h,'url(#edgeShade)');inset(bevel);
      const choice=value(kind==='b'?'bottom_type_of_glass':'type_of_glass');
      const finish=paneFinish(choice,sash);
      result+=rect(x,y,w,h,'#343c39');inset(Math.min(1.7,border*.115,w*.08,h*.08));
      result+='<svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" viewBox="'+[x,y,w,h].join(' ')+'"><use href="#scenery"/></svg>';
      if(finish&&!(room&&/geen glas/i.test(choice)))result+=rect(x,y,w,h,'transparent').replace('fill="transparent"',finish);
      result+='<path d="M'+x+' '+(y+h)+'v-'+h+'h'+w+'" stroke="#131d1a" opacity=".17" stroke-width="2" fill="none"/>';
      if(ventilated(c,row,kind,column)){
        const vent=Math.min(h*.18,border*.9);
        result+=rect(x,y,w,vent,color);
        for(let i=1;i<=3;i++)result+=rect(x,y+vent*i/4,w,.6,'#63645c');
      }
    });
  });
  return result;
}
// Terrasdeuren en achterdeuren, van binnen gezien. Een bovenlicht kan
// meerdere deurvleugels overspannen. De ondervakken volgen de borstwering.
function glazedDoor(p,value,W,H,color,sash,frameGrain,leafGrain,view){
  const inside=view==='interior',name=p.name.toLowerCase(),double=name.includes('dubbele');
  const top=Number(value('hoogte_bovenlicht')),bottom=Number(value('hart_stijl_vanaf_onderzijde_X'));
  const side=value('positie_van_zijlicht'),both=name.includes('zijlichten'),sideLeft=side.startsWith('Links')===inside;
  const dir=value('prod_draairichting__volgorde'),outside=/van buiten/i.test(dir);
  const hingeLeft=/links/i.test(dir)!==(outside===inside);
  const fullHeight=Number(value('prod_external_height_in_mm'))||2200;
  const k=H/fullHeight,r=Math.min(70*k,W*.06,H*.045),rail=Math.min(H*.4,top*k);
  const sideW=both?W*(double?.19:.27):side?W*(double?.21:.32):0;
  const left=both||sideLeft?sideW:0,right=W-(both||!sideLeft?sideW:0);
  const rect=(x,y,w,h,fill,attr='')=>'<rect x="'+x+'" y="'+y+'" width="'+Math.max(.01,w)+'" height="'+Math.max(.01,h)+'" fill="'+fill+'" '+attr+'/>';
  let out=rect(0,0,W,H,color,'stroke="#71726b" stroke-width=".8"')+(frameGrain?rect(0,0,W,H,'url(#grain)'):'');
  const image=inside||view==='facade'?'<image href="assets/sfeer/'+(inside?'tuinlicht':'woonlicht')+'.webp" width="'+W+'" height="'+H+'" preserveAspectRatio="xMidYMid slice"/>':'';
  function pane(x,y,w,h,choice,vent){
    if(w<1||h<1)return;
    const finish=paneFinish(choice,sash);
    out+=rect(x-1,y-1,w+2,h+2,'#30332f')+'<svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" viewBox="'+[x,y,w,h].join(' ')+'">'+image+(view==='overlay'?rect(0,0,W,H,'#00ff00'):rect(0,0,W,H,'url(#glans)','opacity="'+(image?.22:1)+'"'))+'</svg>';
    if(finish)out+=rect(x,y,w,h,'transparent').replace('fill="transparent"',finish);
    out+=rect(x,y,w,h,'none','stroke="#000" stroke-opacity=".14" stroke-width="1.5"');
    if(vent)for(let i=0;i<4;i++)out+=rect(x,y+i*r*.16,w,r*.15,color,'stroke="#666" stroke-width=".25"');
  }
  const main=value('type_of_glass'),second=value('bottom_type_of_glass'),third=value('third_type_of_glass');
  const vent=value('ventilation_grille').toLowerCase();
  if(rail)pane(left+r,r,right-left-2*r,rail-1.5*r,third||second||main,/bovenlicht/.test(vent));
  for(const x of [0,right]){
    if(x===0?!left:right===W)continue;
    pane(x+r,r,sideW-2*r,H-2*r,bottom?main:second||main,/zijlicht/.test(vent));
  }
  const count=double?2:1,leafW=(right-left-2*r)/count;
  for(let i=0;i<count;i++){
    const x=left+r+i*leafW,y=rail+r,h=H-y-r*.55,b=Math.min(leafW*.13,r*1.25);
    const active=!double||(i===0)===hingeLeft;
    out+=rect(x,y,leafW,h,sash,'stroke="#50544d" stroke-width="1"')+(leafGrain?rect(x,y,leafW,h,'url(#grain)'):'');
    const bar=bottom?Math.min(h*.78,bottom*k):0;
    pane(x+b,y+b,leafW-2*b,h-b-(bar?bar+b/2:b),main,/beide|^ja$/.test(vent)||(/deur/.test(vent)&&(/passieve/.test(vent)?!active:active)));
    if(bar)pane(x+b,y+h-bar+b/2,leafW-2*b,bar-b*1.5,second,false);
    if(active){
      const onRight=double?i===0:hingeLeft,cx=x+(onRight?leafW-b/2:b/2),cy=y+h*.49;
      out+=rect(cx-b*.19,cy-b*.45,b*.38,b*1.8,'#676860','rx="1"')+rect(cx-(onRight?b*1.25:b*.12),cy,b*1.37,b*.23,'#c7c7bf','stroke="#555" stroke-width=".55" rx="1"');
    }
  }
  return out;
}
function modelAanzicht(product,controls,color,maskUrl,view="config",prefix="main",sashColor=color,frameGrain=false,leafGrain=frameGrain){
  const value=k=>controls.get(k)?.value||'';
  const w=Math.max(1,Number(value('prod_external_width_in_mm'))||1000), h=Math.max(1,Number(value('prod_external_height_in_mm'))||1000);
  const W=320*Math.min(1,w/h),H=320*Math.min(1,h/w);
  const [xs,ys]=product.id===2567?[[.25,.5,.75],[]]:modelRails[product.id]||[[],[]];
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
  const sheen='<linearGradient id="glans" x1="0" y1=".1" x2="1" y2=".7"><stop stop-color="#b5b4ae"/><stop offset=".32" stop-color="#eae7df"/><stop offset=".325" stop-color="#fffdf8"/><stop offset=".48" stop-color="#e3e1da"/><stop offset=".75" stop-color="#d5d3cc"/><stop offset="1" stop-color="#efede7"/></linearGradient>';
  const helper=windowLayouts[product.id]?'<defs>'+sheen+boards+texture+grain+'</defs>':'<defs>'+sheen+boards+texture+grain+'<mask id="profiel" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000">'+img(maskUrl('mask'))+'</mask><mask id="ruit" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000">'+img(maskUrl('pane'))+'</mask><g id="basis">'+'<g mask="url(#profiel)">'+rect+'fill="'+color+'"/>'+(frameGrain?rect+'fill="url(#grain)"/>':'')+leaves+'</g>'+img(root+'light.webp')+glassLighting('ruit',view,W,H)+panes+'</g></defs>';
  let cells='';
  for(let y=0;y<sy.length-1;y++)for(let x=0;x<sx.length-1;x++){
    cells+='<svg x="'+dx[x]*W+'" y="'+dy[y]*H+'" width="'+(dx[x+1]-dx[x])*W+'" height="'+(dy[y+1]-dy[y])*H+'" viewBox="'+[sx[x]*1000,sy[y]*1000,(sx[x+1]-sx[x])*1000,(sy[y+1]-sy[y])*1000].join(' ')+'" preserveAspectRatio="none"><use href="#basis"/></svg>';
  }
  const motion=dir && /binnen|buiten/.test(dir)?'<text x="'+W/2+'" y="'+(H+31)+'" text-anchor="middle" fill="#404a44" font-size="9">'+(/buitendraaiend|naar buiten/.test(dir)?'Buitenwaarts':/binnendraaiend|naar binnen/.test(dir)?'Binnenwaarts':'')+'</text>':'';
  const plainDoor=product.cat==='deuren'&&!Object.values(doorPanels).includes(product.id)&&!value('door_types');
  const model=plainDoor?glazedDoor(product,value,W,H,color,sashColor,frameGrain,leafGrain,view):windowLayouts[product.id]?renderFrame(product,value,W,H,color,sashColor,frameGrain,leafGrain,dx,dy,flip,view):Object.hasOwn(doorPanels,value('door_types'))?componentDoor(product,controls,W,H,color,sashColor,frameGrain,leafGrain,view==='interior',maskUrl,view):'<g transform="'+(flip!==(view==='interior')?'translate('+W+' 0) scale(-1 1)':'translate(0 0)')+'">'+cells+'</g>';
  const facade=view==='facade', measured=view==='config';
  const closeUp=Math.max(40,Math.min(W,H)*.66);
  const bounds=view==='detail'?[-9,-9,closeUp,closeUp].join(' '):measured?'-25 -8 '+(W+38)+' '+(H+43):[(W-380)/2,(H-380)/2,380,380].join(' ');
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
  const depth=facade||measured?'':'<rect x="1" y="2" width="'+W+'" height="'+H+'" fill="#afa99e"/>';
  const reveal=facade?'<path d="M0 0H'+W+'l8-8H-8L0 0V'+H+'l-8 8V-8Z" fill="#513722" opacity=".29"/><path d="M0 '+H+'h'+W+'l8 8H-8Z" fill="#fffdf5" opacity=".38"/>':'';
  const contents=(helper+wall+reveal+depth+model+(measured?dimensions:'')).replace(/(id="|url\(#|href="#)(profiel|ruit|glans|frameShade|edgeShade|lever|scenery|basis|grain|latH|latV|textuur|(?:deur|zij|boven)(?:mask|pane))/g,'$1'+prefix+'-$2');
  return '<svg class="liveSvg" xmlns="http://www.w3.org/2000/svg" viewBox="'+bounds+'" role="img" aria-label="'+escapeText(product.name+' · '+w+' bij '+h+' mm · '+dir)+'">'+contents+'</svg>';

}
