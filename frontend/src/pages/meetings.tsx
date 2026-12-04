import { useEffect, useState } from 'react'
import {
  meetingTypesList,
  meetingsList,
  type Meeting,
  type MeetingType,
} from '@/api/client'
import { formatMoscow } from '@/lib/date'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

export function MeetingsPage() {
  const [meetings, setMeetings] = useState<Meeting[]>([])
  const [types, setTypes] = useState<MeetingType[]>([])

  useEffect(() => {
    void meetingsList().then((res) => setMeetings(res.data))
    void meetingTypesList().then((res) => setTypes(res.data))
  }, [])

  const typeName = (id: string) =>
    types.find((type) => type.id === id)?.name ?? '—'

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-6">
      <h1 className="text-2xl font-semibold">Встречи</h1>
      {meetings.length === 0 ? (
        <p className="text-sm text-muted-foreground">Предстоящих встреч пока нет.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Начало</TableHead>
              <TableHead>Тип</TableHead>
              <TableHead>Гость</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {meetings.map((meeting) => (
              <TableRow key={meeting.id}>
                <TableCell>{formatMoscow(meeting.startsAt)}</TableCell>
                <TableCell className="text-muted-foreground">
                  {typeName(meeting.meetingTypeId)}
                </TableCell>
                <TableCell>{meeting.guestName}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  )
}
