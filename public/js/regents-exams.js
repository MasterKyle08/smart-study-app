window.RegentsExams = (() => {
  const { node, rich, button, writtenWork } = RegentsInput;
  const partStarts = [1, 25, 31, 35, 36];
  const partNames = ['Part I', 'Part II', 'Part III', 'Part IV'];
  const storageKey = (id) => 'regents-released:' + id;
  const api = (path, method, data) => Regents.api('/exams' + path, method, data);

  function external(label, href) {
    const link = node('a', 'regents-back', label);
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }

  function readState(exam) {
    const empty = { answers: Array(24).fill(null), work: {}, writtenCredits: {}, page: 1, part: 0 };
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey(exam.id)));
      if (saved?.answers?.length === 24) return { ...empty, ...saved };
    } catch { /* An exam can still be completed without browser storage. */ }
    return empty;
  }

  function render(exam, state = readState(exam)) {
    const save = () => {
      try { sessionStorage.setItem(storageKey(exam.id), JSON.stringify(state)); } catch { /* Keep the open attempt usable. */ }
    };
    const shell = node('article', 'regents-exam');
    Regents.replaceActivity(shell);
    const top = node('header', 'regents-exam-header');
    const identity = node('div', 'regents-exam-identity');
    const heading = node('h2', '', exam.title + ' Algebra I Regents');
    heading.tabIndex = -1;
    identity.append(button('← Released exams', Regents.returnHome, 'regents-back regents-exam-back'), heading);
    const bookletLink = external('Open NYSED PDF ↗', exam.booklet);
    top.append(identity, bookletLink);
    const tabs = node('div', 'regents-course-tabs regents-exam-mobile');
    tabs.setAttribute('role', 'group');
    tabs.setAttribute('aria-label', 'Exam workspace');
    const layout = node('div', 'regents-exam-layout');
    const booklet = node('section', 'regents-exam-booklet');
    const pdf = RegentsExamBooklet.create(exam, Regents.activitySignal());
    const answerPane = node('section', 'regents-exam-answers');
    answerPane.setAttribute('aria-labelledby', 'regents-answer-title');
    const answerHeader = node('header', 'regents-exam-pane-header regents-exam-answer-header');
    const answerTitle = node('h3', '', 'Answer sheet');
    answerTitle.id = 'regents-answer-title';
    const progress = node('p', 'regents-exam-progress');
    progress.setAttribute('role', 'status');
    const rows = node('div', 'regents-exam-rows');
    const feedback = node('div', 'regents-exam-feedback');
    feedback.setAttribute('aria-live', 'polite');
    const partNav = node('div', 'regents-exam-parts');
    partNav.setAttribute('role', 'group');
    partNav.setAttribute('aria-label', 'Exam parts');
    const mobileChoices = ['Booklet', 'Answer sheet'].map((name, index) => button(name, () => display(index), 'regents-exam-tab'));
    tabs.append(...mobileChoices);
    function display(index) {
      shell.dataset.pane = index === 0 ? 'booklet' : 'answers';
      mobileChoices.forEach((control, position) => control.setAttribute('aria-pressed', String(position === index)));
    }
    function markPageLinks() {
      answerPane.querySelectorAll('[data-booklet-page]').forEach((control) => {
        if (Number(control.dataset.bookletPage) === state.page) control.setAttribute('aria-current', 'page');
        else control.removeAttribute('aria-current');
      });
    }
    function goToPage(page, fromAnswer = false) {
      if (!Number.isInteger(page) || page < 1 || page > exam.pages) return;
      state.page = page;
      bookletLink.href = exam.booklet + '#page=' + page;
      pageLabel.textContent = 'Page ' + page + ' of ' + exam.pages;
      previousPage.disabled = page === 1;
      nextPage.disabled = page === exam.pages;
      display(0);
      pdf.show(page);
      markPageLinks();
      if (fromAnswer && tabs.getClientRects().length) {
        tabs.scrollIntoView({ block: 'start' });
        pdf.viewer.focus({ preventScroll: true });
      }
      save();
    }
    const pageLabel = node('p', 'regents-exam-page-label');
    pageLabel.setAttribute('aria-live', 'polite');
    const bookletTop = node('header', 'regents-exam-pane-header regents-exam-page-bar');
    const previousPage = button('‹', () => goToPage(state.page - 1), 'regents-exam-page-control');
    previousPage.setAttribute('aria-label', 'Previous page');
    const nextPage = button('›', () => goToPage(state.page + 1), 'regents-exam-page-control');
    nextPage.setAttribute('aria-label', 'Next page');
    const pageControls = node('div', 'regents-exam-pagination');
    pageControls.append(previousPage, pageLabel, nextPage);
    const zoom = node('select', 'regents-exam-zoom');
    zoom.setAttribute('aria-label', 'Booklet zoom');
    for (const [value, label] of [[1, 'Fit width'], [1.25, '125%'], [1.5, '150%'], [2, '200%']]) {
      const option = node('option', '', label);
      option.value = value;
      zoom.append(option);
    }
    zoom.addEventListener('change', () => pdf.zoom(zoom.value));
    bookletTop.append(pageControls, zoom);
    booklet.append(bookletTop, pdf.viewer);
    layout.append(booklet, answerPane);

    const partButtons = partNames.map((name, index) => button(name, () => {
      state.part = index;
      save();
      renderPart();
    }));
    partNav.append(...partButtons);

    function updateProgress() {
      progress.textContent = state.part === 0
        ? state.answers.filter((answer) => answer != null).length + ' of 24 marked'
        : Object.values(state.work).filter((work) => work.trim()).length + ' of 11 written';
    }
    function questionLink(question) {
      const control = button('Page ' + question.page, () => goToPage(question.page, true), 'regents-exam-jump');
      control.dataset.bookletPage = question.page;
      control.setAttribute('aria-label', 'View question ' + question.number + ' on booklet page ' + question.page);
      return control;
    }
    function renderPart() {
      const part = state.part;
      partButtons.forEach((control, index) => control.setAttribute('aria-pressed', String(part === index)));
      rows.replaceChildren();
      rows.scrollTop = 0;
      updateProgress();
      const guidance = node('p', 'regents-exam-guidance', part === 0
        ? 'Select a choice for each question.'
        : 'Type your written work here. Draw any graphs on paper.');
      rows.append(guidance);
      for (const question of exam.questions.slice(partStarts[part] - 1, partStarts[part + 1] - 1)) {
        const item = node('div', 'regents-exam-answer');
        const itemHeader = node('div', 'regents-exam-answer-row');
        itemHeader.append(node('h4', '', 'Question ' + question.number), questionLink(question));
        item.append(itemHeader);
        if (part === 0) {
          const select = node('select');
          select.name = 'question-' + question.number;
          select.setAttribute('aria-label', 'Answer for question ' + question.number);
          ['', '1', '2', '3', '4'].forEach((value) => {
            const option = node('option', '', value || 'Blank');
            option.value = value;
            select.append(option);
          });
          select.value = state.answers[question.number - 1] ?? '';
          select.addEventListener('change', () => {
            state.answers[question.number - 1] = select.value ? Number(select.value) : null;
            save();
            updateProgress();
          });
          itemHeader.append(select);
        } else {
          itemHeader.append(node('span', 'regents-exam-credits', question.credits + ' credits'));
          item.append(writtenWork('Work for question ' + question.number, state.work[question.number] || '', (value) => {
            state.work[question.number] = value;
            save();
            updateProgress();
          }, { id: 'exam-work-' + question.number }));
        }
        rows.append(item);
      }
      markPageLinks();
    }

    const submit = button('Submit for review', () => {
      const blanks = state.answers.filter((answer) => answer == null).length;
      if (blanks && !window.confirm('Submit with ' + blanks + ' blank multiple-choice answers?')) return;
      Regents.run(submit, async () => {
        const score = await api('/' + encodeURIComponent(exam.id) + '/score', 'POST', { answers: state.answers });
        if (!shell.isConnected) return;
        state.submitted = score;
        save();
        renderReview(score);
      }, (message) => { feedback.textContent = message; });
    }, 'btn-primary');

    function renderReview(score) {
      const title = node('h3', '', 'Exam review');
      title.id = 'regents-answer-title';
      title.tabIndex = -1;
      const materials = node('div', 'regents-exam-materials');
      const writtenScore = node('p', 'regents-exam-progress');
      writtenScore.setAttribute('role', 'status');
      function updateWrittenScore() {
        const marked = Object.values(state.writtenCredits);
        writtenScore.textContent = marked.length === score.items.length - 24
          ? 'Raw practice total ' + (score.earned + marked.reduce((a, b) => a + b, 0)) + ' / ' + (score.possible + score.written)
          : marked.length + ' of 11 written questions scored';
      }
      for (const [name, label] of [['scoringKey','Official scoring key'], ['ratingGuide','Written rating guide'],
        ['modelResponses','Model responses'], ['conversion','Conversion chart']]) {
        materials.append(external(label, score.materials[name]));
      }
      const copy = score.items.map((item) => {
        const row = node('section', 'regents-exam-review');
        const rowHeader = node('div', 'regents-exam-answer-row');
        rowHeader.append(node('h4', '', 'Question ' + item.number), questionLink(item));
        row.append(rowHeader);
        if (item.number <= 24) {
          row.append(node('p', '', 'Your answer ' + (item.answer ?? 'blank') + ' · Correct ' + item.correct +
            ' · ' + item.earned + '/' + item.credits + ' credits'));
        } else {
          row.append(node('p', 'regents-muted', 'Up to ' + item.credits + ' credits · Review with the rating guide'));
          if (state.work[item.number]) row.append(rich('div', state.work[item.number], 'regents-work'));
          const credits = node('select');
          credits.setAttribute('aria-label', 'Written credits for question ' + item.number);
          const blank = node('option', '', 'Mark credits');
          blank.value = '';
          credits.append(blank);
          for (let value = 0; value <= item.credits; value++) {
            const option = node('option', '', String(value) + ' / ' + item.credits);
            option.value = value;
            credits.append(option);
          }
          credits.value = state.writtenCredits[item.number] ?? '';
          credits.addEventListener('change', () => {
            if (credits.value === '') delete state.writtenCredits[item.number];
            else state.writtenCredits[item.number] = Number(credits.value);
            save();
            updateWrittenScore();
          });
          row.append(credits);
        }
        if (item.topic) {
          const lesson = node('a', 'regents-back', 'Review ' + item.topic);
          lesson.href = '/regents?course=algebra-i&lesson=' + encodeURIComponent(item.lessonId);
          lesson.target = '_blank';
          lesson.rel = 'noopener';
          row.append(lesson);
        }
        return row;
      });
      const reset = button('Start a fresh attempt', () => {
        if (!window.confirm('Clear these answers and start this exam again?')) return;
        render(exam, { answers: Array(24).fill(null), work: {}, writtenCredits: {}, page: 1, part: 0 });
      });
      const reviewSummary = node('div', 'regents-exam-answer-summary');
      reviewSummary.append(title, writtenScore);
      answerHeader.replaceChildren(reviewSummary, node('p', 'regents-score', score.earned + ' / ' + score.possible + ' Part I credits'));
      rows.replaceChildren(materials,
        node('p', 'regents-exam-guidance', 'Use the rating guide to score your written work.'), ...copy);
      answerFooter.replaceChildren(reset);
      markPageLinks();
      updateWrittenScore();
      display(1);
      title.focus({ preventScroll: true });
      rows.scrollTop = 0;
    }

    const answerSummary = node('div', 'regents-exam-answer-summary');
    answerSummary.append(answerTitle, progress);
    answerHeader.append(answerSummary, partNav);
    const answerFooter = node('footer', 'regents-exam-footer');
    answerFooter.append(feedback, node('span', 'regents-exam-save-status', 'Saved in this tab'), submit);
    answerPane.append(answerHeader, rows, answerFooter);
    shell.append(top, tabs, layout);
    goToPage(state.page);
    if (state.submitted) renderReview(state.submitted);
    else {
      renderPart();
      heading.focus({ preventScroll: true });
    }
    shell.scrollIntoView({ block: 'start' });
  }

  async function open(id) {
    const exam = await api('/' + encodeURIComponent(id));
    history.replaceState(null, '', '/regents?course=algebra-i&view=exams&exam=' + encodeURIComponent(id));
    render(exam);
  }

  return { open };
})();
