// Count physical openings, including fixed sidelights and transoms.
const panesById=new Map([
  [1,[487,1181,1183,1701,1719,1741]],
  [2,[2673,3345,3445,3297,3476,1056,1177,1230,3262,3382,3309,3253,1742,2446,2451,1720,2414,1745,1743]],
  [3,[3416,3424,3325,3317,1167,1244,1262,3276,3337,2441,1740,1744,2442]],
  [4,[3396,2567,3289]],[6,[3369,3359]]
].flatMap(([count,ids])=>ids.map(id=>[id,count])));
function priceLimit(key){
  const n=Number(query.get(key));
  return Number.isFinite(n)&&n>0?Math.round(n*100):0;
}
function extraMatch(p){
  const amount=cardAmount(p),count=measurement('vakken');
  if(amount===null&&(priceLimit('minprijs')||priceLimit('maxprijs')))return false;
  return (!count||panesById.get(p.id)===count)&&
    (!priceLimit('minprijs')||amount>=priceLimit('minprijs'))&&
    (!priceLimit('maxprijs')||amount<=priceLimit('maxprijs'));
}
function filterFields(cat){
  const options=cat?sections[cat].map(([value,label])=>[value,label]):Object.entries(groups);
  const type=cat?'sub':'cat';
  const select=(key,label,list)=>'<label>'+label+'<select name="'+key+'"><option value="">Alle</option>'+list.map(([v,t])=>'<option value="'+v+'" '+(String(v)===query.get(key)?'selected':'')+'>'+t+'</option>').join('')+'</select></label>';
  const counts=[...new Set(products.filter(p=>p.cat===cat).map(p=>panesById.get(p.id)).filter(Boolean))].sort();
  const prices=['minprijs','maxprijs'].map((k,i)=>'<label>Prijs '+(i?'tot':'vanaf')+' (€)<input type="number" step="0.01" min="0" inputmode="decimal" name="'+k+'" value="'+(priceLimit(k)/100||'')+'"></label>').join('');
  return select(type,cat?'Type':'Categorie',options)+(counts.length?select('vakken','Aantal vakken',counts.map(n=>[n,n])):'')+prices;
}
function compareModels(matches){
  const grid=screen.querySelector('.grid');
  const box=document.createElement('section');box.className='comparison';box.hidden=true;
  grid.before(box);
  const head=document.querySelector("header");
  const align=()=>box.style.setProperty("--header-edge",(getComputedStyle(head).position==="sticky"?head.offsetHeight:0)+"px");
  new ResizeObserver(align).observe(head);align();
  const selected=new Set();
  for(const [i,link] of [...grid.children].entries()){
    const item=document.createElement('article');item.className='catalogItem';
    link.before(item);item.append(link);
    const label=document.createElement('label');
    label.innerHTML='<input type="checkbox" aria-label="Vergelijk '+escapeText(matches[i].name)+'"> Vergelijken';
    item.append(label);
    label.firstChild.onchange=e=>{
      if(e.target.checked)selected.add(matches[i]);else selected.delete(matches[i]);
      render();
    };
  }
  function render(){
    grid.querySelectorAll('input').forEach((el,i)=>{el.checked=selected.has(matches[i]);el.disabled=!el.checked&&selected.size>=3;});
    box.hidden=!selected.size;
    const items=[...selected];
    const rows=[['Model',p=>'<a href="'+carrySize(itemUrl(p.id))+'">'+escapeText(p.name)+'</a>'],
      ['Type',p=>sections[p.cat].find(s=>belongs(p,s))?.[1]||groups[p.cat]],
      ['Vakken',p=>panesById.get(p.id)||'–'],
      ...['Breedte','Hoogte'].map((label,i)=>[label,p=>{const f=modelLimits(p)[i];return f?f.min+'–'+f.max+' mm':'–';}]),
      ['Standaardprijs',p=>cardPriceText(p)],['Levertijd',p=>bronPrijzen[p.id]?.[0]?.[3]||'Op aanvraag']];
    box.innerHTML='<div><strong aria-live="polite">'+items.length+' van 3 geselecteerd</strong><button type="button" class="cta" '+(items.length<2?'disabled':'')+' aria-expanded="false">Vergelijk</button><button type="button">Wis</button></div><div hidden tabindex="0" class="compareTable"><table><caption>Standaarduitvoering incl. btw</caption>'+rows.map(([label,fn])=>'<tr><th scope="row">'+label+'</th>'+items.map(p=>'<td>'+fn(p)+'</td>').join('')+'</tr>').join('')+'</table></div>';
    const [show,clear]=box.querySelectorAll('button'),table=box.lastChild;
    show.onclick=()=>{table.hidden=!table.hidden;show.setAttribute('aria-expanded',String(!table.hidden));show.textContent=table.hidden?'Vergelijk':'Sluiten';if(!table.hidden)box.scrollIntoView({block:'start'});};
    clear.onclick=()=>{selected.clear();render();grid.querySelector('input')?.focus({preventScroll:true});};
  }
}
function catalogAdvice(cat){
  const copy={
    kozijnen:['Kunststof kozijnen kiezen','Een vast raam geeft vrij uitzicht. Met een kiepraam kunt u ventileren. Wilt u het raam ook helemaal naar binnen openen, kies dan een draaikiepkozijn.','Wat telt als een vak?','Elke afzonderlijke ruit of raamvleugel telt als een vak. Een bovenlicht telt dus ook mee.'],
    aluminium:['Aluminium voor uw gevel','Kies een vast raam voor uitzicht, een draaikiepraam om te luchten of een schuifpui voor toegang tot uw terras.','Hoe kies ik de indeling?','Bepaal waar u wilt ventileren en waar u vrij uitzicht wilt. Vergelijk daarna de maten van de modellen.'],
    deuren:['De juiste deur voor uw woning','Kies eerst de toepassing. Bepaal daarna hoe de deur opent en of u via een zijlicht meer daglicht wilt.','Waar let ik op bij de draairichting?','Controleer vanaf welke kant de tekening is gemaakt en houd rekening met de looproute en de ruimte voor de deur.'],
    schuifpuien:['Een schuifpui kiezen','Kijk waar u naar buiten wilt lopen en aan welke kant het vaste glas het beste past.','Is de breedte van de pui ook de doorgang?','Nee. De opgegeven maat betreft het complete kozijn. De vrije doorgang hangt af van de indeling en de profielen.'],
    glas:['Glas op maat kiezen','Vergelijk de glasopbouw en controleer de beschikbare ruimte in het kozijn. HR++ heeft twee glasplaten en triple glas heeft er drie.','Kan ik zomaar overstappen op triple glas?','Laat eerst controleren of het kozijn de dikte en het gewicht van het glaspakket aankan.'],
    zaagbladen:['Zaagbladen kiezen','Kies het blad dat bij het te bewerken materiaal en uw machine past.','Welk blad past op mijn machine?','Vergelijk de aansluiting en de toegestane bladlengte met de handleiding van uw machine.']
  }[cat];
  if(!copy)return;
  screen.insertAdjacentHTML('beforeend','<section class="catalogAdvice"><div><h2>'+copy[0]+'</h2><p>'+copy[1]+'</p></div><div><h2>Veelgestelde vragen</h2><details><summary>'+copy[2]+'</summary><p>'+copy[3]+'</p></details><details><summary>Hoe vergelijk ik modellen?</summary><p>Vink onder de producten twee of drie modellen aan en kies Vergelijk. Klik op een modelnaam om de uitvoering te bekijken.</p></details><details><summary>Welke prijs zie ik?</summary><p>De getoonde prijs geldt voor de standaarduitvoering inclusief btw. '+(cat==='zaagbladen'?'Bekijk het product voor de prijs per aantal.':'Maat en opties kunnen de prijs wijzigen. Bij een onbekende prijs kunt u de uitvoering op aanvraag bewaren.')+'</p></details></div></section>');
}
