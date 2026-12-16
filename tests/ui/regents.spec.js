const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const { contrast } = require('./contrast');
const diagnostic = require('../../backend/models/regentsDiagnostic');

function bookletFixture() {
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', '', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  const kids = [];
  for (let page = 1; page <= 24; page++) {
    kids.push(objects.length + 1 + ' 0 R');
    const content = [
      '0 g BT /F1 21 Tf 56 710 Td (Algebra I practice booklet) Tj ET',
      'BT /F1 14 Tf 56 677 Td (Sample booklet page ' + page + ') Tj ET',
      'BT /F1 14 Tf 56 615 Td (Solve for x and show your work.) Tj ET',
      'BT /F1 17 Tf 78 575 Td (3x + ' + page + ' = 24) Tj ET',
      '0.5 G 56 528 m 546 528 l S 56 469 m 546 469 l S',
      (page % 2 ? '0 0 .7' : '.7 0 0') + ' rg 30 740 18 18 re f',
    ].join('\n');
    objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ' + (objects.length + 2) + ' 0 R >>',
      '<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream');
  }
  objects[1] = '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + kids.length + ' >>';
  let pdf = '%PDF-1.4\n';
  const offsets = ['0000000000 65535 f '];
  for (const [index, object] of objects.entries()) {
    offsets.push(String(pdf.length).padStart(10, '0') + ' 00000 n ');
    pdf += (index + 1) + ' 0 obj\n' + object + '\nendobj\n';
  }
  const xref = pdf.length;
  pdf += 'xref\n0 ' + offsets.length + '\n' + offsets.join('\n') + '\ntrailer\n<< /Size ' +
    offsets.length + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF';
  return Buffer.from(pdf);
}

for (const [theme, width] of [['light', 1440], ['dark', 1440], ['light', 390], ['dark', 390]]) {
  test('Released Regents booklet and saved answer sheet in ' + theme + ' at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 920 });
    await page.addInitScript((value) => localStorage.setItem('ss-theme', value), theme);
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.hostname !== '127.0.0.1') return route.abort();
      if (url.pathname === '/api/regents/exams/august-2026/booklet') {
        return route.fulfill({ contentType: 'application/pdf', body: bookletFixture() });
      }
      return route.continue();
    });
    await page.goto('/regents');
    await page.getByRole('button', { name: 'Released exams' }).click();
    await expect(page.locator('#regentsPublic article')).toHaveCount(3);
    await page.getByRole('link', { name: 'Open August 2026' }).click();
    const canvas = page.locator('.regents-booklet-paper canvas');
    await expect(canvas).toHaveAttribute('data-page', '1');
    const samplePixel = () => canvas.evaluate((rendered) => Array.from(rendered.getContext('2d').getImageData(
      Math.round(rendered.width * 39 / 612), Math.round(rendered.height * 43 / 792), 1, 1,
    ).data).slice(0, 3));
    const [initialRed, , initialBlue] = await samplePixel();
    expect(initialBlue - initialRed).toBeGreaterThan(150);
    await expect(page.getByRole('link', { name: 'Written rating guide' })).toHaveCount(0);
    const phone = width === 390;
    const tabs = page.getByRole('group', { name: 'Exam workspace' });
    if (phone) await tabs.getByRole('button', { name: 'Answer sheet' }).click();
    const submit = page.getByRole('button', { name: 'Submit for review' });
    await expect(submit).toBeInViewport();
    await page.getByLabel('Answer for question 24', { exact: true }).scrollIntoViewIfNeeded();
    await expect(submit).toBeInViewport();
    const firstJump = page.getByRole('button', { name: /View question 1 on/ });
    await firstJump.click();
    await expect(canvas).toHaveAttribute('data-page', '2');
    const [jumpedRed, , jumpedBlue] = await samplePixel();
    expect(jumpedRed - jumpedBlue).toBeGreaterThan(150);
    await expect(page.getByRole('link', { name: /Open NYSED PDF/ })).toHaveAttribute('href', /#page=2$/);
    if (phone) {
      await expect(page.getByRole('region', { name: 'Exam booklet page' })).toBeFocused();
    } else {
      await expect(firstJump).toHaveAttribute('aria-current', 'page');
      expect((await page.locator('.regents-exam-booklet').boundingBox()).width).toBeGreaterThan(
        (await page.getByRole('region', { name: 'Answer sheet' }).boundingBox()).width * 2);
    }
    const fittedWidth = (await canvas.boundingBox()).width;
    await page.getByLabel('Booklet zoom').selectOption('1.5');
    await expect.poll(async () => (await canvas.boundingBox())?.width ?? 0).toBeGreaterThan(fittedWidth * 1.4);
    await page.getByLabel('Booklet zoom').selectOption('1');
    await expect.poll(async () => (await canvas.boundingBox())?.width).toBe(fittedWidth);
    await page.screenshot({ path: '.local/artifacts/regents-booklet-' + theme + '-' + width + '.png', animations: 'disabled' });
    if (phone) await tabs.getByRole('button', { name: 'Answer sheet' }).click();
    await page.getByLabel('Answer for question 1', { exact: true }).selectOption('3');
    await page.getByRole('button', { name: 'Part II', exact: true }).click();
    await page.getByLabel('Work for question 25', { exact: true }).fill('My first calculation');
    await page.getByRole('button', { name: /View question 25/ }).click();
    await expect(canvas).toHaveAttribute('data-page', '9');
    await page.getByRole('button', { name: 'Next page' }).click();
    await expect(canvas).toHaveAttribute('data-page', '10');
    await page.getByRole('button', { name: 'Previous page' }).click();
    await page.reload();
    await expect(canvas).toHaveAttribute('data-page', '9');
    if (phone) await tabs.getByRole('button', { name: 'Answer sheet' }).click();
    await expect(page.getByLabel('Work for question 25', { exact: true })).toHaveValue('My first calculation');
    await page.getByRole('button', { name: 'Part I', exact: true }).click();
    await expect(page.getByLabel('Answer for question 1', { exact: true })).toHaveValue('3');
    fs.mkdirSync('.local/artifacts', { recursive: true });
    await page.screenshot({ path: '.local/artifacts/regents-released-' + theme + '-' + width + '.png', animations: 'disabled' });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    page.once('dialog', (dialog) => dialog.accept());
    await submit.click();
    await expect(page.getByText('2 / 48 Part I credits')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Written rating guide' })).toHaveAttribute('href', /algone-82026-rg\.pdf$/);
    await expect(page.getByRole('link', { name: 'Review Linear and exponential models' }).first()).toBeVisible();
    const written = page.getByLabel('Written credits for question 25', { exact: true });
    await written.selectOption('2');
    await expect(page.getByText('1 of 11 written questions scored')).toBeVisible();
    if (!phone) {
      const credits = page.getByLabel(/Written credits for question/);
      for (let index = 1; index < 11; index++) await credits.nth(index).selectOption('0');
      await expect(page.getByText('Raw practice total 4 / 82')).toBeVisible();
    }
  });
}

for (const [theme, width] of [['light', 1440], ['dark', 390]]) {
  test('Algebra I teaches equivalent fractions and links to the topic quiz in ' + theme, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
    await page.addInitScript((value) => localStorage.setItem('ss-theme', value), theme);
    await page.route('**/*', (route) => {
      if (new URL(route.request().url()).hostname !== '127.0.0.1') return route.abort();
      return route.continue();
    });
    await page.goto('/regents');
    await expect(page.getByRole('button', { name: 'Algebra I', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('link', { name: 'Open Fractions and common denominators' }).click();
    const nav = page.getByRole('navigation', { name: 'Worked examples' });
    await expect(nav.getByRole('button')).toHaveCount(5);
    await nav.getByRole('button', { name: 'Check the larger denominator first' }).click();
    const diagram = page.locator('.regents-fraction-bars');
    await expect(diagram.locator('.regents-fraction-bar').first().locator('span')).toHaveCount(4);
    await expect(diagram.locator('.regents-fraction-bar').last().locator('span')).toHaveCount(8);
    await expect(diagram.locator('.regents-fraction-bar').last().locator('.regents-fraction-filled')).toHaveCount(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    fs.mkdirSync('.local/artifacts', { recursive: true });
    await page.screenshot({ path: '.local/artifacts/regents-fractions-' + theme + '.png', animations: 'disabled' });
    await nav.getByRole('button', { name: /List multiples/ }).click();
    await expect(page.getByRole('row', { name: '12 Yes Yes' })).toBeVisible();
    await page.getByRole('button', { name: 'Try the matching quiz' }).click();
    await expect(page.getByText('Question 1 of 4')).toBeVisible();
    await page.getByRole('button', { name: 'Back to practice' }).click();
    await page.getByRole('button', { name: 'Mixed diagnostic', exact: true }).click();
    await expect(page.getByRole('link', { name: 'Open Algebra I Regents mixed review' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Open Algebra I Regents diagnostic' })).toBeVisible();
  });
}

for (const theme of ['light', 'dark']) {
  for (const width of [1440, 390]) {
    test('Average rate shows every substitution in ' + theme + ' at ' + width, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      await page.addInitScript((value) => localStorage.setItem('ss-theme', value), theme);
      await page.route('**/*', (route) => {
        if (new URL(route.request().url()).hostname !== '127.0.0.1') return route.abort();
        return route.continue();
      });
      await page.goto('/regents?course=algebra-ii&lesson=algebra-ii-functions');
      const nav = page.getByRole('navigation', { name: 'Worked examples' });
      await nav.getByRole('button', { name: 'Average rate of change for a square-root function' }).click();
      const example = page.locator('[data-lesson-block="example"]');
      await expect(example.getByRole('heading', { level: 3 })).toBeFocused();
      await expect(example.getByRole('listitem')).toHaveCount(4);
      await expect(example.locator('.regents-example-equation annotation')).toHaveText([
        'f(0)=\\sqrt{0+9}', 'f(0)=\\sqrt{9}=3', 'f(7)=\\sqrt{7+9}', 'f(7)=\\sqrt{16}=4',
        '\\Delta y=f(7)-f(0)=4-3=1', '\\Delta x=7-0=7', '\\frac{\\Delta y}{\\Delta x}=\\frac{4-3}{7-0}', '=\\frac{1}{7}',
      ]);
      await expect(example.getByRole('row', { name: 'Start 0 3' })).toBeVisible();
      await expect(example.getByRole('row', { name: 'End 7 4' })).toBeVisible();
      await expect(example.getByRole('img', { name: /dashed line connects/ })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      const ratio = await contrast(page, '.regents-example-step p.regents-muted');
      expect(ratio.ratio).toBeGreaterThanOrEqual(ratio.minimum);
      fs.mkdirSync('.local/artifacts', { recursive: true });
      await page.screenshot({ path: '.local/artifacts/regents-average-rate-' + theme + '-' + width + '.png', animations: 'disabled' });
      await nav.getByRole('button', { name: 'Self-checks', exact: true }).click();
      await expect(page.getByRole('heading', { name: 'Self-checks' })).toBeFocused();
    });
  }
}

for (const [theme, width, height] of [['light', 1440, 1000], ['dark', 390, 844]]) {
  test('Lesson AI keeps the lesson and unsent work in place in ' + theme, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript((value) => localStorage.setItem('ss-theme', value), theme);
    let sent = 0;
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.hostname !== '127.0.0.1') return route.abort();
      if (url.pathname === '/api/auth/me') return route.fulfill({ json: { user: { email: 'learner@example.test' } } });
      if (['/api/regents/assigned', '/api/regents/progress'].includes(url.pathname)) return route.fulfill({ json: [] });
      if (url.pathname.endsWith('/chat')) {
        sent++;
        const data = route.request().postDataJSON();
        expect(data.blockId).toBe('example');
        if (width > 980) expect(data.excerpt).toMatch(/fourth|frac|sqrt|16/);
        return route.fulfill({ json: { reply: 'Try evaluating \\(a^{1/2}\\) first.' } });
      }
      return route.continue();
    });
    await page.goto('/regents?course=algebra-ii');
    await expect(page.getByRole('button', { name: 'Lessons', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#regentsPublic a').first().click();
    await expect(page.getByRole('heading', { name: 'Self-checks' })).toBeVisible();
    await expect(page.locator('.regents-lesson-block .katex').first()).toBeVisible();
    const math = page.locator('math-field[aria-labelledby="lesson-check-0-label"]');
    await math.evaluate((element) => {
      element.value = '\\frac{1}{27}';
      element.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const exampleTitle = 'Read all three parts of a rational exponent';
    let ask = page.getByRole('button', { name: 'Ask about this: ' + exampleTitle });
    if (width > 980) {
      await page.locator('[data-lesson-block="example"] .regents-example-prompt').evaluate((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        getSelection().removeAllRanges();
        getSelection().addRange(range);
      });
      ask = page.getByRole('button', { name: 'Ask about selection' });
    }
    await ask.scrollIntoViewIfNeeded();
    const scroll = await page.evaluate(() => window.scrollY);
    await ask.click();
    const chat = page.getByRole('dialog', { name: 'AI study help' });
    await expect(chat).toBeVisible();
    expect(await chat.evaluate((dialog) => dialog.matches(':modal'))).toBe(width === 390);
    if (width > 980) await expect(chat.locator('.regents-chat-context .katex').first()).toBeVisible();
    else await expect(chat.getByText(exampleTitle, { exact: true })).toBeVisible();
    expect(sent).toBe(0);
    await chat.getByRole('textbox', { name: 'Your message' }).fill('How does the root work?');
    await chat.getByRole('button', { name: 'Send', exact: true }).click();
    await expect(chat.locator('[data-role="tutor"] .katex')).toBeVisible();
    expect(sent).toBe(1);
    const messageContrast = await contrast(page, '.regents-chat-message[data-role="tutor"]');
    expect(messageContrast.ratio).toBeGreaterThanOrEqual(messageContrast.minimum);
    fs.mkdirSync('.local/artifacts', { recursive: true });
    await page.screenshot({ path: '.local/artifacts/regents-lesson-chat-' + theme + '.png', animations: 'disabled' });
    await chat.getByRole('button', { name: 'Return to study' }).click();
    await expect(chat).toHaveCount(0);
    await expect(ask).toBeFocused();
    if (width === 390) expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
    expect(await math.evaluate((element) => element.value)).toContain('27');
    await page.getByRole('button', { name: 'Check answer' }).first().click();
    await expect(page.getByText('1 of 2 checks complete')).toBeVisible();
    await page.getByRole('button', { name: 'Try the matching quiz' }).click();
    await expect(page.getByText('Question 1 of 6')).toBeVisible();
  });
}

for (const [theme, width] of [['light', 1440], ['dark', 390]]) {
  test('Algebra II course and trig graph at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
    await page.addInitScript((value) => localStorage.setItem('ss-theme', value), theme);
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.hostname !== '127.0.0.1') return route.abort();
      if (url.pathname === '/api/auth/me') return route.fulfill({ json: { user: null } });
      return route.continue();
    });
    await page.goto('/regents?course=algebra-ii');
    await expect(page.getByRole('button', { name: 'Algebra II', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#regentsPublic article')).toHaveCount(3);
    await expect(page.locator('.regents-lesson-number')).toHaveText(['1', '2', '3']);
    await expect(page.getByRole('link', { name: 'Released Algebra II exams' })).toBeVisible();
    await page.getByRole('button', { name: 'Algebra I', exact: true }).click();
    await expect(page.getByRole('link', { name: 'Open Equations and inequalities' })).toBeVisible();
    await page.getByRole('button', { name: 'Algebra II', exact: true }).click();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
    fs.mkdirSync('.local/artifacts', { recursive: true });
    await page.screenshot({ path: '.local/artifacts/algebra-ii-library-' + theme + '.png', animations: 'disabled' });
    await page.getByRole('button', { name: 'Quizzes', exact: true }).click();
    await page.getByRole('button', { name: 'Next: Expressions and models' }).click();
    await expect(page.locator('.regents-lesson-number')).toHaveText(['4', '5', '6', '7']);
    await page.getByRole('button', { name: 'Trigonometry', exact: true }).click();
    await expect(page.locator('.regents-lesson-number')).toHaveText(['8', '9']);
    await page.getByRole('link', { name: 'Open Trigonometric graphs and periodic models' }).click();
    const graph = page.locator('.regents-grid');
    await expect(graph).toBeVisible();
    await expect(page.locator('.regents-prompt .katex')).toBeVisible();
    await expect.poll(() => graph.evaluate((canvas) => {
      // y=1 at x=0, near the middle of the 2x canvas.
      const [r, g, b] = canvas.getContext('2d').getImageData(400, 365, 1, 1).data;
      return b > r && b > g + 20;
    })).toBe(true);
    await page.screenshot({ path: '.local/artifacts/algebra-ii-trig-' + theme + '.png', animations: 'disabled' });
    await page.getByRole('button', { name: 'Back to practice' }).click();
    await expect(page.getByRole('button', { name: 'Algebra II', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: 'Trigonometry', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'Mixed diagnostic', exact: true }).click();
    await expect(page.locator('#regentsPublic article')).toHaveCount(1);
    await expect(page.getByRole('link', { name: 'Open Algebra II Regents diagnostic' })).toBeVisible();
  });
}

for (const theme of ['light', 'dark']) {
  for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
    test('Regents diagnostic supports equation entry and graph plotting in ' + theme + ' at ' + viewport.width, async ({ page }) => {
      const failed = [];
      page.on('pageerror', (error) => failed.push(error.message));
      await page.setViewportSize(viewport);
      await page.addInitScript((value) => localStorage.setItem('ss-theme', value), theme);
      await page.route('**/*', (route) => {
        const url = new URL(route.request().url());
        if (url.hostname !== '127.0.0.1') return route.abort();
        if (url.pathname.startsWith('/api/') && !url.pathname.startsWith('/api/regents/')) {
          return route.fulfill({ json: { user: null } });
        }
        return route.continue();
      });
      await page.goto('/regents?course=algebra-i&view=quizzes&stage=diagnostic');
      await page.getByRole('link', { name: 'Open Algebra I Regents diagnostic' }).click();
      await expect(page.locator('.regents-prompt .katex')).toBeVisible();
      await page.getByRole('radio', { name: /D/ }).check();
      await page.getByRole('button', { name: 'Next question' }).click();
      const math = page.locator('math-field[aria-labelledby="regents-answer-label"]');
      await expect(math).toBeVisible();
      await page.getByRole('button', { name: 'Math keyboard' }).click();
      await expect.poll(() => page.evaluate(() => window.mathVirtualKeyboard.visible)).toBe(true);
      await page.getByRole('button', { name: 'Math keyboard' }).click();
      await math.evaluate((element) => {
        element.value = 'x\\le -4';
        element.dispatchEvent(new Event('input', { bubbles: true }));
      });
      await page.getByLabel('Show your work').fill('Subtract 7 and divide by -2.');
      await page.getByText('Add a formatted equation').click();
      await page.locator('math-field[aria-labelledby="regents-work-equation-label"]').evaluate((element) => {
        element.value = '-2x\\ge 8';
        element.dispatchEvent(new Event('input', { bubbles: true }));
      });
      await page.getByRole('button', { name: 'Insert into work' }).click();
      await expect(page.locator('.regents-work .katex')).toBeVisible();
      const promptContrast = await contrast(page, '.regents-prompt');
      expect(promptContrast.ratio).toBeGreaterThanOrEqual(promptContrast.minimum);
      fs.mkdirSync('.local/artifacts', { recursive: true });
      await page.screenshot({ path: '.local/artifacts/regents-equation-' + theme + '-' + viewport.width + '.png', animations: 'disabled' });
      await page.getByRole('button', { name: 'Next question' }).click();
      await page.getByLabel('x', { exact: true }).fill('2');
      await page.getByLabel('y', { exact: true }).fill('3');
      await page.getByLabel('Show your work').fill('Set x + 1 equal to -2x + 7.');
      await expect(page.getByText('Plotted (2, 3).')).toBeVisible();
      await page.getByRole('button', { name: 'Next question' }).click();
      const canvas = page.locator('.regents-grid');
      const bounds = await canvas.boundingBox();
      await canvas.click({ position: { x: bounds.width / 2, y: bounds.height * (200 - 3 * 17.5) / 400 } });
      await canvas.click({ position: { x: bounds.width * (200 + 2 * 17.5) / 400, y: bounds.height * (200 - 2 * 17.5) / 400 } });
      await expect(page.getByText('Plotted (0, 3) and (2, 2).')).toBeVisible();
      await page.screenshot({ path: '.local/artifacts/regents-graph-' + theme + '-' + viewport.width + '.png', animations: 'disabled' });
      const horizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      expect(horizontalOverflow).toBe(false);
      await page.getByRole('button', { name: 'Next question' }).click();
      await expect(page.getByText('Factoring quadratics')).toBeVisible();
      for (let index = 4; index < diagnostic.questions.length - 1; index++) {
        await page.getByRole('button', { name: 'Next question' }).click();
      }
      page.once('dialog', (dialog) => dialog.accept());
      await page.getByRole('button', { name: 'Submit quiz' }).click();
      await expect(page.getByRole('heading', { name: /diagnostic results/ })).toBeVisible();
      await expect(page.locator('.regents-score')).toHaveText('4 / 10 scored points');
      if (theme === 'light' && viewport.width === 1440) {
        await page.getByRole('button', { name: 'Try another version' }).click();
        const alternate = page.locator('.regents-prompt');
        await expect(alternate).toContainText('Solve');
        const versionText = await alternate.textContent();
        expect(versionText).toContain('4(x');
        await page.reload();
        await expect(alternate).toHaveText(versionText);
      }
      expect(failed).toEqual([]);
    });
  }
}

test('Tutor edits, previews, generates a draft and assigns it using fixture responses', async ({ page }) => {
  const drafts = [];
  const assignments = [];
  let unlocked = false;
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.hostname !== '127.0.0.1') return route.abort();
    if (!url.pathname.startsWith('/api/')) return route.continue();
    const method = route.request().method();
    const path = url.pathname;
    let body;
    if (path === '/api/auth/me') body = { user: { email: 'tutor@local.test', isAdmin: true } };
    else if (path === '/api/admin/status') body = { unlocked, twoFactor: { channel: 'dev' } };
    else if (path === '/api/admin/unlock/start') body = { channel: 'dev' };
    else if (path === '/api/admin/unlock/confirm') {
      expect(route.request().postDataJSON()).toEqual({ code: '123456' });
      unlocked = true;
      body = { unlocked };
    }
    else if (['/api/regents/public', '/api/regents/assigned', '/api/regents/lessons', '/api/regents/progress'].includes(path)) body = [];
    else if (path === '/api/regents/tutor/generate') body = { question: diagnostic.questions[1] };
    else if (path === '/api/regents/tutor/quizzes') {
      if (method === 'POST') {
        const data = route.request().postDataJSON();
        expect(data.questions).toHaveLength(1);
        expect(data.questions[0].answer).toBe('x\\le -4');
        body = { ...data, id: 'draft', questionCount: data.questions.length };
        drafts.push(body);
      } else body = { quizzes: drafts, presets: [{ id: diagnostic.id, title: diagnostic.title }] };
    } else if (path === '/api/regents/tutor/assignments') {
      if (method === 'POST') {
        expect(route.request().postDataJSON()).toEqual({ quizId: 'draft', email: 'student@local.test' });
        body = { id: 'assigned', title: drafts[0].title, studentEmail: 'student@local.test' };
        assignments.push(body);
      } else body = assignments;
    } else return route.fulfill({ status: 404, json: { message: 'Unknown fixture request.' } });
    return route.fulfill({ json: body });
  });
  await page.goto('/regents?course=algebra-i');
  await page.getByRole('button', { name: 'Open tutor tools', exact: true }).click();
  await page.getByRole('button', { name: 'Send verification code' }).click();
  await page.getByLabel('Verification code').fill('123456');
  await page.getByRole('button', { name: 'Unlock tutor tools' }).click();
  await page.getByRole('button', { name: 'New quiz' }).click();
  await page.getByLabel('Quiz title').fill('Linear inequalities');
  await page.getByRole('button', { name: 'Remove question' }).click();
  await page.getByText('Draft a question with AI').click();
  await page.getByLabel('Skill or topic').fill('Reverse inequalities');
  await page.getByRole('button', { name: 'Generate question draft' }).click();
  await expect(page.getByLabel('Skill', { exact: true })).toHaveValue('Linear inequalities');
  await page.getByRole('button', { name: 'Preview question' }).click();
  await expect(page.locator('.regents-editor-question .katex').first()).toBeVisible();
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByText('Draft saved.')).toBeVisible();
  await page.getByRole('combobox', { name: 'Quiz', exact: true }).selectOption('draft');
  await page.getByLabel('Student email').fill('student@local.test');
  await page.getByRole('button', { name: 'Assign', exact: true }).click();
  await expect(page.getByText(/student@local.test · Awaiting submission/)).toBeVisible();
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.screenshot({ path: '.local/artifacts/regents-tutor-assignment.png', animations: 'disabled', fullPage: true });
  unlocked = false;
  await page.route('**/api/regents/tutor/quizzes/draft', (route) => route.fulfill({
    status: 401, json: { code: 'ADMIN_STEP_UP_REQUIRED', message: 'Admin verification expired.' },
  }));
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Send verification code' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'New quiz' })).toBeHidden();
  await page.getByRole('button', { name: 'Back to practice' }).click();
  await expect(page.getByRole('button', { name: 'Open tutor tools' })).toBeFocused();
});
