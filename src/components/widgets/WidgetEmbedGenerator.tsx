'use client'

import { useState } from 'react'
import { Copy, ExternalLink, Activity, Settings, CheckCircle } from 'lucide-react'
import { energyTickerService, WidgetConfig, WidgetEmbedCode } from '@/services/widgets/energy-ticker-service'

export const WidgetEmbedGenerator = () => {
  const [config, setConfig] = useState<Partial<WidgetConfig>>({
    asset: 'BTC',
    theme: 'light',
    size: 'medium',
    showChart: true,
    showVolume: false,
    refreshInterval: 30
  })
  const [embedCode, setEmbedCode] = useState<WidgetEmbedCode | null>(null)
  const [copied, setCopied] = useState<'html' | 'iframe' | 'script' | null>(null)
  const [preview, setPreview] = useState(false)

  const handleGenerateEmbed = () => {
    try {
      const validatedConfig = energyTickerService.validateConfig(config)
      const code = energyTickerService.generateEmbedCode(validatedConfig)
      setEmbedCode(code)
      setPreview(true)
    } catch (error) {
      console.error('Failed to generate embed code:', error)
    }
  }

  const handleCopy = (type: 'html' | 'iframe' | 'script', code: string) => {
    navigator.clipboard.writeText(code)
    setCopied(type)
    setTimeout(() => setCopied(null), 2000)
  }

  const supportedAssets = energyTickerService.getSupportedAssets()

  return (
    <div className="space-y-6">
      {/* Configuration */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center gap-2 mb-4">
          <Settings className="w-5 h-5 text-blue-600" />
          <h3 className="text-lg font-semibold">Widget Configuration</h3>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {/* Asset Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Asset
            </label>
            <select
              value={config.asset}
              onChange={(e) => setConfig({ ...config, asset: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {supportedAssets.map(asset => (
                <option key={asset} value={asset}>{asset}</option>
              ))}
            </select>
          </div>

          {/* Theme Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Theme
            </label>
            <select
              value={config.theme}
              onChange={(e) => setConfig({ ...config, theme: e.target.value as WidgetConfig['theme'] })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
              <option value="auto">Auto</option>
            </select>
          </div>

          {/* Size Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Size
            </label>
            <select
              value={config.size}
              onChange={(e) => setConfig({ ...config, size: e.target.value as WidgetConfig['size'] })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="small">Small (300x200)</option>
              <option value="medium">Medium (400x300)</option>
              <option value="large">Large (600x400)</option>
            </select>
          </div>

          {/* Refresh Interval */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Refresh Interval (seconds)
            </label>
            <select
              value={config.refreshInterval}
              onChange={(e) => setConfig({ ...config, refreshInterval: Number(e.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value={10}>10 seconds</option>
              <option value={30}>30 seconds</option>
              <option value={60}>1 minute</option>
              <option value={300}>5 minutes</option>
            </select>
          </div>
        </div>

        {/* Toggle Options */}
        <div className="mt-4 space-y-3">
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={config.showChart}
              onChange={(e) => setConfig({ ...config, showChart: e.target.checked })}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <span className="text-sm font-medium text-gray-700">Show Chart</span>
          </label>

          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={config.showVolume}
              onChange={(e) => setConfig({ ...config, showVolume: e.target.checked })}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <span className="text-sm font-medium text-gray-700">Show Volume</span>
          </label>
        </div>

        <button
          onClick={handleGenerateEmbed}
          className="mt-6 w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Activity className="w-4 h-4" />
          Generate Embed Code
        </button>
      </div>

      {/* Preview */}
      {preview && embedCode && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="w-5 h-5 text-blue-600" />
            <h3 className="text-lg font-semibold">Widget Preview</h3>
          </div>

          <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 flex items-center justify-center">
            <div className="text-center text-gray-500">
              <div className="w-32 h-24 bg-gray-100 rounded-lg mb-2 mx-auto flex items-center justify-center">
                <Activity className="w-8 h-8 text-gray-400" />
              </div>
              <p className="text-sm">Widget Preview</p>
              <p className="text-xs mt-1">
                {config.asset} • {config.theme} • {config.size}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Embed Code */}
      {embedCode && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="w-5 h-5 text-blue-600" />
            <h3 className="text-lg font-semibold">Embed Code</h3>
          </div>

          <div className="space-y-4">
            {/* HTML/iframe */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium text-gray-700">HTML (iframe)</label>
                <button
                  onClick={() => handleCopy('iframe', embedCode.iframe)}
                  className="flex items-center gap-1 px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded transition-colors"
                >
                  {copied === 'iframe' ? (
                    <>
                      <CheckCircle className="w-3 h-3 text-green-600" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      Copy
                    </>
                  )}
                </button>
              </div>
              <pre className="bg-gray-50 p-3 rounded-lg text-xs overflow-x-auto">
                <code>{embedCode.iframe}</code>
              </pre>
            </div>

            {/* Script */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium text-gray-700">JavaScript (recommended)</label>
                <button
                  onClick={() => handleCopy('script', embedCode.script)}
                  className="flex items-center gap-1 px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded transition-colors"
                >
                  {copied === 'script' ? (
                    <>
                      <CheckCircle className="w-3 h-3 text-green-600" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      Copy
                    </>
                  )}
                </button>
              </div>
              <pre className="bg-gray-50 p-3 rounded-lg text-xs overflow-x-auto">
                <code>{embedCode.script}</code>
              </pre>
            </div>
          </div>

          {/* Instructions */}
          <div className="mt-6 p-4 bg-blue-50 rounded-lg">
            <h4 className="font-medium text-blue-900 mb-2">Installation Instructions</h4>
            <ol className="text-sm text-blue-800 space-y-1 list-decimal list-inside">
              <li>Copy the embed code above</li>
              <li>Paste it into your website's HTML</li>
              <li>The widget will automatically load and display live prices</li>
              <li>Widget includes responsive design and mobile support</li>
            </ol>
          </div>

          {/* Attribution */}
          <div className="mt-4 p-3 bg-gray-50 rounded-lg text-sm text-gray-600">
            <div className="flex items-center gap-2">
              <ExternalLink className="w-4 h-4" />
              <span>
                This widget includes attribution to CurrentDao and is subject to our{' '}
                <a href="#" className="text-blue-600 hover:underline">terms of service</a>.
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
