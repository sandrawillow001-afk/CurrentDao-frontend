export interface EnergyPrice {
  symbol: string
  name: string
  price: number
  change24h: number
  changePercent24h: number
  lastUpdated: Date
}

export interface WidgetConfig {
  asset: string
  theme: 'light' | 'dark' | 'auto'
  size: 'small' | 'medium' | 'large'
  showChart: boolean
  showVolume: boolean
  refreshInterval: number // seconds
}

export interface WidgetEmbedCode {
  html: string
  iframe: string
  script: string
}

export interface WidgetAnalytics {
  widgetId: string
  domain: string
  impressions: number
  clicks: number
  loadTime: number
  errorRate: number
  lastAccessed: Date
}

class EnergyTickerService {
  private prices: Map<string, EnergyPrice> = new Map()
  private webSocketConnections: Map<string, WebSocket> = new Map()
  private analytics: Map<string, WidgetAnalytics> = new Map()
  private rateLimitMap: Map<string, { count: number; resetTime: number }> = new Map()

  constructor() {
    this.initializePrices()
    this.startPriceUpdates()
  }

  private initializePrices() {
    const initialPrices: EnergyPrice[] = [
      {
        symbol: 'BTC',
        name: 'Bitcoin',
        price: 45234.56,
        change24h: 1234.56,
        changePercent24h: 2.81,
        lastUpdated: new Date()
      },
      {
        symbol: 'ETH',
        name: 'Ethereum',
        price: 2845.32,
        change24h: -45.67,
        changePercent24h: -1.58,
        lastUpdated: new Date()
      },
      {
        symbol: 'SOL',
        name: 'Solana',
        price: 98.45,
        change24h: 5.23,
        changePercent24h: 5.61,
        lastUpdated: new Date()
      },
      {
        symbol: 'USDC',
        name: 'USD Coin',
        price: 0.9998,
        change24h: 0.0001,
        changePercent24h: 0.01,
        lastUpdated: new Date()
      }
    ]

    initialPrices.forEach(price => {
      this.prices.set(price.symbol, price)
    })
  }

  private startPriceUpdates() {
    setInterval(() => {
      this.updatePrices()
    }, 5000) // Update every 5 seconds
  }

  private updatePrices() {
    this.prices.forEach((price, symbol) => {
      // Simulate price changes
      const changeAmount = (Math.random() - 0.5) * price.price * 0.002
      const newPrice = Math.max(0.0001, price.price + changeAmount)
      const change24h = newPrice - price.price + changeAmount
      const changePercent24h = (change24h / price.price) * 100

      this.prices.set(symbol, {
        ...price,
        price: newPrice,
        change24h,
        changePercent24h,
        lastUpdated: new Date()
      })
    })
  }

  async getCurrentPrices(symbols?: string[]): Promise<EnergyPrice[]> {
    if (symbols) {
      return symbols.map(symbol => this.prices.get(symbol)).filter(Boolean) as EnergyPrice[]
    }
    return Array.from(this.prices.values())
  }

  async getPrice(symbol: string): Promise<EnergyPrice | null> {
    return this.prices.get(symbol) || null
  }

  generateEmbedCode(config: WidgetConfig): WidgetEmbedCode {
    const widgetId = `widget_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    const baseUrl = window.location.origin
    
    const widgetUrl = `${baseUrl}/widget/${widgetId}?${new URLSearchParams({
      asset: config.asset,
      theme: config.theme,
      size: config.size,
      showChart: config.showChart.toString(),
      showVolume: config.showVolume.toString(),
      refreshInterval: config.refreshInterval.toString()
    }).toString()}`

    const iframeCode = `<iframe 
  src="${widgetUrl}" 
  width="${this.getWidthForSize(config.size)}" 
  height="${this.getHeightForSize(config.size)}" 
  frameborder="0" 
  scrolling="no"
  style="border: none; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
</iframe>`

    const scriptCode = `<script 
  src="${baseUrl}/widget-script.js" 
  data-widget-id="${widgetId}"
  data-asset="${config.asset}"
  data-theme="${config.theme}"
  data-size="${config.size}"
  data-show-chart="${config.showChart}"
  data-show-volume="${config.showVolume}"
  data-refresh-interval="${config.refreshInterval}">
</script>`

    return {
      html: iframeCode,
      iframe: iframeCode,
      script: scriptCode
    }
  }

  private getWidthForSize(size: WidgetConfig['size']): string {
    switch (size) {
      case 'small': return '300'
      case 'medium': return '400'
      case 'large': return '600'
      default: return '400'
    }
  }

  private getHeightForSize(size: WidgetConfig['size']): string {
    switch (size) {
      case 'small': return '200'
      case 'medium': return '300'
      case 'large': return '400'
      default: return '300'
    }
  }

  createWebSocketConnection(widgetId: string, symbols: string[]): WebSocket {
    // Simulate WebSocket connection for real-time updates
    const ws = new WebSocket(`ws://localhost:8080/widget/${widgetId}`)
    
    ws.onopen = () => {
      console.log(`WebSocket connection opened for widget ${widgetId}`)
      // Send subscription message
      ws.send(JSON.stringify({
        type: 'subscribe',
        symbols
      }))
    }

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data)
      if (data.type === 'price_update') {
        // Update prices
        data.prices.forEach((price: EnergyPrice) => {
          this.prices.set(price.symbol, price)
        })
      }
    }

    ws.onclose = () => {
      console.log(`WebSocket connection closed for widget ${widgetId}`)
      this.webSocketConnections.delete(widgetId)
    }

    this.webSocketConnections.set(widgetId, ws)
    return ws
  }

  closeWebSocketConnection(widgetId: string) {
    const ws = this.webSocketConnections.get(widgetId)
    if (ws) {
      ws.close()
      this.webSocketConnections.delete(widgetId)
    }
  }

  checkRateLimit(domain: string, limit: number = 100): boolean {
    const now = Date.now()
    const current = this.rateLimitMap.get(domain)

    if (!current || now > current.resetTime) {
      this.rateLimitMap.set(domain, {
        count: 1,
        resetTime: now + 60000 // 1 minute window
      })
      return true
    }

    if (current.count >= limit) {
      return false
    }

    current.count++
    return true
  }

  recordWidgetAnalytics(widgetId: string, domain: string, event: 'impression' | 'click' | 'error', loadTime?: number) {
    const existing = this.analytics.get(widgetId) || {
      widgetId,
      domain,
      impressions: 0,
      clicks: 0,
      loadTime: 0,
      errorRate: 0,
      lastAccessed: new Date()
    }

    switch (event) {
      case 'impression':
        existing.impressions++
        break
      case 'click':
        existing.clicks++
        break
      case 'error':
        existing.errorRate = (existing.errorRate * existing.impressions + 1) / (existing.impressions + 1)
        break
    }

    if (loadTime !== undefined) {
      existing.loadTime = (existing.loadTime + loadTime) / 2
    }

    existing.lastAccessed = new Date()
    this.analytics.set(widgetId, existing)

    // Store in localStorage for persistence
    try {
      const analytics = JSON.parse(localStorage.getItem('widget_analytics') || '{}')
      analytics[widgetId] = existing
      localStorage.setItem('widget_analytics', JSON.stringify(analytics))
    } catch (error) {
      console.warn('Failed to store analytics:', error)
    }
  }

  getWidgetAnalytics(widgetId?: string): WidgetAnalytics[] {
    if (widgetId) {
      const analytics = this.analytics.get(widgetId)
      return analytics ? [analytics] : []
    }

    // Also check localStorage for persisted analytics
    try {
      const storedAnalytics = JSON.parse(localStorage.getItem('widget_analytics') || '{}')
      const stored = Object.values(storedAnalytics) as WidgetAnalytics[]
      return [...Array.from(this.analytics.values()), ...stored]
    } catch (error) {
      console.warn('Failed to load analytics from storage:', error)
      return Array.from(this.analytics.values())
    }
  }

  getSupportedAssets(): string[] {
    return Array.from(this.prices.keys())
  }

  validateConfig(config: Partial<WidgetConfig>): WidgetConfig {
    const defaultConfig: WidgetConfig = {
      asset: 'BTC',
      theme: 'light',
      size: 'medium',
      showChart: true,
      showVolume: false,
      refreshInterval: 30
    }

    const supportedAssets = this.getSupportedAssets()
    if (config.asset && !supportedAssets.includes(config.asset)) {
      throw new Error(`Unsupported asset: ${config.asset}. Supported assets: ${supportedAssets.join(', ')}`)
    }

    return {
      ...defaultConfig,
      ...config,
      asset: config.asset || defaultConfig.asset,
      theme: config.theme || defaultConfig.theme,
      size: config.size || defaultConfig.size,
      showChart: config.showChart !== undefined ? config.showChart : defaultConfig.showChart,
      showVolume: config.showVolume !== undefined ? config.showVolume : defaultConfig.showVolume,
      refreshInterval: config.refreshInterval || defaultConfig.refreshInterval
    }
  }
}

export const energyTickerService = new EnergyTickerService()
