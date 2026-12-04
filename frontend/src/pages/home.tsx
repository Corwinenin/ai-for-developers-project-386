import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

const features = [
  'Слоты с шагом 15 минут с 09:00 до 18:00.',
  'Проверка конфликта при бронировании.',
  'Просмотр предстоящих событий в отдельном разделе.',
]

export function HomePage() {
  return (
    <div className="mx-auto grid w-full max-w-5xl flex-1 items-center gap-10 p-6 lg:grid-cols-2">
      <div className="flex flex-col items-start gap-4">
        <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          БЫСТРАЯ ЗАПИСЬ НА ЗВОНОК
        </span>
        <h1 className="text-3xl font-semibold">Запись на звонок</h1>
        <p className="text-muted-foreground">
          Запишитесь на звонок без лишних шагов. Один экран, понятные слоты, быстрая
          бронь. Выберите время и запишитесь в пару кликов.
        </p>
        <Link to="/book" className={buttonVariants({ size: 'lg' })}>
          Записаться
          <ArrowRight className="size-4" />
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Что доступно прямо сейчас</CardTitle>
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
