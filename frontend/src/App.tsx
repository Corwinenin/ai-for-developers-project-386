import { Button } from '@/components/ui/button'

function App() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 p-6">
      <h1 className="text-3xl font-semibold">Запись на звонок</h1>
      <p className="text-muted-foreground">Выберите тип встречи и свободное время.</p>
      <Button>Записаться</Button>
    </main>
  )
}

export default App
