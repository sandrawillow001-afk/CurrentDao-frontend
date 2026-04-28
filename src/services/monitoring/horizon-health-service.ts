export interface HorizonEndpoint {
  id: string
  name: string
  url: string
  network: 'mainnet' | 'testnet'
  region: string
  isPrimary: boolean
  isBackup: boolean
}

export interface EndpointHealth {
  endpointId: string
  status: 'healthy' | 'degraded' | 'down'
  responseTime: number
  lastChecked: Date
  uptime24h: number
  uptime7d: number
  uptime30d: number
  errorRate: number
  lastError?: string
}

export interface HealthMetrics {
  totalEndpoints: number
  healthyEndpoints: number
  degradedEndpoints: number
  downEndpoints: number
  averageResponseTime: number
  overallUptime24h: number
  overallUptime7d: number
  overallUptime30d: number
  lastUpdated: Date
}

export interface HealthIncident {
  id: string
  endpointId: string
  type: 'outage' | 'degradation' | 'slow_response'
  severity: 'low' | 'medium' | 'high' | 'critical'
  startTime: Date
  endTime?: Date
  duration?: number
  description: string
  affectedEndpoints: string[]
  resolved: boolean
}

export interface HealthAlert {
  id: string
  type: 'endpoint_down' | 'high_latency' | 'error_spike'
  severity: 'info' | 'warning' | 'error' | 'critical'
  message: string
  endpointId?: string
  timestamp: Date
  acknowledged: boolean
}

class HorizonHealthService {
  private endpoints: HorizonEndpoint[] = [
    {
      id: 'horizon-mainnet-1',
      name: 'Horizon Mainnet US-East',
      url: 'https://horizon.stellar.org',
      network: 'mainnet',
      region: 'us-east',
      isPrimary: true,
      isBackup: false
    },
    {
      id: 'horizon-mainnet-2',
      name: 'Horizon Mainnet EU-West',
      url: 'https://horizon.stellar.org',
      network: 'mainnet',
      region: 'eu-west',
      isPrimary: false,
      isBackup: true
    },
    {
      id: 'horizon-testnet-1',
      name: 'Horizon Testnet US-East',
      url: 'https://horizon-testnet.stellar.org',
      network: 'testnet',
      region: 'us-east',
      isPrimary: true,
      isBackup: false
    }
  ]

  private healthData: Map<string, EndpointHealth> = new Map()
  private incidents: HealthIncident[] = []
  private alerts: HealthAlert[] = []
  private monitoringInterval: NodeJS.Timeout | null = null
  private readonly POLLING_INTERVAL = 60000 // 60 seconds

  constructor() {
    this.initializeHealthData()
    this.startMonitoring()
    this.loadStoredData()
  }

  private initializeHealthData() {
    this.endpoints.forEach(endpoint => {
      this.healthData.set(endpoint.id, {
        endpointId: endpoint.id,
        status: 'healthy',
        responseTime: 0,
        lastChecked: new Date(),
        uptime24h: 100,
        uptime7d: 100,
        uptime30d: 100,
        errorRate: 0
      })
    })
  }

  private loadStoredData() {
    try {
      const storedIncidents = localStorage.getItem('horizon_incidents')
      const storedAlerts = localStorage.getItem('horizon_alerts')
      
      if (storedIncidents) {
        this.incidents = JSON.parse(storedIncidents).map((incident: any) => ({
          ...incident,
          startTime: new Date(incident.startTime),
          endTime: incident.endTime ? new Date(incident.endTime) : undefined
        }))
      }
      
      if (storedAlerts) {
        this.alerts = JSON.parse(storedAlerts).map((alert: any) => ({
          ...alert,
          timestamp: new Date(alert.timestamp)
        }))
      }
    } catch (error) {
      console.warn('Failed to load stored health data:', error)
    }
  }

  private saveData() {
    try {
      localStorage.setItem('horizon_incidents', JSON.stringify(this.incidents))
      localStorage.setItem('horizon_alerts', JSON.stringify(this.alerts))
    } catch (error) {
      console.warn('Failed to save health data:', error)
    }
  }

  private startMonitoring() {
    this.monitoringInterval = setInterval(() => {
      this.checkAllEndpoints()
    }, this.POLLING_INTERVAL)
    
    // Initial check
    this.checkAllEndpoints()
  }

  private async checkAllEndpoints() {
    const checks = this.endpoints.map(endpoint => this.checkEndpoint(endpoint))
    await Promise.allSettled(checks)
    
    this.updateMetrics()
    this.checkForAlerts()
  }

  private async checkEndpoint(endpoint: HorizonEndpoint): Promise<void> {
    const startTime = Date.now()
    let status: EndpointHealth['status'] = 'healthy'
    let error: string | undefined

    try {
      const response = await fetch(`${endpoint.url}/`, {
        method: 'GET',
        signal: AbortSignal.timeout(10000) // 10 second timeout
      })

      const responseTime = Date.now() - startTime
      const currentHealth = this.healthData.get(endpoint.id)!

      // Determine status based on response time and response code
      if (response.ok) {
        if (responseTime > 5000) {
          status = 'degraded'
        } else {
          status = 'healthy'
        }
      } else {
        status = 'down'
        error = `HTTP ${response.status}: ${response.statusText}`
      }

      // Update health data
      this.healthData.set(endpoint.id, {
        ...currentHealth,
        status,
        responseTime,
        lastChecked: new Date(),
        lastError: error
      })

      // Update uptime calculations
      this.updateUptimeCalculations(endpoint.id, status)

    } catch (err) {
      const responseTime = Date.now() - startTime
      const currentHealth = this.healthData.get(endpoint.id)!
      
      status = 'down'
      error = err instanceof Error ? err.message : 'Unknown error'

      this.healthData.set(endpoint.id, {
        ...currentHealth,
        status,
        responseTime,
        lastChecked: new Date(),
        lastError: error
      })

      this.updateUptimeCalculations(endpoint.id, status)
    }
  }

  private updateUptimeCalculations(endpointId: string, status: EndpointHealth['status']) {
    const health = this.healthData.get(endpointId)!
    const now = Date.now()
    
    // Simple uptime calculation (in production, this would use historical data)
    const timeWindow = 24 * 60 * 60 * 1000 // 24 hours
    const isUp = status === 'healthy'
    
    // Update uptime percentages (simplified for demo)
    health.uptime24h = isUp ? Math.min(100, health.uptime24h + 0.1) : Math.max(0, health.uptime24h - 1)
    health.uptime7d = isUp ? Math.min(100, health.uptime7d + 0.05) : Math.max(0, health.uptime7d - 0.5)
    health.uptime30d = isUp ? Math.min(100, health.uptime30d + 0.02) : Math.max(0, health.uptime30d - 0.2)
    
    // Update error rate
    if (status === 'down') {
      health.errorRate = Math.min(100, health.errorRate + 0.5)
    } else {
      health.errorRate = Math.max(0, health.errorRate - 0.1)
    }
  }

  private updateMetrics() {
    const healthArray = Array.from(this.healthData.values())
    const healthyCount = healthArray.filter(h => h.status === 'healthy').length
    const degradedCount = healthArray.filter(h => h.status === 'degraded').length
    const downCount = healthArray.filter(h => h.status === 'down').length
    const avgResponseTime = healthArray.reduce((sum, h) => sum + h.responseTime, 0) / healthArray.length
    const avgUptime24h = healthArray.reduce((sum, h) => sum + h.uptime24h, 0) / healthArray.length
    const avgUptime7d = healthArray.reduce((sum, h) => sum + h.uptime7d, 0) / healthArray.length
    const avgUptime30d = healthArray.reduce((sum, h) => sum + h.uptime30d, 0) / healthArray.length

    // Store metrics for dashboard
    const metrics: HealthMetrics = {
      totalEndpoints: healthArray.length,
      healthyEndpoints: healthyCount,
      degradedEndpoints: degradedCount,
      downEndpoints: downCount,
      averageResponseTime: avgResponseTime,
      overallUptime24h: avgUptime24h,
      overallUptime7d: avgUptime7d,
      overallUptime30d: avgUptime30d,
      lastUpdated: new Date()
    }

    localStorage.setItem('horizon_metrics', JSON.stringify(metrics))
  }

  private checkForAlerts() {
    const healthArray = Array.from(this.healthData.values())
    
    healthArray.forEach(health => {
      // Check for critical issues
      if (health.status === 'down') {
        this.createAlert({
          type: 'endpoint_down',
          severity: 'critical',
          message: `Endpoint ${health.endpointId} is down`,
          endpointId: health.endpointId
        })
      } else if (health.responseTime > 5000) {
        this.createAlert({
          type: 'high_latency',
          severity: 'warning',
          message: `High latency detected on ${health.endpointId}: ${health.responseTime}ms`,
          endpointId: health.endpointId
        })
      } else if (health.errorRate > 5) {
        this.createAlert({
          type: 'error_spike',
          severity: 'error',
          message: `High error rate on ${health.endpointId}: ${health.errorRate.toFixed(1)}%`,
          endpointId: health.endpointId
        })
      }
    })
  }

  private createAlert(alertData: Omit<HealthAlert, 'id' | 'timestamp' | 'acknowledged'>) {
    const existingAlert = this.alerts.find(a => 
      a.endpointId === alertData.endpointId && 
      a.type === alertData.type && 
      !a.acknowledged &&
      (Date.now() - a.timestamp.getTime()) < 300000 // 5 minutes
    )

    if (existingAlert) {
      return // Don't create duplicate alerts
    }

    const alert: HealthAlert = {
      id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      ...alertData,
      timestamp: new Date(),
      acknowledged: false
    }

    this.alerts.unshift(alert)
    
    // Keep only last 100 alerts
    if (this.alerts.length > 100) {
      this.alerts = this.alerts.slice(0, 100)
    }

    this.saveData()
  }

  public getEndpoints(): HorizonEndpoint[] {
    return this.endpoints
  }

  public getEndpointHealth(): EndpointHealth[] {
    return Array.from(this.healthData.values())
  }

  public getHealthMetrics(): HealthMetrics | null {
    try {
      return JSON.parse(localStorage.getItem('horizon_metrics') || 'null')
    } catch {
      return null
    }
  }

  public getIncidents(): HealthIncident[] {
    return this.incidents.sort((a, b) => b.startTime.getTime() - a.startTime.getTime())
  }

  public getAlerts(): HealthAlert[] {
    return this.alerts.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
  }

  public acknowledgeAlert(alertId: string) {
    const alert = this.alerts.find(a => a.id === alertId)
    if (alert) {
      alert.acknowledged = true
      this.saveData()
    }
  }

  public createIncident(incident: Omit<HealthIncident, 'id' | 'resolved'>): HealthIncident {
    const newIncident: HealthIncident = {
      id: `incident_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      ...incident,
      resolved: false
    }

    this.incidents.unshift(newIncident)
    this.saveData()
    return newIncident
  }

  public resolveIncident(incidentId: string) {
    const incident = this.incidents.find(i => i.id === incidentId)
    if (incident && !incident.resolved) {
      incident.resolved = true
      incident.endTime = new Date()
      incident.duration = incident.endTime.getTime() - incident.startTime.getTime()
      this.saveData()
    }
  }

  public switchToBackup(endpointId: string) {
    const endpoint = this.endpoints.find(e => e.id === endpointId)
    if (endpoint && endpoint.isBackup) {
      // In a real implementation, this would update routing configuration
      console.log(`Switching to backup endpoint: ${endpoint.name}`)
      
      this.createAlert({
        type: 'endpoint_down',
        severity: 'warning',
        message: `Manually switched to backup endpoint: ${endpoint.name}`,
        endpointId
      })
    }
  }

  public stopMonitoring() {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval)
      this.monitoringInterval = null
    }
  }
}

export const horizonHealthService = new HorizonHealthService()
