'use client'

import { useState, useEffect } from 'react'
import { TrendingUp, BarChart3, Activity, ExternalLink, RefreshCw } from 'lucide-react'
import { energyTickerService, EnergyPrice, WidgetConfig } from '@/services/widgets/energy-ticker-service'

interface EnergyTickerWidgetProps {
  config: WidgetConfig
  widgetId?: string
}

export const EnergyTickerWidget = ({ config, widgetId }: EnergyTickerWidgetProps) => {
  const [price, setPrice] = useState<EnergyPrice | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date())

  useEffect(() => {
    loadPrice()
    
    // Set up WebSocket for real-time updates
    if (widgetId) {
      const ws = energyTickerService.createWebSocketConnection(widgetId, [config.asset])
      
      ws.onmessage = (event) => {
        const data = JSON.parse(event.data)
        if (data.type === 'price_update') {
          const updatedPrice = data.prices.find((p: EnergyPrice) => p.symbol === config.asset)
          if (updatedPrice) {
            setPrice(updatedPrice)
            setLastUpdated(new Date())
          }
        }
      }

      return () => {
        energyTickerService.closeWebSocketConnection(widgetId)
      }
    }

    // Fallback to polling
    const interval = setInterval(() => {
      loadPrice()
    }, config.refreshInterval * 1000)

    return () => clearInterval(interval)
  }, [config.asset, config.refreshInterval, widgetId])

  const loadPrice = async () => {
    try {
      setLoading(true)
      const currentPrice = await energyTickerService.getPrice(config.asset)
      
      if (currentPrice) {
        setPrice(currentPrice)
        setLastUpdated(new Date())
        setError(null)
        
        // Record analytics
        if (widgetId) {
          energyTickerService.recordWidgetAnalytics(widgetId, window.location.origin, 'impression')
        }
      } else {
        setError('Price data not available')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load price')
      
      if (widgetId) {
        energyTickerService.recordWidgetAnalytics(widgetId, window.location.origin, 'error')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleRefresh = () => {
    loadPrice()
  }

  const handleClick = () => {
    if (widgetId) {
      energyTickerService.recordWidgetAnalytics(widgetId, window.location.origin, 'click')
    }
    // Open main app in new tab
    window.open(`${window.location.origin}?asset=${config.asset}`, '_blank')
  }

  const formatPrice = (price: number) => {
    if (price >= 1) {
      return price.toLocaleString('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })
    } else {
      return price.toFixed(4)
    }
  }

  const formatPercent = (percent: number) => {
    return `${percent >= 0 ? '+' : ''}${percent.toFixed(2)}%`
  }

  const getThemeClasses = () => {
    switch (config.theme) {
      case 'dark':
        return 'bg-gray-900 text-white border-gray-700'
      case 'light':
        return 'bg-white text-gray-900 border-gray-200'
      default:
        return 'bg-white text-gray-900 border-gray-200'
    }
  }

  const getSizeClasses = () => {
    switch (config.size) {
      case 'small':
        return 'p-3 text-sm'
      case 'large':
        return 'p-6 text-lg'
      default:
        return 'p-4 text-base'
    }
  }

  const isPositive = price?.changePercent24h && price.changePercent24h > 0

  if (loading && !price) {
    return (
      <div className={`border rounded-lg ${getThemeClasses()} ${getSizeClasses()} flex items-center justify-center min-h-[200px]`}>
        <RefreshCw className="animate-spin mr-2" size={config.size === 'small' ? 16 : 20} />
        Loading price data...
      </div>
    )
  }

  if (error) {
    return (
      <div className={`border rounded-lg ${getThemeClasses()} ${getSizeClasses()} flex flex-col items-center justify-center min-h-[200px]`}>
        <div className="text-red-500 mb-2">Error loading price</div>
        <button
          onClick={handleRefresh}
          className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
        >
          Retry
        </button>
      </div>
    )
  }

  if (!price) {
    return null
  }

  return (
    <div 
      className={`border rounded-lg ${getThemeClasses()} ${getSizeClasses()} cursor-pointer transition-all hover:shadow-lg`}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyPress={(e) => e.key === 'Enter' && handleClick()}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="font-bold">
            {price.symbol}
          </div>
          {config.size !== 'small' && (
            <div className="text-sm opacity-75">
              {price.name}
            </div>
          )}
        </div>
        <ExternalLink size={config.size === 'small' ? 14 : 16} className="opacity-50" />
      </div>

      {/* Price */}
      <div className="flex items-baseline gap-3 mb-3">
        <div className={`font-bold ${config.size === 'large' ? 'text-3xl' : config.size === 'small' ? 'text-lg' : 'text-2xl'}`}>
          {formatPrice(price.price)}
        </div>
        <div className={`flex items-center gap-1 ${isPositive ? 'text-green-500' : 'text-red-500'}`}>
          {isPositive ? <TrendingUp size={16} /> : <Activity size={16} />}
          <span className="font-medium">
            {formatPercent(price.changePercent24h)}
          </span>
        </div>
      </div>

      {/* Additional Info */}
      {config.size !== 'small' && (
        <div className="space-y-2">
          {/* 24h Change */}
          <div className="flex justify-between text-sm opacity-75">
            <span>24h Change</span>
            <span className={isPositive ? 'text-green-500' : 'text-red-500'}>
              {isPositive ? '+' : ''}{formatPrice(price.change24h)}
            </span>
          </div>

          {/* Volume */}
          {config.showVolume && (
            <div className="flex items-center gap-2 text-sm opacity-75">
              <Activity size={14} />
              <span>Volume: ${(Math.random() * 100000000).toLocaleString()}</span>
            </div>
          )}

          {/* Mini Chart */}
          {config.showChart && (
            <div className="mt-3 h-12 flex items-end gap-1">
              {Array.from({ length: 20 }, (_, i) => {
                const height = Math.random() * 100
                return (
                  <div
                    key={i}
                    className={`flex-1 ${isPositive ? 'bg-green-500' : 'bg-red-500'} opacity-30`}
                    style={{ height: `${height}%` }}
                  />
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between mt-3 pt-3 border-t border-current opacity-20">
        <div className="text-xs">
          Last updated: {lastUpdated.toLocaleTimeString()}
        </div>
        <div className="text-xs">
          Powered by CurrentDao
        </div>
      </div>
    </div>
  )
}
