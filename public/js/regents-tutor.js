(() => {
  const { node, rich, button, field, textField, select, graphTypes, showGraph } = RegentsInput;
  const { api, message, run, replaceActivity, returnHome, renderResults } = Regents;
  const tools = document.getElementById('tutorTools');
  const open = document.getElementById('toggleTutor');
  const assign = document.getElementById('regentsAssign');
  const unlock = document.getElementById('tutorUnlock');
  const hint = document.getElementById('tutorUnlockHint');
  const retry = document.getElementById('retryTutor');
  const send = document.getElementById('tutorSendCode');
  const verify = document.getElementById('tutorVerifyCode');
  const codeField = document.getElementById('tutorCodeField');
  const code = document.getElementById('tutorCode');
  const status = document.getElementById('tutorStatus');
  const setStatus = (value) => { status.textContent = value; };
  const courses = [['algebra-ii', 'Algebra II'], ['algebra-i', 'Algebra I']];
  const questionTypes = [
    ['choice', 'Multiple choice'], ['equation', 'Typed math'], ['point', 'Plot a point'],
    ['line', 'Draw a line'], ['written', 'Written response'],
  ];
  let generation = 0;
  let templates = {};

  function lock() {
    generation++;
    tools.classList.add('hidden');
    unlock.classList.add('hidden');
    retry.classList.add('hidden');
    codeField.hidden = verify.hidden = true;
    code.required = false;
    unlock.reset();
    document.getElementById('regentsDrafts').replaceChildren();
    document.getElementById('regentsAssignedByTutor').replaceChildren();
    assign.elements.quizId.replaceChildren();
    assign.reset();
    setStatus('');
  }

  function row(title, detail, label, onOpen) {
    const item = node('article', 'regents-list-row');
    const text = node('div');
    text.append(node('h4', '', title), node('p', 'regents-muted', detail));
    const control = button(label, () => run(control, onOpen));
    item.append(text, control);
    return item;
  }

  async function loadTools() {
    const version = generation;
    try {
      const [{ quizzes, presets, variationLabels }, assignments] = await Promise.all([api('/tutor/quizzes'), api('/tutor/assignments')]);
      if (version !== generation) return;
      templates = variationLabels || {};
      tools.classList.remove('hidden');
      unlock.classList.add('hidden');
      retry.classList.add('hidden');
      setStatus('');
      const options = [...presets, ...quizzes].map((quiz) => {
        const name = quiz.course === 'algebra-ii' ? 'Algebra II' : 'Algebra I';
        return [quiz.id, quiz.title.startsWith(name + ' ') ? quiz.title : name + ' · ' + quiz.title];
      });
      assign.elements.quizId.replaceChildren(...select('quizId', options).children);
      document.getElementById('regentsDrafts').replaceChildren(...(quizzes.length
        ? quizzes.map((quiz) => row(quiz.title, (quiz.published ? 'Public' : 'Draft') + ' · ' + quiz.questionCount + (quiz.questionCount === 1 ? ' question' : ' questions'), 'Edit', async () => {
          const data = await api('/tutor/quizzes/' + encodeURIComponent(quiz.id));
          if (version === generation) editor(data);
        }))
        : [node('p', 'regents-muted', 'Create a quiz or start with a copy of the diagnostic.')]));
      document.getElementById('regentsAssignedByTutor').replaceChildren(...(assignments.length
        ? assignments.map((assignment) => row(assignment.title, assignment.studentEmail + (assignment.submittedAt ? ' · Submitted' : ' · Awaiting submission'),
          assignment.submittedAt ? 'Review' : 'Open', async () => {
            const data = await api('/tutor/assignments/' + encodeURIComponent(assignment.id));
            if (version === generation) reviewAssignment(data);
          }))
        : [node('p', 'regents-muted', 'Assigned quizzes and submissions will appear here.')]));
    } catch (error) {
      if (version !== generation) return;
      throw error;
    }
  }

  async function refreshAccess() {
    const version = generation;
    retry.classList.add('hidden');
    setStatus('Checking tutor access…');
    try {
      const access = await apiAdminStatus();
      if (version !== generation || !Regents.tutorVisible()) return;
      if (access.unlocked) {
        await loadTools();
        return;
      }
      const factor = access.twoFactor?.channel;
      if (!factor) {
        setStatus('Admin verification is unavailable. Configure email or SMS for Admin 2FA on the server, then try again.');
        retry.classList.remove('hidden');
        return;
      }
      hint.textContent = factor === 'dev'
        ? 'Send a code, then enter the six digits shown in the local server terminal.'
        : 'Send a code to ' + (access.twoFactor.destinationMasked || 'your admin account') + ' to unlock tutor tools.';
      unlock.classList.remove('hidden');
      setStatus('');
    } catch (error) {
      if (version !== generation) return;
      setStatus(error.message);
      retry.classList.remove('hidden');
    }
  }

  function number(name, value, min, max) {
    const control = textField(name, value, { type: 'number', required: true });
    control.min = min;
    control.max = max;
    return control;
  }

  function mathText(name, value, maxLength, required = false) {
    return textField(name, value, { multiline: true, maxLength, required });
  }

  function editQuestion(data, index, remove) {
    const card = node('fieldset', 'regents-editor-question');
    card.append(node('legend', '', 'Question ' + (index + 1)));
    const types = select('type', questionTypes, data.type);
    const skill = textField('skill', data.skill, { maxLength: 100, required: true });
    const prompt = mathText('prompt', data.prompt, 2000, true);
    const explanation = mathText('explanation', data.explanation, 2500, true);
    const rubric = mathText('rubric', data.rubric, 1200);
    const points = number('points', data.points ?? 1, 1, 6);
    const work = number('workPoints', data.workPoints ?? 0, 0, 5);
    const answer = node('div', 'regents-form');
    const workLabel = field('Points reserved for work', work);
    const rubricLabel = field('Work or partial-credit rubric', rubric);
    const template = select('variation', [['', 'Fixed question'], ...Object.entries(templates)], data.variation);
    const templateLabel = field('Number variation', template);
    const graphKind = select('graphKind', [['none', 'None'], ...graphTypes], data.graph?.kind);
    const coefficients = textField('coefficients', data.graph?.points?.map((point) => point.join(', ')).join('; ') ||
      data.graph?.coefficients?.join(', '), { maxLength: 600 });
    coefficients.placeholder = 'Example: 1, -4, 1';
    const graphLabel = field('Coefficients in descending degree order', coefficients);
    const graphFields = node('div', 'regents-form');
    graphFields.append(field('Graph shown with the question', graphKind), graphLabel);
    const promptLabel = field('Question text', prompt);
    const explanationLabel = field('Worked solution', explanation);
    card.append(field('Question type', types), field('Skill', skill), templateLabel, promptLabel, answer, graphFields,
      field('Total points', points), workLabel, explanationLabel, rubricLabel);
    const preview = node('div', 'regents-result hidden');
    preview.tabIndex = -1;
    const actions = node('div', 'regents-actions');
    const previewButton = button('Preview question', () => run(previewButton, async () => {
      const source = read();
      const draft = source.variation ? await api('/tutor/variation-preview', 'POST', source) : source;
      preview.replaceChildren(rich('p', draft.prompt));
      const values = draft.graph?.points?.flat() || draft.graph?.coefficients;
      if (values?.length && values.every(Number.isFinite)) preview.append(showGraph({ graph: draft.graph }).canvas);
      for (const [i, option] of (draft.options || []).entries()) {
        preview.append(rich('p', (draft.answer === i ? 'Correct choice — ' : '') + option));
      }
      if (draft.type === 'equation') {
        const key = node('p');
        key.innerHTML = StudyMath.formula(draft.answer);
        preview.append(key);
      }
      preview.append(rich('p', draft.explanation));
      preview.classList.remove('hidden');
      preview.focus();
    }));
    actions.append(previewButton, button('Remove question', remove));
    card.append(actions, preview);

    let readAnswer = () => ({});
    function chooseType() {
      const original = types.value === data.type ? data : {};
      answer.replaceChildren();
      const graphResponse = ['line', 'point'].includes(types.value);
      workLabel.hidden = ['choice', 'written'].includes(types.value);
      rubricLabel.hidden = types.value === 'choice';
      graphFields.hidden = graphResponse;
      readAnswer = () => ({});
      if (types.value === 'choice') {
        const choices = ['A', 'B', 'C', 'D'].map((letter, i) => {
          const input = textField('option' + i, original.options?.[i], { maxLength: 500, required: true });
          answer.append(field('Choice ' + letter, input));
          return input;
        });
        const correct = select('correct', ['A', 'B', 'C', 'D'].map((letter, i) => [i, letter]), original.answer);
        answer.append(field('Correct choice', correct));
        readAnswer = () => ({ options: choices.map((input) => input.value), answer: Number(correct.value) });
      } else if (types.value === 'equation') {
        const key = textField('key', original.answer, { maxLength: 180, required: true });
        const form = select('form', [['equivalent', 'Equivalent expression or equation'], ['factored', 'Factored form']], original.form);
        answer.append(field('Math answer in LaTeX without delimiters', key), field('Required answer form', form));
        readAnswer = () => ({ answer: key.value, form: form.value });
      } else if (graphResponse) {
        const labels = types.value === 'point' ? ['x', 'y'] : ['Point 1 x', 'Point 1 y', 'Point 2 x', 'Point 2 y'];
        const coordinates = labels.map((label, i) => {
          const input = number('coordinate' + i, original.answer?.flat()[i], -10, 10);
          input.step = 'any';
          answer.append(field(label, input));
          return input;
        });
        readAnswer = () => {
          const values = coordinates.map((input) => Number(input.value));
          return { answer: values.length === 2 ? [values] : [values.slice(0, 2), values.slice(2)] };
        };
      }
    }
    function updateGraphFields() {
      graphLabel.hidden = graphKind.value === 'none';
      graphLabel.firstElementChild.textContent = graphTypes.find(([kind]) => kind === graphKind.value)?.[2] || 'Coefficients';
      coefficients.placeholder = graphKind.value === 'scatter' ? 'Example: 1, 2; 3, 4; 5, 7' : 'Example: 1, -4, 1';
    }
    function updateTemplate() {
      const eligible = ['equation', 'choice'].includes(types.value);
      templateLabel.hidden = !eligible || !Object.keys(templates).length;
      if (!eligible) template.value = '';
      const automatic = Boolean(template.value);
      for (const wrapper of [promptLabel, answer, graphFields, explanationLabel, rubricLabel]) {
        wrapper.hidden = automatic || (wrapper === graphFields && !eligible && types.value !== 'written') ||
          (wrapper === rubricLabel && types.value === 'choice');
        for (const input of wrapper.querySelectorAll('input, select, textarea')) input.disabled = wrapper.hidden;
      }
      updateGraphFields();
    }
    function read() {
      const parseNumbers = (source) => source.split(',').map((value) => value.trim() ? Number(value) : NaN);
      let graph = null;
      if (!graphFields.hidden && graphKind.value !== 'none') {
        graph = graphKind.value === 'scatter'
          ? { kind: 'scatter', points: coefficients.value.split(';').map(parseNumbers) }
          : { kind: graphKind.value, coefficients: parseNumbers(coefficients.value) };
      }
      return {
        type: types.value, skill: skill.value, prompt: prompt.value, explanation: explanation.value,
        points: Number(points.value), workPoints: types.value === 'choice' ? 0 : Number(work.value),
        rubric: types.value === 'choice' ? '' : rubric.value, ...(template.value ? {} : readAnswer()),
        variation: template.value || undefined,
        standard: data.standard,
        graph,
      };
    }
    types.addEventListener('change', () => { chooseType(); updateTemplate(); });
    template.addEventListener('change', updateTemplate);
    graphKind.addEventListener('change', updateGraphFields);
    chooseType();
    updateTemplate();
    return { card, read };
  }

  function editor(quiz = { title: '', description: '', questions: [] }) {
    const version = generation;
    const panel = node('section', 'surface-card regents-question');
    replaceActivity(panel);
    document.getElementById('regentsActivity').dataset.private = 'true';
    const form = node('form', 'regents-form');
    const title = textField('title', quiz.title, { required: true, maxLength: 120 });
    const course = select('course', courses, quiz.course || Regents.activeCourse());
    const description = mathText('description', quiz.description, 450);
    const list = node('div', 'regents-form');
    const questions = [];
    function addQuestion(question = { type: 'choice' }) {
      if (questions.length >= 35) return message('A quiz can contain up to 35 questions.');
      const item = editQuestion(question, questions.length, () => {
        questions.splice(questions.indexOf(item), 1);
        item.card.remove();
        questions.forEach(({ card }, i) => { card.querySelector('legend').textContent = 'Question ' + (i + 1); });
      });
      questions.push(item);
      list.append(item.card);
    }

    const generator = node('details', 'regents-result');
    const generatorFields = node('div', 'regents-form');
    const topic = textField('topic');
    const type = select('draftType', questionTypes);
    const difficulty = select('difficulty', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], 'medium');
    const generate = button('Generate question draft', () => run(generate, async () => {
      if (questions.length >= 35) throw new Error('A quiz can contain up to 35 questions.');
      if (!topic.value.trim()) {
        topic.focus();
        throw new Error('Enter the algebra skill to practice.');
      }
      const data = await api('/tutor/generate', 'POST', { topic: topic.value, type: type.value, difficulty: difficulty.value, course: course.value });
      if (version !== generation || !panel.isConnected) return;
      addQuestion(data.question);
      message('Draft added. Check the math, graph, and answer before saving.');
      questions.at(-1)?.card.scrollIntoView({ block: 'nearest' });
    }), 'btn-secondary');
    generatorFields.append(field('Skill or topic', topic), field('Format', type), field('Difficulty', difficulty), generate);
    generator.append(node('summary', '', 'Draft a question with AI'), generatorFields);

    const actions = node('div', 'regents-actions');
    function save(label, published, className) {
      const control = button(label, () => {
        if (!form.reportValidity()) return;
        return run(control, async () => {
          if (published && !window.confirm('Publish this quiz in Public practice? Check every question and answer key first.')) return;
          const data = {
            title: title.value, description: description.value, course: course.value, published, revision: quiz.revision,
            questions: questions.map((question) => question.read()),
          };
          await api('/tutor/quizzes' + (quiz.id ? '/' + encodeURIComponent(quiz.id) : ''), quiz.id ? 'PUT' : 'POST', data);
          if (version !== generation) return;
          returnHome();
          await loadTools();
          await Regents.loadPublic();
          message(published ? 'Quiz published.' : 'Draft saved.');
        });
      }, className);
      return control;
    }
    actions.append(button('Add question', () => addQuestion()), save(quiz.published ? 'Unpublish and save draft' : 'Save draft', false),
      save(quiz.published ? 'Save public quiz' : 'Publish quiz', true, 'btn-primary'));
    form.append(field('Quiz title', title), field('Course', course), field('Description', description),
      node('p', 'regents-muted', 'Use \\(…\\) for inline equations and \\[…\\] for display math. Preview each question before publishing.'), list, generator, actions);
    form.addEventListener('submit', (event) => event.preventDefault());
    panel.append(button('Back to practice', returnHome), node('h2', '', quiz.id ? 'Edit quiz' : 'New quiz'), form);
    quiz.questions.forEach(addQuestion);
    if (!questions.length) addQuestion();
    title.focus();
  }

  function reviewAssignment(assignment) {
    if (!assignment.result) {
      const panel = node('section', 'surface-card regents-question');
      panel.append(button('Back to practice', returnHome), node('h2', '', assignment.title), node('p', '', 'Awaiting submission from ' + assignment.studentEmail + '.'));
      replaceActivity(panel);
      document.getElementById('regentsActivity').dataset.private = 'true';
      return;
    }
    const entries = [];
    const panel = renderResults(assignment.title, assignment.result, true, (card, question) => {
      const score = number('earned', question.reviewed ? question.earned : '', 0, question.points);
      score.required = false;
      const comment = mathText('comment', question.comment, 1000);
      card.append(field('Award points out of ' + question.points, score), field('Tutor feedback', comment));
      entries.push({ score, comment });
    });
    panel.querySelector('h2').after(node('p', 'regents-muted', assignment.studentEmail));
    const version = generation;
    const save = button('Save review', () => run(save, async () => {
      if (entries.some(({ score }) => !score.reportValidity())) return;
      if (entries.some(({ score, comment }) => score.value === '' && comment.value.trim())) {
        throw new Error('Enter points for every question with tutor feedback.');
      }
      const review = entries.map(({ score, comment }) => score.value === '' ? null : { earned: Number(score.value), comment: comment.value });
      const updated = await api('/tutor/assignments/' + encodeURIComponent(assignment.id), 'PUT', {
        version: assignment.reviewVersion, review,
      });
      if (version !== generation || !panel.isConnected) return;
      reviewAssignment(updated);
      message('Review saved.');
    }), 'btn-primary');
    panel.append(save);
  }

  window.RegentsTutor = { lock };
  open.addEventListener('click', () => {
    Regents.showTutor(true);
    refreshAccess();
  });
  document.getElementById('closeTutor').addEventListener('click', () => {
    Regents.showTutor(false);
    lock();
  });
  retry.addEventListener('click', refreshAccess);
  send.addEventListener('click', () => run(send, async () => {
    const version = generation;
    const result = await apiAdminUnlockStart();
    if (version !== generation) return;
    codeField.hidden = verify.hidden = false;
    code.required = true;
    setStatus(result.channel === 'dev' ? 'Check the local server terminal for the verification code.' : result.message);
    code.focus();
  }, setStatus));
  unlock.addEventListener('submit', (event) => {
    event.preventDefault();
    if (verify.hidden) return;
    run(verify, async () => {
      const version = generation;
      await request('/admin/unlock/confirm', 'POST', { code: code.value });
      if (version !== generation) return;
      await refreshAccess();
    }, setStatus);
  });
  document.getElementById('newRegentsQuiz').addEventListener('click', () => editor());
  const copy = document.getElementById('copyDiagnostic');
  copy.addEventListener('click', () => run(copy, async () => {
    const version = generation;
    const quiz = await api('/tutor/quizzes/' + Regents.activeCourse() + '-diagnostic');
    if (version === generation) editor({ title: quiz.title + ' copy', description: quiz.description, course: quiz.course, questions: quiz.questions });
  }));
  assign.addEventListener('submit', (event) => {
    event.preventDefault();
    const control = assign.querySelector('button');
    run(control, async () => {
      const version = generation;
      const data = await api('/tutor/assignments', 'POST', Object.fromEntries(new FormData(assign)));
      if (version !== generation) return;
      assign.reset();
      await loadTools();
      message('Assigned ' + data.title + '. The student can open it from Your assignments.');
    });
  });
  window.addEventListener('adminSessionExpired', () => {
    if (!Regents.tutorVisible()) return;
    lock();
    if (document.getElementById('regentsActivity').dataset.private === 'true') returnHome();
    refreshAccess();
  });
})();
