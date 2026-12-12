const stepTitles = ['Who are you shopping for?', 'What catches your nose?', 'Which notes feel like you?'];
const stepNames = ['Your profile', 'Your style', 'Your notes'];
const finderSteps = [...document.querySelectorAll('.finder-step')];
let finderStep = 0;
const audienceNames = {Women:'Women’s', Men:'Men’s', Unisex:'Unisex', '':'Explore all'};
function audienceLabel(key) { return audienceNames[key]; }

function makeChoices(group, choices) {
  for (const [value,title,description] of choices) {
    const tile = el('label',undefined,'choice-tile');
    const input = el('input');
    input.type = 'radio';
    input.name = group;
    input.value = value;
    tile.append(input,el('strong',title));
    if (description) tile.append(el('span',description));
    byId(group+'-choices').append(tile);
  }
}
makeChoices('audience',Object.entries(audienceNames).reverse().map(([key,title])=>[key,title]));
makeChoices('kind',[
  ['All scents','Explore all','Every collection'],
  ['Niche','Niche','Perfume-house releases'],
  ['Designer','Designer','Fashion-house scents'],
  ['Cheapies','Cheapies','Affordable discoveries']
]);
function finderChoice(group) {
  return byId('form').elements.namedItem(group).value;
}
function setChoice(group,value) {
  for (const radio of byId('form').elements.namedItem(group)) radio.checked = radio.value === value;
}
function startFinder() {
  setChoice('audience',audience);
  setChoice('kind',category);
  byId('gender').value = profileGender;
  showFinderStep(0);
}
function showFinderStep(index) {
  finderStep = index;
  finderSteps.forEach((section,i)=>section.hidden = i !== index);
  byId('step-label').textContent = 'Step '+(index+1)+' of 3 · '+stepNames[index];
  byId('step-progress').value = index+1;
  byId('match-title').textContent = stepTitles[index];
  byId('step-back').hidden = index === 0;
  byId('step-next').textContent = index === 2 ? 'See my matches' : 'Continue';
  byId('matcher').scrollTop = 0;
  if (byId('matcher').open) byId('match-title').focus({preventScroll:true});
  updatePreview();
}
function advanceFinder() {
  if (finderStep === 2) return byId('step-next').disabled;
  showFinderStep(finderStep+1);
  return true;
}
function updatePreview() {
  const wantedAudience = finderChoice('audience');
  const kind = finderChoice('kind');
  const family = byId('family').value;
  const pool = catalog.filter(item =>
    (!wantedAudience || audienceByImage.get(item.image) === wantedAudience) &&
    (kind === 'All scents' || item.type === kind) &&
    (!family || item.family === family) && matchesNotePreferences(item,draftNotes)
  );
  const example = pool[0];
  const image = byId('sample-image');
  if (image.dataset.photo !== (example?.image || '')) {
    image.replaceChildren();
    if (example) image.append(productImage(example));
    image.dataset.photo = example?.image || '';
  }
  byId('sample-name').textContent = example?.name || 'No matches yet';
  byId('sample-brand').textContent = example?.brand || '';
  byId('finder-total').textContent = pool.length ? pool.length.toLocaleString()+' matching fragrance'+(pool.length===1?'':'s') : 'No matches. Broaden a collection or remove a note.';
  byId('step-next').disabled = finderStep === 2 && !pool.length;
}
byId('step-back').onclick = () => showFinderStep(finderStep-1);
byId('form').addEventListener('change',updatePreview);
