'use client'

import { useState, useEffect } from 'react'
import { 
  Plus, 
  Play, 
  Pause, 
  Trash2, 
  Clock, 
  AlertTriangle, 
  CheckCircle, 
  Calendar,
  DollarSign,
  User,
  Mail,
  Bell,
  History,
  Settings
} from 'lucide-react'
import { 
  recurringPaymentService, 
  RecurringPayment, 
  PaymentExecution, 
  PaymentNotification,
  RecurrenceFrequency 
} from '@/services/payments/recurring-payment-service'

export const RecurringPaymentManager = () => {
  const [payments, setPayments] = useState<RecurringPayment[]>([])
  const [notifications, setNotifications] = useState<PaymentNotification[]>([])
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [selectedPayment, setSelectedPayment] = useState<RecurringPayment | null>(null)
  const [formData, setFormData] = useState({
    recipientAddress: '',
    recipientName: '',
    amount: '',
    currency: 'USD',
    frequency: { type: 'monthly' as const, interval: 1 },
    description: '',
    maxExecutions: '',
    endAfterDate: ''
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = () => {
    setPayments(recurringPaymentService.getRecurringPayments('current_user'))
    setNotifications(recurringPaymentService.getNotifications('current_user'))
  }

  const handleCreatePayment = async () => {
    try {
      // Validate recipient address
      if (!recurringPaymentService.validateRecipientAddress(formData.recipientAddress)) {
        alert('Invalid Stellar address format')
        return
      }

      const payment = await recurringPaymentService.createRecurringPayment({
        userId: 'current_user',
        recipientAddress: formData.recipientAddress,
        recipientName: formData.recipientName || undefined,
        amount: parseFloat(formData.amount),
        currency: formData.currency,
        frequency: formData.frequency,
        description: formData.description || undefined,
        maxExecutions: formData.maxExecutions ? parseInt(formData.maxExecutions) : undefined,
        endAfterDate: formData.endAfterDate ? new Date(formData.endAfterDate) : undefined
      })

      // Reset form
      setFormData({
        recipientAddress: '',
        recipientName: '',
        amount: '',
        currency: 'USD',
        frequency: { type: 'monthly' as const, interval: 1 },
        description: '',
        maxExecutions: '',
        endAfterDate: ''
      })
      setShowCreateForm(false)
      loadData()

      alert('Recurring payment created successfully!')
    } catch (error) {
      alert('Failed to create recurring payment: ' + (error instanceof Error ? error.message : 'Unknown error'))
    }
  }

  const handlePausePayment = async (paymentId: string) => {
    try {
      await recurringPaymentService.pauseRecurringPayment(paymentId)
      loadData()
    } catch (error) {
      alert('Failed to pause payment: ' + (error instanceof Error ? error.message : 'Unknown error'))
    }
  }

  const handleResumePayment = async (paymentId: string) => {
    try {
      await recurringPaymentService.resumeRecurringPayment(paymentId)
      loadData()
    } catch (error) {
      alert('Failed to resume payment: ' + (error instanceof Error ? error.message : 'Unknown error'))
    }
  }

  const handleCancelPayment = async (paymentId: string) => {
    if (!confirm('Are you sure you want to cancel this recurring payment?')) {
      return
    }

    try {
      await recurringPaymentService.cancelRecurringPayment(paymentId)
      loadData()
    } catch (error) {
      alert('Failed to cancel payment: ' + (error instanceof Error ? error.message : 'Unknown error'))
    }
  }

  const getStatusColor = (status: RecurringPayment['status']) => {
    switch (status) {
      case 'active':
        return 'text-green-600 bg-green-50 border-green-200'
      case 'paused':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200'
      case 'cancelled':
        return 'text-red-600 bg-red-50 border-red-200'
      case 'failed':
        return 'text-red-600 bg-red-50 border-red-200'
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200'
    }
  }

  const getStatusIcon = (status: RecurringPayment['status']) => {
    switch (status) {
      case 'active':
        return <Play className="w-4 h-4" />
      case 'paused':
        return <Pause className="w-4 h-4" />
      case 'cancelled':
        return <Trash2 className="w-4 h-4" />
      case 'failed':
        return <AlertTriangle className="w-4 h-4" />
      default:
        return <Clock className="w-4 h-4" />
    }
  }

  const formatDate = (date: Date) => {
    return date.toLocaleDateString()
  }

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency === 'USD' ? 'USD' : currency
    }).format(amount)
  }

  const unreadNotifications = notifications.filter(n => !n.read)
  const activePayments = payments.filter(p => p.status === 'active')
  const pausedPayments = payments.filter(p => p.status === 'paused')

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Recurring Payments</h1>
          <p className="text-gray-600 mt-1">Automated scheduled energy payments</p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="relative">
            <Bell className="w-5 h-5 text-gray-600" />
            {unreadNotifications.length > 0 && (
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                {unreadNotifications.length}
              </span>
            )}
          </div>
          
          <button
            onClick={() => setShowCreateForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Create Payment
          </button>
        </div>
      </div>

      {/* Notifications */}
      {unreadNotifications.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-3">
            <Bell className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-semibold text-blue-900">Recent Notifications</h2>
          </div>
          
          <div className="space-y-2">
            {unreadNotifications.slice(0, 3).map(notification => (
              <div key={notification.id} className="flex items-start gap-3 bg-white p-3 rounded border border-blue-200">
                <div className={`w-2 h-2 rounded-full mt-1 ${
                  notification.type === 'execution_success' ? 'bg-green-500' :
                  notification.type === 'execution_failed' ? 'bg-red-500' :
                  notification.type === 'insufficient_balance' ? 'bg-yellow-500' :
                  'bg-gray-500'
                }`} />
                <div className="flex-1">
                  <p className="text-sm text-gray-900">{notification.message}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {notification.timestamp.toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid gap-4 lg:grid-cols-4">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center gap-2 mb-1">
            <Play className="w-4 h-4 text-green-600" />
            <span className="text-sm text-gray-600">Active</span>
          </div>
          <div className="text-2xl font-bold text-green-600">{activePayments.length}</div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center gap-2 mb-1">
            <Pause className="w-4 h-4 text-yellow-600" />
            <span className="text-sm text-gray-600">Paused</span>
          </div>
          <div className="text-2xl font-bold text-yellow-600">{pausedPayments.length}</div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center gap-2 mb-1">
            <DollarSign className="w-4 h-4 text-blue-600" />
            <span className="text-sm text-gray-600">Total Monthly</span>
          </div>
          <div className="text-2xl font-bold text-blue-600">
            {formatCurrency(activePayments.reduce((sum, p) => sum + p.amount, 0), 'USD')}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center gap-2 mb-1">
            <Calendar className="w-4 h-4 text-purple-600" />
            <span className="text-sm text-gray-600">Next Payment</span>
          </div>
          <div className="text-lg font-bold text-purple-600">
            {activePayments.length > 0 ? 
              formatDate(activePayments[0].nextExecutionDate) : 
              'No active payments'
            }
          </div>
        </div>
      </div>

      {/* Create Payment Form */}
      {showCreateForm && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Create Recurring Payment</h2>
            <button
              onClick={() => setShowCreateForm(false)}
              className="text-gray-400 hover:text-gray-600"
            >
              ×
            </button>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Recipient Address *
              </label>
              <input
                type="text"
                value={formData.recipientAddress}
                onChange={(e) => setFormData({...formData, recipientAddress: e.target.value})}
                placeholder="GXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Recipient Name
              </label>
              <input
                type="text"
                value={formData.recipientName}
                onChange={(e) => setFormData({...formData, recipientName: e.target.value})}
                placeholder="Optional"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Amount *
              </label>
              <input
                type="number"
                value={formData.amount}
                onChange={(e) => setFormData({...formData, amount: e.target.value})}
                placeholder="0.00"
                step="0.01"
                min="0.01"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Frequency
              </label>
              <select
                value={`${formData.frequency.type}-${formData.frequency.interval}`}
                onChange={(e) => {
                  const [type, interval] = e.target.value.split('-')
                  setFormData({
                    ...formData, 
                    frequency: { 
                      type: type as RecurrenceFrequency['type'], 
                      interval: parseInt(interval) 
                    }
                  })
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="daily-1">Daily</option>
                <option value="weekly-1">Weekly</option>
                <option value="monthly-1">Monthly</option>
                <option value="monthly-2">Every 2 months</option>
                <option value="monthly-3">Every 3 months</option>
                <option value="monthly-6">Every 6 months</option>
                <option value="monthly-12">Yearly</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                placeholder="Optional description for this recurring payment"
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Maximum Executions
              </label>
              <input
                type="number"
                value={formData.maxExecutions}
                onChange={(e) => setFormData({...formData, maxExecutions: e.target.value})}
                placeholder="Optional"
                min="1"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                End After Date
              </label>
              <input
                type="date"
                value={formData.endAfterDate}
                onChange={(e) => setFormData({...formData, endAfterDate: e.target.value})}
                min={new Date().toISOString().split('T')[0]}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-3">
            <button
              onClick={() => setShowCreateForm(false)}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleCreatePayment}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Create Payment
            </button>
          </div>
        </div>
      )}

      {/* Payments List */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-xl font-semibold mb-4">Payment History</h2>
        
        {payments.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <DollarSign className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p>No recurring payments set up</p>
            <p className="text-sm mt-1">Create your first recurring payment to get started</p>
          </div>
        ) : (
          <div className="space-y-3">
            {payments.map(payment => (
              <div key={payment.id} className={`border rounded-lg p-4 ${getStatusColor(payment.status)}`}>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      {getStatusIcon(payment.status)}
                      <h3 className="font-semibold">
                        {formatCurrency(payment.amount, payment.currency)} • {payment.frequency.type}
                      </h3>
                    </div>
                    
                    <div className="text-sm text-gray-600 space-y-1">
                      <p>
                        <strong>To:</strong> {payment.recipientName || payment.recipientAddress}
                      </p>
                      {payment.description && (
                        <p><strong>Description:</strong> {payment.description}</p>
                      )}
                      <p>
                        <strong>Next execution:</strong> {formatDate(payment.nextExecutionDate)}
                      </p>
                      <p>
                        <strong>Total executed:</strong> {payment.totalExecutions} times
                      </p>
                      <p>
                        <strong>Total amount:</strong> {formatCurrency(payment.totalAmount, payment.currency)}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    {payment.status === 'active' && (
                      <button
                        onClick={() => handlePausePayment(payment.id)}
                        className="p-2 hover:bg-yellow-100 rounded transition-colors"
                        title="Pause payment"
                      >
                        <Pause className="w-4 h-4 text-yellow-600" />
                      </button>
                    )}
                    
                    {payment.status === 'paused' && (
                      <button
                        onClick={() => handleResumePayment(payment.id)}
                        className="p-2 hover:bg-green-100 rounded transition-colors"
                        title="Resume payment"
                      >
                        <Play className="w-4 h-4 text-green-600" />
                      </button>
                    )}
                    
                    {(payment.status === 'active' || payment.status === 'paused') && (
                      <button
                        onClick={() => handleCancelPayment(payment.id)}
                        className="p-2 hover:bg-red-100 rounded transition-colors"
                        title="Cancel payment"
                      >
                        <Trash2 className="w-4 h-4 text-red-600" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
