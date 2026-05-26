import { Routes, Route, Navigate } from 'react-router-dom'
import { useApp } from './context/AppContext'
import Login from './pages/Login'
import SubmitExpense from './pages/SubmitExpense'
import Approvals from './pages/Approvals'
import Dashboard from './pages/Dashboard'
import MyExpenses from './pages/MyExpenses'
import Profile from './pages/Profile'
import BottomNav from './components/BottomNav'

function DefaultRoute() {
  const { currentUser } = useApp()
  if (currentUser?.role === 'admin') return <Navigate to="/dashboard" replace />
  if (currentUser?.role === 'manager') return <Navigate to="/approvals" replace />
  return <Navigate to="/expenses" replace />
}

export default function App() {
  const { currentUser, loading } = useApp()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-500 font-medium">Loading EnKash Lite...</p>
        </div>
      </div>
    )
  }

  if (!currentUser) return <Login />

  return (
    <div className="min-h-screen pb-20">
      <Routes>
        <Route path="/" element={<DefaultRoute />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/submit" element={<SubmitExpense />} />
        <Route path="/approvals" element={<Approvals />} />
        <Route path="/expenses" element={<MyExpenses />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="*" element={<DefaultRoute />} />
      </Routes>
      <BottomNav />
    </div>
  )
}
