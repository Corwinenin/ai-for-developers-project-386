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
import { InfoPanel, type BookingPass } from '@/components/booking'
import { Button, buttonVariants } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
  calendarDayKey,
  calendarDayLabel,
  moscowDateAsLocal,
  moscowDayKey,
  slotRange,
} from '@/lib/date'

const WINDOW_DAYS = 14

export function SlotsPage() {
  const { typeId } = useParams()
  const navigate = useNavigate()
  const passed = useLocation().state as BookingPass | null

  const [type, setType] = useState<MeetingType | null>(null)
  const [slots, setSlots] = useState<Slot[]>([])
  const [selectedDay, setSelectedDay] = useState<Date | undefined>(() =>
    passed?.day ? new Date(`${passed.day}T00:00:00`) : moscowDateAsLocal(new Date()),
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
    const key = moscowDayKey(slot.startsAt)
    byDay.set(key, [...(byDay.get(key) ?? []), slot])
  }

  const daySlots = selectedDay ? byDay.get(calendarDayKey(selectedDay)) ?? [] : []
  const freeCount = daySlots.filter((s) => s.status === 'free').length
  const [today] = useState(() => moscowDateAsLocal(new Date()))
  const [windowEnd] = useState(() => {
    const end = moscowDateAsLocal(new Date())
    end.setDate(end.getDate() + WINDOW_DAYS - 1)
    return end
  })

  function proceed() {
    if (!typeId || !selectedSlot) {
      return
    }
    void navigate(`/book/${typeId}/confirm?slot=${encodeURIComponent(selectedSlot.startsAt)}`, {
      state: { guestName, day: selectedDay ? calendarDayKey(selectedDay) : undefined },
    })
  }

  if (!type) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <p className="text-sm text-muted-foreground">Загрузка…</p>
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-6">
      <h1 className="text-2xl font-semibold">Запись на звонок</h1>
      <div className="grid items-start gap-6 lg:grid-cols-[260px_1fr_320px]">
        <InfoPanel
          title="Информация"
          rows={[
            { label: 'Тип встречи', value: type.name },
            {
              label: 'Выбранная дата',
              value: selectedDay ? calendarDayLabel(selectedDay) : 'Дата не выбрана',
            },
            {
              label: 'Выбранное время',
              value: selectedSlot
                ? slotRange(selectedSlot.startsAt, type.durationMinutes)
                : 'Время не выбрано',
            },
            { label: 'Длительность встречи', value: `${type.durationMinutes} мин` },
            {
              label: 'Свободно',
              value: selectedDay ? `${freeCount} из ${daySlots.length}` : '—',
            },
          ]}
        />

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
                    aria-label={`${slotRange(slot.startsAt, type.durationMinutes)} ${busy ? 'Занято' : 'Свободно'}`}
                    onClick={() => setSelectedSlot(slot)}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 text-sm transition-colors ${
                      busy
                        ? 'border-border bg-muted/50 text-muted-foreground'
                        : active
                          ? 'border-primary bg-primary/10 text-foreground'
                          : 'border-border hover:bg-muted/50'
                    }`}
                  >
                    <span>{slotRange(slot.startsAt, type.durationMinutes)}</span>
                    <span>{busy ? 'Занято' : 'Свободно'}</span>
                  </button>
                )
              })}
            </div>
          )}
          <div className="mt-auto flex justify-end gap-2">
            <Link to="/book" className={buttonVariants({ variant: 'outline' })}>
              <ArrowLeft className="size-4" />
              Назад
            </Link>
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
