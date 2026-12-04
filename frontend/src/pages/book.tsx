import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { meetingTypesList, type MeetingType } from '@/api/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export function BookPage() {
  const [types, setTypes] = useState<MeetingType[]>([])

  useEffect(() => {
    void meetingTypesList().then((res) => setTypes(res.data))
  }, [])

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-6">
      <h1 className="text-2xl font-semibold">Выберите тип встречи</h1>
      {types.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Пока нет ни одного типа встречи. Загляните позже.
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          {types.map((type) => (
            <Link key={type.id} to={`/book/${type.id}`} className="block">
              <Card className="transition-colors hover:bg-muted/50">
                <CardHeader>
                  <CardTitle>{type.name}</CardTitle>
                </CardHeader>
                <CardContent className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">
                    {type.description ?? '—'}
                  </p>
                  <span className="text-sm font-medium whitespace-nowrap">
                    {type.durationMinutes} мин
                  </span>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
