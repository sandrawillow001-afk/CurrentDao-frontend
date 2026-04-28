import { HorizonHealthDashboard } from '@/components/monitoring/HorizonHealthDashboard'

export default function HealthMonitorPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Stellar Horizon Health Monitor
          </h1>
          <p className="text-gray-600">
            Internal dashboard showing the health and latency of all Stellar Horizon API endpoints
          </p>
        </div>

        {/* Admin Access Warning */}
        <div className="mb-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-yellow-400 rounded-full"></div>
            <div>
              <h3 className="font-semibold text-yellow-900">Admin Access Required</h3>
              <p className="text-sm text-yellow-800">
                This dashboard is only visible to users with admin or developer roles.
              </p>
            </div>
          </div>
        </div>

        <HorizonHealthDashboard />
      </div>
    </div>
  )
}
