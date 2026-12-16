(() => {
  const { node, rich, button, showGraph, graphResponse, mathAnswer, writtenWork } = RegentsInput;
  const status = document.getElementById('regentsStatus');
  const home = document.getElementById('regentsHome');
  const activity = document.getElementById('regentsActivity');
  let scope = new AbortController();
  let attempt;
  let sharePath;
  let identity = null;
  let identityVersion = 0;
  let opening = 0;
  const params = new URLSearchParams(location.search);
  let course = params.get('course') === 'algebra-ii' ? 'algebra-ii' : 'algebra-i';
  const quizLinkRequested = params.has('quiz') || params.get('stage') === 'diagnostic' || params.get('stage')?.startsWith('tutor-');
  let view = params.get('view') === 'quizzes' || quizLinkRequested ? 'quizzes' : 'lessons';
  if (course === 'algebra-i' && (params.get('view') === 'exams' || params.has('exam'))) view = 'exams';
  const viewButtons = [...document.querySelectorAll('[data-library-view]')];
  const courseButtons = [...document.querySelectorAll('[data-course]')];
  const library = document.getElementById('regentsLibrary');
  const stageNav = document.getElementById('regentsStages');
  const publicPanel = document.getElementById('regentsPublic');
  const toggleAssignments = document.getElementById('toggleAssignments');
  const toggleTutor = document.getElementById('toggleTutor');
  const assignmentPanel = document.getElementById('regentsAssignmentPanel');
  const tutorPanel = document.getElementById('regentsTutor');
  const selectedStages = new Map();
  const stageKey = () => course + ':' + view;
  if (params.has('stage')) selectedStages.set(stageKey(), params.get('stage'));
  let publicQuizzes = [];
  let publicLessons = [];
  let releaseCatalog;
  let progress = [];
  let currentLesson;
  const lessonChats = new Map();
  const reviewChats = new Map();
  const message = (value) => { status.textContent = value; };
  const api = (path, method = 'GET', data = null) => request('/regents' + path, method, data);

  function replaceActivity(...contents) {
    RegentsChat.close();
    scope.abort();
    scope = new AbortController();
    activity.replaceChildren(...contents);
    activity.classList.remove('hidden');
    home.classList.add('hidden');
    document.querySelector('.regents-intro').classList.add('hidden');
  }

  function returnHome() {
    opening++;
    RegentsChat.close();
    scope.abort();
    window.mathVirtualKeyboard?.hide();
    activity.replaceChildren();
    activity.classList.add('hidden');
    delete activity.dataset.private;
    home.classList.remove('hidden');
    document.querySelector('.regents-intro').classList.remove('hidden');
    attempt = null;
    currentLesson = null;
    history.replaceState(null, '', libraryUrl());
    message('');
    const heading = tutorPanel.classList.contains('hidden')
      ? document.querySelector('.regents-intro h1')
      : document.getElementById('tutorHeading');
    heading.tabIndex = -1;
    heading.focus();
  }

  async function run(control, action, feedback = message) {
    control.disabled = true;
    feedback('');
    try { await action(); }
    catch (error) {
      feedback(error.message);
      if (feedback === message) status.scrollIntoView({ block: 'nearest' });
    } finally { control.disabled = false; }
  }

  function quizLink(title, path, detail) {
    const card = node('article', 'regents-list-row');
    const label = node('div');
    label.append(node('h3', '', title), node('p', 'regents-muted', detail));
    const link = node('a', 'btn-secondary', 'Open');
    link.href = libraryUrl() + '&' + path;
    link.setAttribute('aria-label', 'Open ' + title);
    card.append(label, link);
    return card;
  }

  async function loadPublic() {
    try {
      [publicQuizzes, publicLessons] = await Promise.all([api('/public'), api('/lessons')]);
      showCourse();
    } catch (error) {
      if (publicQuizzes.length) throw error;
      const retry = button('Retry loading practice', () => run(retry, loadPublic));
      publicPanel.replaceChildren(node('p', 'regents-muted', error.message), retry);
    }
  }

  function libraryUrl() {
    const selected = selectedStages.get(stageKey());
    return '/regents?course=' + course + '&view=' + view + (selected ? '&stage=' + encodeURIComponent(selected) : '');
  }

  function questionCount(quiz) {
    return quiz.questionCount + (quiz.questionCount === 1 ? ' question' : ' questions');
  }

  function studyCard(quiz) {
    const card = node('article', 'regents-practice-card');
    const link = node('a', 'regents-practice-link');
    const lesson = view === 'lessons';
    link.href = libraryUrl() + (lesson ? '&lesson=' : '&quiz=') + encodeURIComponent(quiz.id);
    link.setAttribute('aria-label', 'Open ' + quiz.title);
    link.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      (lesson ? openLesson(quiz.id) : openQuiz(quiz.id, false));
    });
    if (quiz.order) link.append(node('span', 'regents-lesson-number', String(quiz.order)));
    const text = node('div', 'regents-practice-copy');
    text.append(node('h3', '', quiz.title));
    if (quiz.goal || quiz.description) text.append(node('p', 'regents-muted', quiz.goal || quiz.description));
    const completed = progress.filter((record) => record.lesson_id === quiz.id).length;
    text.append(node('small', 'regents-practice-count', lesson
      ? (completed >= quiz.questionCount ? 'Completed' : completed ? completed + ' of ' + quiz.questionCount + ' checks complete' : 'Lesson and ' + quiz.questionCount + ' checks')
      : questionCount(quiz)));
    const arrow = node('span', 'regents-practice-arrow', '→');
    arrow.setAttribute('aria-hidden', 'true');
    link.append(text, arrow);
    card.append(link);
    return card;
  }

  function selectStage(stage, navIndex) {
    selectedStages.set(stageKey(), stage);
    history.replaceState(null, '', libraryUrl());
    showCourse();
    if (navIndex !== undefined) {
      stageNav.children[navIndex]?.focus();
    } else {
      publicPanel.querySelector('h2')?.focus({ preventScroll: true });
      publicPanel.scrollIntoView({ block: 'start' });
    }
  }

  function showCourse() {
    for (const button of courseButtons) button.setAttribute('aria-pressed', String(button.dataset.course === course));
    for (const button of viewButtons) button.setAttribute('aria-pressed', String(button.dataset.libraryView === view));
    document.getElementById('regentsPathDescription').textContent = view === 'lessons'
      ? 'Build the basics before moving on to more advanced topics.' : 'Build the basics, then try the mixed diagnostic.';
    const algebraTwo = course === 'algebra-ii';
    for (const control of viewButtons) if (control.dataset.libraryView === 'exams') control.hidden = algebraTwo;
    const [standards, exams] = document.querySelectorAll('#regentsResources a');
    standards.href = 'https://www.nysed.gov/state-assessment/' + course;
    exams.href = 'https://www.nysedregents.org/' + (algebraTwo ? 'algebratwo' : 'algebraone') + '/';
    const name = algebraTwo ? 'Algebra II' : 'Algebra I';
    standards.textContent = 'NYSED ' + name + ' standards and reference sheet';
    exams.textContent = 'Released ' + name + ' exams';
    if (view === 'exams') {
      const heading = node('h2', '', 'Released Algebra I Regents exams');
      const cards = node('div', 'regents-practice-grid');
      stageNav.replaceChildren();
      document.getElementById('regentsPathDescription').textContent = 'Allow up to three hours for a full practice exam.';
      publicPanel.replaceChildren(heading, cards);
      releaseCatalog ||= api('/exams').catch((error) => { releaseCatalog = null; throw error; });
      releaseCatalog.then((items) => {
        for (const item of items) {
          const card = quizLink(item.title, 'exam=' + encodeURIComponent(item.id), '35 questions · official booklet');
          card.querySelector('a').addEventListener('click', (event) => {
            if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
            event.preventDefault();
            openExam(item.id);
          });
          cards.append(card);
        }
      }).catch((error) => {
        cards.append(node('p', 'regents-muted', error.message), button('Retry', showCourse));
      });
      return;
    }
    const quizzes = (view === 'lessons' ? publicLessons : publicQuizzes).filter((quiz) => (quiz.course || 'algebra-i') === course);
    const diagnostics = quizzes.filter((quiz) => quiz.diagnostic);
    const topics = quizzes.filter((quiz) => quiz.stage);
    const sections = [...new Set(topics.map((quiz) => quiz.stage))].map((stage) => ({
      id: stage, label: stage, quizzes: topics.filter((quiz) => quiz.stage === stage),
    }));
    if (diagnostics.length) sections.push({ id: 'diagnostic', label: 'Mixed diagnostic', quizzes: diagnostics });
    const tutorQuizzes = quizzes.filter((quiz) => !quiz.stage && !quiz.diagnostic);
    for (let offset = 0; offset < tutorQuizzes.length; offset += 4) {
      const label = tutorQuizzes.length <= 4 ? 'Tutor quizzes' : 'Tutor quizzes ' + (offset / 4 + 1);
      sections.push({ id: 'tutor-' + offset, label, quizzes: tutorQuizzes.slice(offset, offset + 4) });
    }
    if (!sections.length) {
      stageNav.replaceChildren();
      publicPanel.replaceChildren(node('p', 'regents-muted', view === 'lessons' ? 'No lessons are available.' : 'No practice sets are available.'));
      return;
    }
    const index = Math.max(0, sections.findIndex((section) => section.id === selectedStages.get(stageKey())));
    const current = sections[index];
    selectedStages.set(stageKey(), current.id);
    stageNav.replaceChildren(...sections.map((section, i) => {
      const control = button(section.label, () => selectStage(section.id, i), 'regents-stage');
      control.setAttribute('aria-pressed', String(index === i));
      control.append(node('span', 'regents-stage-count', String(section.quizzes.length)));
      control.lastElementChild.setAttribute('aria-hidden', 'true');
      return control;
    }));
    const heading = node('h2', '', current.label);
    heading.tabIndex = -1;
    const cards = node('div', 'regents-practice-grid');
    cards.append(...current.quizzes.map(studyCard));
    const controls = node('div', 'regents-stage-controls');
    if (index > 0) controls.append(button('Previous section', () => selectStage(sections[index - 1].id)));
    if (index < sections.length - 1) controls.append(button('Next: ' + sections[index + 1].label,
      () => selectStage(sections[index + 1].id), 'btn-primary'));
    publicPanel.replaceChildren(heading, cards, controls);
  }

  function showTutor(open) {
    tutorPanel.classList.toggle('hidden', !open);
    library.classList.toggle('hidden', open);
    toggleTutor.setAttribute('aria-expanded', String(open));
    const target = open ? document.getElementById('tutorHeading') : toggleTutor;
    if (open) target.tabIndex = -1;
    target.focus();
  }

  async function updateStudent(user) {
    const version = ++identityVersion;
    const changed = user?.email !== identity?.email;
    identity = user;
    if (changed) {
      progress = [];
      lessonChats.clear();
      reviewChats.clear();
      RegentsChat.close();
      showCourse();
      currentLesson?.local.clear();
      updateLessonProgress();
    }
    toggleTutor.classList.toggle('hidden', !user?.isAdmin);
    if (changed || !user?.isAdmin) {
      if (!tutorPanel.classList.contains('hidden')) showTutor(false);
      window.RegentsTutor?.lock();
    }
    const list = document.getElementById('regentsAssigned');
    if (!user) {
      if (attempt?.assigned || activity.dataset.private === 'true') returnHome();
      assignmentPanel.classList.add('hidden');
      toggleAssignments.setAttribute('aria-expanded', 'false');
      if (sharePath?.assigned) {
        history.replaceState(null, '', libraryUrl() + '&assignment=' + encodeURIComponent(sharePath.id));
        message('Sign in to open your private assignment.');
      }
      list.replaceChildren(button('Sign in to see assignments', () => document.getElementById('loginNavButton').click()));
      return;
    }
    if (changed && (attempt?.assigned || activity.dataset.private === 'true')) returnHome();
    list.replaceChildren(node('p', 'regents-muted', 'Loading assignments…'));
    const loadProgress = api('/progress').then((completed) => {
      if (version !== identityVersion) return;
      const known = new Map(completed.map((record) => [record.lesson_id + '/' + record.check_id, record]));
      for (const record of progress) known.set(record.lesson_id + '/' + record.check_id, record);
      progress = [...known.values()];
      showCourse();
      updateLessonProgress();
    }).catch(() => {});
    try {
      const assignments = await api('/assigned');
      if (version !== identityVersion) return;
      list.replaceChildren(...(assignments.length
        ? assignments.map((assignment) => quizLink(assignment.title, 'assignment=' + encodeURIComponent(assignment.id), assignment.submittedAt ? 'Submitted · View results' : 'Ready to attempt'))
        : [node('p', 'regents-muted', 'Your tutor’s assignments will appear here.')]));
      if (sharePath?.assigned) {
        const { id } = sharePath;
        sharePath = null;
        await openQuiz(id, true, () => version === identityVersion);
      }
    } catch (error) {
      if (version === identityVersion) list.replaceChildren(node('p', 'regents-muted', error.message));
    }
    await loadProgress;
  }

  const storageKey = (id) => 'regents-practice:' + id;
  function savedAttempt(id) {
    try { return JSON.parse(sessionStorage.getItem(storageKey(id))); } catch { return null; }
  }
  function rememberAttempt() {
    if (!attempt || attempt.assigned) return;
    try {
      sessionStorage.setItem(storageKey(attempt.quiz.id), JSON.stringify({
        id: attempt.quiz.attemptId, index: attempt.index, responses: attempt.responses,
        incomplete: [...attempt.incomplete], submitted: Boolean(attempt.submitted),
      }));
    } catch { /* Private browser modes can block storage. The open attempt still works. */ }
  }

  function helpPath(state, mode, index) {
    const prefix = state.assigned ? '/assigned/' + encodeURIComponent(state.quiz.id)
      : '/public/' + encodeURIComponent(state.quiz.id) + '/attempts/' + encodeURIComponent(state.quiz.attemptId);
    return prefix + '/' + mode + '/' + index;
  }

  async function openQuiz(id, assigned, stillCurrent = () => true, retry = false) {
    const version = ++opening;
    const active = () => version === opening && stillCurrent();
    const quizPath = '/public/' + encodeURIComponent(id) + '/attempts';
    try {
      let stored = assigned ? null : savedAttempt(id);
      let quiz;
      if (assigned) {
        quiz = await api('/assigned/' + encodeURIComponent(id));
      } else {
        if (stored?.id && !retry) {
          try { quiz = await api(quizPath + '/' + encodeURIComponent(stored.id)); }
          catch (error) { if (error.status !== 404) throw error; }
        }
        if (!quiz) {
          quiz = await api(quizPath, 'POST', { previousId: stored?.id });
          stored = null;
        }
      }
      if (!active()) return;
      currentLesson = null;
      if (quiz.course) {
        course = quiz.course;
        if (!assigned) {
          view = 'quizzes';
          if (quiz.diagnostic || quiz.stage) selectedStages.set(stageKey(), quiz.diagnostic ? 'diagnostic' : quiz.stage);
        }
        showCourse();
      }
      history.replaceState(null, '', libraryUrl() + (assigned ? '&assignment=' : '&quiz=') + encodeURIComponent(id));
      attempt = {
        quiz, assigned, index: stored?.index || 0,
        responses: stored?.responses || quiz.questions.map(() => ({ answer: null, work: '' })),
        incomplete: new Set(stored?.incomplete || []), hints: new Map(),
      };
      if (quiz.result) {
        renderResults(quiz.title, quiz.result, true, null, attempt);
        return;
      }
      if (quiz.submitted && stored?.responses) {
        attempt.submitted = true;
        const scores = await api(quizPath + '/' + encodeURIComponent(quiz.attemptId) + '/submit', 'POST', { responses: stored.responses });
        if (active()) renderResults(quiz.title, scores, false, null, attempt);
        return;
      }
      rememberAttempt();
      renderQuestion();
    } catch (error) {
      if (active()) message(error.message);
    }
  }

  function chatFor(states, key, trigger, path, context, draft) {
    if (!states.has(key)) states.set(key, {});
    RegentsChat.open({
      frame: activity, trigger, state: states.get(key), context, draft,
      send: (payload) => api(path, 'POST', payload),
    });
  }

  function lessonHelp(lesson, trigger, context, draft) {
    chatFor(lessonChats, lesson.id, trigger, '/lessons/' + encodeURIComponent(lesson.id) + '/chat', context, draft);
  }

  function updateLessonProgress() {
    if (!currentLesson) return;
    const { lesson, local, counter, checks } = currentLesson;
    const complete = new Set([...local, ...progress.filter(({ lesson_id }) => lesson_id === lesson.id).map(({ check_id }) => check_id)]);
    counter.textContent = complete.size + ' of ' + lesson.checks.length + ' checks complete';
    checks.forEach((check, index) => {
      const passed = complete.has(lesson.checks[index].id);
      check.dataset.complete = String(passed);
      check.querySelector('legend').textContent = 'Check ' + (index + 1) + (passed ? ' · Complete' : '');
    });
  }

  function responseControls(form, question, response, update, id) {
    if (question.graph) form.append(showGraph({ graph: question.graph }).canvas);
    if (question.type === 'choice') {
      const group = node('fieldset', 'regents-choices');
      group.append(node('legend', 'sr-only', 'Choose one answer'));
      question.options.forEach((option, i) => {
        const choice = node('input');
        choice.type = 'radio';
        choice.name = id + '-choice';
        choice.checked = response.answer === i;
        choice.addEventListener('change', () => update(i));
        const label = node('label', 'regents-choice');
        label.append(choice, node('span', 'regents-choice-letter', String.fromCharCode(65 + i)), rich('span', option));
        group.append(label);
      });
      form.append(group);
    }
    if (question.type === 'equation') form.append(mathAnswer(response.answer, update, { id }));
    if (question.type === 'point' || question.type === 'line') form.append(graphResponse(question, response.answer, update));
  }

  function lessonTable({ caption, headers, rows }) {
    const wrapper = node('div', 'regents-lesson-table-wrap');
    const table = node('table', 'regents-lesson-table');
    const header = table.createTHead().insertRow();
    for (const label of headers) {
      const cell = rich('th', label);
      cell.scope = 'col';
      header.append(cell);
    }
    const body = table.createTBody();
    for (const values of rows) {
      const row = body.insertRow();
      values.forEach((value, index) => {
        const cell = rich(index ? 'td' : 'th', value);
        if (!index) cell.scope = 'row';
        row.append(cell);
      });
    }
    table.createCaption().textContent = caption;
    wrapper.append(table);
    if (headers.length > 3) {
      wrapper.tabIndex = 0;
      wrapper.setAttribute('role', 'region');
      wrapper.setAttribute('aria-label', caption);
    }
    return wrapper;
  }

  function lessonFractionBars({ caption, fractions }) {
    const figure = node('figure', 'regents-fraction-bars');
    for (const [numerator, denominator] of fractions) {
      const row = node('div', 'regents-fraction-row');
      const label = rich('span', '\\(\\frac{' + numerator + '}{' + denominator + '}\\)');
      const bar = node('div', 'regents-fraction-bar');
      bar.style.gridTemplateColumns = 'repeat(' + denominator + ', 1fr)';
      bar.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < denominator; i++) {
        bar.append(node('span', i < numerator ? 'regents-fraction-filled' : undefined));
      }
      row.append(label, bar);
      figure.append(row);
    }
    figure.append(node('figcaption', 'regents-muted', caption));
    return figure;
  }

  function renderLessonBlock(lesson, block) {
    const section = node('section', 'regents-lesson-block');
    section.dataset.lessonBlock = block.id;
    const heading = node('h3', '', block.title);
    heading.tabIndex = -1;
    section.append(heading, rich('p', block.text, block.steps ? 'regents-example-prompt' : undefined));
    if (block.table && !block.table.afterStep) section.append(lessonTable(block.table));
    if (block.steps) {
      const list = node('ol', 'regents-example-steps');
      list.setAttribute('role', 'list');
      for (const [index, step] of block.steps.entries()) {
        const row = node('li', 'regents-example-step');
        row.append(node('h4', '', step.title));
        for (const equation of step.equations) row.append(rich('div', '\\[' + equation + '\\]', 'regents-example-equation'));
        if (step.note) row.append(rich('p', step.note, 'regents-muted'));
        if (block.table?.afterStep === index + 1) row.append(lessonTable(block.table));
        if (block.fractionBars?.afterStep === index + 1) row.append(lessonFractionBars(block.fractionBars));
        list.append(row);
      }
      section.append(list);
    }
    if (block.graph) {
      const { caption, points, connect, ...graph } = block.graph;
      const figure = node('figure', 'regents-lesson-figure');
      const { canvas } = showGraph({ graph, points, connect });
      canvas.setAttribute('aria-label', caption);
      figure.append(canvas, node('figcaption', 'regents-muted', caption));
      section.append(figure);
    }
    for (const formula of section.querySelectorAll('.katex')) {
      const source = formula.querySelector('annotation')?.textContent;
      if (!source) continue;
      formula.tabIndex = 0;
      formula.setAttribute('role', 'button');
      formula.setAttribute('aria-label', 'Ask AI about ' + source);
      const open = () => lessonHelp(lesson, formula, { blockId: block.id, excerpt: '\\(' + source + '\\)' }, 'Can you explain this equation?');
      formula.addEventListener('click', () => { if (getSelection()?.isCollapsed) open(); });
      formula.addEventListener('keydown', (event) => {
        if (!['Enter', ' '].includes(event.key)) return;
        event.preventDefault();
        open();
      });
    }
    const help = button('Ask about this', () => lessonHelp(lesson, help, { blockId: block.id, label: block.title }));
    help.setAttribute('aria-label', 'Ask about this: ' + block.title);
    const actions = node('div', 'regents-actions');
    actions.append(help);
    section.append(actions);
    return section;
  }

  async function openLesson(id) {
    const version = ++opening;
    try {
      const lesson = await api('/lessons/' + encodeURIComponent(id));
      if (version !== opening) return;
      course = lesson.course;
      view = 'lessons';
      selectedStages.set(stageKey(), lesson.stage);
      showCourse();
      history.replaceState(null, '', libraryUrl() + '&lesson=' + encodeURIComponent(id));
      attempt = null;
      const panel = node('article', 'surface-card regents-question regents-lesson');
      replaceActivity(panel);
      activity.dataset.private = 'false';
      const top = node('div', 'regents-question-top');
      const actions = node('div', 'regents-actions');
      const ask = button('Ask AI', () => lessonHelp(lesson, ask, { label: lesson.title }));
      const explain = button('Explain this', () => lessonHelp(lesson, explain, { label: lesson.title }, 'Can you explain the main idea step by step?'));
      const example = button('Give another example', () => lessonHelp(lesson, example, { label: lesson.title }, 'Can you walk through a different example?'));
      actions.append(ask, explain, example);
      top.append(button('Back to practice', returnHome), actions);
      const title = node('h2', '', lesson.title);
      title.tabIndex = -1;
      panel.append(top, title, rich('p', lesson.goal, 'regents-prompt'));
      const selectionHelp = button('Ask about selection', () => {
        if (selected) lessonHelp(lesson, selectionHelp, selected, 'Help me understand this selection.');
      }, 'btn-secondary regents-selected-help');
      selectionHelp.hidden = true;
      let selected;
      function readSelection() {
        const selection = window.getSelection();
        if (!selection || selection.isCollapsed) return;
        const element = selection.anchorNode?.parentElement;
        const block = element?.closest('[data-lesson-block]');
        if (!block || !block.contains(selection.focusNode)) return;
        const formula = element.closest('.katex');
        const nearbyMath = formula?.contains(selection.focusNode) && formula.querySelector('annotation')?.textContent;
        if (!nearbyMath) {
          const range = selection.getRangeAt(0);
          const contents = range.cloneContents();
          for (const katex of contents.querySelectorAll('.katex')) {
            const formula = katex.querySelector('annotation')?.textContent;
            if (formula) katex.replaceWith(document.createTextNode('\\(' + formula + '\\)'));
          }
          const excerpt = contents.textContent.trim().slice(0, 500);
          if (!excerpt) return;
          selected = { blockId: block.dataset.lessonBlock, excerpt };
        } else {
          selected = { blockId: block.dataset.lessonBlock, excerpt: '\\(' + nearbyMath.slice(0, 490) + '\\)' };
        }
        (element.closest('.regents-example-step') || block.querySelector('.regents-actions')).append(selectionHelp);
        selectionHelp.hidden = false;
      }
      document.addEventListener('selectionchange', readSelection, { signal: scope.signal });
      const sections = lesson.blocks.map((block) => renderLessonBlock(lesson, block));
      const jump = node('nav', 'regents-example-nav');
      jump.setAttribute('aria-label', 'Worked examples');
      jump.append(node('h3', '', 'Worked examples'));
      for (const [index, block] of lesson.blocks.entries()) {
        if (!block.steps) continue;
        jump.append(button(block.title, () => focusLessonSection(sections[index]), 'regents-back'));
      }
      panel.append(jump, ...sections);
      const counter = node('p', 'regents-muted');
      counter.setAttribute('role', 'status');
      const checks = node('section', 'regents-checks');
      checks.append(node('h3', '', 'Self-checks'), counter);
      checks.firstElementChild.tabIndex = -1;
      jump.append(button('Self-checks', () => focusLessonSection(checks), 'regents-back'));
      const state = { lesson, local: new Set(), counter, checks: [] };
      currentLesson = state;
      lesson.checks.forEach((question, index) => {
        const form = node('form', 'regents-form');
        const box = node('fieldset', 'regents-result');
        const response = { answer: null, work: '' };
        let incomplete = false;
        const feedback = node('div');
        feedback.setAttribute('aria-live', 'polite');
        box.append(node('legend', 'regents-skill'), rich('p', question.prompt, 'regents-prompt'));
        responseControls(box, question, response, (answer, partial) => {
          response.answer = answer;
          incomplete = partial;
          feedback.replaceChildren();
        }, 'lesson-check-' + index);
        const submit = node('button', 'btn-primary', 'Check answer');
        submit.type = 'submit';
        const controls = node('div', 'regents-actions');
        controls.append(submit);
        box.append(controls, feedback);
        form.append(box);
        form.addEventListener('submit', (event) => {
          event.preventDefault();
          const cacheUser = identity?.email;
          run(submit, async () => {
            if (incomplete || response.answer == null || response.answer === '') throw new Error('Enter a complete answer first.');
            const result = await api('/lessons/' + encodeURIComponent(lesson.id) + '/check/' + encodeURIComponent(question.id), 'POST', response);
            if (!form.isConnected) return;
            const correct = result.autoPoints === result.autoAvailable;
            feedback.replaceChildren(node('strong', '', correct ? 'Correct' : result.unsupported ? 'Check your answer format' : 'Keep practicing'),
              rich('p', result.explanation));
            if (!correct) {
              const key = node('p', '', 'Answer: ');
              key.append(formatAnswer(result, result.answer));
              feedback.append(key);
            } else if (identity?.email === cacheUser) {
              state.local.add(question.id);
              if (cacheUser && !progress.some((record) => record.lesson_id === lesson.id && record.check_id === question.id)) {
                progress.push({ lesson_id: lesson.id, check_id: question.id });
              }
              updateLessonProgress();
            }
          }, (value) => { feedback.textContent = value; });
        });
        state.checks.push(box);
        checks.append(form);
      });
      panel.append(checks);
      const quiz = button('Try the matching quiz', () => openQuiz(lesson.quizId, false), 'btn-primary');
      panel.append(quiz);
      updateLessonProgress();
      title.focus({ preventScroll: true });
      panel.scrollIntoView({ block: 'start' });
    } catch (error) {
      if (version === opening) message(error.message);
    }
  }

  function focusLessonSection(section) {
    section.firstElementChild.focus({ preventScroll: true });
    section.scrollIntoView({ block: 'start' });
  }

  function renderQuestion() {
    const { quiz, index, responses, incomplete } = attempt;
    const question = quiz.questions[index];
    const response = responses[index];
    const panel = node('article', 'surface-card regents-question');
    replaceActivity(panel);
    activity.dataset.private = String(attempt.assigned);
    const top = node('div', 'regents-question-top');
    top.append(button('Back to practice', returnHome), node('p', 'regents-muted', 'Question ' + (index + 1) + ' of ' + quiz.questions.length));
    const title = node('h2', '', quiz.title);
    title.tabIndex = -1;
    const form = node('form', 'regents-form');
    panel.append(top, title, node('p', 'regents-skill', question.skill + ' · ' + question.points + (question.points === 1 ? ' point' : ' points')), form);
    form.append(rich('p', question.prompt, 'regents-prompt'));
    responseControls(form, question, response, (value, partial) => {
      response.answer = value;
      if (partial) incomplete.add(index);
      else incomplete.delete(index);
      rememberAttempt();
    }, 'regents-answer');
    if (question.workPoints || question.type === 'written') {
      form.append(writtenWork(question.type === 'written' ? 'Written response' : 'Show your work',
        response.work, (value) => { response.work = value; rememberAttempt(); }));
    }
    const current = attempt;
    const hintArea = node('div', 'regents-actions');
    const hintText = node('p', 'regents-hint regents-work');
    hintText.setAttribute('role', 'status');
    function showHint(reply) {
      hintText.textContent = reply;
      hintText.hidden = !reply;
      hint.textContent = reply ? 'Hide AI hint' : current.hints.has(index) ? 'Show AI hint' : 'Get an AI hint';
    }
    const hint = button('Get an AI hint', () => {
      if (current.hints.has(index)) {
        showHint(hintText.hidden ? current.hints.get(index) : '');
        return;
      }
      if (!identity) {
        document.getElementById('loginNavButton').click();
        return;
      }
      run(hint, async () => {
        const { reply } = await api(helpPath(current, 'hint', index), 'POST', {});
        if (attempt !== current) return;
        current.hints.set(index, reply);
        if (hint.isConnected) showHint(reply);
      }, (value) => {
        hintText.hidden = !value;
        hintText.textContent = value;
      });
    });
    showHint(current.hints.get(index) || '');
    hintArea.append(hint);
    form.append(hintArea, hintText);
    const nav = node('div', 'regents-actions');
    const previous = button('Previous', () => moveQuestion(index - 1));
    previous.disabled = index === 0;
    const next = button('Next question', () => moveQuestion(index + 1), 'btn-primary');
    const submit = button('Submit quiz', () => submitQuiz(submit), 'btn-primary');
    nav.append(previous, index < responses.length - 1 ? next : submit);
    form.append(nav);
    form.addEventListener('submit', (event) => event.preventDefault());
    title.focus({ preventScroll: true });
    panel.scrollIntoView({ block: 'start' });
  }

  function moveQuestion(index) {
    if (attempt.responses[attempt.index].answer?.length > 180) {
      message('Keep the final answer under 180 characters. You can add details in your work.');
      return;
    }
    if (attempt.incomplete.has(attempt.index)) {
      message('Complete the graph response or clear it before continuing.');
      return;
    }
    attempt.index = index;
    rememberAttempt();
    window.mathVirtualKeyboard?.hide();
    message('');
    renderQuestion();
  }

  async function submitQuiz(control) {
    if (typeof attempt.responses[attempt.index].answer === 'string' && attempt.responses[attempt.index].answer.length > 180) {
      message('Keep the final answer under 180 characters. You can add details in your work.');
      return;
    }
    if (attempt.incomplete.has(attempt.index)) {
      message('Complete the graph response or clear it before submitting.');
      return;
    }
    const { assigned, quiz, responses } = attempt;
    const current = attempt;
    const unanswered = responses.filter(({ answer, work }) => (answer == null || answer === '') && !work.trim()).length;
    if (unanswered && !window.confirm('Submit with ' + unanswered + ' unanswered question(s)?')) return;
    if (assigned && !unanswered && !window.confirm('Submit this attempt to your tutor?')) return;
    window.mathVirtualKeyboard?.hide();
    await run(control, async () => {
      const path = assigned ? '/assigned/' + encodeURIComponent(quiz.id) + '/submit'
        : '/public/' + encodeURIComponent(quiz.id) + '/attempts/' + encodeURIComponent(quiz.attemptId) + '/submit';
      const data = await api(path, 'POST', { responses });
      if (attempt !== current) return;
      current.submitted = true;
      rememberAttempt();
      renderResults(quiz.title, assigned ? data.result : data, assigned, null, current);
      if (assigned) await updateStudent(identity);
    });
  }

  function formatAnswer(question, answer) {
    if (answer == null) return node('span', 'regents-muted', 'Blank');
    if (question.type === 'choice') return rich('span', question.options[answer]);
    if (question.type === 'equation') {
      const span = node('span');
      span.innerHTML = StudyMath.formula(answer);
      return span;
    }
    return node('span', '', answer.map((point) => '(' + point.join(', ') + ')').join(' and '));
  }

  function renderResults(title, results, assigned, reviewPanel, studentAttempt) {
    const panel = node('article', 'surface-card regents-question');
    replaceActivity(panel);
    activity.dataset.private = String(assigned || Boolean(reviewPanel));
    const heading = node('h2', '', title + ' results');
    heading.tabIndex = -1;
    const earned = results.reduce((sum, question) => sum + question.earned, 0);
    const scorable = results.reduce((sum, question) => sum + (question.reviewed ? question.points : question.autoAvailable), 0);
    const possible = results.reduce((sum, question) => sum + question.points, 0);
    const top = node('div', 'regents-question-top');
    top.append(button('Back to practice', returnHome));
    if (studentAttempt && !assigned) {
      const label = studentAttempt.quiz.canVary ? 'Try another version' : 'Retry quiz';
      const retry = button(label, () => run(retry, () => openQuiz(studentAttempt.quiz.id, false, undefined, true)));
      top.append(retry);
    }
    panel.append(top, heading, node('p', 'regents-score', earned + ' / ' + scorable + (scorable < possible ? ' scored points' : ' points')));
    if (scorable < possible) panel.append(node('p', 'regents-muted', assigned
      ? 'Written-work points will appear after your tutor reviews them.'
      : 'Compare your written work with the solution and rubric below.'));
    const list = node('div', 'regents-result-list');
    results.forEach((question, index) => {
      const card = node('section', 'regents-result');
      card.append(node('h3', '', (index + 1) + '. ' + question.skill), rich('p', question.prompt));
      if (question.graph) card.append(showGraph({ graph: question.graph }).canvas);
      if (question.type !== 'written') {
        const response = node('p', '', 'Your answer: ');
        response.append(formatAnswer(question, question.response.answer));
        const key = node('p', '', 'Answer key: ');
        key.append(formatAnswer(question, question.answer));
        card.append(response, key);
        if (question.response.answer && ['point', 'line'].includes(question.type)) {
          card.append(showGraph({ points: question.response.answer, line: question.type === 'line' }).canvas);
        }
      }
      if (question.unsupported) card.append(node('p', 'regents-muted', 'The automatic checker could not interpret this answer. Check it against the solution.'));
      if (question.response.work) card.append(rich('p', question.response.work, 'regents-work'));
      const denominator = question.reviewed ? question.points : question.autoAvailable;
      if (denominator) card.append(node('p', 'regents-muted', question.earned + ' / ' + denominator + ' ' + (question.reviewed ? 'reviewed' : 'automatic') + ' points'));
      card.append(rich('p', question.explanation));
      if (question.rubric) card.append(rich('p', question.rubric, 'regents-muted'));
      if (question.comment) card.append(node('p', 'regents-work', 'Tutor feedback: ' + question.comment));
      if (studentAttempt) {
        const ask = button('Ask AI about this question', () => {
          const key = (assigned ? studentAttempt.quiz.id : studentAttempt.quiz.attemptId) + ':' + index;
          chatFor(reviewChats, key, ask, helpPath(studentAttempt, 'review', index), { label: 'Question ' + (index + 1) });
        });
        card.append(ask);
      }
      if (reviewPanel) reviewPanel(card, question, index);
      list.append(card);
    });
    panel.append(list);
    heading.focus();
    panel.scrollIntoView({ block: 'start' });
    return panel;
  }

  window.Regents = { api, message, run, replaceActivity, returnHome, renderResults, loadPublic,
    showTutor, tutorVisible: () => !tutorPanel.classList.contains('hidden'),
    activeCourse: () => course, activitySignal: () => scope.signal };
  function openExam(id) {
    course = 'algebra-i';
    view = 'exams';
    showCourse();
    RegentsExams.open(id).catch((error) => message(error.message));
  }
  document.addEventListener('DOMContentLoaded', () => {
    setCurrentYear('currentYearRegents');
    loadPublic();
    window.addEventListener('studyAuthChanged', ({ detail }) => updateStudent(detail.user));
    window.addEventListener('authTokenExpired', () => updateStudent(null));
    for (const control of courseButtons) control.addEventListener('click', () => {
      course = control.dataset.course;
      if (course === 'algebra-ii' && view === 'exams') view = 'lessons';
      showCourse();
      history.replaceState(null, '', libraryUrl());
    });
    for (const control of viewButtons) control.addEventListener('click', () => {
      view = control.dataset.libraryView;
      showCourse();
      history.replaceState(null, '', libraryUrl());
    });
    toggleAssignments.addEventListener('click', () => {
      const open = assignmentPanel.classList.toggle('hidden') === false;
      toggleAssignments.setAttribute('aria-expanded', String(open));
    });
    if (params.has('assignment')) sharePath = { assigned: true, id: params.get('assignment') };
    else if (params.has('quiz')) openQuiz(params.get('quiz'), false);
    else if (params.has('lesson')) openLesson(params.get('lesson'));
    else if (params.has('exam')) openExam(params.get('exam'));
  });
})();
