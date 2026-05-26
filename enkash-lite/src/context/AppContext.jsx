import { createContext, useContext, useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

const AppContext = createContext(null)

export function AppProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null)
  const [teamMembers, setTeamMembers] = useState([])
  const [pendingCount, setPendingCount] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const saved = localStorage.getItem('enkash_user')
    if (saved) {
      try {
        setCurrentUser(JSON.parse(saved))
      } catch {}
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    if (currentUser) {
      loadTeamMembers(currentUser.company_id)
      if (currentUser.role !== 'employee') loadPendingCount(currentUser.company_id)
    }
  }, [currentUser])

  async function loadTeamMembers(companyId) {
    const { data } = await supabase
      .from('team_members')
      .select('*')
      .eq('company_id', companyId)
    if (data) setTeamMembers(data)
  }

  async function loadPendingCount(companyId) {
    const { count } = await supabase
      .from('expenses')
      .select('*', { count: 'exact', head: true })
      .eq('company_id', companyId)
      .eq('status', 'pending')
    setPendingCount(count || 0)
  }

  function login(user) {
    setCurrentUser(user)
    localStorage.setItem('enkash_user', JSON.stringify(user))
  }

  function logout() {
    setCurrentUser(null)
    setTeamMembers([])
    setPendingCount(0)
    localStorage.removeItem('enkash_user')
  }

  function getMemberById(id) {
    return teamMembers.find(m => m.id === id)
  }

  function getManagerForUser(user) {
    if (!user?.manager_id) return null
    return teamMembers.find(m => m.id === user.manager_id)
  }

  return (
    <AppContext.Provider value={{
      currentUser, teamMembers, pendingCount, loading,
      login, logout, getMemberById, getManagerForUser,
      loadPendingCount, loadTeamMembers
    }}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  return useContext(AppContext)
}
