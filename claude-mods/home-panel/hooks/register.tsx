import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { NewsItem } from '../types'

const PANE = 'home-panel'
const TITLE = 'ホーム'
const NEWS_URL = 'https://trends.google.com/trending/rss?geo=JP'
const NEWS_EVERY_MS = 15 * 60 * 1000

const query = atom({ plugin: 'home-panel', key: 'query' } as const, '')
const news = atom({ plugin: 'home-panel', key: 'news' } as const, [], {
  shape: 'news-1',
})
const newsAt = atom({ plugin: 'home-panel', key: 'newsAt' } as const, 0)
const newsError = atom({ plugin: 'home-panel', key: 'newsError' } as const, '')
const pets = atom({ plugin: 'home-panel', key: 'pets' } as const, 0)

// ---- 検索エンジン ---------------------------------------------------------
type Tile = { name: string; icon: string; color: string; home: string; search?: (q: string) => string }

const ENGINES: Tile[] = [
  { name: 'Google', icon: 'G', color: '#4285F4', home: 'https://www.google.com/', search: q => `https://www.google.com/search?q=${q}` },
  { name: 'Bing', icon: 'b', color: '#008373', home: 'https://www.bing.com/', search: q => `https://www.bing.com/search?q=${q}` },
  { name: 'DuckDuckGo', icon: '🦆', color: '#DE5833', home: 'https://duckduckgo.com/', search: q => `https://duckduckgo.com/?q=${q}` },
  { name: 'Yahoo!', icon: 'Y!', color: '#FF0033', home: 'https://www.yahoo.co.jp/', search: q => `https://search.yahoo.co.jp/search?p=${q}` },
  { name: 'YouTube', icon: '▶', color: '#FF0000', home: 'https://www.youtube.com/', search: q => `https://www.youtube.com/results?search_query=${q}` },
  { name: 'Wikipedia', icon: 'W', color: '#636466', home: 'https://ja.wikipedia.org/', search: q => `https://ja.wikipedia.org/w/index.php?search=${q}` },
  { name: 'X', icon: '𝕏', color: '#000000', home: 'https://x.com/', search: q => `https://x.com/search?q=${q}` },
  { name: 'Amazon', icon: 'a', color: '#FF9900', home: 'https://www.amazon.co.jp/', search: q => `https://www.amazon.co.jp/s?k=${q}` },
]

// ---- アプリ(Web版) ---------------------------------------------------------
const APPS: Tile[] = [
  { name: 'Gmail', icon: '✉', color: '#EA4335', home: 'https://mail.google.com/' },
  { name: 'カレンダー', icon: '📅', color: '#1A73E8', home: 'https://calendar.google.com/' },
  { name: 'ドライブ', icon: '△', color: '#34A853', home: 'https://drive.google.com/' },
  { name: 'マップ', icon: '📍', color: '#0F9D58', home: 'https://maps.google.com/' },
  { name: 'YouTube', icon: '▶', color: '#FF0000', home: 'https://www.youtube.com/' },
  { name: 'Spotify', icon: '♪', color: '#1DB954', home: 'https://open.spotify.com/' },
  { name: 'GitHub', icon: '🐙', color: '#24292F', home: 'https://github.com/' },
  { name: 'Claude', icon: '✳', color: '#D97757', home: 'https://claude.ai/' },
]

// ---- オリジナルキャラ「モチ」 -----------------------------------------------
const CHARA = 'モチ'
const PET_LINES = [
  'えへへ、くすぐったい〜',
  'もっとなでて！',
  'モチはいつでもここにいるよ',
  'ふわぁ…ねむくなってきた',
  'きょうもいっしょにがんばろ！',
  'ぷにぷに〜',
]

function greeting(hour: number): string {
  if (hour < 5) return 'まだ起きてるの？夜ふかしはほどほどにね'
  if (hour < 11) return 'おはよう！きょうは何する？'
  if (hour < 17) return 'こんにちは！おしごと順調？'
  if (hour < 22) return 'こんばんは〜おつかれさま！'
  return 'そろそろ休む時間かも？'
}

function mochiSvg(happy: boolean): string {
  const eyes = happy
    ? '<path d="M44 62 q6 -7 12 0" stroke="#3b2f2f" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M74 62 q6 -7 12 0" stroke="#3b2f2f" stroke-width="3" fill="none" stroke-linecap="round"/>'
    : '<circle cx="50" cy="62" r="5" fill="#3b2f2f"/><circle cx="80" cy="62" r="5" fill="#3b2f2f"/><circle cx="52" cy="60" r="1.6" fill="#fff"/><circle cx="82" cy="60" r="1.6" fill="#fff"/>'
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 130 120" width="130" height="120">
  <ellipse cx="65" cy="112" rx="38" ry="5" fill="#000" opacity="0.12"/>
  <g>
    <animateTransform attributeName="transform" type="translate" values="0 0;0 -4;0 0" dur="2.4s" repeatCount="indefinite"/>
    <path d="M65 26 q-4 -14 -16 -16 q10 10 16 16z" fill="#7cc576"/>
    <path d="M65 26 q6 -12 18 -12 q-8 9 -18 12z" fill="#5fae5a"/>
    <path d="M18 80 q0 -52 47 -52 q47 0 47 52 q0 26 -47 26 q-47 0 -47 -26z" fill="#fffaf3" stroke="#e9dccb" stroke-width="2"/>
    ${eyes}
    <ellipse cx="40" cy="76" rx="8" ry="5" fill="#ffb3c1" opacity="0.8"/>
    <ellipse cx="90" cy="76" rx="8" ry="5" fill="#ffb3c1" opacity="0.8"/>
    <path d="M59 74 q6 6 12 0" stroke="#3b2f2f" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  </g>
</svg>`
}

const MOCHI_ASCII = ['   ,\\/,', '  ( ^ω^ )', '  (  っ  )~', '   `---´']

// ---- ニュース(Google トレンド日本の急上昇 + 関連記事) ------------------------
function decode(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .trim()
}

function tag(block: string, name: string): string {
  const m = block.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`))
  return m?.[1] ? decode(m[1]) : ''
}

function parseNews(xml: string): NewsItem[] {
  const out: NewsItem[] = []
  for (const item of xml.split('<item>').slice(1)) {
    const trend = tag(item, 'title')
    const first = item.split('<ht:news_item>')[1] ?? ''
    const url = tag(first, 'ht:news_item_url')
    out.push({
      trend,
      title: tag(first, 'ht:news_item_title') || trend,
      url: url.startsWith('https://') ? url : `https://www.google.com/search?q=${encodeURIComponent(trend)}&tbm=nws`,
      source: tag(first, 'ht:news_item_source'),
    })
  }
  return out.slice(0, 12)
}

async function refreshNews($: EngineInterface) {
  try {
    const res = await $.http.fetch(NEWS_URL, { timeoutMs: 15000 })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const items = parseNews(res.text)
    await update($, news, () => items)
    const t = await $.clock.now()
    await update($, newsAt, () => t)
    await update($, newsError, () => '')
  } catch (err) {
    await update($, newsError, () => `ニュースを取得できませんでした (${String(err)})`)
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'home',
      description: 'ホームパネル(検索・アプリ・ニュース・モチ)を開く',
    })
    void $.ui.open({ id: PANE, title: TITLE })
    void refreshNews($)
    $.clock.every(NEWS_EVERY_MS, () => refreshNews($))

    return next(e)
  })

  on('command.run', { command: 'home' }, async $ => {
    await $.ui.open({ id: PANE, title: TITLE })
    return { text: 'ホームパネルを開きました。' }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const els = $.ui.resolve(e)
    const { Box, Text, Button, Input, Link } = els
    const q = await read($, query)
    const items = await read($, news)
    const at = await read($, newsAt)
    const err = await read($, newsError)
    const petCount = await read($, pets)
    const now = await $.clock.now()
    const hour = Number(
      new Intl.DateTimeFormat('en-US', { hour: 'numeric', hour12: false, timeZone: 'Asia/Tokyo' }).format(now),
    ) % 24
    const line = petCount > 0 ? PET_LINES[(petCount - 1) % PET_LINES.length] : greeting(hour)
    const enc = encodeURIComponent(q)
    const updated = at
      ? new Intl.DateTimeFormat('ja-JP', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tokyo' }).format(at)
      : ''

    // アプリアイコン風のタイル:色付きの大きなアイコンと名前、どちらを押してもリンク先へ
    const tile = (t: Tile, href: string) => (
      <Box key={`${t.name}-${href}`} flexDirection="column" alignItems="center" width={12} paddingY={1} borderStyle="round" borderColor={t.color}>
        <Link href={href}>
          <Text size="title" bold color="#FFFFFF" backgroundColor={t.color}>
            {` ${t.icon} `}
          </Text>
        </Link>
        <Link href={href}>
          <Text size="caption">{t.name}</Text>
        </Link>
      </Box>
    )

    const chara =
      'Svg' in els ? (
        <els.Svg source={mochiSvg(petCount > 0)} alt={`${CHARA}のイラスト`} width={110} height={100} isInteractive />
      ) : (
        <Box flexDirection="column">
          {MOCHI_ASCII.map(l => (
            <Text>{l}</Text>
          ))}
        </Box>
      )

    return (
      <Box flexDirection="column" gap={1}>
        {/* キャラ */}
        <Box flexDirection="row" gap={2} alignItems="center">
          {chara}
          <Box flexDirection="column">
            <Text bold>{CHARA}</Text>
            <Text>「{line}」</Text>
            <Button key="pet" label="なでる" onPress={() => update($, pets, n => n + 1)} />
          </Box>
        </Box>

        {/* 検索 */}
        <Box flexDirection="column">
          <Text bold>🔍 検索</Text>
          <Input
            key="q"
            placeholder="キーワードを入れて Enter"
            value={q}
            submitLabel="検索"
            onSubmit={v => update($, query, () => v.trim())}
          />
          <Text dimColor>
            {q === '' ? 'アイコンを押すとサイトへ。キーワードを入れてからだと検索結果へ飛びます' : `「${q}」で検索 ↓`}
          </Text>
          <Box flexDirection="row" flexWrap="wrap" gap={1}>
            {ENGINES.map(t => tile(t, q === '' || !t.search ? t.home : t.search(enc)))}
          </Box>
        </Box>

        {/* アプリ */}
        <Box flexDirection="column">
          <Text bold>📱 アプリ</Text>
          <Box flexDirection="row" flexWrap="wrap" gap={1}>
            {APPS.map(t => tile(t, t.home))}
          </Box>
        </Box>

        {/* ニュース */}
        <Box flexDirection="column">
          <Box flexDirection="row" gap={1}>
            <Text bold>📰 いま話題のニュース</Text>
            {updated !== '' && <Text dimColor>{updated} 更新</Text>}
            <Button key="reload" label="更新" onPress={() => refreshNews($)} />
          </Box>
          {err !== '' && <Text dimColor>{err}</Text>}
          {items.length === 0 && err === '' && <Text dimColor>読み込み中…</Text>}
          {items.map((n, i) => (
            <Box flexDirection="column">
              <Text dimColor>
                #{i + 1} {n.trend}
                {n.source ? ` ・ ${n.source}` : ''}
              </Text>
              <Link href={n.url} label={n.title} />
            </Box>
          ))}
        </Box>
      </Box>
    )
  })
}
