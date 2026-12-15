import { expect, test } from 'claude-code/testing'

const PANE = {
  plugin: 'home-panel',
  component: 'Pane',
  requestId: 'home-panel',
  props: { title: 'ホーム', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
} as const

const RSS = `<rss><channel><item><title>天気予報 雪</title><ht:news_item><ht:news_item_title>大雪のおそれ &amp; 寒波</ht:news_item_title><ht:news_item_url>https://example.com/a</ht:news_item_url><ht:news_item_source>TBS</ht:news_item_source></ht:news_item></item></channel></rss>`

test('pane shows mochi, apps and news on every surface', async ($, on) => {
  on('command.register', () => ({ value: { command: 'home' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('http.fetch', () => ({ value: { status: 200, ok: true, headers: {}, text: RSS } }))
  on('clock.every', () => ({ value: undefined }))
  on('clock.now', () => ({ value: Date.UTC(2026, 11, 15, 0, 0) }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect((await ui.find({ type: 'Text', text: /モチ/ }))?.text).toBe('モチ')
    expect(await ui.find({ type: 'Link', href: 'https://mail.google.com/' })).toBeTruthy()
    expect(await ui.find({ type: 'Link', label: '大雪のおそれ & 寒波' })).toBeTruthy()
    await ui.unmount()
  }
})
