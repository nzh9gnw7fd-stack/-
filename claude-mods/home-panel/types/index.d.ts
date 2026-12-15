export type NewsItem = { trend: string; title: string; url: string; source: string }

declare module 'claude-code' {
  interface PluginState {
    'home-panel': {
      query: string
      news: Shaped<NewsItem[]>
      newsAt: number
      newsError: string
      pets: number
    }
  }
}
