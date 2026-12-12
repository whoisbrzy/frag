(() => {
  const dialog = byId('guess');
  const panel = byId('round');
  const pool = catalog.filter(item => item.image && item.brand && notesByItem.get(item).size >= 3);
  const rounds = 5;
  let deck, score, index;

  function shuffle(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function start() {
    deck = shuffle(pool).slice(0, rounds);
    index = score = 0;
    question();
  }

  function question() {
    const answer = deck[index];
    const clues = shuffle(notesByItem.get(answer)).slice(0, 3);
    const choices = [answer];
    for (const item of shuffle(pool)) {
      if (deck.includes(item) || choices.some(other =>
        normalize(item.name) === normalize(other.name) ||
        normalize(item.brand) === normalize(other.brand))) continue;
      if (clues.every(note => notesByItem.get(item).has(note))) continue;
      choices.push(item);
      if (choices.length === 4) break;
    }

    const status = el('div', undefined, 'game-status');
    const points = el('strong', 'Score ' + score);
    status.append(el('span', 'Round ' + (index + 1) + ' of ' + rounds), points);
    const meter = el('progress');
    meter.max = rounds;
    meter.value = index;
    meter.setAttribute('aria-label', 'Completed rounds');
    const notes = el('div', undefined, 'game-notes');
    clues.forEach(key => notes.append(el('span', noteLabels.get(key))));
    const hint = actionButton('Show brand hint', () => {
      hint.textContent = answer.brand + ' · ' + answer.family;
      hint.disabled = true;
    });
    hint.className = 'game-hint';
    const options = el('div', undefined, 'game-options');
    const result = el('div', undefined, 'game-result');
    result.setAttribute('aria-live', 'polite');
    panel.replaceChildren(status, meter, el('h3', 'Which scent has these notes?'), notes, hint, options, result);
    let right;
    shuffle(choices).forEach(item => {
      const button = actionButton(item.name, () => {
        if (button.disabled) return;
        for (const option of options.children) option.disabled = true;
        hint.hidden = true;
        const correct = item === answer;
        if (correct) score++;
        points.textContent = 'Score ' + score;
        meter.value = index + 1;
        button.classList.toggle('miss', !correct);
        right.classList.add('hit');
        const copy = el('div');
        copy.append(el('strong', correct ? 'Correct!' : 'The answer was'), el('div', answer.brand + ' · ' + answer.name));
        const last = index === rounds - 1;
        if (last) copy.append(el('strong', 'Final score ' + score + ' / ' + rounds));
        const next = actionButton(last ? 'Play again' : 'Next round →', () => {
          if (last) start();
          else { index++; question(); }
        });
        result.append(productImage(answer), copy, next);
        next.focus();
      });
      options.append(button);
      if (item === answer) right = button;
    });
    options.firstChild.focus({preventScroll:true});
    dialog.scrollTop = 0;
  }
  dialog.querySelector('.close').onclick = () => dialog.close();
  byId('play-guess').onclick = () => {
    dialog.showModal();
    start();
  };
})();
