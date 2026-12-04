import { useEffect, useState } from 'react'
import {
  meetingTypesList,
  meetingsList,
  type Meeting,
  type MeetingType,
} from '@/api/client'
import { formatMoscow, slotRange } from '@/lib/date'

export function MeetingsPage() {
  const [meetings, setMeetings] = useState<Meeting[]>([])
  const [types, setTypes] = useState<MeetingType[]>([])

  useEffect(() => {
    void meetingsList().then((res) => {
      if (res.status === 200) {
        setMeetings(res.data)
      }
    })
    void meetingTypesList().then((res) => {
      if (res.status === 200) {
        setTypes(res.data)
      }
    })
  }, [])

  const typeName = (id: string) => types.find((t) => t.id === id)?.name ?? '—'

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-6">
      <h1 className="text-2xl font-semibold">Предстоящие события</h1>
      {meetings.length === 0 ? (
        <p className="text-sm text-muted-foreground">Предстоящих встреч пока нет.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {meetings.map((meeting) => {
            const duration =
              types.find((t) => t.id === meeting.meetingTypeId)?.durationMinutes ?? 30
            return (
              <div
                key={meeting.id}
                className="flex flex-col gap-1 rounded-lg border px-4 py-3"
              >
                <p className="font-medium">{meeting.guestName}</p>
                <p className="text-sm text-muted-foreground">
                  Слот: {formatMoscow(meeting.startsAt)} —{' '}
                  {slotRange(meeting.startsAt, duration)} ({typeName(meeting.meetingTypeId)})
                </p>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
