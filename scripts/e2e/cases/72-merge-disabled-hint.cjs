'use strict';
/* task-mx29s578（反馈 n-mx25erk29v8y）用例 72：多选「合并」禁用态动态提示 + 可访问性标签——真实 mock app 实证。
 * 链路锁：「选择」chip 进多选态 → 0 篇（禁用 + title/aria-label=至少选择两篇笔记才能合并）→ 勾 1 篇（仍禁用同提示）
 *   → 勾 2 篇（启用 + title/aria-label=将所选 2 篇合并为一篇）→ 点合并打开既有标题弹卡（提示含合并 N 条 + mgCancel 取消）
 *   → 取消不执行真实合并（rpcLog 旁记零 notes-archive 请求 + 两篇笔记仍在）。
 * DOM 纪律：每勾一篇 renderTree 全量重渲染（行重建），行选择器与状态探针逐次重查（不复用已分离 element）。 */
module.exports = {
  name: '72. 多选合并禁用态：0/1/2 篇动态 title+aria-label + 2 篇弹卡可达（取消不执行）',
  async run({ base, browser, H }) {
    const rpc = (method, args) => fetch(base + '/dsh-notes', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ method, args: args || {} }),
    }).then(r => r.json())
    /* fixture（RPC 面，先于页面加载）：两篇普通笔记 */
    const a = await rpc('notes-create', { title: 'e2e 72 合并提示甲', body: '甲正文' })
    const b = await rpc('notes-create', { title: 'e2e 72 合并提示乙', body: '乙正文' })
    if (!a.id || !b.id) throw new Error('fixture 失败：笔记创建返回 ' + JSON.stringify([a, b]))

    /* 手工建页（rpcLog 旁记：断言零 notes-archive——取消路径不执行真实合并） */
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await ctx.newPage()
    const consoleErrors = []
    page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) })
    page.on('pageerror', e => consoleErrors.push('pageerror: ' + (e && e.message || e)))
    page.__consoleErrors = consoleErrors
    const rpcLog = []
    page.on('request', req => {
      try {
        if (req.method() !== 'POST' || req.url().indexOf('/dsh-notes') < 0) return
        rpcLog.push(JSON.parse(req.postData() || '{}').method)
      } catch (e) {}
    })
    try {
      await page.goto(base + '/', { waitUntil: 'load' })
      await page.waitForSelector('#tree', { timeout: 15000 })
      await H.step(page, '72-merge-disabled-hint', async () => {
        /* 探针逐次重查（#selMerge 虽在重渲染区外，行/计数仍随每次勾选重建——一律现查现读） */
        const rowSel = kw => '#tree .note-row:has-text("' + kw + '")'
        const mergeProbe = () => page.evaluate(() => {
          var btn = document.querySelector('#selMerge')
          var cnt = document.querySelector('#selbarN')
          return { disabled: !!(btn && btn.disabled), title: (btn && btn.title) || '', aria: (btn && btn.getAttribute('aria-label')) || '', cnt: (cnt && cnt.textContent) || '' }
        })
        const pickedN = () => page.evaluate(() => document.querySelectorAll('#tree .note-row.pick').length)

        /* ① 0 篇：进多选态即禁用 + 动态提示（title/aria-label 同源） */
        await page.click('#btnSelMode')
        await page.waitForSelector('#selbar', { state: 'visible', timeout: 8000 })
        const p0 = await mergeProbe()
        H.t('0 篇：合并钮禁用', p0.disabled === true)
        H.t('0 篇：title = 至少选择两篇笔记才能合并', p0.title === '至少选择两篇笔记才能合并', () => '实得「' + p0.title + '」')
        H.t('0 篇：aria-label 与 title 同源', p0.aria === '至少选择两篇笔记才能合并', () => '实得「' + p0.aria + '」')
        H.t('0 篇：计数行 = 已选 0 条', p0.cnt === '已选 0 条', () => '实得「' + p0.cnt + '」')

        /* ② 1 篇：仍禁用同提示（启用逻辑 n<2 不变） */
        await page.click(rowSel('e2e 72 合并提示甲'))
        await H.waitFor(page, '1 篇选中态（计数行 1）', async pg => (await mergeProbe()).cnt === '已选 1 条')
        const p1 = await mergeProbe()
        const pick1 = await pickedN()
        H.t('1 篇：合并钮仍禁用（启用逻辑 n<2 不变）', p1.disabled === true)
        H.t('1 篇：title/aria-label 仍为至少两篇提示', p1.title === '至少选择两篇笔记才能合并' && p1.aria === p1.title, () => '实得「' + p1.title + '」/「' + p1.aria + '」')
        H.t('1 篇：行勾选态恰 1 行（pick class）', pick1 === 1, () => '实得 ' + pick1 + ' 行')

        /* ③ 2 篇：启用 + 提示切换为「将所选 2 篇合并为一篇」 */
        await page.click(rowSel('e2e 72 合并提示乙'))
        await H.waitFor(page, '2 篇选中态（计数行 2）', async pg => (await mergeProbe()).cnt === '已选 2 条')
        const p2 = await mergeProbe()
        const pick2 = await pickedN()
        H.t('2 篇：合并钮启用', p2.disabled === false)
        H.t('2 篇：title = 将所选 2 篇合并为一篇', p2.title === '将所选 2 篇合并为一篇', () => '实得「' + p2.title + '」')
        H.t('2 篇：aria-label 与 title 同源', p2.aria === '将所选 2 篇合并为一篇', () => '实得「' + p2.aria + '」')
        H.t('2 篇：行勾选态恰 2 行', pick2 === 2, () => '实得 ' + pick2 + ' 行')

        /* ④ 2 篇点合并 → 既有标题弹卡可达（提示含合并 N 条 + 取消钮在位），取消不执行真实合并 */
        await page.click('#selMerge')
        await page.waitForSelector('#mergeTitle', { timeout: 8000 })
        const hintTxt = await page.evaluate(() => { var el = document.querySelector('.modal-hint'); return el ? el.textContent : '' })
        H.t('2 篇：弹卡提示含「把所选的 2 条笔记合并为一篇」', hintTxt.indexOf('把所选的 2 条笔记合并为一篇') >= 0, () => '实得「' + hintTxt + '」')
        H.t('2 篇：弹卡取消钮在位（mgCancel）', await page.evaluate(() => !!document.querySelector('#mgCancel')))
        await page.click('#mgCancel')
        await H.waitFor(page, '取消后弹卡关闭', async pg => !(await pg.evaluate(() => document.querySelector('#mergeTitle'))))
        H.t('取消路径零 notes-archive 请求（不执行真实合并）', rpcLog.indexOf('notes-archive') < 0, () => '实得 notes-archive × ' + rpcLog.filter(m => m === 'notes-archive').length)
        H.t('两篇笔记仍在（未合并）', (await page.evaluate(kw => {
          var n = 0
          document.querySelectorAll('#tree .note-row .ti').forEach(function (el) { if (el.textContent.indexOf(kw) >= 0) n++ })
          return n
        }, 'e2e 72 合并提示')) === 2)

        H.t('无 console error / pageerror', consoleErrors.length === 0, () => consoleErrors.slice(0, 3).join(' | '))
        await H.screenshot(page, '72-merge-disabled-hint')
      })
    } finally { await page.context().close() }
  },
}
