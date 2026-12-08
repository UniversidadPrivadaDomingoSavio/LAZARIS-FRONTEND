import type { ReactNode } from 'react'

interface CardProps {
  title: string
  action?: ReactNode
  className?: string
  children?: ReactNode
}

/** Contenedor vacío con título: pon tu gráfico, tabla, etc. como children. */
export default function Card({ title, action, className = '', children }: CardProps) {
  return (
    <section
      className={`min-h-[320px] rounded-[2.5rem] border border-gray-100 bg-white p-6 shadow-sm sm:p-8 ${className}`}
    >
      <div className="mb-6 flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-gray-900">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}
