import { useEffect, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import {
  meetingTypesCreate,
  meetingTypesDelete,
  meetingTypesList,
  meetingTypesUpdate,
  type MeetingType,
} from '@/api/client'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'

interface FormState {
  name: string
  description: string
  durationMinutes: string
}

const emptyForm: FormState = { name: '', description: '', durationMinutes: '30' }

export function AdminPage() {
  const [types, setTypes] = useState<MeetingType[]>([])
  const [editing, setEditing] = useState<MeetingType | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [formError, setFormError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<MeetingType | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  async function reload() {
    const res = await meetingTypesList()
    setTypes(res.data)
  }

  useEffect(() => {
    // oxlint-disable-next-line -- reload ожидает await до setState
    void reload()
  }, [])

  function openCreate() {
    setEditing(null)
    setForm(emptyForm)
    setFormError(null)
    setFormOpen(true)
  }

  function openEdit(type: MeetingType) {
    setEditing(type)
    setForm({
      name: type.name,
      description: type.description ?? '',
      durationMinutes: String(type.durationMinutes),
    })
    setFormError(null)
    setFormOpen(true)
  }

  async function submitForm() {
    const duration = Number(form.durationMinutes)
    if (form.name.length === 0) {
      setFormError('Название не может быть пустым')
      return
    }
    if (!Number.isInteger(duration) || duration <= 0) {
      setFormError('Длительность должна быть целым числом больше нуля')
      return
    }
    const body = {
      name: form.name,
      description: form.description.length > 0 ? form.description : undefined,
      durationMinutes: duration,
    }
    const res = editing
      ? await meetingTypesUpdate(editing.id, body)
      : await meetingTypesCreate(body)
    if (res.status !== 200 && res.status !== 201) {
      setFormError(res.data.message)
      return
    }
    setFormOpen(false)
    await reload()
  }

  async function submitDelete() {
    if (!deleting) {
      return
    }
    const res = await meetingTypesDelete(deleting.id)
    if (res.status === 409) {
      setDeleteError(res.data.message)
      return
    }
    setDeleting(null)
    setDeleteError(null)
    await reload()
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Типы встреч</h1>
        <Button onClick={openCreate}>
          <Plus /> Новый тип
        </Button>
      </div>

      {types.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Типов встреч пока нет. Создайте первый, чтобы гость мог записаться.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Название</TableHead>
              <TableHead>Описание</TableHead>
              <TableHead className="text-right">Длительность</TableHead>
              <TableHead className="w-24" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {types.map((type) => (
              <TableRow key={type.id}>
                <TableCell>{type.name}</TableCell>
                <TableCell className="text-muted-foreground">
                  {type.description ?? '—'}
                </TableCell>
                <TableCell className="text-right">{type.durationMinutes} мин</TableCell>
                <TableCell>
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(type)}>
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        setDeleting(type)
                        setDeleteError(null)
                      }}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Изменить тип встречи' : 'Новый тип встречи'}</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="name">Название</Label>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="description">Описание</Label>
              <Textarea
                id="description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="duration">Длительность, минут</Label>
              <Input
                id="duration"
                type="number"
                min={1}
                value={form.durationMinutes}
                onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
              />
            </div>
            {formError && <p className="text-sm text-destructive">{formError}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Отмена
            </Button>
            <Button onClick={() => void submitForm()}>
              {editing ? 'Сохранить' : 'Создать'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDeleting(null)
            setDeleteError(null)
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Удалить тип встречи «{deleting?.name}»?</DialogTitle>
          </DialogHeader>
          {deleteError ? (
            <p className="text-sm text-destructive">{deleteError}</p>
          ) : (
            <p className="text-sm text-muted-foreground">Действие нельзя отменить.</p>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDeleting(null)
                setDeleteError(null)
              }}
            >
              Отмена
            </Button>
            <Button variant="destructive" onClick={() => void submitDelete()}>
              Удалить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
