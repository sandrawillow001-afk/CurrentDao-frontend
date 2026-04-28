import { notFound } from 'next/navigation'
import { EnergyTickerWidget } from '@/components/widgets/EnergyTickerWidget'
import { energyTickerService, WidgetConfig } from '@/services/widgets/energy-ticker-service'

interface WidgetPageProps {
  params: {
    widgetId: string
  }
  searchParams: {
    asset?: string
    theme?: string
    size?: string
    showChart?: string
    showVolume?: string
    refreshInterval?: string
  }
}

export default function WidgetPage({ params, searchParams }: WidgetPageProps) {
  const { widgetId } = params
  
  // Validate widget ID format
  if (!widgetId || !widgetId.startsWith('widget_')) {
    notFound()
  }

  // Parse and validate configuration
  const config: Partial<WidgetConfig> = {
    asset: searchParams.asset || 'BTC',
    theme: (searchParams.theme as WidgetConfig['theme']) || 'light',
    size: (searchParams.size as WidgetConfig['size']) || 'medium',
    showChart: searchParams.showChart === 'true',
    showVolume: searchParams.showVolume === 'true',
    refreshInterval: parseInt(searchParams.refreshInterval || '30')
  }

  try {
    const validatedConfig = energyTickerService.validateConfig(config)
    
    return (
      <html lang="en">
        <head>
          <meta charSet="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>CurrentDao Energy Price Ticker</title>
          <style>{`
            body {
              margin: 0;
              padding: 0;
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
              background: transparent;
            }
            * {
              box-sizing: border-box;
            }
          `}</style>
        </head>
        <body>
          <EnergyTickerWidget config={validatedConfig} widgetId={widgetId} />
        </body>
      </html>
    )
  } catch (error) {
    return (
      <html lang="en">
        <head>
          <meta charSet="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>Widget Error</title>
          <style>{`
            body {
              margin: 0;
              padding: 20px;
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
              background: #f5f5f5;
              color: #333;
            }
            .error-container {
              max-width: 400px;
              margin: 0 auto;
              padding: 20px;
              background: white;
              border-radius: 8px;
              box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            }
            .error-title {
              color: #e53e3e;
              margin: 0 0 10px 0;
            }
            .error-message {
              margin: 0;
              font-size: 14px;
            }
          `}</style>
        </head>
        <body>
          <div className="error-container">
            <h1 className="error-title">Widget Configuration Error</h1>
            <p className="error-message">
              {error instanceof Error ? error.message : 'Invalid widget configuration'}
            </p>
          </div>
        </body>
      </html>
    )
  }
}
