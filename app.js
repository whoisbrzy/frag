const originalScents = [
  ['Santal 33','Le Labo','Niche','Woody','Sandalwood, cardamom, leather','#b18a57'],
  ['Terre d’Hermès','Hermès','Designer','Citrus','Orange, pepper, vetiver','#ce743f'],
  ['Green Tea','Elizabeth Arden','Cheapies','Fresh','Green tea, lemon, mint','#95ab79'],
  ['Black Opium','Yves Saint Laurent','Designer','Gourmand','Coffee, vanilla, white flowers','#916773'],
  ['Philosykos','Diptyque','Niche','Green','Fig leaf, fig wood, fig sap','#718559'],
  ['Encre Noire','Lalique','Cheapies','Woody','Vetiver, cypress, musk','#63615c'],
  ['Mojave Ghost','Byredo','Niche','Floral','Magnolia, violet, sandalwood','#b6a48b'],
  ['Light Blue','Dolce & Gabbana','Designer','Citrus','Lemon, apple, cedar','#92adb6'],
  ['Voyage','Nautica','Cheapies','Fresh','Apple, lotus, musk','#6996a7'],
  ['Jazz Club','Maison Margiela','Designer','Spicy','Pink pepper, tobacco, vanilla','#a17c51'],
  ['Gentle Fluidity Gold','Maison Francis Kurkdjian','Niche','Gourmand','Vanilla, amber, musk','#c59b57'],
  ['Lovely','Sarah Jessica Parker','Cheapies','Floral','Lavender, orchid, musk','#be999d'],
  ['Tam Dao','Diptyque','Niche','Woody','Sandalwood, cedar, cypress','#a38b67'],
  ['L’Eau d’Issey','Issey Miyake','Designer','Fresh','Lotus, lily, woods','#89a3aa'],
  ['White Tea','Elizabeth Arden','Cheapies','Green','White tea, sage, musk','#a8a589'],
  ['Whispers in the Library','Maison Margiela','Designer','Woody','Pepper, vanilla, cedar','#94765e']
].map(([name,brand,type,family,notes,color])=>({name,brand,type,family,notes,color}));
for(const scent of rasasiScents) {
  if(scent.audience) audienceByImage.set(scent.image, scent.audience);
}
const catalog = [...importedScents, ...additionalScents, ...rasasiScents, ...originalScents.filter(original => !importedScents.some(item => item.name === original.name || item.name.startsWith(original.name + ' Eau de')))];
const originalPhotos = {
  'Santal 33':12201, 'Terre d’Hermès':17, 'Green Tea':83, 'Encre Noire':1834,
  'Voyage':913, 'Lovely':1459, 'L’Eau d’Issey':720, 'White Tea':42412
};
for(const item of catalog){
  if(!item.image) item.image = 'photos/' + originalPhotos[item.name] + '.jpg';
}
let visibleLimit = 32;
function productImage(item){
  const image = new Image();
  image.src = item.image;
  image.alt = item.brand + ' ' + item.name;
  image.loading = 'lazy';
  return image;
}
const byId = id => document.getElementById(id);
let category = 'All scents';
let scentFamily = '';
let audience = '';
let profileGender = '';
function render(appendPage = false){
  if(appendPage !== true) visibleLimit = 32;
  const search = byId('query').value.toLocaleLowerCase().trim();
  const matches = catalog.filter(item =>
    (category === 'All scents' || item.type === category) &&
    (!scentFamily || item.family === scentFamily) &&
    (!audience || audienceByImage.get(item.image) === audience) &&
    matchesNotePreferences(item) &&
    [item.brand,item.name,item.family,item.notes].join(' ').toLocaleLowerCase().includes(search)
  );
  byId('filters').replaceChildren();
  for(const name of ['All scents','Niche','Designer','Cheapies']){
    const button = document.createElement('button');
    button.textContent = name;
    button.setAttribute('aria-pressed',String(name === category));
    button.onclick = ()=>{category=name;render()};
    byId('filters').append(button);
  }
  if(scentFamily){
    const clear=document.createElement('button');
    clear.textContent=scentFamily+' ×';
    clear.onclick=()=>{scentFamily='';render()};
    byId('filters').append(clear);
  }
  byId('grid').replaceChildren();
  if(audience) byId('filters').append(actionButton(audienceLabel(audience)+' ×',()=>{audience='';render()}));
  renderNoteFilters();
  byId('count').textContent = matches.length + ' fragrances';
  byId('more').hidden = matches.length <= visibleLimit;
  for(const item of matches.slice(0,visibleLimit)){
    const card=document.createElement('button');
    card.className='card';
    card.innerHTML='<div class="photo"><span class="tag"></span></div><div class="copy"><small></small><h3></h3><span class="notes"></span></div>';
    card.querySelector('.tag').textContent=item.type.toUpperCase();
    if(item.image) card.querySelector('.photo').append(productImage(item));
    else card.querySelector('.photo').append(item.family);
    card.querySelector('small').textContent=item.brand.toUpperCase();
    card.querySelector('h3').textContent=item.name;
    card.querySelector('.notes').textContent=item.notes.split(', ').slice(0,3).join(' · ') || item.family || 'Notes unavailable';
    card.onclick=()=>showDetail(item);
    byId('grid').append(card);
  }
  if(!matches.length) byId('grid').textContent='No matches. Remove a note or change your search or preferences.';
}
function showDetail(item){
  const product=encodeURIComponent(item.brand+' '+item.name);
  byId('info').innerHTML=`<small>${item.brand.toUpperCase()}</small><h2>${item.name}</h2><p>${item.type} · ${item.family}</p><p>Featured notes<br><strong>${item.notes}</strong></p><hr><h3>Where to buy</h3><p class="notes">Check current prices and availability with the seller.</p><a target="_blank" rel="noopener" href="https://www.google.com/search?tbm=shop&q=${product}">Compare shopping listings</a><a target="_blank" rel="noopener" href="https://www.fragrancex.com/search/search_results?stext=${product}">Search FragranceX</a>`;
  if(item.image) byId('info').prepend(productImage(item));
  if(!item.notes) byId('info').querySelector('strong').textContent='Notes unavailable';
  if(!item.family) byId('info').querySelector('p').textContent=item.type;
  if(audienceByImage.has(item.image)) byId('info').querySelector('p').append(' · '+audienceLabel(audienceByImage.get(item.image)));
  const actions=document.createElement('div');
  actions.className='detail-actions';
  actions.append(actionButton('Find similar',()=>showSimilar(item)),
    actionButton('Compare bottles',()=>chooseComparison(item)),
    actionButton(readShelf()[item.image]?'Edit shelf entry':'Add to shelf',()=>editShelf(item)));
  byId('info').querySelector('hr').before(actions);
  revealDetail();
}
for(const family of [...new Set(catalog.map(item=>item.family).filter(Boolean))].sort()){
  byId('family').add(new Option(family,family));
}
byId('form').onsubmit=event=>{
  event.preventDefault();
  if (advanceFinder()) return;
  audience = finderChoice('audience');
  profileGender = byId('gender').value;
  scentFamily=byId('family').value;
  applyNoteDraft();
  category=finderChoice('kind');
  byId('query').value='';
  byId('matcher').close();
  byId('welcome').hidden=true;
  byId('collection').hidden=false;
  byId('preferences').hidden=false;
  render();
  byId('collection').scrollTop=0;
  byId('collection-title').focus({preventScroll:true});
};
byId('more').onclick=()=>{visibleLimit+=32;render(true)};
byId('query').oninput=render;
