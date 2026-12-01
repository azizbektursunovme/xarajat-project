async (page) => {
  const P = __P__;
  const log = [];
  const sleep = ms => page.waitForTimeout(ms);
  // close any open editor
  if (await page.getByRole('heading', { name: 'New post' }).count()) { await page.getByRole('button', { name: 'Cancel', exact: true }).click().catch(() => {}); await sleep(1500); }
  // week
  const rangeBtn = page.locator('button:has-text("2026 - ")').first();
  let range = await rangeBtn.innerText().catch(() => '');
  for (let k = 0; k < 5 && P.week && !range.startsWith(P.week + ','); k++) {
    const rb = await rangeBtn.boundingBox();
    const back = /^Dec (13|20|27)/.test(range) && P.week === 'Dec 6';
    await page.mouse.click(back ? rb.x - 20 : rb.x + rb.width + 20, rb.y + rb.height / 2); await sleep(3000);
    range = await rangeBtn.innerText().catch(() => '');
  }
  if (P.week && !range.startsWith(P.week + ',')) return 'STOP: week is ' + range;
  log.push('range ' + range);
  // open the 8 PM cell of the day
  let opened = '';
  await page.getByText('8:00pm', { exact: true }).first().scrollIntoViewIfNeeded(); await sleep(800);
  const lb = await page.getByText('8:00pm', { exact: true }).first().boundingBox();
  if (!lb) return 'STOP: 8:00pm label not visible | ' + log.join(' | ');
  const y0 = lb.y + lb.height / 2;
  for (const y of [y0 - 3, y0 - 8, y0 + 3]) {
    await page.mouse.move(P.x, y); await sleep(300); await page.mouse.click(P.x, y); await sleep(2500);
    const dates = await page.locator('button:has-text("2026")').allInnerTexts();
    opened = dates.find(t => /\d{1,2}:\d\d (AM|PM)/.test(t) && !/ - /.test(t)) || '';
    if (opened === P.label) break;
    if (await page.getByRole('heading', { name: 'New post' }).count()) { await page.getByRole('button', { name: 'Cancel', exact: true }).click().catch(() => {}); await sleep(1500); }
  }
  if (opened !== P.label) return 'STOP: opened "' + opened + '" not ' + P.label + ' | ' + log.join(' | ');
  // type
  const typeBtn = page.getByRole('button', { name: /^(Post|Reel|Story|Trial Reel)$/ }).first();
  if ((await typeBtn.innerText()).trim() !== P.type) { await typeBtn.click(); await sleep(700); await page.locator('.v-overlay--active').last().getByText(P.type, { exact: true }).first().click(); await sleep(1000); }
  if ((await typeBtn.innerText()).trim() !== P.type) return 'STOP: type is ' + (await typeBtn.innerText()) + ' | ' + log.join(' | ');
  // caption
  await page.locator('span.editor-box').click();
  for (let i = 0; i < P.lines.length; i++) { if (P.lines[i]) await page.keyboard.insertText(P.lines[i]); if (i < P.lines.length - 1) await page.keyboard.press('Enter'); await sleep(60); }
  await sleep(400);
  // media: first icon of the toolbar under the caption
  const box = await page.locator('span.editor-box').boundingBox();
  const btns = await page.locator('button').evaluateAll((els, top) => els.map(e => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width }; }).filter(b => b.y > top && b.x < 110 && b.x > 70 && b.w < 40), box.y);
  btns.sort((a, b) => a.y - b.y);
  if (!btns.length) return 'STOP: media button not found | ' + log.join(' | ');
  await page.mouse.click(btns[0].x, btns[0].y); await sleep(800);
  await page.getByText(P.kind === 'video' ? 'Add video' : 'Add image', { exact: true }).click(); await sleep(1500);
  await page.locator('input[type=file]').last().setInputFiles(P.media);
  for (let i = 0; i < 40; i++) { await sleep(1500); if (!(await page.getByText('Add at least 1 image or video').count())) break; if (await page.getByRole('button', { name: 'Accept' }).count()) break; }
  if (await page.getByRole('button', { name: 'Accept' }).count()) { await sleep(2000); await page.getByRole('button', { name: 'Accept' }).last().click().catch(() => {}); await sleep(2500); }
  for (let i = 0; i < 30; i++) { await sleep(1000); if (!(await page.getByText('Add at least 1 image or video').count())) break; }
  log.push('media ok ' + !(await page.getByText('Add at least 1 image or video').count()));
  // alt text for images (one per image, thumbnails 83px apart)
  for (let i = 0; i < P.alts.length && P.kind === 'image'; i++) {
    const item = page.getByText('Add alt text', { exact: true }).filter({ visible: true });
    for (let k = 0; k < 4; k++) { if (await item.count()) break; await page.mouse.click(135 + 83 * i, 579); await sleep(1200); }
    if (!(await item.count())) { log.push('alt ' + (i + 1) + ' menu missing'); continue; }
    await item.first().click(); await sleep(1800);
    const ta = page.locator('textarea').filter({ visible: true });
    if (!(await ta.count())) { log.push('alt ' + (i + 1) + ' no dialog'); continue; }
    await ta.last().fill(P.alts[i]);
    await page.getByRole('button', { name: 'Accept' }).filter({ visible: true }).last().click(); await sleep(1500);
  }
  if (P.kind === 'image') log.push('alt badges ' + await page.getByText('ALT', { exact: true }).count());
  // cover for Reels
  if (P.cover) {
    let clicked = false;
    for (const pt of [[135, 579], [135, 584], [133, 574]]) {
      await page.mouse.click(pt[0], pt[1]); await sleep(800);
      if (await page.getByText('Upload video thumbnail', { exact: true }).count()) { clicked = true; break; }
    }
    if (!clicked) return 'STOP: cover menu not found | ' + log.join(' | ');
    await page.getByText('Upload video thumbnail', { exact: true }).click(); await sleep(1500);
    await page.locator('input[type=file]').last().setInputFiles(P.cover); await sleep(3000);
    await page.getByRole('button', { name: 'Accept' }).last().click(); await sleep(2500);
    log.push('cover set');
  }
  const errs = await page.getByText(/^\d+ errors?$/).allInnerTexts();
  if (errs.length) { const t = await page.locator('body').innerText(); return 'STOP: ' + errs.join(',') + ' | ' + (t.match(/\d+ errors?[\s\S]{0,200}/) || [''])[0] + ' | ' + log.join(' | '); }
  const cap = await page.locator('span.editor-box').innerText();
  const thumbs = await page.locator('img').evaluateAll(els => els.filter(e => { const r = e.getBoundingClientRect(); return r.x < 740 && r.y > 150 && r.width > 40 && r.width < 120; }).length);
  await page.getByRole('button', { name: 'Schedule', exact: true }).click();
  let msg = '';
  for (let i = 0; i < 40; i++) { await sleep(1500); const t = await page.locator('body').innerText(); const m = t.match(/Post successfully created|error[^\n]*/i); if (m) { msg = m[0]; break; } }
  return JSON.stringify({ date: P.label, type: P.type, msg, thumbs, capStart: cap.slice(0, 50), capLen: cap.length, log });
}
