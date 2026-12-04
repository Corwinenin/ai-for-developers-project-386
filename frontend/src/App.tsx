import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from '@/components/layout'
import { AdminPage } from '@/pages/admin'
import { BookPage } from '@/pages/book'
import { ConfirmPage } from '@/pages/confirm'
import { HomePage } from '@/pages/home'
import { MeetingsPage } from '@/pages/meetings'
import { SlotsPage } from '@/pages/slots'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="admin" element={<AdminPage />} />
        <Route path="admin/meetings" element={<MeetingsPage />} />
        <Route path="book" element={<BookPage />} />
        <Route path="book/:typeId" element={<SlotsPage />} />
        <Route path="book/:typeId/confirm" element={<ConfirmPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default App
