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
    const shell = node('article', 'surface-card regents-exam');
    Regents.replaceActivity(shell);
    const top = node('div', 'regents-question-top');
    const heading = node('h2', '', exam.title + ' Algebra I Regents');
    heading.tabIndex = -1;
    top.append(button('Back to released exams', Regents.returnHome), external('Open official PDF in a new tab', exam.booklet));
    const tabs = node('div', 'regents-course-tabs regents-exam-mobile');
    tabs.setAttribute('role', 'group');
    tabs.setAttribute('aria-label', 'Exam workspace');
    const layout = node('div', 'regents-exam-layout');
    const booklet = node('section', 'regents-exam-booklet');
    const frame = node('iframe', 'regents-exam-pdf');
    frame.title = exam.title + ' official NYSED exam booklet';
    frame.referrerPolicy = 'no-referrer';
    const answerPane = node('section', 'regents-exam-answers');
    const answerTitle = node('h3', '', 'Answer sheet');
    const progress = node('p', 'regents-muted');
    progress.setAttribute('role', 'status');
    const rows = node('div', 'regents-exam-rows');
    const feedback = node('div', 'regents-exam-feedback');
    feedback.setAttribute('aria-live', 'polite');
    const partNav = node('div', 'regents-actions');
    const mobileChoices = ['Booklet', 'Answer sheet'].map((name, index) => button(name, () => display(index), 'regents-exam-tab'));
    tabs.append(...mobileChoices);
    function display(index) {
      shell.dataset.pane = index === 0 ? 'booklet' : 'answers';
      mobileChoices.forEach((control, position) => control.setAttribute('aria-pressed', String(position === index)));
    }
    function goToPage(page) {
      if (!Number.isInteger(page) || page < 1 || page > exam.pages) return;
      state.page = page;
      const href = exam.booklet + '#page=' + page;
      if (frame.getAttribute('src') !== href) frame.src = href;
      bookletLink.href = href;
      pageLabel.textContent = 'Booklet page ' + page;
      previousPage.disabled = page === 1;
      nextPage.disabled = page === exam.pages;
      display(0);
      save();
    }
    const pageLabel = node('p', 'regents-muted');
    const bookletLink = external('Open this page in a new tab', exam.booklet);
    const bookletTop = node('div', 'regents-question-top');
    const previousPage = button('Previous page', () => goToPage(state.page - 1));
    const nextPage = button('Next page', () => goToPage(state.page + 1));
    const pageControls = node('div', 'regents-actions');
    pageControls.append(previousPage, nextPage);
    bookletTop.append(pageLabel, pageControls, bookletLink);
    booklet.append(bookletTop, frame);
    layout.append(booklet, answerPane);

    const partButtons = partNames.map((name, index) => button(name, () => {
      state.part = index;
      save();
      renderPart();
    }));
    partNav.append(...partButtons);

    function updateProgress() {
      progress.textContent = state.answers.filter((answer) => answer != null).length + ' of 24 multiple-choice answers marked';
    }
    function questionLink(question) {
      const control = button('Page ' + question.page, () => goToPage(question.page), 'regents-back');
      control.setAttribute('aria-label', 'View question ' + question.number + ' on booklet page ' + question.page);
      return control;
    }
    function renderPart() {
      const part = state.part;
      partButtons.forEach((control, index) => control.setAttribute('aria-pressed', String(part === index)));
      rows.replaceChildren();
      for (const question of exam.questions.slice(partStarts[part] - 1, partStarts[part + 1] - 1)) {
        const item = node('fieldset', 'regents-exam-answer');
        item.append(node('legend', '', 'Question ' + question.number), questionLink(question));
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
          item.append(select);
        } else {
          item.append(node('p', 'regents-muted', question.credits + ' credits'));
          item.append(writtenWork('Work for question ' + question.number, state.work[question.number] || '', (value) => {
            state.work[question.number] = value;
            save();
          }, { id: 'exam-work-' + question.number }));
        }
        rows.append(item);
      }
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
      title.tabIndex = -1;
      const materials = node('div', 'regents-actions');
      const writtenScore = node('p', 'regents-muted');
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
        row.append(node('h4', '', 'Question ' + item.number), questionLink(item));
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
      answerPane.replaceChildren(title, node('p', 'regents-score', score.earned + ' / ' + score.possible + ' Part I credits'),
        node('p', 'regents-muted', 'Use the rating guide to mark the remaining 34 credits. The conversion chart is specific to this exam.'),
        materials, writtenScore, reset, ...copy);
      updateWrittenScore();
      display(1);
      title.focus({ preventScroll: true });
      answerPane.scrollTop = 0;
    }

    const answerFooter = node('div', 'regents-actions regents-exam-submit');
    answerFooter.append(submit);
    answerPane.append(answerTitle,
      node('p', 'regents-muted', 'Mark choices here. Type your written steps or draw graphs on paper. Your work is saved in this browser tab.'),
      progress, partNav, rows, feedback, answerFooter);
    shell.append(top, heading, node('p', 'regents-muted', 'Original examination booklet from the New York State Education Department.'), tabs, layout);
    goToPage(state.page);
    if (state.submitted) renderReview(state.submitted);
    else {
      updateProgress();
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
