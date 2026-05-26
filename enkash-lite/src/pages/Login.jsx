import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useApp } from '../context/AppContext'

export default function Login() {
  const { login } = useApp()
  const [members, setMembers] = useState([])
  const [selectedId, setSelectedId] = useState('')
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)

  useEffect(() => {
    supabase
      .from('team_members')
      .select('*')
      .order('name')
      .then(({ data }) => {
        if (data) setMembers(data)
        setFetching(false)
      })
  }, [])

  async function handleLogin() {
    if (!selectedId) return
    setLoading(true)
    const member = members.find(m => m.id === selectedId)
    login(member)
  }

  const roleLabel = { admin: '👑 Admin', manager: '🧑‍💼 Manager', employee: '👤 Employee' }
  const roleColor = { admin: 'bg-purple-100 text-purple-700', manager: 'bg-blue-100 text-blue-700', employee: 'bg-gray-100 text-gray-600' }

  const selectedMember = members.find(m => m.id === selectedId)

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Header */}
      <div className="bg-gradient-to-br from-navy to-primary px-6 pt-16 pb-12 text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-2xl mb-4 shadow-lg">
          <span className="text-2xl font-bold text-primary">E</span>
        </div>
        <h1 className="text-3xl font-bold text-white mb-1">EnKash Lite</h1>
        <p className="text-blue-200 text-sm">Expense management for Indian teams</p>
      </div>

      <div className="flex-1 px-6 -mt-6">
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <h2 className="text-xl font-bold text-gray-800 mb-1">Welcome back</h2>
          <p className="text-sm text-gray-500 mb-6">Select your profile to continue</p>

          <div className="mb-4">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Sign in as</label>
            <div className="relative">
              <select
                value={selectedId}
                onChange={e => setSelectedId(e.target.value)}
                disabled={fetching}
                className="w-full appearance-none border border-gray-200 rounded-xl px-4 py-3.5 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition pr-10"
              >
                <option value="">{fetching ? 'Loading team...' : 'Choose team member...'}</option>
                {members.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.name} — {m.role}
                  </option>
                ))}
              </select>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </div>

          {selectedMember && (
            <div className="bg-blue-50 rounded-xl p-4 mb-4 flex items-center gap-3">
              <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                {selectedMember.name.split(' ').map(n => n[0]).join('')}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-800 text-sm">{selectedMember.name}</p>
                <p className="text-xs text-gray-500 truncate">{selectedMember.email}</p>
              </div>
              <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${roleColor[selectedMember.role]}`}>
                {roleLabel[selectedMember.role]}
              </span>
            </div>
          )}

          <button
            onClick={handleLogin}
            disabled={!selectedId || loading}
            className="w-full bg-primary text-white rounded-xl py-3.5 font-semibold text-sm disabled:opacity-50 min-h-[44px] transition active:scale-95"
          >
            {loading ? (
              <div className="flex items-center justify-center gap-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Signing in...
              </div>
            ) : 'Continue →'}
          </button>
        </div>

        <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">
          <p className="text-xs font-semibold text-amber-700 mb-1">Demo Mode — v1.0</p>
          <p className="text-xs text-amber-600">
            Select any team member to explore their view. Full auth via Supabase OTP magic links coming in v2.
          </p>
        </div>
      </div>
    </div>
  )
}
