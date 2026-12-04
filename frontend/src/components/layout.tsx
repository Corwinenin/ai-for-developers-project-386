import { CalendarClock } from 'lucide-react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { ThemeToggle } from '@/components/theme-toggle'

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `text-sm ${isActive ? 'text-foreground' : 'text-muted-foreground'} hover:text-foreground`

export function Layout() {
  // Ссылки админки не показываются на главной: решение #9.
  const isHome = useLocation().pathname === '/'
  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex items-center justify-between border-b px-6 py-4">
        <NavLink to="/" className="flex items-center gap-2 font-semibold">
          <CalendarClock className="size-5" />
          <span>Запись на звонок</span>
        </NavLink>
        <nav className="flex items-center gap-4">
          {!isHome && (
            <>
              <NavLink to="/admin" className={navLinkClass}>
                Типы встреч
              </NavLink>
              <NavLink to="/admin/meetings" className={navLinkClass}>
                Встречи
              </NavLink>
            </>
          )}
          <NavLink to="/book" className={navLinkClass}>
            Записаться
          </NavLink>
          <ThemeToggle />
        </nav>
      </header>
      <main className="flex flex-1 flex-col">
        <Outlet />
      </main>
    </div>
  )
}
