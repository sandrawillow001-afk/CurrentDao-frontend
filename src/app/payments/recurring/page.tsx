import { RecurringPaymentManager } from '@/components/payments/RecurringPaymentManager'

export default function RecurringPaymentsPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Recurring Payments
          </h1>
          <p className="text-gray-600">
            Set up automated scheduled payments for energy subscriptions or regular transfers
          </p>
        </div>

        <RecurringPaymentManager />
      </div>
    </div>
  )
}
