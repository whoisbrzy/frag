function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function actionButton(label, action) {
  const button = el('button', label, 'small-button');
  button.type = 'button';
  button.onclick = action;
  return button;
}

function normalize(text) {
  return text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
}

const notesByItem = new Map();
const noteLabels = new Map();
const frequency = new Map();
const byPhoto = new Map(catalog.map(item => [item.image, item]));
for (const item of catalog) {
  const notes = new Set();
  for (const raw of item.notes.split(',')) {
    const key = normalize(raw);
    if (!key || notes.has(key)) continue;
    notes.add(key);
    if (!noteLabels.has(key)) noteLabels.set(key, raw.trim());
    frequency.set(key, (frequency.get(key) || 0) + 1);
  }
  notesByItem.set(item, notes);
}
const noteWeight = new Map([...frequency].map(([key, count]) => [key, Math.log(1 + catalog.length / count)]));
const selectedNotes = {love:new Set(), avoid:new Set()};
let draftNotes;

function hasNote(item, key) {
  // A preference for rose includes Bulgarian rose, but not rosewood.
  return [...notesByItem.get(item)].some(note =>
    (' ' + note.replace(/[^\p{L}\p{N}]+/gu,' ') + ' ').includes(' ' + key.replace(/[^\p{L}\p{N}]+/gu,' ') + ' ') || note === key
  );
}

function matchesNotePreferences(item, preferences = selectedNotes) {
  return [...preferences.love].every(note => hasNote(item, note)) &&
    [...preferences.avoid].every(note => !hasNote(item, note));
}

const sortedNotes = [...noteLabels.keys()].sort((a,b) => a.localeCompare(b));
for (const kind of ['love','avoid']) {
  const select = byId(kind+'-pick');
  select.add(new Option('Choose a note…',''));
  for (const key of sortedNotes) select.add(new Option(noteLabels.get(key),key));
  select.onchange = () => {
    if (!select.value) return;
    const otherKind = kind === 'love' ? 'avoid' : 'love';
    draftNotes[otherKind].delete(select.value);
    draftNotes[kind].add(select.value);
    select.value = '';
    renderDraft();
  };
}

function openMatcher() {
  draftNotes = {love:new Set(selectedNotes.love), avoid:new Set(selectedNotes.avoid)};
  byId('family').value = scentFamily;
  startFinder();
  renderDraft();
  byId('matcher').showModal();
  byId('match-title').focus();
}

function renderDraft() {
  updatePreview();
  for (const kind of ['love','avoid']) {
    const list = byId(kind+'-list');
    list.replaceChildren();
    for (const note of draftNotes[kind]) {
      list.append(actionButton(noteLabels.get(note)+' ×', () => {
        draftNotes[kind].delete(note);
        renderDraft();
        byId(kind+'-pick').focus();
      }));
    }
  }
}

function applyNoteDraft() {
  for (const kind of ['love','avoid']) selectedNotes[kind] = new Set(draftNotes[kind]);
}

function renderNoteFilters() {
  for (const kind of ['love','avoid']) {
    for (const key of selectedNotes[kind]) {
      const label = (kind === 'love' ? 'Love ' : 'Avoid ') + noteLabels.get(key);
      byId('filters').append(actionButton(label+' ×', () => {
        selectedNotes[kind].delete(key);
        render();
      }));
    }
  }
}

function revealDetail() {
  const dialog = byId('detail');
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  const heading = byId('info').querySelector('h2');
  heading.tabIndex = -1;
  heading.focus({preventScroll:true});
}

function detailPage(item, title) {
  const content = byId('info');
  content.replaceChildren(actionButton('Back to fragrance', () => showDetail(item)),
    el('h2', title), el('p', item.brand+' · '+item.name, 'source-bottle'));
  return content;
}

function bottleRow(item, caption, action) {
  const button = actionButton('', action);
  button.className = 'bottle-row';
  const copy = el('span');
  copy.append(el('small',item.brand), el('strong',item.name), el('span',caption,'notes'));
  button.append(productImage(item),copy);
  return button;
}

function nearestScents(source, collection) {
  const original = notesByItem.get(source);
  const matches = [];
  for (const item of catalog) {
    if (item.image === source.image || (item.brand === source.brand && item.name === source.name)) continue;
    if (collection && item.type !== collection) continue;
    if ([...selectedNotes.avoid].some(note => hasNote(item, note))) continue;
    const candidate = notesByItem.get(item);
    const shared = [...original].filter(key => candidate.has(key));
    if (!shared.length) continue;
    const union = new Set([...original,...candidate]);
    const weight = keys => [...keys].reduce((sum,key) => sum + noteWeight.get(key),0);
    const score = weight(shared) / weight(union);
    matches.push({item, shared, score});
  }
  return matches.sort((a,b) => b.score-a.score || b.shared.length-a.shared.length).slice(0,3);
}

function showSimilar(source) {
  const content = detailPage(source,'Find similar');
  const label = el('label','Collection');
  const select = el('select');
  select.add(new Option('Any collection',''));
  for (const kind of ['Niche','Designer','Cheapies']) select.add(new Option(kind));
  label.append(select);
  const results = el('div',undefined,'bottle-rows');
  results.setAttribute('aria-live','polite');
  content.append(label,results);
  function update() {
    results.replaceChildren();
    for (const {item,shared} of nearestScents(source,select.value)) {
      const labels = shared.sort((a,b) => noteWeight.get(b)-noteWeight.get(a)).slice(0,3).map(key => noteLabels.get(key));
      results.append(bottleRow(item,'Both feature '+labels.join(', '),() => showDetail(item)));
    }
    if (!results.childElementCount) results.append(el('p','No shared-note matches for this selection.'));
  }
  select.onchange = update;
  update();
  revealDetail();
}

function chooseComparison(source) {
  const content = detailPage(source,'Choose a second bottle');
  const input = el('input');
  input.type = 'search';
  input.placeholder = 'Search by brand or fragrance';
  input.setAttribute('aria-label',input.placeholder);
  const results = el('div',undefined,'bottle-rows');
  const more = actionButton('Show more bottles', () => {limit += 20; update()});
  let limit = 12;
  function update() {
    const query = normalize(input.value);
    const items = catalog.filter(item => item.image !== source.image &&
      normalize(item.brand+' '+item.name).includes(query));
    results.replaceChildren();
    for (const item of items.slice(0,limit)) {
      results.append(bottleRow(item,item.type+' · '+item.family,() => showComparison(source,item)));
    }
    if (!items.length) results.append(el('p','No bottles match your search.'));
    more.hidden = items.length <= limit;
  }
  input.oninput = () => {limit = 12; update()};
  content.append(input,results,more);
  update();
  revealDetail();
  input.focus();
}

function showComparison(left,right) {
  const content = detailPage(left,'Compare bottles');
  const photos = el('div',undefined,'compare-pair');
  for (const item of [left,right]) {
    const panel = el('div');
    panel.append(productImage(item),el('small',item.brand),el('h3',item.name),el('span',item.type+' · '+item.family,'notes'));
    photos.append(panel);
  }
  const leftNotes = notesByItem.get(left), rightNotes = notesByItem.get(right);
  const columns = el('div',undefined,'compare-notes');
  function column(title,keys) {
    const section = el('section');
    section.append(el('h4',title),el('p',keys.map(key => noteLabels.get(key)).join(' · ') || 'None listed'));
    columns.append(section);
  }
  column('Only in '+left.name,[...leftNotes].filter(n => !rightNotes.has(n)));
  column('In both',[...leftNotes].filter(n => rightNotes.has(n)));
  column('Only in '+right.name,[...rightNotes].filter(n => !leftNotes.has(n)));
  content.append(photos,columns,actionButton('Change second bottle',() => chooseComparison(left)));
  revealDetail();
}

const shelfKey = 'fragger.shelf.v1';
const statuses = ['Want to try','Sampled','Own'];
function readShelf() {
  try {
    const saved = JSON.parse(localStorage.getItem(shelfKey) || '{}');
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  } catch { return {}; }
}

function renderShelf() {
  const content = byId('shelf-content');
  content.replaceChildren();
  const entries = Object.entries(readShelf()).filter(([id,data]) => byPhoto.has(id) && statuses.includes(data?.status));
  if (!entries.length) content.append(el('p','Open a fragrance and choose Add to shelf to save your first bottle.'));
  for (const status of statuses) {
    const group = entries.filter(([,data]) => data.status === status);
    if (!group.length) continue;
    const list = el('div',undefined,'bottle-rows');
    content.append(el('h3',status+' ('+group.length+')'),list);
    for (const [id,data] of group) {
      const item = byPhoto.get(id);
      list.append(bottleRow(item,data.note || item.family,() => showDetail(item)));
    }
  }
}

byId('shelf-open').onclick = () => {
  renderShelf();
  byId('my-shelf').showModal();
};

function editShelf(item) {
  const entry = readShelf()[item.image];
  const content = detailPage(item,entry ? 'Edit shelf entry' : 'Add to my shelf');
  const statusLabel = el('label','Shelf status');
  const status = el('select');
  for (const value of statuses) status.add(new Option(value));
  status.value = entry?.status || statuses[0];
  statusLabel.append(status);
  const noteLabel = el('label','My tasting note');
  const note = el('textarea');
  note.rows = 3;
  note.placeholder = 'What stood out when you tried it?';
  note.value = entry?.note || '';
  noteLabel.append(note);
  const feedback = el('p');
  feedback.setAttribute('role','status');
  function save(remove) {
    const shelf = readShelf();
    if (remove) delete shelf[item.image];
    else shelf[item.image] = {status:status.value,note:note.value.trim()};
    try { localStorage.setItem(shelfKey,JSON.stringify(shelf)); }
    catch { feedback.textContent = 'Your browser could not save this change. Check local storage and try again.'; return; }
    if (byId('my-shelf').open) renderShelf();
    showDetail(item);
    const message = el('p',remove ? 'Removed from your shelf.' : 'Saved to '+status.value+'.');
    message.setAttribute('role','status');
    byId('info').querySelector('.detail-actions').before(message);
  }
  const actions = el('div',undefined,'detail-actions');
  actions.append(actionButton('Save to shelf',() => save(false)));
  if (entry) actions.append(actionButton('Remove from shelf',() => save(true)));
  content.append(statusLabel,noteLabel,actions,feedback);
  revealDetail();
}
