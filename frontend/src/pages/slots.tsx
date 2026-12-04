import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ru } from 'react-day-picker/locale'
import { meetingTypesSlots, meetingsCreate, type Slot } from '@/api/client'
import { formatMoscow } from '@/lib/date'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const MOSCOW_DAY = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Moscow',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const WINDOW_DAYS = 14

export function SlotsPage() {
  const { typeId } = useParams()
  const [slots, setSlots] = useState<Slot[]>([])
  const [selectedDay, setSelectedDay] = useState<Date | undefined>(new Date())
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [booked, setBooked] = useState<Slot | null>(null)

  useEffect(() => {
    if (typeId) {
      void meetingTypesSlots(typeId).then((res) => {
        if (res.status === 200) {
          setSlots(res.data)
        }
      })
    }
  }, [typeId])

  const byDay = useMemo(() => {
    const map = new Map<string, Slot[]>()
    for (const slot of slots) {
      const day = MOSCOW_DAY.format(new Date(slot.startsAt))
      map.set(day, [...(map.get(day) ?? []), slot])
    }
    return map
  }, [slots])

  const windowEnd = useMemo(
    () => new Date(Date.now() + WINDOW_DAYS * 24 * 60 * 60 * 1000),
    [],
  )

  const today = useMemo(() => new Date(), [])

  const daySlots = selectedDay
    ? byDay.get(MOSCOW_DAY.format(selectedDay)) ?? []
    : []

  async function book(slot: Slot) {
    if (!typeId) {
      return
    }
    if (name.trim().length === 0) {
      setError('Введите имя, чтобы записаться')
      return
    }
    const res = await meetingsCreate({
      meetingTypeId: typeId,
      startsAt: slot.startsAt,
      guestName: name.trim(),
    })
    if (res.status !== 201) {
      setError(res.data.message)
      return
    }
    setError(null)
    setBooked(slot)
  }

  if (booked) {
    return (
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-2xl font-semibold">Вы записаны</h1>
        <p className="text-muted-foreground">
          Встреча назначена на {formatMoscow(booked.startsAt)} (Москва).
        </p>
        <Link
          to="/"
          className="text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          На главную
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-6">
      <h1 className="text-2xl font-semibold">Выберите время</h1>
      <div className="flex flex-col gap-6 sm:flex-row">
        <Calendar
          mode="single"
          locale={ru}
          selected={selectedDay}
          onSelect={setSelectedDay}
          disabled={[{ before: today }, { after: windowEnd }]}
          className="self-start rounded-md border"
        />
        <div className="flex flex-1 flex-col gap-4">
          <div className="grid grid-cols-3 gap-2">
            {daySlots.length === 0 ? (
              <p className="col-span-3 text-sm text-muted-foreground">
                На этот день слотов нет.
              </p>
            ) : (
              daySlots.map((slot) => (
                <Button
                  key={slot.id}
                  variant={slot.status === 'busy' ? 'ghost' : 'outline'}
                  disabled={slot.status === 'busy'}
                  onClick={() => void book(slot)}
                >
                  {new Date(slot.startsAt).toLocaleTimeString('ru-RU', {
                    timeZone: 'Europe/Moscow',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Button>
              ))
            )}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="guestName">Ваше имя</Label>
            <Input
              id="guestName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Как к вам обращаться"
            />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <p className="text-xs text-muted-foreground">
            Серые кнопки уже заняты. Часы владельца: 09:00–18:00 по Москве.
          </p>
        </div>
      </div>
    </div>
  )
}
