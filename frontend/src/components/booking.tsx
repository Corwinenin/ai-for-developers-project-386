import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

/** Состояние, передаваемое между шагами записи через location.state. */
export interface BookingPass {
  guestName?: string
  day?: string
  slotStartsAt?: string
}

export function InfoPanel({
  title,
  rows,
}: {
  title: string
  rows: Array<{ label: string; value: string }>
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        {rows.map((row) => (
          <div key={row.label}>
            <p className="text-muted-foreground">{row.label}</p>
            <p>{row.value}</p>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
