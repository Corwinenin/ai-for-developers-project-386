import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  meetingTypesList,
  meetingsList,
  type Meeting,
  type MeetingType,
} from '@/api/client'
import { moscowDayLabel, slotSpan } from '@/lib/date'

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
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Предстоящие события</h1>
        <Link
          to="/admin"
          className="text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          Типы встреч
        </Link>
      </div>
      {meetings.length === 0 ? (
        <p className="text-sm text-muted-foreground">Предстоящих встреч пока нет.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {meetings.map((meeting) => (
            <div
              key={meeting.id}
              className="flex flex-col gap-1 rounded-lg border px-4 py-3"
            >
              <p className="font-medium">{meeting.guestName}</p>
              <p className="text-sm text-muted-foreground">
                Слот: {moscowDayLabel(meeting.startsAt)},{' '}
                {slotSpan(meeting.startsAt, meeting.endsAt)} (
                {typeName(meeting.meetingTypeId)})
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
