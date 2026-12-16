(() => {
  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function rich(tag, value, className) {
    const element = node(tag, className);
    element.innerHTML = StudyMath.format(value);
    return element;
  }

  function button(label, handler, className = 'btn-secondary') {
    const element = node('button', className, label);
    element.type = 'button';
    element.addEventListener('click', handler);
    return element;
  }

  function field(label, element) {
    const wrapper = node('label', 'regents-field');
    wrapper.append(node('span', '', label), element);
    return wrapper;
  }

  function textField(name, value, { multiline = false, maxLength = 200, required = false, type = 'text' } = {}) {
    const input = node(multiline ? 'textarea' : 'input');
    if (!multiline) input.type = type;
    else input.rows = 3;
    input.name = name;
    input.value = value ?? '';
    input.maxLength = maxLength;
    input.required = required;
    return input;
  }

  function select(name, options, selected) {
    const input = node('select');
    input.name = name;
    for (const [value, label] of options) {
      const option = node('option', '', label);
      option.value = value;
      input.append(option);
    }
    input.value = selected ?? options[0][0];
    return input;
  }

  const size = 400;
  const margin = 25;
  const scale = (size - 2 * margin) / 20;
  const pixels = ([x, y]) => [size / 2 + x * scale, size / 2 - y * scale];
  const graphTypes = [
    ['linear', 'Line', 'Slope, intercept'],
    ['quadratic', 'Parabola', 'Coefficients in descending degree order'],
    ['polynomial', 'Cubic or quartic', 'Coefficients in descending degree order'],
    ['cube-root', 'Cube root', 'Scale, horizontal shift, vertical shift'],
    ['exponential', 'Exponential', 'Scale, base, horizontal shift, vertical shift'],
    ['logarithmic', 'Logarithmic', 'Scale, base, horizontal shift, vertical shift'],
    ['sine', 'Sine', 'Scale, angle multiplier, horizontal shift, vertical shift'],
    ['cosine', 'Cosine', 'Scale, angle multiplier, horizontal shift, vertical shift'],
    ['tangent', 'Tangent', 'Scale, angle multiplier, horizontal shift, vertical shift'],
    ['scatter', 'Scatterplot', 'Coordinate pairs separated by semicolons'],
  ];

  function graphY({ kind, coefficients }, x) {
    const [a, b, c, d] = coefficients;
    if (kind === 'square-root') return a * Math.sqrt(x - b) + c;
    if (kind === 'absolute-value') return a * Math.abs(x - b) + c;
    if (kind === 'cube-root') return a * Math.cbrt(x - b) + c;
    if (kind === 'exponential') return a * b ** (x - c) + d;
    if (kind === 'logarithmic') return a * Math.log(x - c) / Math.log(b) + d;
    const angle = b * (x - c);
    if (kind === 'sine') return a * Math.sin(angle) + d;
    if (kind === 'cosine') return a * Math.cos(angle) + d;
    if (kind === 'tangent') return a * Math.tan(angle) + d;
    return coefficients.reduce((value, coefficient) => value * x + coefficient, 0);
  }

  function tangentBranch({ coefficients: [, b, c] }, x) {
    return Math.floor((b * (x - c) + Math.PI / 2) / Math.PI);
  }

  function showGraph({ points = [], graph, line = false, connect = false } = {}) {
    if (graph?.kind === 'scatter') {
      points = graph.points;
      graph = undefined;
    }
    const canvas = node('canvas', 'regents-grid');
    canvas.width = canvas.height = size * 2;
    canvas.setAttribute('role', 'img');
    const coordinates = points.map((point) => '(' + point.join(', ') + ')').join(', ');
    canvas.setAttribute('aria-label', 'Coordinate grid from negative ten to ten on both axes.' + (coordinates ? ' Points ' + coordinates + '.' : ''));
    const context = canvas.getContext('2d');
    context.scale(2, 2);

    function draw(coords) {
      const css = getComputedStyle(document.documentElement);
      const background = css.getPropertyValue('--surface').trim();
      const border = css.getPropertyValue('--border').trim();
      const foreground = css.getPropertyValue('--text').trim();
      const accent = css.getPropertyValue('--brand-text').trim();
      context.fillStyle = background;
      context.fillRect(0, 0, size, size);
      for (let i = -10; i <= 10; i++) {
        context.beginPath();
        context.moveTo(...pixels([i, -10]));
        context.lineTo(...pixels([i, 10]));
        context.moveTo(...pixels([-10, i]));
        context.lineTo(...pixels([10, i]));
        context.strokeStyle = i === 0 ? foreground : border;
        context.globalAlpha = i === 0 ? 1 : 0.55;
        context.lineWidth = i === 0 ? 1.7 : 1;
        context.stroke();
      }
      context.globalAlpha = 1;
      context.fillStyle = foreground;
      context.font = '13px system-ui, sans-serif';
      for (const value of [-10, -5, 0, 5, 10]) {
        context.fillText(String(value), pixels([value, 0])[0] - 5, size / 2 + 16);
        if (value !== 0) context.fillText(String(value), size / 2 + 6, pixels([0, value])[1] + 5);
      }
      context.fillText('x', size - margin + 8, size / 2 + 4);
      context.fillText('y', size / 2 - 5, margin - 8);

      context.save();
      context.beginPath();
      context.rect(margin, margin, size - 2 * margin, size - 2 * margin);
      context.clip();
      context.strokeStyle = accent;
      context.fillStyle = accent;
      context.lineWidth = 3;
      if (graph || line && coords.length === 2) {
        context.beginPath();
        if (graph) {
          let connected = false;
          let previousX;
          for (let i = 0; i <= 800; i++) {
            const x = i / 40 - 10;
            if (graph.domain && (x < graph.domain[0] || x > graph.domain[1])) continue;
            const y = graphY(graph, x);
            if (!Number.isFinite(y)) {
              connected = false;
              continue;
            }
            const position = pixels([x, Math.max(-500, Math.min(500, y))]);
            if (!connected || (graph.kind === 'tangent' && tangentBranch(graph, x) !== tangentBranch(graph, previousX))) {
              context.moveTo(...position);
            } else {
              context.lineTo(...position);
            }
            connected = true;
            previousX = x;
          }
        } else {
          const [[x, y], [a, b]] = coords;
          context.moveTo(...pixels([x - 30 * (a - x), y - 30 * (b - y)]));
          context.lineTo(...pixels([a + 30 * (a - x), b + 30 * (b - y)]));
        }
        context.stroke();
      }
      if (connect && coords.length === 2) {
        context.save();
        context.strokeStyle = foreground;
        context.setLineDash([5, 4]);
        context.beginPath();
        context.moveTo(...pixels(coords[0]));
        context.lineTo(...pixels(coords[1]));
        context.stroke();
        context.restore();
      }
      for (const point of coords) {
        context.beginPath();
        context.arc(...pixels(point), 5, 0, 2 * Math.PI);
        context.fill();
      }
      context.restore();
    }
    let visiblePoints = points;
    const redraw = () => {
      if (!canvas.isConnected) return;
      draw(visiblePoints);
    };
    window.addEventListener('studyThemeChanged', () => redraw(), { signal: window.Regents.activitySignal() });
    requestAnimationFrame(redraw);
    return { canvas, update(coords) { visiblePoints = coords; redraw(); } };
  }

  function graphResponse(question, answer, onChange) {
    const count = question.type === 'point' ? 1 : 2;
    const wrapper = node('div', 'regents-graph-input');
    const { canvas, update } = showGraph({ line: count === 2 });
    canvas.classList.add('regents-grid-interactive');
    const fields = node('div', 'regents-coordinates');
    const status = node('p', 'regents-muted');
    status.setAttribute('role', 'status');
    const inputs = Array.from({ length: count }, (_, index) => {
      const row = node('div', 'regents-coordinate-row');
      fields.append(row);
      return ['x', 'y'].map((axis, axisIndex) => {
        const input = node('input');
        input.type = 'number';
        input.min = -10;
        input.max = 10;
        input.step = 'any';
        input.value = answer?.[index]?.[axisIndex] ?? '';
        row.append(field(count === 1 ? axis : 'Point ' + (index + 1) + ' ' + axis, input));
        input.addEventListener('input', refresh);
        return input;
      });
    });
    function refresh() {
      const points = inputs.flatMap((pair) => pair.every((input) => input.value !== '' && input.validity.valid)
        ? [pair.map((input) => input.valueAsNumber)] : []);
      const distinct = count === 1 || points.length !== 2 || points[0].some((n, index) => n !== points[1][index]);
      const hasValue = inputs.flat().some((input) => input.value !== '' || input.validity.badInput);
      update(distinct ? points : points.slice(0, 1));
      status.textContent = !distinct ? 'Use two distinct points.' : points.length
        ? 'Plotted ' + points.map((point) => '(' + point.join(', ') + ')').join(' and ') + '.' : '';
      onChange(points.length === count && distinct ? points : null, hasValue && (points.length !== count || !distinct));
    }
    canvas.addEventListener('click', (event) => {
      const bounds = canvas.getBoundingClientRect();
      const x = Math.round(((event.clientX - bounds.left) * size / bounds.width - size / 2) / scale);
      const y = Math.round((size / 2 - (event.clientY - bounds.top) * size / bounds.height) / scale);
      if (Math.abs(x) > 10 || Math.abs(y) > 10) return;
      const pair = inputs.find((point) => point.some((input) => input.value === '')) || inputs[count - 1];
      pair[0].value = x;
      pair[1].value = y;
      refresh();
    });
    const clear = button('Clear graph', () => {
      for (const input of inputs.flat()) input.value = '';
      refresh();
      inputs[0][0].focus();
    });
    wrapper.append(node('p', 'regents-muted', 'Click the grid to plot whole-number points, or enter coordinates below.'), canvas, fields, clear, status);
    refresh();
    return wrapper;
  }

  if (window.MathfieldElement) {
    MathfieldElement.fontsDirectory = '/vendor/mathlive/fonts';
    MathfieldElement.soundsDirectory = null;
  }

  function mathAnswer(value, onChange, { id = 'regents-answer', title = 'Final answer' } = {}) {
    const wrapper = node('div', 'regents-math-answer');
    if (!customElements.get('math-field')) {
      const input = textField('mathAnswer', value, { maxLength: 180 });
      input.addEventListener('input', () => onChange(input.value));
      wrapper.append(field(title, input));
      return wrapper;
    }
    const label = node('p', 'regents-field', title);
    label.id = id + '-label';
    const input = node('math-field');
    input.setAttribute('aria-labelledby', label.id);
    input.mathVirtualKeyboardPolicy = 'manual';
    input.value = value || '';
    input.addEventListener('input', () => onChange(input.value));
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') event.preventDefault();
    });
    const keyboard = button('Math keyboard', () => {
      if (window.mathVirtualKeyboard.visible) window.mathVirtualKeyboard.hide();
      else {
        input.focus();
        window.mathVirtualKeyboard.show();
      }
    });
    wrapper.append(label, input, keyboard);
    return wrapper;
  }

  function writtenWork(title, value, onChange, { id = 'regents-work-equation' } = {}) {
    const wrapper = node('div', 'regents-form');
    const input = textField('work', value, { multiline: true, maxLength: 2400 });
    input.placeholder = 'Enter one step per line. You can also explain your reasoning in words.';
    const preview = node('div', 'regents-work');
    function refresh() {
      onChange(input.value);
      const hasMath = /\\[([]|\$\$/.test(input.value);
      preview.hidden = !hasMath;
      if (hasMath) preview.innerHTML = StudyMath.format(input.value);
    }
    input.addEventListener('input', refresh);
    const equationPanel = node('details');
    let latex = '';
    const equation = mathAnswer('', (value) => { latex = value; }, { id, title: 'Equation or expression' });
    const add = button('Insert into work', () => {
      const line = '\\(' + latex.trim() + '\\)';
      if (!latex.trim() || input.value.length + line.length + 1 > input.maxLength) return;
      input.value += (input.value ? '\n' : '') + line;
      refresh();
      window.mathVirtualKeyboard?.hide();
      equationPanel.open = false;
      input.focus();
    });
    const fields = node('div', 'regents-form');
    fields.append(equation, add);
    equationPanel.append(node('summary', '', 'Add a formatted equation'), fields);
    wrapper.append(field(title, input), equationPanel, preview);
    refresh();
    return wrapper;
  }

  window.RegentsInput = { node, rich, button, field, textField, select, graphTypes, showGraph, graphResponse, mathAnswer, writtenWork };
})();
