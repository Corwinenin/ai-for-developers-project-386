import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { meetingTypesRead, meetingsCreate, type MeetingType } from '@/api/client'
import { InfoPanel, type BookingPass } from '@/components/booking'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { moscowDayLabel, moscowHM, slotRange } from '@/lib/date'

export function ConfirmPage() {
  const { typeId } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const passed = useLocation().state as BookingPass | null

  const [type, setType] = useState<MeetingType | null>(null)
  const [name, setName] = useState(passed?.guestName ?? '')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<string | null>(null)

  const slotStartsAt = params.get('slot')

  useEffect(() => {
    if (!typeId) {
      return
    }
    void meetingTypesRead(typeId).then((res) => {
      if (res.status === 200) {
        setType(res.data)
      }
    })
  }, [typeId])

  function back() {
    if (!typeId) {
      return
    }
    void navigate(`/book/${typeId}`, {
      state: {
        guestName: name,
        day: passed?.day,
        slotStartsAt: slotStartsAt ?? undefined,
      },
    })
  }

  async function submit() {
    if (!typeId || !slotStartsAt) {
      return
    }
    if (name.trim().length === 0) {
      setError('Введите имя, чтобы записаться')
      return
    }
    setBusy(true)
    setError(null)
    const res = await meetingsCreate({
      meetingTypeId: typeId,
      startsAt: slotStartsAt,
      guestName: name.trim(),
    })
    setBusy(false)
    if (res.status !== 201) {
      setError(res.data.message)
      return
    }
    setDone(res.data.startsAt)
  }

  if (!slotStartsAt) {
    return (
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-muted-foreground">Слот не выбран.</p>
        <Link to="/book" className={buttonVariants({ variant: 'outline' })}>
          К выбору времени
        </Link>
      </div>
    )
  }

  if (done) {
    return (
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-2xl font-semibold">Встреча подтверждена. До встречи!</h1>
        <p className="text-muted-foreground">
          {type
            ? `${moscowDayLabel(done)}, ${slotRange(done, type.durationMinutes)} (Москва).`
            : `${moscowHM(done)} (Москва).`}
        </p>
        <Link to="/book" className={buttonVariants()}>
          Записаться еще
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 p-6">
      <h1 className="text-2xl font-semibold">Запись на звонок</h1>
      <div className="grid items-start gap-6 lg:grid-cols-[260px_1fr]">
        <InfoPanel
          title="Информация"
          rows={
            type
              ? [
                  { label: 'Тип встречи', value: type.name },
                  { label: 'Выбранная дата', value: moscowDayLabel(slotStartsAt) },
                  {
                    label: 'Выбранное время',
                    value: slotRange(slotStartsAt, type.durationMinutes),
                  },
                  { label: 'Длительность встречи', value: `${type.durationMinutes} мин` },
                ]
              : [{ label: 'Загрузка', value: '…' }]
          }
        />

        <Card>
          <CardHeader>
            <CardTitle>Подтверждение записи</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="guestName">Имя</Label>
              <Input
                id="guestName"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Как к вам обращаться"
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="flex justify-between">
              <Button variant="ghost" onClick={back}>
                <ArrowLeft className="size-4" />
                Изменить
              </Button>
              <Button disabled={busy} onClick={() => void submit()}>
                Подтвердить запись
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
