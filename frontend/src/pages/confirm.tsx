import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { meetingTypesRead, meetingsCreate, type MeetingType } from '@/api/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { moscowDayLabel, slotRange } from '@/lib/date'

interface PassedState {
  guestName?: string
  day?: string
}

export function ConfirmPage() {
  const { typeId } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const passed = useLocation().state as PassedState | null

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
        <Button variant="outline" render={<Link to="/book" />}>
          К выбору времени
        </Button>
      </div>
    )
  }

  if (done) {
    return (
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-2xl font-semibold">Бронь подтверждена. До встречи!</h1>
        <p className="text-muted-foreground">
          Встреча: {moscowDayLabel(done)}, {slotRange(done, type?.durationMinutes ?? 30)}{' '}
          (Москва).
        </p>
        <Button render={<Link to="/book" />}>Забронировать еще</Button>
      </div>
    )
  }

  return (
    <div className="mx-auto grid w-full max-w-4xl flex-1 items-start gap-6 p-6 lg:grid-cols-[260px_1fr]">
      <Card>
        <CardHeader>
          <CardTitle>Информация</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 text-sm">
          <div>
            <p className="text-muted-foreground">Тип встречи</p>
            <p>{type?.name ?? '—'}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Выбранная дата</p>
            <p>{moscowDayLabel(slotStartsAt)}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Выбранное время</p>
            <p>{slotRange(slotStartsAt, type?.durationMinutes ?? 30)}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Длительность встречи</p>
            <p>{type ? `${type.durationMinutes} мин` : '—'}</p>
          </div>
        </CardContent>
      </Card>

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
  )
}
