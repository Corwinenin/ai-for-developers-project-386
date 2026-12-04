import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ru } from 'react-day-picker/locale'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import {
  meetingTypesRead,
  meetingTypesSlots,
  type MeetingType,
  type Slot,
} from '@/api/client'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { moscowDayLabel, slotRange } from '@/lib/date'

const MOSCOW_KEY = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Moscow',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const WINDOW_DAYS = 14

interface PassedState {
  guestName?: string
  day?: string
  slotStartsAt?: string
}

function dayKeyOf(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function SlotsPage() {
  const { typeId } = useParams()
  const navigate = useNavigate()
  const passed = useLocation().state as PassedState | null

  const [type, setType] = useState<MeetingType | null>(null)
  const [slots, setSlots] = useState<Slot[]>([])
  const [selectedDay, setSelectedDay] = useState<Date | undefined>(() =>
    passed?.day ? new Date(`${passed.day}T00:00:00`) : new Date(),
  )
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(
    passed?.slotStartsAt
      ? { id: 'passed', startsAt: passed.slotStartsAt, status: 'free' }
      : null,
  )
  const [guestName] = useState(passed?.guestName ?? '')

  useEffect(() => {
    if (!typeId) {
      return
    }
    void meetingTypesRead(typeId).then((res) => {
      if (res.status === 200) {
        setType(res.data)
      } else {
        void navigate('/book', { replace: true })
      }
    })
    void meetingTypesSlots(typeId).then((res) => {
      if (res.status === 200) {
        setSlots(res.data)
      }
    })
  }, [typeId, navigate])

  const byDay = new Map<string, Slot[]>()
  for (const slot of slots) {
    const key = MOSCOW_KEY.format(new Date(slot.startsAt))
    byDay.set(key, [...(byDay.get(key) ?? []), slot])
  }

  const daySlots = selectedDay ? byDay.get(dayKeyOf(selectedDay)) ?? [] : []
  const freeCount = daySlots.filter((s) => s.status === 'free').length
  const [windowEnd] = useState(
    () => new Date(Date.now() + WINDOW_DAYS * 24 * 60 * 60 * 1000),
  )
  const [today] = useState(() => new Date())

  function proceed() {
    if (!typeId || !selectedSlot) {
      return
    }
    void navigate(`/book/${typeId}/confirm?slot=${encodeURIComponent(selectedSlot.startsAt)}`, {
      state: { guestName, day: selectedDay ? dayKeyOf(selectedDay) : undefined },
    })
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-6">
      <div className="grid items-start gap-6 lg:grid-cols-[260px_1fr_320px]">
        <Card>
          <CardHeader>
            <CardTitle>Запись на звонок</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            <div>
              <p className="text-muted-foreground">Тип встречи</p>
              <p>{type?.name ?? '—'}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Выбранная дата</p>
              <p>
                {selectedDay && daySlots.length > 0
                  ? moscowDayLabel(daySlots[0].startsAt)
                  : 'Дата не выбрана'}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Выбранное время</p>
              <p>
                {selectedSlot
                  ? slotRange(selectedSlot.startsAt, type?.durationMinutes ?? 30)
                  : 'Время не выбрано'}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Длительность встречи</p>
              <p>{type ? `${type.durationMinutes} мин` : '—'}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Свободно</p>
              <p>{selectedDay ? `${freeCount} из ${daySlots.length}` : '—'}</p>
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-muted-foreground">Календарь</p>
          <Calendar
            mode="single"
            locale={ru}
            selected={selectedDay}
            onSelect={setSelectedDay}
            disabled={[{ before: today }, { after: windowEnd }]}
            className="justify-self-start rounded-md border"
          />
          <p className="text-xs text-muted-foreground">
            Часы владельца: 09:00–18:00 (Москва)
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <p className="text-sm font-medium text-muted-foreground">Статус слотов</p>
          {!selectedDay ? (
            <p className="text-sm text-muted-foreground">Выберите дату в календаре.</p>
          ) : daySlots.length === 0 ? (
            <p className="text-sm text-muted-foreground">Нет слотов на этот день.</p>
          ) : (
            <div className="flex max-h-[420px] flex-col gap-2 overflow-y-auto">
              {daySlots.map((slot) => {
                const busy = slot.status === 'busy'
                const active = selectedSlot?.startsAt === slot.startsAt
                return (
                  <button
                    key={slot.id}
                    type="button"
                    disabled={busy}
                    onClick={() => setSelectedSlot(slot)}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 text-sm transition-colors ${
                      busy
                        ? 'border-border bg-muted/50 text-muted-foreground'
                        : active
                          ? 'border-primary bg-primary/10 text-foreground'
                          : 'border-border hover:bg-muted/50'
                    }`}
                  >
                    <span>{slotRange(slot.startsAt, type?.durationMinutes ?? 30)}</span>
                    <span>{busy ? 'Занято' : 'Свободно'}</span>
                  </button>
                )
              })}
            </div>
          )}
          <div className="mt-auto flex justify-end gap-2">
            <Button variant="outline" render={<Link to="/book" />}>
              <ArrowLeft className="size-4" />
              Назад
            </Button>
            <Button disabled={!selectedSlot} onClick={proceed}>
              Продолжить
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
