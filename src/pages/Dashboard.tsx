import Card from '../components/ui/Card'
import StatCard from '../components/ui/StatCard'

const stats = [
  { label: 'Total Views', value: '12,450', trend: '+14%' },
  { label: 'Active Users', value: '3,210', trend: '+5%' },
  { label: 'New Signups', value: '842', trend: '-2%' },
  { label: 'Bounce Rate', value: '42%', trend: '+1%' },
]

export default function Dashboard() {
  return (
    <>
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Dashboard</h1>
        <p className="mt-1 text-gray-500">Welcome back. Here is your overview.</p>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 2xl:grid-cols-4">
        {stats.map((s) => (
          <StatCard key={s.label} {...s} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 2xl:grid-cols-3">
        <Card
          title="Revenue Overview"
          className="2xl:col-span-2"
          action={
            <button
              type="button"
              className="rounded-full bg-gray-100 px-4 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-200"
            >
              This Year
            </button>
          }
        >
          {/* Contenido vacío */}
        </Card>

        <Card title="Recent Activity">{/* Contenido vacío */}</Card>
      </div>
    </>
  )
}
