(() => {
  const key = 'otis-matte-v1';
  const byId = new Map(questions.map(question => [question.id, question]));
  const view = document.querySelector('#view');
  const status = document.querySelector('#status');
  const storageNote = document.querySelector('#storage-note');
  const holdTime = 3000;
  let hold;
  let revealed = false;

  function storageWarning() {
    storageNote.textContent = 'Webbläsaren kan inte spara här. Framstegen finns kvar medan sidan är öppen.';
    storageNote.hidden = false;
  }

  function record(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function validExam(exam) {
    return record(exam) && Array.isArray(exam.ids) && exam.ids.length > 0 &&
      new Set(exam.ids).size === exam.ids.length && exam.ids.every(id => byId.has(id)) &&
      Number.isInteger(exam.index) && exam.index >= 0 && exam.index < exam.ids.length &&
      typeof exam.finished === 'boolean' && record(exam.notes) && record(exam.ratings);
  }

  function load() {
    const initial = { mode: 'practice', practiceId: questions[0].id, repeatId: null, ratings: {}, days: [], exam: null };
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return initial;
      const saved = JSON.parse(raw);
      if (!record(saved)) return initial;
      const validRatings = Object.entries(record(saved.ratings) ? saved.ratings : {})
        .filter(([id, value]) => byId.has(id) && record(value));
      return {
        ...initial,
        mode: ['practice', 'repeat', 'exam'].includes(saved.mode) ? saved.mode : initial.mode,
        practiceId: byId.has(saved.practiceId) ? saved.practiceId : initial.practiceId,
        repeatId: byId.has(saved.repeatId) ? saved.repeatId : initial.repeatId,
        ratings: Object.fromEntries(validRatings),
        days: Array.isArray(saved.days) ? saved.days.filter(value => typeof value === 'string') : initial.days,
        exam: validExam(saved.exam) ? saved.exam : initial.exam,
      };
    } catch {
      storageWarning();
    }
    return initial;
  }

  const state = load();

  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      storageWarning();
    }
  }

  function day(offset = 0) {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-');
  }

  function currentStreak() {
    const days = new Set(state.days);
    let offset = days.has(day()) ? 0 : -1;
    let count = 0;
    while (days.has(day(offset--))) count++;
    return count;
  }

  function repeatCards() {
    return questions.filter(({ id }) => state.ratings[id]?.latest === 'again');
  }

  function mark(id, result) {
    const rating = state.ratings[id] ??= {};
    if (result === 'known') {
      rating.cleared = true;
      if (rating.latest === 'again') rating.recovered = true;
    }
    rating.latest = result;
    if (!state.days.includes(day())) state.days.push(day());
  }

  function refreshStats() {
    const ratings = questions.map(({ id }) => state.ratings[id]).filter(Boolean);
    const xp = ratings.reduce((total, entry) => total + (entry.cleared ? 10 : 0) + (entry.recovered ? 5 : 0), 0);
    document.querySelector('#level-stat').textContent = 1 + Math.floor(xp / 50);
    document.querySelector('#xp-stat').textContent = xp;
    document.querySelector('#streak-stat').textContent = currentStreak();
    document.querySelector('#repeat-count').textContent = repeatCards().length;
    document.querySelector('#mastered-stat').textContent = ratings.filter(entry => entry.latest === 'known').length +
      '/' + questions.length;
    const levelProgress = document.querySelector('#level-next');
    levelProgress.value = xp % 50;
    levelProgress.title = (50 - levelProgress.value) + ' XP till nästa nivå';
    levelProgress.setAttribute('aria-label', levelProgress.title);
  }

  function shuffled(items) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function startExam() {
    // Ta ett kort per moment först så att ett pass täcker hela bankens bredd.
    const groups = [...new Set(questions.map(question => question.topic))];
    const sample = groups.map(topic => shuffled(questions.filter(question => question.topic === topic))[0].id);
    const extra = shuffled(questions.filter(question => !sample.includes(question.id))).map(question => question.id);
    state.exam = { ids: shuffled(sample.concat(extra).slice(0, 10)), index: 0, finished: false, notes: {}, ratings: {} };
    update(true);
  }

  function questionBody(card) {
    return `<h2 id="card-title" tabindex="-1">${card.prompt}</h2>
      ${card.equation ? `<p class="equation">${card.equation}</p>` : ''}
      ${card.graph ? graphMarkup(card.graph, card.id + '-question') : ''}
      ${card.options ? `<ol class="options" type="A">${card.options.map(option => `<li>${option}</li>`).join('')}</ol>` : ''}`;
  }

  function answerBody(card) {
    return `<p class="equation answer">${card.answer}</p>
      ${card.answerGraph ? graphMarkup(card.answerGraph, card.id + '-answer') : ''}
      <ol class="steps">${card.steps.map(step => `<li>${step}</li>`).join('')}</ol>`;
  }

  function progress(label, index, length, action = '') {
    return `<div class="card-progress"><span>${label}</span><span>${index + 1} / ${length}</span>${action}</div>
      <progress value="${index + 1}" max="${length}" aria-label="Kort ${index + 1} av ${length}"></progress>`;
  }

  function empty(title, body, actions) {
    return `<section class="card empty"><h2 id="card-title" tabindex="-1">${title}</h2><p>${body}</p>
      <div class="actions">${actions}</div></section>`;
  }

  function study() {
    const repeat = state.mode === 'repeat';
    const list = repeat ? repeatCards() : questions;
    if (!list.length) {
      return { markup: empty('Repetitionslistan är tom', 'Kort du markerar med Öva igen dyker upp här.',
        '<button class="primary" data-mode="practice">Till övningskorten</button>') };
    }
    const field = repeat ? 'repeatId' : 'practiceId';
    const index = Math.max(0, list.findIndex(card => card.id === state[field]));
    const card = list[index];
    const controls = revealed
      ? '<button data-rate="again">Öva igen</button><button class="primary" data-rate="known">Jag klarade den</button>'
      : `<button id="hold" class="primary hold" type="button" aria-describedby="hold-hint">
          <span class="hold-fill" aria-hidden="true"></span><span class="hold-label" aria-hidden="true">Håll i 3 sekunder</span>
          <span class="visually-hidden">Håll inne för att visa facit</span></button>`;
    return { list, index, field, card, markup: `
      ${progress(repeat ? 'Repetition' : 'Övningskort', index, list.length)}
      <article class="card ${revealed ? 'revealed' : 'question'}" aria-labelledby="card-title">
        <div class="card-heading">
          <p class="topic">${card.topic}</p>
          ${revealed ? '<button class="text-button" data-question>Visa uppgiften</button>' : ''}
        </div>
        ${revealed ? `<h2 id="card-title" tabindex="-1">Facit</h2>${answerBody(card)}` : questionBody(card)}
      </article>
      <div class="actions">${controls}</div>
      ${revealed ? '' : '<p id="hold-hint" class="hold-hint">Lös uppgiften först. Håll sedan inne knappen, mellanslag eller Enter.</p>'}
      <div class="pager">
        <button data-move="-1" ${list.length < 2 ? 'disabled' : ''}>Föregående</button>
        <button data-move="1" ${list.length < 2 ? 'disabled' : ''}>Nästa</button>
      </div>` };
  }

  function examView() {
    const exam = state.exam;
    if (!exam) return empty('Dags för ett provpass?', 'Du får 10 slumpade uppgifter. Skriv svar på papper eller här. Facit öppnas när du lämnar in.',
      '<button class="primary" data-start>Starta provpass</button>');
    if (exam.finished) {
      const results = Object.values(exam.ratings);
      const scored = results.filter(result => result === 'known').length;
      return `<section class="card results"><p class="topic">Provet är inlämnat</p>
        <h2 id="card-title" tabindex="-1">Rätta ditt provpass</h2>
        <p id="exam-score" role="status">${examScore(scored, results.length, exam.ids.length)}</p>
        ${exam.ids.map((id, i) => {
          const card = byId.get(id);
          return `<details class="review">
            <summary>${i + 1}. ${card.topic}<span class="review-rating" data-result="${id}">${ratingLabel(exam.ratings[id])}</span></summary>
            <div class="review-body"><p>${card.prompt}</p>
            ${card.equation ? `<p class="equation">${card.equation}</p>` : ''}
            ${card.graph ? graphMarkup(card.graph, id + '-review') : ''}
            ${card.options ? `<ol class="options" type="A">${card.options.map(option => `<li>${option}</li>`).join('')}</ol>` : ''}
            <p class="my-answer" data-note="${id}"></p>${answerBody(card)}
            <div class="actions"><button data-grade="${id}" data-value="again" aria-pressed="${exam.ratings[id] === 'again'}">Öva igen</button>
            <button data-grade="${id}" data-value="known" aria-pressed="${exam.ratings[id] === 'known'}">Jag klarade den</button></div></div></details>`;
        }).join('')}
        <div class="actions"><button class="primary" data-start>Nytt provpass</button></div></section>`;
    }
    const card = byId.get(exam.ids[exam.index]);
    return `${progress('Provpass', exam.index, exam.ids.length, '<button data-finish>Lämna in</button>')}
      <article class="card question" aria-labelledby="card-title">
        ${questionBody(card)}
        <label for="exam-note">Mitt svar <span>(valfritt)</span></label>
        <textarea id="exam-note" rows="2" maxlength="1600" placeholder="Skriv ditt svar här om du vill"></textarea>
      </article>
      <div class="pager">
        <button data-move="-1" ${exam.index === 0 ? 'disabled' : ''}>Föregående</button>
        <button data-move="1" ${exam.index === exam.ids.length - 1 ? 'disabled' : ''}>Nästa</button>
      </div>`;
  }

  function examScore(scored, rated, count) {
    return scored + ' rätt · ' + rated + ' av ' + count + ' självbedömda';
  }

  function ratingLabel(rating) {
    return { again: 'Repetera', known: 'Klar' }[rating] || '';
  }

  function render(focus = false) {
    stopHold();
    document.querySelectorAll('.modes button').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.mode === state.mode));
    });
    view.innerHTML = state.mode === 'exam' ? examView() : study().markup;
    const note = view.querySelector('#exam-note');
    if (note) note.value = state.exam.notes[state.exam.ids[state.exam.index]] ?? '';
    view.querySelectorAll('[data-note]').forEach(element => {
      const storedNote = state.exam.notes[element.dataset.note];
      const value = typeof storedNote === 'string' ? storedNote.trim() : '';
      element.textContent = value ? 'Ditt svar: ' + value : 'Inget svar sparat här.';
    });
    refreshStats();
    if (focus) view.querySelector('#card-title')?.focus();
  }

  function update(focus) {
    save();
    render(focus);
  }

  function move(amount) {
    revealed = false;
    if (state.mode === 'exam') {
      const exam = state.exam;
      exam.index = Math.min(exam.ids.length - 1, Math.max(0, exam.index + amount));
    } else {
      const { list, index, field } = study();
      state[field] = list[(index + amount + list.length) % list.length].id;
    }
    update(true);
  }

  function rate(result) {
    const { card, list, index, field } = study();
    mark(card.id, result);
    state[field] = list[(index + 1) % list.length].id;
    revealed = false;
    update(true);
    status.textContent = result === 'known' ? 'Markerad som klar.' : 'Tillagd för repetition.';
  }

  function gradeExam(id, result) {
    const { ids, ratings } = state.exam;
    if (ratings[id] === result) return;
    ratings[id] = result;
    mark(id, result);
    save();
    refreshStats();
    document.querySelector('#exam-score').textContent =
      examScore(Object.values(ratings).filter(value => value === 'known').length, Object.keys(ratings).length, ids.length);
    view.querySelector('[data-result="' + id + '"]').textContent = ratingLabel(result);
    view.querySelectorAll('[data-grade="' + id + '"]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.value === result));
    });
  }

  function stopHold() {
    if (!hold) return;
    clearTimeout(hold.timer);
    cancelAnimationFrame(hold.frame);
    hold.button.querySelector('.hold-fill').style.transform = '';
    hold.button.querySelector('.hold-label').textContent = 'Håll i 3 sekunder';
    hold = undefined;
  }

  function beginHold(button, input) {
    if (hold) return;
    const start = performance.now();
    const label = button.querySelector('.hold-label');
    const fill = button.querySelector('.hold-fill');
    label.textContent = 'Fortsätt hålla · 3 s';
    function paint(now) {
      const elapsed = now - start;
      fill.style.transform = 'scaleX(' + Math.min(elapsed / holdTime, 1) + ')';
      label.textContent = 'Fortsätt hålla · ' + Math.max(1, Math.ceil((holdTime - elapsed) / 1000)) + ' s';
      hold.frame = requestAnimationFrame(paint);
    }
    hold = { button, input, frame: requestAnimationFrame(paint), timer: setTimeout(() => {
      stopHold();
      revealed = true;
      render(true);
    }, holdTime) };
  }

  document.querySelector('main').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    const { mode, start, move: amount, finish, rate: result, grade, value, question } = button.dataset;
    if (mode && mode !== state.mode) {
      state.mode = mode;
      revealed = false;
      update(true);
    } else if (start !== undefined) startExam();
    else if (amount) move(Number(amount));
    else if (finish !== undefined) {
      if (window.confirm('Lämna in provpasset och öppna facit?')) {
        state.exam.finished = true;
        update(true);
      }
    } else if (result) rate(result);
    else if (grade) gradeExam(grade, value);
    else if (question !== undefined) {
      revealed = false;
      render(true);
    } else if (button.id === 'hold' && event.detail === 0) {
      // Hjälpmedel kan aktivera en knapp utan separata ned-/upphändelser.
      if (hold) stopHold();
      else beginHold(button, 'assistive');
    }
  });

  view.addEventListener('input', event => {
    if (event.target.id !== 'exam-note') return;
    const { ids, index, notes } = state.exam;
    notes[ids[index]] = event.target.value;
    save();
  });

  view.addEventListener('pointerdown', event => {
    const button = event.target.closest('#hold');
    if (!button || event.button !== 0 || !event.isPrimary || hold) return;
    button.setPointerCapture(event.pointerId);
    beginHold(button, event.pointerId);
  });

  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    view.addEventListener(name, event => {
      if (hold?.input === event.pointerId) stopHold();
    });
  }

  view.addEventListener('contextmenu', event => {
    if (event.target.closest('#hold')) event.preventDefault();
  });

  view.addEventListener('keydown', event => {
    if (event.target.id !== 'hold' || ![' ', 'Enter'].includes(event.key)) return;
    event.preventDefault();
    if (!event.repeat) beginHold(event.target, event.code);
  });
  document.addEventListener('keyup', event => {
    if (hold?.input !== event.code) return;
    event.preventDefault();
    stopHold();
  });
  view.addEventListener('focusout', event => {
    if (event.target === hold?.button) stopHold();
  });
  window.addEventListener('blur', stopHold);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopHold();
    else refreshStats();
  });

  render();
})();
