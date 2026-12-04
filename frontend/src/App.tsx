import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from '@/components/layout'
import { AdminPage } from '@/pages/admin'
import { BookPlaceholderPage } from '@/pages/book-placeholder'
import { HomePage } from '@/pages/home'
import { MeetingsPage } from '@/pages/meetings'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="admin" element={<AdminPage />} />
        <Route path="admin/meetings" element={<MeetingsPage />} />
        <Route path="book" element={<BookPlaceholderPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default App
