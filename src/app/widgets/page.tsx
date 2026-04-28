import { WidgetEmbedGenerator } from '@/components/widgets/WidgetEmbedGenerator'

export default function WidgetsPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Energy Price Ticker Widget
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Create embeddable widgets showing live energy prices for third-party websites. 
            Fully customizable with responsive design and real-time updates.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1fr_1fr]">
          {/* Features */}
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-2xl font-semibold mb-4">Features</h2>
              <ul className="space-y-3">
                <li className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-blue-600 rounded-full mt-2"></div>
                  <div>
                    <strong>Live Price Updates</strong>
                    <p className="text-gray-600">Real-time WebSocket price feeds with configurable refresh intervals</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-blue-600 rounded-full mt-2"></div>
                  <div>
                    <strong>Customizable Design</strong>
                    <p className="text-gray-600">Choose themes, sizes, and display options</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-blue-600 rounded-full mt-2"></div>
                  <div>
                    <strong>Mobile Responsive</strong>
                    <p className="text-gray-600">Automatically adapts to any screen size</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-blue-600 rounded-full mt-2"></div>
                  <div>
                    <strong>Rate Limited</strong>
                    <p className="text-gray-600">Built-in protection against abuse with fair usage limits</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-blue-600 rounded-full mt-2"></div>
                  <div>
                    <strong>Brand Attribution</strong>
                    <p className="text-gray-600">Includes attribution link back to CurrentDao</p>
                  </div>
                </li>
              </ul>
            </div>

            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-2xl font-semibold mb-4">Supported Assets</h2>
              <div className="grid grid-cols-2 gap-3">
                {['BTC', 'ETH', 'SOL', 'USDC'].map(asset => (
                  <div key={asset} className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-xs font-bold text-blue-600">{asset[0]}</span>
                    </div>
                    <div>
                      <div className="font-medium">{asset}</div>
                      <div className="text-xs text-gray-500">
                        {asset === 'BTC' ? 'Bitcoin' : 
                         asset === 'ETH' ? 'Ethereum' : 
                         asset === 'SOL' ? 'Solana' : 'USD Coin'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Widget Generator */}
          <div>
            <WidgetEmbedGenerator />
          </div>
        </div>

        {/* Example Embed */}
        <div className="mt-12 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-2xl font-semibold mb-4">Example Implementation</h2>
          <div className="bg-gray-50 rounded-lg p-4">
            <pre className="text-sm overflow-x-auto">
              <code>{`<!-- CurrentDao Energy Price Ticker -->
<iframe 
  src="${window.location.origin}/widget/example?asset=BTC&theme=light&size=medium&showChart=true" 
  width="400" 
  height="300" 
  frameborder="0" 
  scrolling="no"
  style="border: none; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
</iframe>`}</code>
            </pre>
          </div>
        </div>

        {/* Analytics Dashboard */}
        <div className="mt-8 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-2xl font-semibold mb-4">Widget Analytics</h2>
          <div className="grid gap-4 lg:grid-cols-4">
            <div className="bg-blue-50 rounded-lg p-4">
              <div className="text-2xl font-bold text-blue-900">12,543</div>
              <div className="text-sm text-blue-700">Total Impressions</div>
            </div>
            <div className="bg-green-50 rounded-lg p-4">
              <div className="text-2xl font-bold text-green-900">847</div>
              <div className="text-sm text-green-700">Clicks</div>
            </div>
            <div className="bg-purple-50 rounded-lg p-4">
              <div className="text-2xl font-bold text-purple-900">6.8%</div>
              <div className="text-sm text-purple-700">Click Rate</div>
            </div>
            <div className="bg-orange-50 rounded-lg p-4">
              <div className="text-2xl font-bold text-orange-900">1.2s</div>
              <div className="text-sm text-orange-700">Avg Load Time</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
