export interface RecurringPayment {
  id: string
  userId: string
  recipientAddress: string
  recipientName?: string
  amount: number
  currency: string
  frequency: RecurrenceFrequency
  nextExecutionDate: Date
  lastExecutionDate?: Date
  status: 'active' | 'paused' | 'cancelled' | 'failed'
  totalExecutions: number
  totalAmount: number
  createdAt: Date
  updatedAt: Date
  description?: string
  maxExecutions?: number
  endAfterDate?: Date
}

export interface RecurrenceFrequency {
  type: 'daily' | 'weekly' | 'monthly'
  interval: number
  dayOfWeek?: number // 0-6 for weekly
  dayOfMonth?: number // 1-31 for monthly
}

export interface PaymentExecution {
  id: string
  recurringPaymentId: string
  amount: number
  currency: string
  executedAt: Date
  status: 'success' | 'failed' | 'pending'
  transactionHash?: string
  errorMessage?: string
  fee: number
}

export interface PaymentNotification {
  id: string
  userId: string
  type: 'execution_success' | 'execution_failed' | 'insufficient_balance' | 'paused' | 'cancelled'
  recurringPaymentId: string
  message: string
  timestamp: Date
  read: boolean
}

export interface InsufficientBalanceWarning {
  recurringPaymentId: string
  amount: number
  currency: string
  nextExecutionDate: Date
  currentBalance: number
  requiredBalance: number
  warningSent: boolean
}

class RecurringPaymentService {
  private payments: Map<string, RecurringPayment> = new Map()
  private executions: Map<string, PaymentExecution[]> = new Map()
  private notifications: PaymentNotification[] = []
  private warnings: Map<string, InsufficientBalanceWarning> = new Map()
  private schedulerInterval: NodeJS.Timeout | null = null
  private readonly SCHEDULER_INTERVAL = 60000 // Check every minute

  constructor() {
    this.loadStoredData()
    this.startScheduler()
  }

  private loadStoredData() {
    try {
      const storedPayments = localStorage.getItem('recurring_payments')
      const storedExecutions = localStorage.getItem('payment_executions')
      const storedNotifications = localStorage.getItem('payment_notifications')
      
      if (storedPayments) {
        const payments = JSON.parse(storedPayments)
        payments.forEach((payment: any) => {
          this.payments.set(payment.id, {
            ...payment,
            nextExecutionDate: new Date(payment.nextExecutionDate),
            createdAt: new Date(payment.createdAt),
            updatedAt: new Date(payment.updatedAt),
            lastExecutionDate: payment.lastExecutionDate ? new Date(payment.lastExecutionDate) : undefined,
            endAfterDate: payment.endAfterDate ? new Date(payment.endAfterDate) : undefined
          })
        })
      }
      
      if (storedExecutions) {
        const executions = JSON.parse(storedExecutions)
        Object.entries(executions).forEach(([paymentId, paymentExecutions]: [string, any]) => {
          this.executions.set(paymentId, paymentExecutions.map((exec: any) => ({
            ...exec,
            executedAt: new Date(exec.executedAt)
          })))
        })
      }
      
      if (storedNotifications) {
        this.notifications = JSON.parse(storedNotifications).map((notif: any) => ({
          ...notif,
          timestamp: new Date(notif.timestamp)
        }))
      }
    } catch (error) {
      console.warn('Failed to load recurring payment data:', error)
    }
  }

  private saveData() {
    try {
      localStorage.setItem('recurring_payments', JSON.stringify(Array.from(this.payments.values())))
      localStorage.setItem('payment_executions', JSON.stringify(Object.fromEntries(this.executions)))
      localStorage.setItem('payment_notifications', JSON.stringify(this.notifications))
    } catch (error) {
      console.warn('Failed to save recurring payment data:', error)
    }
  }

  private startScheduler() {
    this.schedulerInterval = setInterval(() => {
      this.checkAndExecutePayments()
    }, this.SCHEDULER_INTERVAL)
  }

  private async checkAndExecutePayments() {
    const now = new Date()
    
    for (const payment of this.payments.values()) {
      if (payment.status !== 'active') continue
      
      // Check if payment is due
      if (now >= payment.nextExecutionDate) {
        await this.executePayment(payment)
      }
      
      // Check for insufficient balance warnings (24 hours before execution)
      const warningTime = new Date(payment.nextExecutionDate.getTime() - 24 * 60 * 60 * 1000)
      if (now >= warningTime && !this.warnings.has(payment.id)) {
        await this.checkBalanceAndSendWarning(payment)
      }
    }
  }

  private async checkBalanceAndSendWarning(payment: RecurringPayment) {
    try {
      // Simulate balance check (in real app, this would query wallet balance)
      const currentBalance = Math.random() * 10000 // Random balance for demo
      const requiredBalance = payment.amount + (payment.amount * 0.01) // Amount + estimated fee
      
      if (currentBalance < requiredBalance) {
        const warning: InsufficientBalanceWarning = {
          recurringPaymentId: payment.id,
          amount: payment.amount,
          currency: payment.currency,
          nextExecutionDate: payment.nextExecutionDate,
          currentBalance,
          requiredBalance,
          warningSent: true
        }
        
        this.warnings.set(payment.id, warning)
        
        await this.createNotification({
          userId: payment.userId,
          type: 'insufficient_balance',
          recurringPaymentId: payment.id,
          message: `Insufficient balance for recurring payment of ${payment.amount} ${payment.currency}. Current balance: ${currentBalance.toFixed(2)} ${payment.currency}, Required: ${requiredBalance.toFixed(2)} ${payment.currency}`
        })
      }
    } catch (error) {
      console.error('Failed to check balance:', error)
    }
  }

  private async executePayment(payment: RecurringPayment) {
    try {
      // Simulate payment execution
      const executionId = `exec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      const transactionHash = `tx_${Date.now()}_${Math.random().toString(36).substr(2, 16)}`
      const fee = payment.amount * 0.01 // 1% fee
      
      const execution: PaymentExecution = {
        id: executionId,
        recurringPaymentId: payment.id,
        amount: payment.amount,
        currency: payment.currency,
        executedAt: new Date(),
        status: 'success',
        transactionHash,
        fee
      }

      // Update payment execution history
      const executions = this.executions.get(payment.id) || []
      executions.push(execution)
      this.executions.set(payment.id, executions)

      // Update payment details
      payment.lastExecutionDate = new Date()
      payment.totalExecutions += 1
      payment.totalAmount += payment.amount
      payment.updatedAt = new Date()

      // Calculate next execution date
      this.updateNextExecutionDate(payment)

      // Check if payment should end
      if (this.shouldEndPayment(payment)) {
        payment.status = 'cancelled'
        await this.createNotification({
          userId: payment.userId,
          type: 'cancelled',
          recurringPaymentId: payment.id,
          message: `Recurring payment completed after ${payment.totalExecutions} executions`
        })
      }

      // Create success notification
      await this.createNotification({
        userId: payment.userId,
        type: 'execution_success',
        recurringPaymentId: payment.id,
        message: `Recurring payment of ${payment.amount} ${payment.currency} executed successfully. Transaction: ${transactionHash}`
      })

      this.saveData()

    } catch (error) {
      // Handle failed execution
      const execution: PaymentExecution = {
        id: `exec_failed_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        recurringPaymentId: payment.id,
        amount: payment.amount,
        currency: payment.currency,
        executedAt: new Date(),
        status: 'failed',
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
        fee: 0
      }

      const executions = this.executions.get(payment.id) || []
      executions.push(execution)
      this.executions.set(payment.id, executions)

      payment.status = 'failed'
      payment.updatedAt = new Date()

      await this.createNotification({
        userId: payment.userId,
        type: 'execution_failed',
        recurringPaymentId: payment.id,
        message: `Recurring payment failed: ${execution.errorMessage}`
      })

      this.saveData()
    }
  }

  private updateNextExecutionDate(payment: RecurringPayment) {
    const now = new Date()
    let nextDate: Date

    switch (payment.frequency.type) {
      case 'daily':
        nextDate = new Date(now.getTime() + payment.frequency.interval * 24 * 60 * 60 * 1000)
        break
      case 'weekly':
        nextDate = new Date(now.getTime() + payment.frequency.interval * 7 * 24 * 60 * 60 * 1000)
        break
      case 'monthly':
        nextDate = new Date(now)
        nextDate.setMonth(nextDate.getMonth() + payment.frequency.interval)
        break
      default:
        nextDate = new Date(now.getTime() + 24 * 60 * 60 * 1000) // Default to 1 day
    }

    payment.nextExecutionDate = nextDate
  }

  private shouldEndPayment(payment: RecurringPayment): boolean {
    if (payment.maxExecutions && payment.totalExecutions >= payment.maxExecutions) {
      return true
    }
    
    if (payment.endAfterDate && new Date() >= payment.endAfterDate) {
      return true
    }
    
    return false
  }

  private async createNotification(notificationData: Omit<PaymentNotification, 'id' | 'timestamp' | 'read'>) {
    const notification: PaymentNotification = {
      id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      ...notificationData,
      timestamp: new Date(),
      read: false
    }

    this.notifications.unshift(notification)
    
    // Keep only last 100 notifications
    if (this.notifications.length > 100) {
      this.notifications = this.notifications.slice(0, 100)
    }

    this.saveData()
  }

  // Public API methods
  public async createRecurringPayment(paymentData: Omit<RecurringPayment, 'id' | 'totalExecutions' | 'totalAmount' | 'createdAt' | 'updatedAt' | 'status'>): Promise<ReurringPayment> {
    const payment: RecurringPayment = {
      id: `payment_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      ...paymentData,
      totalExecutions: 0,
      totalAmount: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
      status: 'active'
    }

    this.payments.set(payment.id, payment)
    this.saveData()

    return payment
  }

  public getRecurringPayments(userId?: string): RecurringPayment[] {
    const payments = Array.from(this.payments.values())
    return userId ? payments.filter(p => p.userId === userId) : payments
  }

  public getPayment(paymentId: string): RecurringPayment | undefined {
    return this.payments.get(paymentId)
  }

  public async updateRecurringPayment(paymentId: string, updates: Partial<RecurringPayment>): Promise<boolean> {
    const payment = this.payments.get(paymentId)
    if (!payment) return false

    Object.assign(payment, updates, { updatedAt: new Date() })
    this.saveData()
    return true
  }

  public async pauseRecurringPayment(paymentId: string): Promise<boolean> {
    const payment = this.payments.get(paymentId)
    if (!payment) return false

    payment.status = 'paused'
    payment.updatedAt = new Date()

    await this.createNotification({
      userId: payment.userId,
      type: 'paused',
      recurringPaymentId: payment.id,
      message: `Recurring payment paused`
    })

    this.saveData()
    return true
  }

  public async resumeRecurringPayment(paymentId: string): Promise<boolean> {
    const payment = this.payments.get(paymentId)
    if (!payment) return false

    payment.status = 'active'
    payment.updatedAt = new Date()
    this.updateNextExecutionDate(payment)

    this.saveData()
    return true
  }

  public async cancelRecurringPayment(paymentId: string): Promise<boolean> {
    const payment = this.payments.get(paymentId)
    if (!payment) return false

    payment.status = 'cancelled'
    payment.updatedAt = new Date()

    await this.createNotification({
      userId: payment.userId,
      type: 'cancelled',
      recurringPaymentId: payment.id,
      message: `Recurring payment cancelled`
    })

    this.saveData()
    return true
  }

  public getPaymentExecutions(paymentId: string): PaymentExecution[] {
    return this.executions.get(paymentId) || []
  }

  public getNotifications(userId?: string): PaymentNotification[] {
    const notifications = this.notifications.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
    return userId ? notifications.filter(n => n.userId === userId) : notifications
  }

  public markNotificationAsRead(notificationId: string): boolean {
    const notification = this.notifications.find(n => n.id === notificationId)
    if (notification) {
      notification.read = true
      this.saveData()
      return true
    }
    return false
  }

  public validateRecipientAddress(address: string): boolean {
    // Basic Stellar address validation
    return /^G[A-Z0-9]{56}$/.test(address)
  }

  public stopScheduler() {
    if (this.schedulerInterval) {
      clearInterval(this.schedulerInterval)
      this.schedulerInterval = null
    }
  }
}

export const recurringPaymentService = new RecurringPaymentService()
