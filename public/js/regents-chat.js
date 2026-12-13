window.RegentsChat = (() => {
  const { node, rich, button } = RegentsInput;
  const fullscreen = matchMedia('(max-width: 980px)');
  let current;

  function close() {
    if (!current) return;
    const { dialog, frame, trigger, frozen } = current;
    current = null;
    if (dialog.open) dialog.close();
    frame.classList.remove('regents-with-chat');
    dialog.remove();
    document.body.classList.remove('regents-chat-open');
    if (frozen != null) window.scrollTo(0, frozen);
    if (trigger?.isConnected) trigger.focus({ preventScroll: true });
  }

  function fit() {
    if (!current) return;
    const { dialog, frame, input, trigger } = current;
    if (dialog.open) dialog.close();
    if (fullscreen.matches) {
      current.frozen ??= window.scrollY;
      frame.classList.remove('regents-with-chat');
      document.body.classList.add('regents-chat-open');
      dialog.showModal();
      dialog.querySelector('button').focus({ preventScroll: true });
    } else {
      frame.classList.add('regents-with-chat');
      document.body.classList.remove('regents-chat-open');
      if (current.frozen != null) window.scrollTo(0, current.frozen);
      current.frozen = null;
      dialog.show();
      (trigger?.matches('button') ? input : dialog.querySelector('button')).focus({ preventScroll: true });
    }
  }
  fullscreen.addEventListener('change', fit);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && current && !fullscreen.matches && current.dialog.contains(document.activeElement)) close();
  });

  function open({ frame, trigger, state, context = null, draft = '', send }) {
    if (current) close();
    if (context) state.context = context;
    if (draft) state.draft = draft;
    state.messages ||= [];
    const dialog = node('dialog', 'surface-card regents-chat');
    dialog.setAttribute('aria-labelledby', 'regentsChatTitle');
    dialog.addEventListener('cancel', (event) => { event.preventDefault(); close(); });
    const heading = node('h2', '', 'AI study help');
    heading.id = 'regentsChatTitle';
    const bar = node('div', 'regents-question-top');
    bar.append(heading, button('Return to study', close));
    const thread = node('div', 'regents-chat-thread');
    thread.tabIndex = 0;
    thread.setAttribute('role', 'log');
    thread.setAttribute('aria-label', 'Study conversation');
    const contextRow = node('div', 'regents-chat-context');
    const input = node('textarea');
    input.rows = 2;
    input.maxLength = 800;
    input.required = true;
    input.placeholder = 'Ask a question';
    input.value = state.draft || '';
    input.setAttribute('aria-label', 'Your message');
    input.addEventListener('input', () => { state.draft = input.value; });
    const form = node('form', 'regents-chat-form');
    const status = node('p', 'regents-muted');
    status.setAttribute('role', 'status');
    const submit = node('button', 'btn-primary', 'Send');
    submit.type = 'submit';
    form.append(input, submit, status);
    dialog.append(bar, contextRow, thread, form);
    frame.append(dialog);
    current = { frame, trigger, dialog, input };

    function renderContext() {
      contextRow.replaceChildren();
      if (state.context) {
        contextRow.append(rich('span', state.context.excerpt || state.context.label),
          button('Remove context', () => { state.context = null; renderContext(); input.focus(); }));
      }
      contextRow.hidden = !state.context;
    }

    function renderThread() {
      thread.replaceChildren(...state.messages.map(({ role, text }) => {
        const entry = node('div', 'regents-chat-message');
        entry.dataset.role = role;
        entry.append(node('strong', '', role === 'student' ? 'You' : 'Study tutor'), rich('div', text));
        return entry;
      }));
      thread.scrollTop = thread.scrollHeight;
      submit.disabled = Boolean(state.sending);
      status.textContent = state.sending ? 'Waiting for AI help…' : state.error || '';
    }
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const message = input.value.trim();
      if (!message || state.sending) return;
      state.sending = true;
      state.error = '';
      renderThread();
      try {
        const history = state.messages.slice(-6).map(({ role, text }) => ({ role, text: text.slice(0, 1000) }));
        const result = await send({ message, history, blockId: state.context?.blockId,
          excerpt: state.context?.excerpt });
        state.messages.push({ role: 'student', text: message }, { role: 'tutor', text: result.reply });
        if (state.draft === message || input.value.trim() === message) {
          state.draft = '';
          input.value = '';
        }
      } catch (error) {
        state.error = error.message;
      } finally {
        state.sending = false;
        state.render?.();
      }
    });
    state.render = renderThread;
    renderContext();
    renderThread();
    fit();
  }

  return { open, close };
})();
