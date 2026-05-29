import { ReactNode } from 'react'

interface Props {
  title: string
  icon?: string
  children: ReactNode
}

export default function ReportSection({ title, icon, children }: Props) {
  return (
    <div className="report-section-block">
      <h2 className="report-section-title">
        {icon && <span>{icon}</span>}
        {title}
      </h2>
      {children}
    </div>
  )
}
