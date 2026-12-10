const products = [
  {name:'Kunststof kozijnen', image:'raamkozijnen', terms:'raam ramen raamkozijn'},
  {name:'Kunststof deuren', image:'deurkozijnen', terms:'voordeur achterdeur terrasdeur'},
  {name:'Kunststof schuifpuien', image:'schuifpuien', terms:'schuifpui terras'}
];
const colors = ['Wit', 'Antraciet', 'Crème'];
const glazing = ['HR++ dubbelglas', 'HR+++ triple glas'];
const $ = id => document.getElementById(id);
const modal = $('modal');
let items = [];
try {
  const saved = JSON.parse(localStorage.getItem('rura-project-v1') || '[]');
  items = saved.filter(item => products[item.type] && colors.includes(item.color) && glazing.includes(item.glass) && Number.isInteger(item.width) && Number.isInteger(item.height));
} catch {}
function count(){ $('count').textContent = items.length; }
function persist(){
  count();
  try {localStorage.setItem('rura-project-v1', JSON.stringify(items)); return true;} catch {return false;}
}
function options(values, index=0){
  return values.map((value,i)=>'<option '+(i===index?'selected':'')+'>'+value+'</option>').join('');
}
function show(){ if(!modal.open) modal.showModal(); }
function configure(type){
  $('results').hidden=true;
  $('panel').innerHTML = '<div class="eyebrow"><i></i> Maatwerk</div><h2 id="modalTitle">Stel uw ontwerp samen</h2><p class="hint">Ontwerpvoorbeeld voor uw project. Maatvoering en uitvoerbaarheid worden bij bestelling gecontroleerd.</p><form><label>Product<select name="product">'+options(products.map(p=>p.name),type)+'</select></label><div class="pair"><label>Breedte (mm)<input type="number" min="1" step="1" name="width" placeholder="1200" required></label><label>Hoogte (mm)<input type="number" min="1" step="1" name="height" placeholder="1400" required></label></div><label>Profielkleur<select name="color">'+options(colors)+'</select></label><label>Beglazing<select name="glass">'+options(glazing)+'</select></label><button class="cta">Bewaar in mijn project →</button></form>';
  $('panel').querySelector('form').onsubmit = event => {
    event.preventDefault();
    const f=event.target.elements;
    items.push({type:f.product.selectedIndex,width:f.width.valueAsNumber,height:f.height.valueAsNumber,color:f.color.value,glass:f.glass.value});
    const stored=persist();
    project(stored?'Ontwerp opgeslagen.':'Ontwerp bewaard voor deze sessie.');
  };
  show();
}
function project(message=''){
  $('panel').innerHTML='<div class="eyebrow"><i></i> Uw ontwerpen</div><h2 id="modalTitle">Mijn project</h2><p role="status">'+message+'</p>'+(items.length?'':'<p>Uw project is nog leeg. Begin met een ontwerp op maat.</p>')+items.map((item,i)=>'<div class="saved"><strong>'+products[item.type].name+'</strong><p>'+item.width+' × '+item.height+' mm · '+item.color+' · '+item.glass+'</p><button data-remove="'+i+'">Verwijderen</button></div>').join('')+'<button class="cta" data-type="0">Ontwerp toevoegen →</button>';
  show();
}
$('cards').innerHTML=products.map((p,i)=>'<button class="card" data-type="'+i+'"><img src="assets/'+p.image+'.jpg" alt=""><div>'+p.name+'<span aria-hidden="true">↗</span></div></button>').join('');
document.addEventListener('click',e=>{
  const product=e.target.closest('[data-type]');
  if(product)configure(Number(product.dataset.type));
  const remove=e.target.closest('[data-remove]');
  if(remove){items.splice(Number(remove.dataset.remove),1);persist();project();}
  if(!e.target.closest('.search'))$('results').hidden=true;
});
$('project').onclick=()=>project();
$('close').onclick=()=>modal.close();
modal.onclick=e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();}};
function search(){
  const q=$('query').value.trim().toLowerCase();
  const matches=products.map((p,i)=>({p,i})).filter(({p})=>(p.name+' '+p.terms+' '+glazing.join(' ')).toLowerCase().includes(q));
  $('results').innerHTML=matches.map(({p,i})=>'<button data-type="'+i+'">'+p.name+' →</button>').join('')||'Geen passend product gevonden.';
  $('results').hidden=!q;
}
$('query').oninput=search;
$('query').onfocus=search;
$('query').onkeydown=e=>{if(e.key==='Escape')$('results').hidden=true;if(e.key==='Enter'&&!$('results').hidden)$('results').querySelector('button')?.click();};
count();

const drawer = $('mobileMenu');
const menuTrigger = $('openMenu');
$('menuProducts').innerHTML = products.map((product, index) =>
  '<button data-type="' + index + '"><img alt="" src="assets/' + product.image +
  '.jpg">' + product.name + '<span aria-hidden="true">›</span></button>'
).join('');

function menuLevel(categories) {
  $('menuHome').hidden = categories;
  $('menuCategories').hidden = !categories;
  $('menuHeading').textContent = categories ? 'Categorieën' : 'Menu';
}
menuTrigger.onclick = () => {
  menuLevel(false);
  $('results').hidden = true;
  drawer.showModal();
  menuTrigger.setAttribute('aria-expanded', 'true');
};
drawer.onclose = () => menuTrigger.setAttribute('aria-expanded', 'false');
$('closeMenu').onclick = () => drawer.close();
$('categories').onclick = () => { menuLevel(true); $('menuBack').focus(); };
$('menuBack').onclick = () => { menuLevel(false); $('categories').focus(); };
drawer.onclick = event => {
  if (event.target.closest('a, [data-type]') ||
      (event.target === drawer && event.clientX >= drawer.getBoundingClientRect().right)) {
    drawer.close();
  }
};
matchMedia('(max-width:720px)').addEventListener('change', event => {
  if (!event.matches && drawer.open) drawer.close();
});
