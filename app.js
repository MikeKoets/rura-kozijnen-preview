const groups = {
  kozijnen:'Kunststof kozijnen', deuren:'Kunststof deuren', schuifpuien:'Kunststof schuifpuien',
  aluminium:'Aluminium kozijnen', glas:'Glas', zaagbladen:'Zaagbladen'
};
const $ = id => document.getElementById(id);
const query = new URLSearchParams(location.search);
const page = document.body.dataset.page;
const money = cents => (cents / 100).toLocaleString('nl-NL',{style:'currency',currency:'EUR'});
const escapeText = text => String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const itemUrl = id => 'product.html?id='+id;
const catUrl = cat => 'assortiment.html?cat='+cat;
const byId = id => products.find(p=>p.id===Number(id));
const popularModels=[1181,1177,487,1183,1262,1844,1701,3737];
const cartKey = 'rura-winkelwagen-v1';
function read(key,fallback){
  try{return JSON.parse(localStorage.getItem(key)) ?? fallback;}catch{return fallback;}
}
const customerButtons=document.querySelectorAll('[data-customer]');
function setCustomerType(type){
  const business=type==='zakelijk';
  $('businessAccess').hidden=!business;
  for(const button of customerButtons)button.setAttribute('aria-pressed',String(button.dataset.customer===(business?'zakelijk':'particulier')));
}
function restoreCustomerType(){
  try{setCustomerType(sessionStorage.getItem('rura-klanttype'));}catch{setCustomerType('particulier');}
}
if(customerButtons.length){
  restoreCustomerType();
  for(const button of customerButtons)button.onclick=()=>{
    setCustomerType(button.dataset.customer);
    try{sessionStorage.setItem('rura-klanttype',button.dataset.customer);}catch{}
  };
  window.addEventListener('pageshow',event=>{if(event.persisted)restoreCustomerType();});
}
function codedSelection(row){
  const values={};
  for(const index of maatwerk.models[row.id]||[]){
    const f=maatwerk.fields[index],value=row.values[f.key];
    if(value!=null)values[f.key]=f.codes?.[f.options.indexOf(value)]??value;
  }
  return values;
}
function exactQuote(id,values){
  const count=Object.keys(values).length;
  return (bronPrijzen[id]||[]).find(([input])=>input.length===count&&input.every(([k,v])=>values[k]===v));
}
function basket(){
  const rows=read(cartKey,[]);
  const valid=Array.isArray(rows)?rows.filter(row=>row && byId(row.id) && Number.isInteger(row.qty) && row.qty>0):[];
  // Older demo carts may contain requests for which a verified quote is now available.
  if(typeof bronPrijzen!=='undefined'&&typeof maatwerk!=='undefined'&&location.port!=='8786'){
    for(const row of valid){
      if(!row.values||row.unitCents!=null)continue;
      const match=exactQuote(row.id,codedSelection(row));
      if(match){
        row.unitCents=match[1];row.discount=match[2];
        row.delivery={period:match[3],date:match[4],checked:bronPrijsDatum};
      }
    }
  }
  return valid;
}
function storeData(key,value){
  try{localStorage.setItem(key,JSON.stringify(value));return true;}
  catch{
    let notice=document.getElementById('storageNotice');
    if(!notice){notice=document.createElement('p');notice.id='storageNotice';notice.setAttribute('role','alert');document.querySelector('main').prepend(notice);}
    notice.textContent='Uw browser kan de bestelling niet bewaren. Sta lokale opslag toe en probeer opnieuw.';
    notice.scrollIntoView({block:'center'});return false;
  }
}
function writeCart(rows){
  if(!storeData(cartKey,rows))return false;
  $('count').textContent=rows.reduce((n,row)=>n+row.qty,0);
  return true;
}
function configText(row){
  if(Array.isArray(row.choices))return row.choices.map(([label,value])=>escapeText(label)+' · '+escapeText(value)).join('<br>');
  return [row.width && row.height ? row.width+' × '+row.height+' mm':'',row.color,row.glass].filter(Boolean).map(escapeText).join(' · ');
}
function cartConfiguration(row){
  if(!row.choices || !row.values)return '<p>'+configText(row)+'</p>';
  const v=row.values;
  const size=v.prod_external_width_in_mm && v.prod_external_height_in_mm ? v.prod_external_width_in_mm+' × '+v.prod_external_height_in_mm+' mm' : '';
  const colors=[v.prod_color_inside||v.aluminum_product_interior_color,v.prod_color_profile_exterior||v.aluminum_product_extirior_color].filter(Boolean).join(' / ');
  return '<p>'+[size,colors].filter(Boolean).map(escapeText).join('<br>')+'</p><details class="cartSpecs"><summary>Volledige uitvoering</summary><p>'+configText(row)+'</p></details>';
}
function unitPrice(row){
  if(byId(row.id).cat==='zaagbladen' && row.qty>=10)return row.id===2298?150:300;
  if(Number.isSafeInteger(row.unitCents) && row.unitCents>0)return row.unitCents;
  return byId(row.id).cat==='zaagbladen'?byId(row.id).price:null;
}
function total(rows){return rows.reduce((n,row)=>n+unitPrice(row)*row.qty,0);}
// Use Rura's catalog tags where present. Model-based collections cover the remaining ranges.
const sections = {
  deuren: [
    ['achterdeuren','Enkele achterdeuren'], ['terrasdeuren','Dubbele terrasdeuren'],
    ['voordeuren','Voordeuren met kozijn'], ['maatwerkvoordeuren','Voordeur maatwerkkozijnen']
  ],
  aluminium: [['ramen','Aluminium ramen'], ['schuifpuien','Aluminium schuifpuien']],
  glas: [['enkel','Enkel glas',[2730]], ['gelaagd','Gelaagd enkel glas',[2974]],
    ['hr-plus','HR++ isolatieglas',[2979]], ['triple','HR+++ triple glas',[2981]]],
  kozijnen: [
    ['vast','Vaste kozijnen',[487,2673,3476,1056,1167]],
    ['kiep','Kiepkozijnen',[1183,3382,3309,3317]],
    ['draaikiep','Draaikiepkozijnen',[1181,3345,3445,3297,1177,1230,3396,3262,3416,3424,3325,1244,1262,3369,3359,3276,3253,3337,2567,3289]]
  ],
  schuifpuien: [['enkel','Enkele schuifpuien',[1325]],['dubbel','Dubbele schuifpuien',[1331]]],
  zaagbladen: [['hout','Hout en kunststof',[2298]],['spijkers','Hout met spijkers',[2308]],['metaal','Metaal',[2310]]]
};
function belongs(product, section){
  const [,tag,ids]=section;
  return ids ? ids.includes(product.id) : product.tags.includes(tag);
}
const sectionUrl=(cat,section)=>catUrl(cat)+'&sub='+section[0];
function sectionLinks(cat,withImages=false){
  return sections[cat].map(section=>{
    const members=products.filter(p=>p.cat===cat && belongs(p,section) && (!withImages||fitsModel(p,measurement('breedte'),measurement('hoogte'))));
    if(!members.length)return '';
    if(withImages){
      const product=members[0],src=hasMaterialImage(product)?productThumbnail(product):product.img;
      return '<a href="'+sectionUrl(cat,section)+'"><img alt="" width="80" height="80" src="'+src+'"><span>'+section[1]+'<small>'+members.length+(members.length===1?' model':' modellen')+'</small></span></a>';
    }
    return '<a href="'+sectionUrl(cat,section)+'"><span>'+section[1]+'</span><b>'+members.length+'</b></a>';
  }).join('');
}
function crumbs(name,cat,section){
  const parent=cat ? '<a href="'+catUrl(cat)+'">'+groups[cat]+'</a> / ' : '';
  const child=section ? '<a href="'+sectionUrl(cat,section)+'">'+section[1]+'</a> / ' : '';
  return '<div class="crumb"><a href="index.html">Home</a> / '+parent+child+escapeText(name)+'</div>';
}
const categoryLinks=Object.entries(groups).map(([key,title])=>'<a href="'+catUrl(key)+'">'+title+'</a>').join('');
const menuGuide={
  kozijnen:['Van een vast raam voor extra licht tot een draaikiepraam om te ventileren.',[[487,'Vast kozijn'],[1181,'Draaikiepkozijn'],[1177,'Draaikiep met zijvak']]],
  deuren:['Kies een voordeur, achterdeur of dubbele deur naar het terras.',[[1845,'Voordeur Buren'],[3548,'Enkele achterdeur'],[3504,'Dubbele deur']]],
  schuifpuien:['Verbind uw woning met de tuin. Kies één of twee schuivende delen.',[[1325,'Enkele schuifpui'],[1331,'Dubbele schuifpui']]],
  aluminium:['Slanke profielen voor ramen en schuifpuien op maat.',[[1701,'Vast kozijn'],[1719,'Draaikiepkozijn'],[2120,'Schuifpui']]],
  glas:['Kies uw glas op basis van isolatie, veiligheid en de ruimte in uw kozijn.'],
  zaagbladen:['Kies het juiste reciprozaagblad voor het materiaal dat u gaat zagen.']
};
function desktopPanel(cat){
  const [intro,models]=menuGuide[cat];
  const advice=cat==='zaagbladen'?[['index.html#veelgestelde-vragen','Veelgestelde vragen'],['advies.html','Vraag om advies']]:
    [['index.html#modelzoeker','Zoeken op maat'],['assets/meetblad.pdf','Meetblad (pdf)'],['advies.html','Persoonlijk advies']];
  const links=items=>items.map(([url,label])=>'<a href="'+url+'">'+label+'</a>').join('');
  return '<div class="menuLead"><h2>'+groups[cat]+'</h2><p>'+intro+'</p><a href="'+catUrl(cat)+'">Bekijk alles<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 12h17m-7-7 7 7-7 7"/></svg></a></div>'+
    '<div><h3>'+(cat==='zaagbladen'?'Materiaal':'Kies uw type')+'</h3>'+sectionLinks(cat)+'</div>'+
    (models?'<div><h3>Direct samenstellen</h3>'+links(models.map(([id,label])=>[itemUrl(id),label]))+'</div>':'')+
    '<div><h3>Keuzehulp</h3>'+links(advice)+'</div>'+
    '<a class="menuScene" href="'+catUrl(cat)+'" aria-label="Bekijk alle producten in '+groups[cat]+'"><img class="menuPhoto" src="assets/sfeer/'+cat+'.jpg" loading="lazy" alt=""></a>';
}
function categoryMenu(cat,nav){
  const compact=nav==='desktopNav'&&['deuren','schuifpuien'].includes(cat);
  const title=compact?'<span class="fullCategory">'+groups[cat]+'</span><span class="shortCategory">'+(cat==='deuren'?'Deuren':'Schuifpuien')+'</span>':groups[cat];
  const panelId=nav+'-'+cat;
  return '<div class="categoryMenu"><a href="'+catUrl(cat)+'">'+title+'</a><button type="button" class="subToggle" aria-expanded="false" aria-controls="'+panelId+'" aria-label="Subcategorieën '+groups[cat]+'"><span aria-hidden="true"></span></button><div class="categoryChildren" id="'+panelId+'" hidden>'+(nav==='desktopNav'?desktopPanel(cat):sectionLinks(cat))+'</div></div>';
}
for(const nav of ['desktopNav','mobileCats']){
  const menu=$(nav);
  const categories=Object.keys(groups).map(cat=>categoryMenu(cat,nav)).join('');
  menu.innerHTML=nav==='mobileCats'?categories:'<a class="navHome" href="index.html" aria-label="Home"><svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M2 11 12 2l10 9-1.6 1.8-1.4-1.3V22h-5v-7h-4v7H5V11.5l-1.4 1.3Z"/></svg></a>'+categories+'<a href="inspiratie.html">Inspiratie</a><a href="advies.html">Contact</a>';
}
const desktopMenu=$('desktopNav');
let menuTimer,hoverMenu;
function openCategory(button){
  closeSubmenus();
  button.setAttribute('aria-expanded','true');
  $(button.getAttribute('aria-controls')).hidden=false;
}
for(const item of desktopMenu.querySelectorAll('.categoryMenu')){
  const toggle=item.querySelector('.subToggle');
  item.addEventListener('pointerenter',e=>{
    if(e.pointerType!=='mouse')return;
    clearTimeout(menuTimer);
    if(toggle.getAttribute('aria-expanded')==='true')return;
    menuTimer=setTimeout(()=>{openCategory(toggle);hoverMenu=toggle;},150);
  });
  item.addEventListener('pointerleave',e=>{
    if(e.pointerType!=='mouse')return;
    clearTimeout(menuTimer);
    if(!item.querySelector('.categoryChildren:focus-within'))menuTimer=setTimeout(closeSubmenus,220);
  });
  item.addEventListener('focusout',e=>{if(e.relatedTarget&&!item.contains(e.relatedTarget))closeSubmenus();});
}
matchMedia('(min-width:1024px)').addEventListener('change',closeSubmenus);
function closeSubmenus(){
  clearTimeout(menuTimer);hoverMenu=null;
  for(const button of document.querySelectorAll('.subToggle[aria-expanded="true"]')){
    button.setAttribute('aria-expanded','false');
    $(button.getAttribute('aria-controls')).hidden=true;
  }
}
document.addEventListener('click',event=>{
  const button=event.target.closest('.subToggle');
  if(button&&(button===hoverMenu||button.getAttribute('aria-expanded')==='false'))openCategory(button);
  else closeSubmenus();
});
document.addEventListener('keydown',event=>{
  if(event.key!=='Escape')return;
  const button=document.querySelector('.subToggle[aria-expanded="true"]');
  if(button){closeSubmenus();button.focus();}
  else if(!$('mobileMenu').hidden){$('openMenu').click();$('openMenu').focus();}
});
$('openMenu').onclick=()=>{
  const menu=$('mobileMenu');
  menu.hidden=!menu.hidden;
  $('openMenu').setAttribute('aria-expanded',String(!menu.hidden));
  $('openMenu').setAttribute('aria-label',menu.hidden?'Menu openen':'Menu sluiten');
};
$('count').textContent=basket().reduce((n,row)=>n+row.qty,0);
const screen=$('shop');
const photoUrl=category=>'assets/sfeer/'+category+'.jpg';
const photoDescriptions={
  kozijnen:'Licht kunststof raamprofiel in een gemetselde gevel',
  deuren:'Groene voordeur met zijlicht in een bakstenen entree',
  schuifpuien:'Brede schuifpui tussen een woonkamer en het terras',
  aluminium:'Slanke donkere profielen van een aluminium hoekraam',
  glas:'Detail van de glaslagen en afstandhouders',
  zaagbladen:'Detail van de tanden van reciprozaagbladen'
};
function architecture(p){return ['kozijnen','aluminium','deuren','schuifpuien'].includes(p.cat);}
function hasMaterialImage(p){return p.cat==='glas'||architecture(p);}
function collectionRender(p){return architecture(p)&&![487,1181].includes(p.id)}
function productThumbnail(p){return collectionRender(p)?'assets/atelier/'+p.id+'-kaart.webp':'assets/kaartbeelden/'+p.id+'.webp'}
function productImage(p){
  if(collectionRender(p))return 'assets/atelier/'+p.id+'-studio.webp';
  if(p.cat==='kozijnen')return 'assets/kunststof-studio/'+p.id+'.webp';
  if(p.cat==='glas'||p.id===1701||p.id===1719)return 'assets/materiaalstudio/'+p.id+'.webp';
  if(architecture(p))return 'assets/modelstudio/'+p.id+'.webp';
  return p.img;
}
const dimensionKeys=['prod_external_width_in_mm','prod_external_height_in_mm'];
function measurement(param){
  const n=Number(query.get(param));return Number.isSafeInteger(n)&&n>0?n:null;
}
function modelLimits(p){
  const ids=maatwerk.models[p.id]||[];
  return dimensionKeys.map(key=>ids.map(id=>maatwerk.fields[id]).find(f=>f.key===key));
}
function fitsModel(p,width,height){
  if(!width&&!height)return true;
  const [w,h]=modelLimits(p);
  return w && h && (!width||(width>=Number(w.min)&&width<=Number(w.max))) && (!height||(height>=Number(h.min)&&height<=Number(h.max)));
}
function finderForm(home=false){
  const family=home?'<label>Product<select name="cat">'+Object.entries(groups).filter(([id])=>id!=='zaagbladen').map(([id,name])=>'<option value="'+id+'">'+name+'</option>').join('')+'</select></label>':'';
  const keep=home?'':['cat','sort','q'].filter(k=>query.get(k)).map(k=>'<input type="hidden" name="'+k+'" value="'+escapeText(query.get(k))+'">').join('');
  return '<form class="sizeFinder" action="assortiment.html'+(home?'':'#modellen')+'">'+family+keep+(!home?filterFields(Object.hasOwn(groups,query.get('cat'))?query.get('cat'):''):'')+['breedte','hoogte'].map(k=>'<label>'+k[0].toUpperCase()+k.slice(1)+' (mm)<input type="number" inputmode="numeric" step="1" min="1" max="99999" name="'+k+'" value="'+(measurement(k)||'')+'" placeholder="Bijv. '+(k==='breedte'?'1200':'1000')+'"></label>').join('')+'<button class="cta" type="submit">Toon modellen</button></form>';
}
function carrySize(url){
  const params=new URLSearchParams();
  for(const key of ['breedte','hoogte'])if(measurement(key))params.set(key,measurement(key));
  return params.size?url+(url.includes('?')?'&':'?')+params:url;
}
function cardSources(product){
  if(!hasMaterialImage(product))return '';
  return ' srcset="'+productThumbnail(product)+' 420w, '+productImage(product)+(collectionRender(product)?' 1152w':' 900w')+'" sizes="(max-width:720px) 45vw, (max-width:1100px) 30vw, 320px" width="900" height="900"';
}
function cardAmount(p){
  const entry=typeof bronPrijzen!=='undefined'&&bronPrijzen[p.id]?.[0];
  return entry?entry[1]:p.id===3253?null:p.price;
}
function cardPriceText(p){
  const n=cardAmount(p);
  return n===null?'Prijs op aanvraag':money(n);
}
function card(p){
  const [width,height]=modelLimits(p);
  const lead=typeof bronPrijzen!=='undefined'&&bronPrijzen[p.id]?.[0]?.[3];
  const discount=typeof bronPrijzen!=='undefined'&&bronPrijzen[p.id]?.[0]?.[2];
  const hover=architecture(p)?'<img class="facadePreview" loading="lazy" src="assets/'+(p.id===1181?'draaikiep/gevel':p.id===487?'vast/gevel':'atelier/'+p.id+'-gevel')+'.webp?v=71" alt="">':'';
  const action=maatwerk.models[p.id]?.length?'Samenstellen':'Bekijken';
  const period=lead?'<span class="catalogLead">Levertijd · '+escapeText(deliveryText({period:lead}))+'</span>':'';
  const sizes=width&&height?'<dl class="cardMeasures"><dt>Breedte</dt><dd>'+width.min+'–'+width.max+' mm</dd><dt>Hoogte</dt><dd>'+height.min+'–'+height.max+' mm</dd></dl>':'';
  return '<a class="model '+(hasMaterialImage(p)?'materialCard':'')+'" href="'+carrySize(itemUrl(p.id))+'"><img loading="lazy" src="'+productImage(p)+'"'+cardSources(p)+' alt="">'+hover+'<div><small>'+groups[p.cat]+'</small><h3>'+escapeText(p.name)+'</h3>'+sizes+'<span class="cardPrice"><b>'+cardPriceText(p)+'</b>'+(discount?'<em>'+discount+'% korting</em>':'')+'</span>'+period+'<span class="cardAction">'+action+'</span></div></a>';
}
function searchWords(value){
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9+]+/g,' ').replace(/draai\s+kiep/g,'draaikiep').trim().split(/\s+/).filter(Boolean);
}
function matchesSearch(product,terms){
  if(!terms.length)return true;
  const labels=sections[product.cat].filter(s=>belongs(product,s)).map(s=>s[1]);
  const words=searchWords([product.name,groups[product.cat],...product.tags,...labels].join(' '));
  return terms.every(term=>words.some(word=>term.startsWith('hr+')?word===term:word.includes(term)));
}
const carouselArrow='<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>';
function productRail(block,title){
  block.innerHTML='<div class="relatedHeading"><h2 id="relatedTitle">' + title + '</h2><div class="shelfControls" hidden><button type="button" aria-label="Vorig product" aria-controls="relatedTrack">'+carouselArrow+'</button><button type="button" aria-label="Volgend product" aria-controls="relatedTrack">'+carouselArrow+'</button></div></div><div class="grid" id="relatedTrack"></div>';
}
function setupCarousel(track){
  let cards=Array.from(track.children);
  const buttons=track.parentElement.querySelector('.shelfControls');
  const [prev,next]=buttons.children;
  function refresh(){
    const end=track.scrollWidth-track.clientWidth;
    buttons.hidden=end<2;
    prev.disabled=track.scrollLeft<2;
    next.disabled=track.scrollLeft>=end-2;
  }
  function offset(card){return card.getBoundingClientRect().left-cards[0].getBoundingClientRect().left;}
  function move(direction){
    const target=direction>0?cards.find(card=>offset(card)>track.scrollLeft+2):cards.slice().reverse().find(card=>offset(card)<track.scrollLeft-2);
    if(target)track.scrollTo({left:offset(target),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  prev.onclick=()=>move(-1);next.onclick=()=>move(1);
  track.onkeydown=event=>{
    const i=cards.indexOf(event.target);
    if(i<0||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    event.preventDefault();
    const target=event.key==='Home'?0:event.key==='End'?cards.length-1:i+(event.key==='ArrowRight'?1:-1);
    cards[Math.max(0,Math.min(cards.length-1,target))].focus();
  };
  const selected=track.querySelector('[aria-current]');
  if(selected)track.scrollLeft=offset(selected);
  track.addEventListener('scroll',refresh,{passive:true});
  new ResizeObserver(refresh).observe(track);
  refresh();
  return ()=>{
    cards=Array.from(track.children);
    track.scrollLeft=0;
    refresh();
  };
}
function assortment(){
  const cat=query.get('cat');
  const current=Object.hasOwn(groups,cat)?cat:'';
  const section=sections[current]?.find(entry=>entry[0]===query.get('sub'));
  const term=(query.get('q')||'').trim();
  $('query').value=term;
  const title=term?'Zoekresultaten voor “'+term+'”':section?.[1]||groups[current]||'Alle producten';
  const terms=searchWords(term);
  const matches=products.filter(p=>(!current||p.cat===current)&&(!section||belongs(p,section))&&fitsModel(p,measurement('breedte'),measurement('hoogte'))&&
    matchesSearch(p,terms)&&extraMatch(p));
  if(query.get('sort')==='laag')matches.sort((a,b)=>(cardAmount(a)??Infinity)-(cardAmount(b)??Infinity));
  else if(query.get('sort')==='hoog')matches.sort((a,b)=>(cardAmount(b)??-1)-(cardAmount(a)??-1));
  document.title=title+' | Rura Kozijnen';
  const sizeFilter=measurement('breedte')||measurement('hoogte')||measurement('vakken')||priceLimit('minprijs')||priceLimit('maxprijs')||section;
  const reset=new URLSearchParams(query);
  for(const key of ['breedte','hoogte','minprijs','maxprijs','vakken','sub'])reset.delete(key);
  const dimensions=['breedte','hoogte'].filter(key=>measurement(key)).map(key=>key+' '+measurement(key)+' mm');
  if(section)dimensions.unshift(section[1]);
  if(measurement('vakken'))dimensions.push(measurement('vakken')+' vakken');
  for(const k of ['minprijs','maxprijs'])if(priceLimit(k))dimensions.push((k==='minprijs'?'vanaf ':'tot ')+money(priceLimit(k)));
  const resetUrl='assortiment.html?'+escapeText(reset.toString())+'#modellen';
  const resetLink=sizeFilter?'<a class="appliedSize" href="'+resetUrl+'" aria-label="Wis filters, '+dimensions.join(', ')+'">'+dimensions.join(' · ')+'<span aria-hidden="true">×</span></a>':'';
  const filter=current==='zaagbladen'?'':'<button type="button" class="filterTrigger" id="toggleSize" aria-controls="sizeOptions" aria-expanded="false"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 7h6m4 0h8M3 17h10m4 0h4"/><circle cx="11" cy="7" r="2"/><circle cx="15" cy="17" r="2"/></svg>Filters</button>';
  const sort='<label class="catalogSort"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 6h16M4 12h12M4 18h7"/></svg><select id="sort" aria-label="Sorteer producten"><option value="">Sorteren</option><option value="laag">Laagste prijs</option><option value="hoog">Hoogste prijs</option></select></label>';
  const panel=filter?'<div class="catalogFilterPanel" id="sizeOptions" hidden><p>Filter op standaardprijs of vul uw maat in millimeters in.</p>'+finderForm()+'</div>':'';
  const toolbar='<div class="catalogTools" id="modellen"><div class="catalogControls">'+filter+sort+'</div>'+panel+resetLink+'<div class="catalogCount"><strong>'+matches.length+(matches.length===1?' product':' producten')+'</strong><span>Standaardprijzen incl. btw</span></div></div>';
  const subcategories=current?sectionLinks(current,true):'';
  const shelves=subcategories?'<section class="categoryCarousel" aria-label="Subcategorieën"><h2>Kies uw type</h2><div class="shelfControls" hidden><button type="button" aria-label="Vorige subcategorie" aria-controls="subcategories">'+carouselArrow+'</button><button type="button" aria-label="Volgende subcategorie" aria-controls="subcategories">'+carouselArrow+'</button></div><div class="shelves" id="subcategories">'+subcategories+'</div></section>':'';
  const leads={
    kozijnen:'Kies vast glas voor vrij uitzicht of een raam dat u kunt openen.',
    deuren:'Kies de draairichting en bepaal hoeveel licht u in de hal wilt.',
    schuifpuien:'Schuivende delen houden de ruimte voor de pui vrij.',
    aluminium:'Combineer slanke lijnen met een eigen kleur aan elke zijde.',
    glas:'Vergelijk isolatie, lichtinval en privacy voor uw ruimte.',
    zaagbladen:'Kies een blad dat past bij het materiaal dat u wilt zagen.'
  };
  const heading=current ? '<div class="collectionBanner"><img src="'+photoUrl(current)+'" alt=""><div><h1>'+escapeText(title)+'</h1><p>'+leads[current]+'</p></div></div>' : '<h1>'+escapeText(title)+'</h1>';
  screen.innerHTML=crumbs(section?.[1]||groups[current]||'Assortiment',section?current:null)+heading+(current?'':'<div class="chips"><a href="assortiment.html">Alles</a>'+categoryLinks+'</div>')+shelves+toolbar+'<div class="grid">'+matches.map(card).join('')+'</div>'+(!matches.length?'<div class="emptyResults"><h2>Geen passend model gevonden</h2><p>'+(sizeFilter?'Probeer een andere maat of wis uw filters.':'Probeer een kortere zoekterm, zoals ‘kozijn’ of ‘schuifpui’.')+'</p><a class="textLink" href="'+(sizeFilter?resetUrl:'assortiment.html')+'">'+(sizeFilter?'Wis filters':'Bekijk alle producten')+'</a></div>':'');
  if(matches.length)compareModels(matches);
  if(!term)catalogAdvice(current);
  if(filter){
    const form=$('sizeOptions').querySelector('form');
    const min=form.elements.minprijs,max=form.elements.maxprijs;
    form.oninput=()=>max.setCustomValidity(max.value&&min.valueAsNumber>max.valueAsNumber?'Vul een hogere maximumprijs in.':'');
  }
  if(section)screen.querySelector('.shelves a[href="'+sectionUrl(current,section)+'"]')?.setAttribute('aria-current','page');
  for(const a of screen.querySelectorAll('.chips a,.shelves a'))if(!a.href.includes('cat=zaagbladen')){
    const next=new URL(carrySize(a.getAttribute('href')),location.href);
    for(const k of ['minprijs','maxprijs','sort','q','vakken'])if(query.get(k)&& (k!=='vakken'||current))next.searchParams.set(k,query.get(k));
    a.href='assortiment.html?'+next.searchParams;
  }
  if(subcategories)setupCarousel($('subcategories'));
  if(filter)$('toggleSize').onclick=()=>{
    const options=$('sizeOptions');
    options.hidden=!options.hidden;
    $('toggleSize').setAttribute('aria-expanded',String(!options.hidden));
  };
  $('sort').value=query.get('sort')||'';
  $('sort').onchange=()=>{query.set('sort',$('sort').value);location.href='assortiment.html?'+query+'#modellen';};
}
function installPurchaseBar(product,action){
  const bar=document.createElement('aside');
  bar.className='purchaseBar';bar.hidden=true;bar.setAttribute('aria-label','Prijs en bestellen');
  bar.innerHTML='<div class="wrap purchaseInner"><span class="purchaseName"></span><div class="purchaseAmount"><small></small><strong></strong></div><button class="cta" id="stickyPurchase" type="submit" form="orderForm"></button></div>';
  bar.querySelector('.purchaseName').textContent=product.name;
  const button=bar.querySelector('button'),label=bar.querySelector('small'),price=bar.querySelector('strong');
  button.textContent=action;
  document.body.append(bar);
  document.body.classList.add('withPurchaseBar');
  const forward=document.querySelector('#orderForm .forwardStep');
  const desktop=matchMedia('(min-width:1000px)');
  const next=document.createElement('button');
  if(forward){
    bar.querySelector('.purchaseName').insertAdjacentHTML('beforeend','<small class="chosenLine"></small>');
    next.type='button';next.className='cta dockNext';next.onclick=()=>forward.click();
    bar.querySelector('.purchaseInner').append(next);
    new MutationObserver(visibility).observe(forward,{attributes:true,childList:true});
    new ResizeObserver(visibility).observe(forward);
  }
  function visibility(){
    bar.hidden=window.scrollY<32&&!(desktop.matches&&forward);
    if(!forward)return;
    next.hidden=!desktop.matches||forward.hidden||forward.getBoundingClientRect().bottom<=innerHeight-bar.offsetHeight;
    if(next.textContent!==forward.textContent)next.textContent=forward.textContent;
  }
  window.addEventListener('resize',visibility);
  window.addEventListener('scroll',visibility,{passive:true});
  window.addEventListener('pageshow',visibility);
  visibility();
  return (amount,caption,disabled=false)=>{
    price.textContent=amount;label.textContent=caption;button.disabled=disabled;
  };
}
function product(){
  const p=byId(query.get('id'));
  if(!p){screen.innerHTML='<h1>Product niet gevonden</h1><a href="assortiment.html">Naar alle producten</a>';return;}
  document.title=p.name+' | Rura Kozijnen';
  if(maatwerk.models[p.id]?.length){configureModel(p);return;}
  const accessory=p.cat==='zaagbladen';
  screen.innerHTML='<h1 class="productTitle">'+escapeText(p.name)+'</h1><div class="productLayout"><figure class="productPhoto"><img src="'+productImage(p)+'" alt="'+escapeText(p.name)+'"></figure><section><p class="price">'+cardPriceText(p)+'</p>'+deliveryLine(null)+(accessory?'<form id="orderForm"><label>Aantal<input type="number" name="qty" value="1" min="1" max="99" required></label><button class="cta">In winkelwagen</button></form>':'<p>Voor dit model kunt u de uitvoering rechtstreeks met Rura bespreken.</p><a class="textLink" href="'+escapeText(p.url)+'">Bekijk het model bij Rura</a>')+'</section></div>';
  staticProductGallery(p);
  if(accessory){
    const quantity=$('orderForm').elements.qty;
    const updateBar=installPurchaseBar(p,'In winkelwagen');
    const showTierPrice=()=>{
      const count=quantity.valueAsNumber,unit=unitPrice({id:p.id,qty:count});
      screen.querySelector('.price').textContent=money(unit)+' per stuk incl. btw';
      updateBar(quantity.validity.valid?money(unit*count):'Controleer het aantal',count>1?count+' stuks · incl. btw':'Per stuk · incl. btw');
    };
    quantity.oninput=showTierPrice;showTierPrice();
    quantity.closest('label').insertAdjacentHTML('afterend','<p>Vanaf 10 stuks '+money(unitPrice({id:p.id,qty:10}))+' per stuk.</p>');
  }
  if(accessory)$('orderForm').onsubmit=e=>{
    e.preventDefault();const rows=basket();rows.push({id:p.id,qty:Number(e.target.elements.qty.value)});
    if(writeCart(rows))location.href='winkelwagen.html';
  };
}
const deliveryDay=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Amsterdam'}).format(new Date());
function deliveryText(delivery){
  const period=delivery?.period?.replace(/(\d)\s*-\s*(\d)/g,'$1–$2');
  const date=location.hostname==='127.0.0.1'&&location.port==='8786'&&delivery?.checked===deliveryDay()?delivery.date:'';
  return [period,date?'rond '+date:''].filter(Boolean).join(' · ')||'Op aanvraag';
}
function weekEstimate(delivery){
  // ISO weeks are an indication from the quoted lead time, never an old delivery date.
  const range=delivery?.period?.trim().match(/^(\d+)(?:\s*[-–]\s*(\d+))?\s*weken?$/i);
  if(!range||delivery.date&&delivery.checked===deliveryDay()&&location.port==='8786')return '';
  function week(offset){
    const d=new Date(deliveryDay()+'T00:00:00Z');
    d.setUTCDate(d.getUTCDate()+7*offset+4-(d.getUTCDay()||7));
    return Math.ceil(((d-Date.UTC(d.getUTCFullYear(),0,1))/86400000+1)/7);
  }
  const first=week(+range[1]),last=week(+(range[2]||range[1]));
  return ' · circa week '+first+(first===last?'':first>last?' t/m '+last:'–'+last);
}
function deliveryLine(delivery){
  return '<p class="deliveryLine"><b>Verwachte levering</b> '+escapeText(deliveryText(delivery)+weekEstimate(delivery))+'</p>';
}
function empty(){return '<p class="emptyCart">Uw winkelwagen is leeg.</p><a class="cta" href="assortiment.html">Bekijk het assortiment</a>';}
function summary(rows){
  if(rows.some(row=>unitPrice(row)===null))return '<aside class="summary"><h3>Besteloverzicht</h3><div class="sum"><strong>Totaal</strong><b>Op aanvraag</b></div><p>Voor één of meer uitvoeringen is een maatwerkprijs nodig. Dit is een testbestelling.</p>';
  const gross=total(rows),net=Math.round(gross/1.21);
  const discounts=[...new Set(rows.map(r=>String(r.discount||'')).filter(v=>/^\d+(?:[,.]\d+)?$/.test(v)&&parseFloat(v)>0))];
  const saving=discounts.length?'<p class="discountNote">Korting verwerkt op de betreffende artikelen · '+discounts.join('% / ')+'%</p>':'';
  const items=rows.reduce((n,r)=>n+r.qty,0);
  return '<aside class="summary"><h3>Besteloverzicht</h3><p>'+items+(items===1?' artikel':' artikelen')+'</p>'+saving+'<dl class="orderAmounts"><div><dt>Exclusief btw</dt><dd>'+money(net)+'</dd></div><div><dt>Btw (21%)</dt><dd>'+money(gross-net)+'</dd></div></dl><div class="sum"><strong>Totaal incl. btw</strong><b>'+money(gross)+'</b></div><p class="hint">Exclusief eventuele verzendkosten en montage. Dit is een testbestelling.</p>';

}
function cartImage(row,index){
  const p=byId(row.id);
  if(!row.values||!maatwerk.models[p.id]?.length)return '<img src="'+productImage(p)+'" alt="">';
  const controls=new Map(maatwerk.models[p.id].map(i=>{
    const f=maatwerk.fields[i];return [f.key,{value:String(row.values[f.key]||''),options:[{value:f.options?.[0]||''}]}];
  }));
  const image=architecture(p)?configuredImage(p,controls,'config','cart-'+index):glassSection(controls);
  return '<span class="orderPreview">'+image+'</span>';
}
function cart(){
  const rows=basket();
  screen.innerHTML=crumbs('Winkelwagen')+'<h1>Uw winkelwagen</h1>'+(rows.length?'<div class="checkoutLayout"><div>'+rows.map((row,i)=>{
    const p=byId(row.id);
    return '<article class="cartLine">'+cartImage(row,i)+'<div><a href="'+itemUrl(p.id)+'"><strong>'+escapeText(p.name)+'</strong></a>'+((row.floor||row.room)?'<p>'+escapeText([row.floor,row.room].filter(Boolean).join(' · '))+'</p>':'')+deliveryLine(row.delivery)+cartConfiguration(row)+'<div class="cartActions">'+(row.line?'<a class="textLink" href="'+itemUrl(p.id)+'&bewerken='+encodeURIComponent(row.line)+'">Configuratie wijzigen</a>':'')+'<button type="button" class="duplicate" data-copy="'+i+'">Dupliceren</button></div><div class="cartQuantity"><label>Aantal<input aria-label="Aantal '+escapeText(p.name)+'" data-qty="'+i+'" type="number" required inputmode="numeric" min="1" max="99" value="'+row.qty+'"></label><button data-remove="'+i+'">Verwijderen</button></div></div><b>'+(unitPrice(row)===null?'Prijs op aanvraag':money(row.qty*unitPrice(row)))+'</b></article>';
  }).join('')+'<a class="textLink" href="assortiment.html">Verder winkelen</a></div>'+summary(rows)+'<a class="cta" href="afrekenen.html">Naar afrekenen</a></aside></div>':empty());
  if(rows.length)projectTools(screen.querySelector('.summary'),()=>basket());
}
function orderLines(rows){
  return rows.map((row,i)=>{
    const p=byId(row.id);
    return '<article class="orderItem">'+cartImage(row,i)+'<div><h4>'+escapeText(p.name)+'</h4><p>'+row.qty+' × '+(unitPrice(row)===null?'prijs op aanvraag':money(unitPrice(row)))+'</p>'+deliveryLine(row.delivery)+cartConfiguration(row)+'</div></article>';
  }).join('');
}
function checkout(){
  const rows=basket();
  screen.innerHTML=crumbs('Afrekenen')+'<h1>Afrekenen</h1>'+(rows.length?'<div class="checkoutLayout"><form id="checkout"><h3>Voorbeeldbestelling</h3><p>Probeer de bestelroute met fictieve gegevens. Er wordt niets verzonden of afgeschreven.</p><label>Naam<input required value="Sam Voorbeeld" autocomplete="off"></label><label>E-mailadres<input type="email" required value="sam@example.com" autocomplete="off"></label><label>Straat en huisnummer<input required value="Voorbeeldstraat 1" autocomplete="off"></label><div class="pair"><label>Postcode<input required value="1234 AB"></label><label>Plaats<input required value="Voorbeeldstad"></label></div><button class="cta">Plaats testbestelling</button></form>'+summary(rows)+orderLines(rows)+'</aside></div>':empty());
  if($('checkout'))$('checkout').onsubmit=e=>{
    e.preventDefault();const current=basket();
    if(JSON.stringify(current)!==JSON.stringify(rows)){location.href='winkelwagen.html';return;}
    completePreview(e.currentTarget,rows);
  };
}
function receipt(){
  const order=read('rura-testorder',null);
  screen.innerHTML=crumbs('Bevestiging')+(order?'<h1>Uw testbestelling is afgerond</h1><p>Bestelnummer '+escapeText(order.number)+'</p>'+summary(order.rows)+orderLines(order.rows)+'</aside>':'<h1>Geen testbestelling gevonden</h1>')+'<a class="textLink" href="assortiment.html">Terug naar de webshop</a>';
}
if(page==='index'){
  const photos=document.querySelectorAll('.heroMedia img');
  const selectors=document.querySelectorAll('.sceneNav [aria-pressed]');
  const pause=document.querySelector('.scenePause');
  const hero=document.querySelector('.architectureHero');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let active=0,sceneTimer,inView=false,paused=false,startX;
  function scheduleScene(){
    clearTimeout(sceneTimer);
    pause.hidden=motion.matches;
    pause.setAttribute('aria-label',paused?'Diavoorstelling starten':'Diavoorstelling pauzeren');
    pause.classList.toggle('paused',paused);
    if(!paused&&inView&&!document.hidden&&!motion.matches)
      sceneTimer=setTimeout(()=>chooseScene((active+1)%photos.length),8500);
  }
  function chooseScene(index){
    active=index;
    photos.forEach((photo,i)=>{
      photo.hidden=false;
      photo.setAttribute('aria-hidden',String(i!==index));
      selectors[i].setAttribute('aria-pressed',String(i===index));
    });
    scheduleScene();
  }
  chooseScene(0);
  pause.onclick=()=>{paused=!paused;scheduleScene()};
  selectors.forEach((button,i)=>button.onclick=()=>chooseScene(i));
  new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;scheduleScene()}).observe(hero);
  document.addEventListener('visibilitychange',scheduleScene);
  motion.addEventListener('change',scheduleScene);
  hero.addEventListener('touchstart',event=>{clearTimeout(sceneTimer);startX=event.touches[0].clientX;},{passive:true});
  hero.addEventListener('touchend',event=>{
    const distance=event.changedTouches[0].clientX-startX;
    if(Math.abs(distance)>60)chooseScene((active+(distance<0?1:photos.length-1))%photos.length);
    else scheduleScene();
  });
  hero.addEventListener('touchcancel',scheduleScene);
  // WooCommerce Store API, Rura Kozijnen, orderby=popularity&order=desc, 2026-12-11.
  const bestsellers=popularModels.map(byId).filter(Boolean);
  productRail($('bestsellers'),'Meest verkochte producten');
  const rail=$('relatedTrack');
  rail.innerHTML=bestsellers.map(card).join('');
  setupCarousel(rail);
  $('finder').innerHTML=finderForm(true);
  $('cards').innerHTML=Object.entries(groups).map(([cat,title],i)=>'<a class="card collection" href="'+catUrl(cat)+'"><img loading="'+(i<2?'eager':'lazy')+'" src="'+photoUrl(cat)+'" alt=""><div>'+title+'</div></a>').join('');
}
if(page==='projecten')renderProjects();
if(page==='inspiratie')renderInspiration();

if(page==='product'){product();productAdvice(byId(query.get('id')));}
if(page==='winkelwagen'){
  cart();
  screen.onchange=e=>{if(e.target.matches('[data-qty]')){const rows=basket(),row=rows[e.target.dataset.qty];if(!row){cart();return;}if(!e.target.reportValidity()){e.target.value=row.qty;return;}row.qty=e.target.valueAsNumber;if(writeCart(rows))cart();}};
  screen.onclick=e=>{
    if(e.target.matches('[data-copy]')){
      const rows=basket(),index=Number(e.target.dataset.copy);
      const item={...rows[index]};
      if(item.line)item.line=crypto.randomUUID();
      rows.splice(index+1,0,item);
      if(writeCart(rows))cart();
    }
    if(e.target.matches('[data-remove]')){const rows=basket();rows.splice(Number(e.target.dataset.remove),1);writeCart(rows);cart();}};
}
if(page==='afrekenen')checkout();
if(page==='bevestiging')receipt();
if(page==='advies'){
  screen.innerHTML=crumbs('Advies & contact')+'<h1>Welk kozijn past bij uw project?</h1><div class="guideChoices">'+[
    ['Vast glas','Voor daglicht en uitzicht waar het raam gesloten mag blijven.','kozijnen','vast',487],
    ['Draaikiep','Voor ruimtes waar u het raam wilt openen en in kiepstand wilt ventileren.','kozijnen','draaikiep',1181],
    ['Schuifpui','Voor toegang tot uw terras met panelen die langs elkaar schuiven.','schuifpuien','enkel',1325]
  ].map(([label,info,cat,sub,id])=>'<a href="'+catUrl(cat)+'&sub='+sub+'"><img alt="" src="'+productImage(byId(id))+'"><div><h2>'+label+'</h2><p>'+info+'</p><span>Bekijk modellen</span></div></a>').join('')+'</div><section class="adviceContact"><div><h2>Bespreek uw maten met Rura</h2><p>Houd het gewenste model, de buitenwerkse breedte en de hoogte in millimeters bij de hand. Bij elk model vindt u een meetinstructie onder de i-knop.</p></div><div><a class="cta" href="tel:0103030005">Bel 010 303 00 05</a><p><a class="textLink" href="mailto:info@rurakozijnen.nl">info@rurakozijnen.nl</a><br>Kaasmakerstraat 32, 3194 DJ Rotterdam</p></div></section>';
  screen.querySelector('.adviceContact').before($('kennisbank'));
  const article=$(location.hash.slice(1));
  if(article?.matches('#kennisbank details'))article.open=true;
  if(article?.closest('#kennisbank'))article.scrollIntoView();
}
window.addEventListener('pageshow',event=>{if(event.persisted){if(page==='winkelwagen')cart();if(page==='afrekenen')checkout();$('count').textContent=basket().reduce((n,r)=>n+r.qty,0);}});

const footerFrame=document.querySelector('.ruraFooter');
if(footerFrame){
  window.addEventListener('message',e=>{
    if(e.source!==footerFrame.contentWindow)return;
    const h=e.data?.ruraFooterHeight;
    if(Number.isFinite(h)&&h>0)footerFrame.style.height=h+'px';
  });
  const measureFooter=()=>footerFrame.contentWindow.postMessage('measureFooter','*');
  footerFrame.addEventListener('load',measureFooter);
  measureFooter();
}

if('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches){
  const scrollObserver=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting){
      entry.target.classList.add('reveal');scrollObserver.unobserve(entry.target);
    }
  });
  document.querySelectorAll('.collection,.serviceBand,.trustFaq').forEach(el=>scrollObserver.observe(el));
}

function installMobileSearch(){
  const mobile=matchMedia('(max-width:720px)');
  const input=$('query'),form=input.form;
  const toggle=document.createElement('button');
  toggle.type='button';
  toggle.className='mobileSearchToggle';
  toggle.setAttribute('aria-controls','mobileSearchPanel');
  toggle.innerHTML='<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><g><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></g><path d="M5 5l14 14M19 5 5 19"/></svg>';
  const panel=document.createElement('div');
  panel.className='searchPanel';
  panel.id='mobileSearchPanel';
  const suggestions=document.createElement('div');
  suggestions.className='searchSuggestions';
  input.setAttribute('aria-label','Zoek een product');
  form.before(toggle,panel);
  panel.append(form,suggestions);
  function suggest(){
    const terms=searchWords(input.value);
    const rank=p=>Number(searchWords(p.name).join(' ').startsWith(terms.join(' ')))*2+Number(popularModels.includes(p.id));
    const matches=terms.length
      ? products.filter(p=>matchesSearch(p,terms)).sort((a,b)=>rank(b)-rank(a)).slice(0,5)
      : popularModels.slice(0,3).map(byId);
    const categories=Object.entries(groups).filter(([,label])=>terms.every(t=>searchWords(label).some(word=>word.includes(t)))).slice(0,3);
    suggestions.replaceChildren();
    function list(title,links){
      if(!links.length)return;
      const heading=document.createElement('strong');
      heading.textContent=title;
      suggestions.append(heading);
      for(const [text,url] of links){
        const link=document.createElement('a');
        link.href=url;link.textContent=text;suggestions.append(link);
      }
    }
    list(terms.length?'Producten':'Populaire modellen',matches.map(p=>[p.name,itemUrl(p.id)]));
    list('Categorieën',categories.map(([key,label])=>[label,catUrl(key)]));
    if(!suggestions.childElementCount)suggestions.textContent='Geen resultaten. Probeer een andere zoekterm.';
    suggestions.scrollTop=0;
  }
  function show(open){
    toggle.setAttribute('aria-expanded',String(open));
    toggle.setAttribute('aria-label',open?'Zoeken sluiten':'Zoeken openen');
    panel.classList.toggle('isOpen',open);
    input.autocomplete=mobile.matches?'off':'on';
    if(open){
      if(!$('mobileMenu').hidden)$('openMenu').click();
      suggest();
      input.focus({preventScroll:true});
    }else if(mobile.matches)input.blur();
  }
  toggle.onclick=()=>show(!panel.classList.contains('isOpen'));
  input.addEventListener('input',()=>{if(mobile.matches)suggest()});
  function dismiss(event){
    if(panel.classList.contains('isOpen')&&!panel.contains(event.target)&&!toggle.contains(event.target))show(false);
  }
  document.addEventListener('pointerdown',dismiss);
  document.addEventListener('focusin',dismiss);
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&panel.classList.contains('isOpen')){
      show(false);toggle.focus({preventScroll:true});
    }
  });
  mobile.addEventListener('change',()=>show(false));
  window.addEventListener('pageshow',()=>show(false));
  show(false);
}
installMobileSearch();
