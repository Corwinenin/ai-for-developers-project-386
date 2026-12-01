import { CalendarClock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ThemeToggle } from '@/components/theme-toggle'

const features = [
  'Выбор типа встречи и удобного времени.',
  'Быстрая запись на свободный слот.',
  'Управление типами встреч и просмотр предстоящих записей в админке.',
]

function App() {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex items-center justify-between border-b px-6 py-4">
        <div className="flex items-center gap-2 font-semibold">
          <CalendarClock className="size-5" />
          <span>Запись на звонок</span>
        </div>
        <nav className="flex items-center gap-2">
          <a href="#" className="text-sm text-muted-foreground hover:text-foreground">
            Записаться
          </a>
          <ThemeToggle />
        </nav>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center gap-8 p-6">
        <div className="flex max-w-xl flex-col items-center gap-4 text-center">
          <h1 className="text-3xl font-semibold">Запись на звонок</h1>
          <p className="text-muted-foreground">
            Выберите тип встречи и удобное время, чтобы записаться на звонок.
          </p>
          <Button size="lg">Записаться</Button>
        </div>

        <Card className="w-full max-w-xl">
          <CardHeader>
            <CardTitle>Возможности</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
              {features.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}

export default App
