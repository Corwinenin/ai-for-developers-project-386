import { type MeetingType } from '@/api/client'

/** Компактная строка типа встречи и длительности для экранов записи. */
export function TypeDurationLine({ type }: { type: MeetingType }) {
  return <p className="text-sm text-muted-foreground">{type.name} · {type.durationMinutes} мин</p>
}

/** Состояние, передаваемое между шагами записи через location.state. */
export interface BookingPass {
  guestName?: string
  day?: string
  slotStartsAt?: string
}
