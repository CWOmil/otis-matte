import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const project = new URL('../', import.meta.url);
const { questions } = require('../questions.js');
const local = new URL('index.html', project).href;
const standalone = new URL('otis-matte.html', project).href;
const deployed = new URL('dist/index.html', project).href;
assert.deepEqual(await readFile(new URL(standalone)), await readFile(new URL(deployed)));

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: process.env.BROWSER_SINGLE_PROCESS ? ['--single-process', '--no-zygote'] : [],
});
const errors = [];
const watch = page => {
  page.on('pageerror', error => errors.push(error.message));
  return page;
};
const heading = page => page.locator('#card-title').textContent();
const state = page => page.evaluate(() => JSON.parse(localStorage.getItem('otis-matte-v1')));
const nothingOverflows = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const hold = page => page.locator('#hold');

async function checkPager(page, actionLabel, rowSelector, screenshotName) {
  const previous = page.getByRole('button', { name: 'Föregående', exact: true });
  const next = page.getByRole('button', { name: 'Nästa', exact: true });
  const action = page.getByRole('button', { name: actionLabel, exact: true });
  const actionRow = page.locator(rowSelector);
  assert.equal(await actionRow.getByRole('button', { name: actionLabel, exact: true }).count(), 1);
  assert.equal(await page.locator('.pager button').count(), 2);
  for (const width of [320, 360, 375, 390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    const [left, right, actionBox] = await Promise.all([previous.boundingBox(), next.boundingBox(), action.boundingBox()]);
    assert.ok(await nothingOverflows(page), 'Horisontell överrullning vid ' + width + ' px');
    assert.equal(left.y, right.y, 'Navigationsknapparna ska ligga på samma rad');
    assert.ok(Math.abs(left.width - right.width) < 1, 'Navigationsknapparna ska vara lika breda');
    assert.ok(actionBox.y + actionBox.height <= left.y, actionLabel + ' ska ligga ovanför navigationsknapparna');
    for (const button of [previous, next, action]) {
      const textLines = await button.evaluate(element => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return range.getClientRects().length;
      });
      assert.equal(textLines, 1, (await button.innerText()) + ' ska rymmas på en rad vid ' + width + ' px');
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  if (process.env.OTIS_LAYOUT_SCREENSHOTS) {
    await page.screenshot({ path: process.env.OTIS_LAYOUT_SCREENSHOTS + '/' + screenshotName, fullPage: true });
  }
}

try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = watch(await context.newPage());
  await page.goto(local);
  assert.equal(await heading(page), questions[0].prompt);
  assert.equal(await page.locator('header #mastered-stat').textContent(), '0/50');
  assert.equal(await page.locator('header #level-next').getAttribute('aria-label'), '50 XP till nästa nivå');
  assert.equal(await page.locator('footer').count(), 0);
  assert.equal(await page.locator('.equation').textContent(), questions[0].equation);

  // Ett kort tryck och ett avbrutet långt tryck måste lämna frågan öppen.
  await hold(page).tap();
  const cdp = await context.newCDPSession(page);
  const position = await hold(page).boundingBox();
  const contact = { x: position.x + position.width / 2, y: position.y + position.height / 2 };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [contact] });
  await page.waitForTimeout(700);
  assert.match(await hold(page).innerText(), /Fortsätt hålla/);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  assert.match(await hold(page).innerText(), /Håll i 3 sekunder/);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [contact] });
  await page.waitForTimeout(2600);
  assert.notEqual(await heading(page), 'Facit');
  await page.getByRole('heading', { name: 'Facit' }).waitFor();
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.equal(await page.locator('.answer').textContent(), questions[0].answer);

  await checkPager(page, 'Visa uppgiften', '.card-heading', 'facit.png');

  await page.getByRole('button', { name: 'Öva igen', exact: true }).click();
  assert.equal(await page.locator('#repeat-count').textContent(), '1');
  await page.reload();
  assert.equal(await page.locator('.equation').textContent(), questions[1].equation);
  assert.equal(await page.locator('#streak-stat').textContent(), '1');
  await page.getByRole('button', { name: 'Repetera 1' }).click();
  assert.equal(await page.locator('.equation').textContent(), questions[0].equation);

  // Tangentbordet använder samma väntetid och ett tidigt släpp avbryter.
  await hold(page).focus();
  await page.keyboard.press('Space');
  assert.match(await hold(page).innerText(), /Håll i 3 sekunder/);
  await page.keyboard.down('Enter');
  await page.getByRole('heading', { name: 'Facit' }).waitFor();
  await page.keyboard.up('Enter');
  await page.getByRole('button', { name: 'Jag klarade den' }).click();
  assert.equal(await heading(page), 'Repetitionslistan är tom');
  assert.equal(await page.locator('#xp-stat').textContent(), '15');
  assert.equal(await page.locator('header #mastered-stat').textContent(), '1/50');
  assert.equal(await page.locator('header #level-next').getAttribute('aria-label'), '35 XP till nästa nivå');
  assert.equal(await page.locator('#repeat-count').textContent(), '0');

  await page.getByRole('button', { name: 'Provpass', exact: true }).click();
  await page.getByRole('button', { name: 'Starta provpass' }).click();
  await checkPager(page, 'Lämna in', '.card-progress', 'provpass.png');
  const firstExam = (await state(page)).exam;
  assert.equal(new Set(firstExam.ids).size, 10);
  assert.equal(new Set(firstExam.ids.map(id => questions.find(q => q.id === id).topic)).size, 9);
  assert.equal(await page.locator('#hold, .answer, .steps').count(), 0);
  await page.locator('#exam-note').fill('x = <mitt svar>');
  await page.getByRole('button', { name: 'Nästa', exact: true }).click();
  await page.reload();
  assert.deepEqual((await state(page)).exam.ids, firstExam.ids);
  await page.getByRole('button', { name: 'Föregående', exact: true }).click();
  assert.equal(await page.locator('#exam-note').inputValue(), 'x = <mitt svar>');
  page.once('dialog', dialog => dialog.dismiss());
  await page.getByRole('button', { name: 'Lämna in' }).click();
  assert.equal(await page.locator('.answer').count(), 0);
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Lämna in' }).click();
  await page.locator('.review summary').first().click();
  assert.equal(await page.locator('.review').count(), 10);
  assert.match(await page.locator('.review[open] .my-answer').textContent(), /x = <mitt svar>/);
  await page.locator('.review[open]').getByRole('button', { name: 'Jag klarade den' }).click();
  assert.equal(await page.locator('#exam-score').textContent(), '1 rätt · 1 av 10 självbedömda');
  await page.reload();
  assert.equal(await page.locator('#exam-score').textContent(), '1 rätt · 1 av 10 självbedömda');

  // Granska alla frågesidor vid den smalaste bredden och även längst ner i banken.
  await page.setViewportSize({ width: 320, height: 740 });
  await page.getByRole('button', { name: 'Öva', exact: true }).click();
  const visibleGraphs = [];
  for (let i = 0; i < questions.length; i++) {
    assert.ok(await nothingOverflows(page), 'Horisontell överrullning på kort ' + i);
    if (await page.locator('.plot .parabola').count()) {
      visibleGraphs.push({
        choices: await page.locator('.options li').count(),
        referenceLine: await page.locator('.plot .reference-line').count(),
      });
    }
    await page.getByRole('button', { name: 'Nästa', exact: true }).click();
  }
  assert.equal(visibleGraphs.length, 12);
  assert.equal(visibleGraphs.filter(graph => graph.choices === 5).length, 3);
  assert.equal(visibleGraphs.filter(graph => graph.referenceLine === 1).length, 2);
  await page.evaluate(() => {
    localStorage.setItem('otis-matte-v1', JSON.stringify({
      exam: null, ratings: {}, mode: 'practice', practiceId: 'g01',
      days: [],
    }));
  });
  await page.reload();
  assert.equal(await page.locator('.plot .parabola').count(), 1);
  assert.equal(await page.locator('.plot .plot-dot').count(), 2);
  assert.equal(await page.locator('.options li').count(), 5);
  assert.ok(await nothingOverflows(page));
  if (process.env.OTIS_SCREENSHOT) await page.screenshot({ path: process.env.OTIS_SCREENSHOT, fullPage: true });

  await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('otis-matte-v1'));
    localStorage.setItem('otis-matte-v1', JSON.stringify({ ...saved, practiceId: 'o02' }));
  });
  await page.reload();
  assert.equal(await page.locator('.plot .reference-line').count(), 1);
  assert.equal(await page.locator('.plot figcaption').textContent(), 'Streckad linje · y = 9');
  assert.equal(await page.locator('.options li').count(), 0);
  await hold(page).focus();
  await page.keyboard.down('Space');
  await page.getByRole('heading', { name: 'Facit' }).waitFor();
  await page.keyboard.up('Space');
  assert.equal(await page.locator('.answer').textContent(), '−3 ≤ x ≤ 3');
  assert.equal(await page.locator('.plot .reference-line').count(), 1);

  await page.evaluate(() => {
    const current = new Date();
    const previous = new Date();
    previous.setDate(current.getDate() - 1);
    const day = date => [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-');
    localStorage.setItem('otis-matte-v1', JSON.stringify({
      exam: { ids: null }, ratings: Object.fromEntries(
        ['n01', 'n02', 'n03', 'n04', 'n05'].map(id => [id, { cleared: true, latest: 'known' }]),
      ),
      mode: 'exam', days: [day(current), day(previous)],
    }));
  });
  await page.reload();
  assert.equal(await heading(page), 'Dags för ett provpass?');
  assert.equal(await page.locator('#level-stat').textContent(), '2');
  assert.equal(await page.locator('#streak-stat').textContent(), '2');
  await page.evaluate(() => localStorage.removeItem('otis-matte-v1'));

  const desktop = watch(await context.newPage());
  await desktop.setViewportSize({ width: 1440, height: 900 });
  const requests = [];
  desktop.on('request', request => requests.push(request.url()));
  await desktop.goto(standalone);
  assert.equal(await heading(desktop), questions[0].prompt);
  assert.ok(await nothingOverflows(desktop));
  assert.deepEqual(requests, [standalone]);
  await desktop.goto(deployed);
  assert.equal(await heading(desktop), questions[0].prompt);
  assert.deepEqual(requests, [standalone, deployed]);
  assert.deepEqual(errors, []);
  console.log('Webbläsartester godkända: touch, avbrott, 3 s, tangentbord, lagring, repetition, XP, provpass, 50 kort vid 320 px och fristående bygge vid 1440 px.');
} finally {
  await browser.close();
}
