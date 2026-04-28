'use client'

import { useState, useEffect } from 'react'
import { 
  Activity, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Clock, 
  TrendingUp, 
  Activity as TrendingDown,
  RefreshCw,
  Settings,
  AlertCircle,
  Zap
} from 'lucide-react'
import { 
  horizonHealthService, 
  HorizonEndpoint, 
  EndpointHealth, 
  HealthMetrics, 
  HealthIncident, 
  HealthAlert 
} from '@/services/monitoring/horizon-health-service'

export const HorizonHealthDashboard = () => {
  const [endpoints, setEndpoints] = useState<HorizonEndpoint[]>([])
  const [healthData, setHealthData] = useState<EndpointHealth[]>([])
  const [metrics, setMetrics] = useState<HealthMetrics | null>(null)
  const [incidents, setIncidents] = useState<HealthIncident[]>([])
  const [alerts, setAlerts] = useState<HealthAlert[]>([])
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [showSettings, setShowSettings] = useState(false)

  useEffect(() => {
    const loadData = () => {
      setEndpoints(horizonHealthService.getEndpoints())
      setHealthData(horizonHealthService.getEndpointHealth())
      setMetrics(horizonHealthService.getHealthMetrics())
      setIncidents(horizonHealthService.getIncidents())
      setAlerts(horizonHealthService.getAlerts())
    }

    loadData()

    const interval = setInterval(() => {
      if (autoRefresh) {
        loadData()
      }
    }, 30000) // Refresh every 30 seconds

    return () => clearInterval(interval)
  }, [autoRefresh])

  const getStatusIcon = (status: EndpointHealth['status']) => {
    switch (status) {
      case 'healthy':
        return <CheckCircle className="w-5 h-5 text-green-500" />
      case 'degraded':
        return <AlertTriangle className="w-5 h-5 text-yellow-500" />
      case 'down':
        return <XCircle className="w-5 h-5 text-red-500" />
      default:
        return <Activity className="w-5 h-5 text-gray-500" />
    }
  }

  const getStatusColor = (status: EndpointHealth['status']) => {
    switch (status) {
      case 'healthy':
        return 'text-green-600 bg-green-50 border-green-200'
      case 'degraded':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200'
      case 'down':
        return 'text-red-600 bg-red-50 border-red-200'
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200'
    }
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'text-red-600 bg-red-50'
      case 'high':
        return 'text-orange-600 bg-orange-50'
      case 'medium':
        return 'text-yellow-600 bg-yellow-50'
      case 'low':
        return 'text-blue-600 bg-blue-50'
      default:
        return 'text-gray-600 bg-gray-50'
    }
  }

  const formatUptime = (uptime: number) => {
    return `${uptime.toFixed(2)}%`
  }

  const formatResponseTime = (time: number) => {
    return `${time}ms`
  }

  const formatDuration = (ms: number) => {
    const seconds = Math.floor(ms / 1000)
    const minutes = Math.floor(seconds / 60)
    const hours = Math.floor(minutes / 60)
    
    if (hours > 0) {
      return `${hours}h ${minutes % 60}m`
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`
    } else {
      return `${seconds}s`
    }
  }

  const handleAcknowledgeAlert = (alertId: string) => {
    horizonHealthService.acknowledgeAlert(alertId)
    setAlerts(horizonHealthService.getAlerts())
  }

  const handleSwitchToBackup = (endpointId: string) => {
    horizonHealthService.switchToBackup(endpointId)
    setHealthData(horizonHealthService.getEndpointHealth())
  }

  const unacknowledgedAlerts = alerts.filter(alert => !alert.acknowledged)
  const criticalIncidents = incidents.filter(incident => !incident.resolved && incident.severity === 'critical')

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Stellar Horizon Health Monitor</h1>
          <p className="text-gray-600 mt-1">Real-time monitoring of Stellar Horizon API endpoints</p>
        </div>
        
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <span className="text-sm text-gray-700">Auto-refresh</span>
          </label>
          
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <Settings className="w-5 h-5 text-gray-600" />
          </button>
          
          <button
            onClick={() => window.location.reload()}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <RefreshCw className="w-5 h-5 text-gray-600" />
          </button>
        </div>
      </div>

      {/* Critical Alerts */}
      {(unacknowledgedAlerts.length > 0 || criticalIncidents.length > 0) && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-3">
            <AlertCircle className="w-5 h-5 text-red-600" />
            <h2 className="text-lg font-semibold text-red-900">Critical Issues Detected</h2>
          </div>
          
          {unacknowledgedAlerts.length > 0 && (
            <div className="mb-3">
              <p className="text-sm font-medium text-red-800 mb-2">
                {unacknowledgedAlerts.length} unacknowledged alert(s)
              </p>
              <div className="space-y-2">
                {unacknowledgedAlerts.slice(0, 3).map(alert => (
                  <div key={alert.id} className="flex items-center justify-between bg-white p-2 rounded border border-red-200">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${
                        alert.severity === 'critical' ? 'bg-red-500' :
                        alert.severity === 'error' ? 'bg-orange-500' :
                        alert.severity === 'warning' ? 'bg-yellow-500' : 'bg-blue-500'
                      }`} />
                      <span className="text-sm text-gray-900">{alert.message}</span>
                    </div>
                    <button
                      onClick={() => handleAcknowledgeAlert(alert.id)}
                      className="px-2 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
                    >
                      Acknowledge
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Metrics Overview */}
      {metrics && (
        <div className="grid gap-4 lg:grid-cols-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <div className="flex items-center gap-2 mb-1">
              <Activity className="w-4 h-4 text-blue-600" />
              <span className="text-sm text-gray-600">Total Endpoints</span>
            </div>
            <div className="text-2xl font-bold text-gray-900">{metrics.totalEndpoints}</div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle className="w-4 h-4 text-green-600" />
              <span className="text-sm text-gray-600">Healthy</span>
            </div>
            <div className="text-2xl font-bold text-green-600">{metrics.healthyEndpoints}</div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <div className="flex items-center gap-2 mb-1">
              <AlertTriangle className="w-4 h-4 text-yellow-600" />
              <span className="text-sm text-gray-600">Degraded</span>
            </div>
            <div className="text-2xl font-bold text-yellow-600">{metrics.degradedEndpoints}</div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <div className="flex items-center gap-2 mb-1">
              <XCircle className="w-4 h-4 text-red-600" />
              <span className="text-sm text-gray-600">Down</span>
            </div>
            <div className="text-2xl font-bold text-red-600">{metrics.downEndpoints}</div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <div className="flex items-center gap-2 mb-1">
              <Zap className="w-4 h-4 text-purple-600" />
              <span className="text-sm text-gray-600">Avg Response</span>
            </div>
            <div className="text-2xl font-bold text-gray-900">
              {formatResponseTime(Math.round(metrics.averageResponseTime))}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="w-4 h-4 text-blue-600" />
              <span className="text-sm text-gray-600">24h Uptime</span>
            </div>
            <div className="text-2xl font-bold text-gray-900">
              {formatUptime(metrics.overallUptime24h)}
            </div>
          </div>
        </div>
      )}

      {/* Endpoint Status */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Endpoint Status</h2>
        
        <div className="space-y-3">
          {healthData.map(health => {
            const endpoint = endpoints.find(e => e.id === health.endpointId)
            if (!endpoint) return null

            return (
              <div key={health.endpointId} className={`border rounded-lg p-4 ${getStatusColor(health.status)}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {getStatusIcon(health.status)}
                    <div>
                      <h3 className="font-semibold">{endpoint.name}</h3>
                      <p className="text-sm opacity-75">
                        {endpoint.network} • {endpoint.region} • 
                        {endpoint.isPrimary ? ' Primary' : ' Backup'}
                      </p>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <div className="text-sm font-medium">
                      {formatResponseTime(health.responseTime)}
                    </div>
                    <div className="text-xs opacity-75">
                      Last checked: {health.lastChecked.toLocaleTimeString()}
                    </div>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="opacity-75">24h Uptime:</span>
                    <span className="font-medium ml-1">{formatUptime(health.uptime24h)}</span>
                  </div>
                  <div>
                    <span className="opacity-75">7d Uptime:</span>
                    <span className="font-medium ml-1">{formatUptime(health.uptime7d)}</span>
                  </div>
                  <div>
                    <span className="opacity-75">30d Uptime:</span>
                    <span className="font-medium ml-1">{formatUptime(health.uptime30d)}</span>
                  </div>
                </div>

                {health.lastError && (
                  <div className="mt-3 text-sm opacity-75">
                    <strong>Last Error:</strong> {health.lastError}
                  </div>
                )}

                {health.status === 'down' && endpoint.isBackup && (
                  <div className="mt-3">
                    <button
                      onClick={() => handleSwitchToBackup(health.endpointId)}
                      className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
                    >
                      Switch to Backup
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Recent Incidents */}
      {incidents.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Recent Incidents</h2>
          
          <div className="space-y-3">
            {incidents.slice(0, 5).map(incident => (
              <div key={incident.id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`px-2 py-1 text-xs font-medium rounded ${getSeverityColor(incident.severity)}`}>
                        {incident.severity.toUpperCase()}
                      </span>
                      <span className="text-sm text-gray-600">
                        {incident.startTime.toLocaleString()}
                      </span>
                      {incident.resolved && (
                        <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded">
                          RESOLVED
                        </span>
                      )}
                    </div>
                    
                    <h3 className="font-medium text-gray-900 mb-1">{incident.description}</h3>
                    <p className="text-sm text-gray-600">
                      Type: {incident.type.replace('_', ' ')} • 
                      Affected: {incident.affectedEndpoints.join(', ')}
                    </p>
                    
                    {incident.duration && (
                      <p className="text-sm text-gray-600 mt-1">
                        Duration: {formatDuration(incident.duration)}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
