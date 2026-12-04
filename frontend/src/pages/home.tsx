import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

const features = [
  'Выбор типа встречи и удобного времени.',
  'Быстрая запись на свободный слот.',
  'Управление типами встреч и просмотр предстоящих записей в админке.',
]

export function HomePage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-8 p-6">
      <div className="flex max-w-xl flex-col items-center gap-4 text-center">
        <h1 className="text-3xl font-semibold">Запись на звонок</h1>
        <p className="text-muted-foreground">
          Выберите тип встречи и удобное время, чтобы записаться на звонок.
        </p>
        <Link
          to="/book"
          className={buttonVariants({ size: 'lg' })}
        >
          Записаться
        </Link>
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
    </div>
  )
}
