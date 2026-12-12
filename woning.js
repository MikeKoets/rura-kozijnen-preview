// Posities in het gevelaanzicht blijven stabiel wanneer iemand een regel weglaat.
const gevelPlan=[
  [1181,'Slaapkamer','1e verdieping',202,172],
  [487,'Overloop','1e verdieping',396,172],
  [1181,'Werkkamer','1e verdieping',590,172],
  [3621,'Entree','Begane grond',202,344],
  [1325,'Woonkamer','Begane grond',515,344]
];
const stijlVelden=['prod_color_profile_exterior','prod_color_moving_part_profile_exterior','prod_color_inside','prod_profile_types','type_of_glass','bottom_type_of_glass'];
const buiten='prod_color_profile_exterior';
function woningRij(i){
  const [id,room,floor]=gevelPlan[i];
  const fields=maatwerk.models[id].map(n=>maatwerk.fields[n]);
  const size=['prod_external_width_in_mm','prod_external_height_in_mm'].map(k=>Number(fields.find(f=>f.key===k).value));
  return {...defaultRow([id,1,...size]),room,floor,positie:i};
}
function maatTekst(r){
  return [r.values.prod_external_width_in_mm,r.values.prod_external_height_in_mm].join(' × ')+' mm';
}
function metStijl(row,source){
  const values={...row.values},skipped=[],fields=maatwerk.models[row.id].map(i=>maatwerk.fields[i]);
  for(const key of stijlVelden){
    const f=fields.find(a=>a.key===key);
    if(!f||!values[key])continue;
    const value=source[key]??(key===stijlVelden[1]?source[buiten]:key==='bottom_type_of_glass'?source.type_of_glass:null);
    if(!value)continue;
    const index=f.options.indexOf(value),code=f.codes?.[index];
    const maxArea=maatwerk.areaLimits[code];
    const invalid=key==='prod_profile_types'&&code==='flat_profile'&&codedSelection(row).onderdorpel_types==='window_pvc_swelle_buva';
    if(index<0||invalid||(maxArea&&values.prod_external_width_in_mm*values.prod_external_height_in_mm>maxArea*1e6))skipped.push(f.label);
    else values[key]=value;
  }
  const choices=fields.filter(f=>values[f.key]).map(f=>[f.label,values[f.key]]);
  return {row:{...row,values,choices,unitCents:null,delivery:null,discount:0},skipped};
}
function woningTekening(rows){
  const openings=gevelPlan.map(([baseId,,,x,y],i)=>{
    const row=rows.find(r=>r.positie===i);
    const id=row?.id||baseId;
    const v=row?.values||{};
    const color=row?profileColor(v[buiten])||'#938e82':'#968977';
    const sash=profileColor(v.prod_color_moving_part_profile_exterior||'')||color;
    const w=Number(v.prod_external_width_in_mm)||1000,h=Number(v.prod_external_height_in_mm)||1000;
    const scale=Math.min((i===4?330:i===3?149:146)/w,(i>2?162:103)/h);
    const W=w*scale,H=h*scale;
    const split=id===3621?(v.positie_van_zijlicht?.startsWith('Links') ? .7 : .3):.5;
    return `<g transform="translate(${x-W/2} ${i>2?425-H:y-H/2})">
    <rect x="-7" y="-8" width="${W+14}" height="${H+13}" fill="#372f26" opacity=".58"/>
    <rect width="${W}" height="${H}" fill="url(#schijn)" stroke="${color}" stroke-width="8"/>
    ${id===1181?`<rect x="6" y="6" width="${W-12}" height="${H-12}" stroke="${sash}" stroke-width="5" fill="none"/>`:''}
    ${i>2?`<path d="M${W*split} 0v${H}" stroke="${sash}" stroke-width="9"/>`:''}
    ${id===3621?`<rect x="${split>.5?4:W*split+4}" y="4" width="${W*.7-8}" height="${H-8}" fill="${sash}"/><path d="M${W*(split>.5 ? .57 : .42)} ${H*.36}v${H*.27}" stroke="#aa905d" stroke-width="4"/>`:''}
    <path d="M-9 ${H+5}h${W+18}" stroke="#d4c9b8" stroke-width="5"/></g>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="486" viewBox="0 0 800 486" aria-hidden="true">
  <defs>
    <linearGradient id="lucht" x2="0" y2="1"><stop stop-color="#c5d5da"/><stop offset="1" stop-color="#fff5df"/></linearGradient>
    <linearGradient id="schijn" x2=".42" y2="1"><stop stop-color="#38464b"/><stop offset=".54" stop-color="#899b9e"/><stop offset=".55" stop-color="#66746a"/><stop offset="1" stop-color="#263731"/></linearGradient>
    <pattern id="steen" width="54" height="16" patternUnits="userSpaceOnUse"><rect width="54" height="16" fill="#c4a78b"/><path d="M0 0H54M0 8H54M15 0V8M42 8v8" stroke="#e5d6c6" stroke-width="1.5"/></pattern>
    <pattern id="lat" width="7" height="8" patternUnits="userSpaceOnUse"><rect width="7" height="8" fill="#86634a"/><path d="M0 0v8" stroke="#423427" stroke-width="3"/></pattern>
  </defs>
  <rect width="800" height="486" fill="url(#lucht)"/>
  <path fill="#64715d" d="M0 118Q95 58 122 236L701 300Q721 105 800 148V453H0Z"/>
  <path fill="#435543" d="M0 270Q86 150 140 360H700Q747 204 800 233V447H0Z"/>
  <rect y="421" width="800" height="65" fill="#b9b19e"/>
  <path d="M0 449H800M0 476H800M180 426l-30 60M401 426v60M620 426l30 60" stroke="#a49b88"/>
  <path d="M103 65H650l42 35v202H103Z" fill="#d0c0a9"/>
  <rect x="103" y="65" width="547" height="211" fill="url(#steen)"/>
  <path d="M103 67h547v5L103 115Z" fill="#312511" opacity=".26"/>
  <path fill="#303736" d="M84 55h585v15H84z"/>
  <path fill="#eadfcb" d="M61 248H736V429H61Z"/>
  <rect x="88" y="255" width="220" height="174" fill="url(#lat)"/>
  <path d="M61 253H736V266L61 313Z" fill="#453e30" opacity=".24"/>
  <path fill="#303736" d="M43 238H751V255H43Z"/>
  ${openings}
  <path d="M0 458V352q10 40 24 31l-4-55 28 55 18-68 1 77 39-41-10 42 24-12-8 77ZM800 455V340l-40 58-17-72-9 68-30-55 2 65-19-11 5 62Z" fill="#586345"/>
  </svg>`;
}
function woningLink(id){return 'woning.html?plan='+encodeURIComponent(id);}
function startWoning(rows,dark,active){

  const entry={id:crypto.randomUUID(),woning:true,name:dark?'Villa · Antraciet':'Villa · Wit',rows};
  if(storeData(projectKey,[entry,...projects()]))location.href=woningLink(entry.id)+'&plek='+active;
}
function openWoning(){
  const data=projects(),entry=data.find(p=>p.woning&&p.id===query.get('plan'));
  const rows=entry?.rows||gevelPlan.map((_,i)=>woningRij(i));
  screen.innerHTML=crumbs('Woning samenstellen')+'<h1>'+escapeText(entry?.name||'Stel uw woning samen')+'</h1><p>Een voorbeeldwoning met vijf openingen. Kies een nummer om het model te bekijken.</p><div class="villa"><div><div class="elevation"></div><small>Schematisch aanzicht · controleer de werkelijke maten voor u bestelt.</small></div><section class="slot"></section></div><div class="planBar"></div>';
  const facade=screen.querySelector('.elevation'),panel=screen.querySelector('.slot'),bar=screen.querySelector('.planBar');
  let active=gevelPlan[Number(query.get('plek'))]?Number(query.get('plek')):0,dark=false;
  let prices=[],version=0;
  function persist(updated){
    const fresh=projects(),saved=fresh.find(p=>p.id===entry.id);
    if(JSON.stringify(saved)!==JSON.stringify(entry)){panel.textContent='Dit project is gewijzigd. Vernieuw de pagina.';return false;}
    Object.assign(saved,updated);
    if(!storeData(projectKey,fresh))return false;
    Object.assign(entry,updated);return true;
  }
  function draw(){
    facade.innerHTML=woningTekening(rows);
    gevelPlan.forEach(([,room,,x,y],i)=>{
      const b=document.createElement('button');b.textContent=i+1;
      b.style.left=x/8+'%';b.style.top=y/4.86+'%';
      b.setAttribute('aria-label',(i+1)+' · '+(rows.find(r=>r.positie===i)?.room||room));
      b.onclick=()=>select(i);facade.append(b);
    });
  }
  function select(i){
    active=i;
    facade.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
    const index=rows.findIndex(r=>r.positie===i),r=rows[index];
    if(!r)return;
    const price=prices[index]?.unitCents;
    const url=itemUrl(r.id)+(entry?'&project='+encodeURIComponent(entry.id)+'&item='+index+'&woning=1':'')+'#keuze='+encodeRows([r]);
    panel.innerHTML=`<small>${i+1} / 5 · ${escapeText(r.floor||'Woning')}</small><h2>${escapeText(r.room||gevelPlan[i][1])}</h2><strong>${escapeText(byId(r.id).name)}</strong><p>${maatTekst(r)} · ${escapeText(r.values[buiten])}<br>${escapeText(r.values.type_of_glass)}</p><p class="villaPrice">${price?money(price)+' per stuk incl. btw':prices.length?'Prijs op aanvraag':'Prijs controleren…'}</p>`;
    if(!entry){
      panel.insertAdjacentHTML('beforeend','<div class="paletteStart"><button>Wit</button><button>Antraciet</button></div><button class="cta">Start met deze woning</button><small>Bewaar dit voorbeeld in Mijn projecten en pas de maten aan.</small>');
      panel.querySelectorAll('.paletteStart button').forEach((b,j)=>{
        b.setAttribute('aria-pressed',String(dark===Boolean(j)));
        b.onclick=()=>{
          dark=Boolean(j);
          for(const [k,row] of rows.entries())rows[k]=metStijl(row,{[buiten]:dark?'Antraciet (Glad)':'Wit glad'}).row;
          refreshPlan();
          panel.querySelectorAll('.paletteStart button')[j].focus({preventScroll:true});
        };
      });
      panel.querySelector('.cta').onclick=()=>startWoning(rows,dark,active);
      return;
    }
    panel.insertAdjacentHTML('beforeend',`<a class="cta" href="${escapeText(url)}">Uitvoering aanpassen</a><details><summary>Stijl overnemen in de hele woning</summary><p></p><button class="textLink">Pas stijl toe</button></details><small role="status"></small>`);
    if(i<3)vergelijkRaam(r,panel,async replacement=>{
      const updated=rows.slice();updated[index]=replacement;
      if(!persist({rows:updated}))return;
      rows.splice(0,rows.length,...updated);
      await refreshPlan();
    });
    const skipped=[],next=rows.map((target,j)=>{
      if(j===index||target.positie==null)return target;
      const result=metStijl(target,r.values);
      if(result.skipped.length)skipped.push((target.room||byId(target.id).name)+' · '+result.skipped.join(', '));
      return result.row;
    });
    panel.querySelector('details p').textContent='Neem kleur, profiel en glas over bij de andere openingen. Maten blijven gelijk. '+(skipped.length?'Ongewijzigd wegens afwijkende opties bij '+skipped.join(' / '):'');
    panel.querySelector('details button').onclick=()=>{
      if(!persist({rows:next}))return;
      rows.splice(0,rows.length,...next);refreshPlan();
      panel.querySelector('[role=status]').textContent='Stijl toegepast waar beschikbaar.';
    };
  }
  async function refreshPlan(){
    const token=++version;
    prices=[];draw();select(active);bar.textContent='Prijzen controleren…';
    const checked=await Promise.allSettled(rows.map(r=>priceProject([r])));
    if(token!==version)return;
    prices=checked.map(s=>s.value?.[0]||{unitCents:null});
    const known=prices.filter(p=>p.unitCents);
    const totalLabel=known.length===prices.length?'Totaal '+money(total(known))+' incl. btw':(known.length?money(total(known))+' bekend incl. btw · ':'')+(prices.length-known.length)+' op aanvraag';
    const currentPrice=prices[rows.findIndex(r=>r.positie===active)]?.unitCents;
    panel.querySelector('.villaPrice').textContent=currentPrice?money(currentPrice)+' per stuk incl. btw':'Prijs op aanvraag';
    bar.innerHTML='<div><strong>'+totalLabel+'</strong><small>Exclusief montage en transport</small></div>'+(entry?'<a class="cta" href="projecten.html?bekijk='+encodeURIComponent(entry.id)+'">Naar project en offerte</a>':'<a class="textLink" href="projecten.html">Mijn projecten</a>');
  }
  refreshPlan();
  window.addEventListener('pageshow',event=>{if(event.persisted&&entry)location.reload();});
}
function woningOverzicht(group,entry,heading){
  const area=document.createElement('details');area.className='roomsPlan';
  area.innerHTML='<summary>Overzicht per verdieping</summary>';
  const floors=new Map();
  entry.rows.forEach((r,i)=>{
    const floor=r.floor||'Overig';
    if(!floors.has(floor)){
      const title=document.createElement('h3');title.textContent=floor;
      const grid=document.createElement('div');floors.set(floor,grid);area.append(title,grid);
    }
    const a=document.createElement('a'),img=new Image(),label=document.createElement('strong');
    const p=byId(r.id);if(!p)return;
    img.src=productImage(p);img.alt='';label.textContent=r.room||p.name;
    const link=entry.id&&r.values?'&project='+encodeURIComponent(entry.id)+'&item='+i:'';
    a.href=itemUrl(p.id)+link+(r.values?'#keuze='+encodeRows([r]):'');
    a.append(img,label,document.createTextNode(r.qty+' × '+p.name+(r.values?' · '+maatTekst(r):'')));
    floors.get(floor).append(a);
    if(r.values)area.addEventListener('toggle',function preview(){
      if(!area.open)return;
      area.removeEventListener('toggle',preview);
      rasterDrawing(r,'studio').then(src=>img.src=src).catch(()=>{});
    });
  });
  group.querySelector('.planTotal').after(area);
  if(entry.woning){
    const link=document.createElement('a');link.className='textLink villaLink';link.textContent='Woning bekijken en aanpassen';link.href=woningLink(entry.id);area.before(link);
  }
  if(entry.id&&entry.id===query.get('bekijk')){
    area.open=true;
    requestAnimationFrame(()=>heading.scrollIntoView({block:'start'}));
  }
}
function gebruikWoning(source,getRows){
  const index=Number(query.get('item')),original=source.rows[index];
  const strip=document.createElement('div');strip.className='returnPlan';
  const save=document.createElement('button');save.type='button';save.textContent='Bewaar in woning';
  const cancel=document.createElement('a');cancel.textContent='Terug zonder opslaan';cancel.href=woningLink(source.id)+'&plek='+original.positie;
  const status=document.createElement('small');status.setAttribute('role','status');
  strip.append(save,cancel,status);
  document.querySelector('.productTitle').after(strip);
  save.onclick=()=>{
    const row=getRows()[0],data=projects(),project=data.find(p=>p.id===source.id);
    if(!row){status.textContent='Controleer de invoer en wacht tot de prijscontrole klaar is.';return;}
    if(JSON.stringify(project?.rows[index])!==JSON.stringify(original)){status.textContent='Dit project is gewijzigd. Open de woning opnieuw.';return;}
    project.rows[index]={...original,...row};
    if(storeData(projectKey,data))location.href=cancel.href;
  };
  return save;
}
if(document.body.dataset.page==='woning')openWoning();

function vergelijkRaam(current,panel,apply){
  const box=document.createElement('details');
  box.innerHTML='<summary>Vast of draaikiep vergelijken</summary><p role="status"></p>';
  panel.querySelector('[role=status]').before(box);
  const status=box.querySelector('p');
  box.ontoggle=async()=>{
    if(!box.open||status.textContent)return;
    const target=current.id===487?1181:487,v=current.values;
    let base;
    try{
      base=defaultRow([target,current.qty,Number(v.prod_external_width_in_mm),Number(v.prod_external_height_in_mm)]);
    }catch{status.textContent='Het andere model is niet beschikbaar in deze maat.';return;}
    const {row,skipped}=metStijl(base,v);
    Object.assign(row,{room:current.room,floor:current.floor,positie:current.positie});
    const title=target===487?'Vast kozijn':'Draaikiepkozijn';
    status.textContent='Prijzen controleren…';
    let a,b;
    try{[a,b]=await priceProject([current,row]);}catch{status.textContent='Prijzen controleren lukt nu niet. Sluit en open de vergelijking opnieuw.';box.addEventListener('toggle',()=>{status.textContent='';},{once:true});return;}
    const diff=b.unitCents-a.unitCents;
    status.textContent=title+' · '+(b.unitCents?money(b.unitCents)+' incl. btw per stuk':'Prijs op aanvraag')+'. '+
      (a.unitCents&&b.unitCents?(diff?money(Math.abs(diff))+(diff>0?' duurder.':' goedkoper.'):'Dezelfde stukprijs.'):'Verschil op aanvraag.');
    const note=document.createElement('p');
    note.textContent='Bij wisselen blijft de maat gelijk. Controleer de standaardopties van het nieuwe model.'+(skipped.length?' Afwijkend: '+skipped.join(', ')+'.':'');
    const btn=document.createElement('button');btn.className='textLink';btn.textContent='Wissel naar '+title.toLowerCase();
    btn.onclick=()=>apply(row);box.append(note,btn);
  };
}
