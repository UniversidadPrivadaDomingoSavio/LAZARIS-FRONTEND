interface StatCardProps {
  label: string
  value: string
  trend: string
}

export default function StatCard({ label, value, trend }: StatCardProps) {
  return (
    <div className="flex flex-col justify-center rounded-[2rem] border border-gray-100 bg-white p-5 shadow-sm transition-shadow hover:shadow-md sm:p-6">
      <span className="mb-2 text-sm font-medium text-gray-500">{label}</span>
      <div className="flex items-end justify-between gap-2">
        <span className="text-2xl font-bold text-gray-900 sm:text-3xl">{value}</span>
        <span className="rounded-full bg-gray-100 px-3 py-1 text-sm font-bold text-gray-800">
          {trend}
        </span>
      </div>
    </div>
  )
}
