import { useState } from 'react'
import { useApp } from '../context/AppContext'

const roleColor = {
  admin: 'bg-purple-100 text-purple-700',
  manager: 'bg-blue-100 text-blue-700',
  employee: 'bg-gray-100 text-gray-600',
}

const roleIcon = { admin: '👑', manager: '🧑‍💼', employee: '👤' }

function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount)
}

export default function Profile() {
  const { currentUser, teamMembers, logout, getMemberById } = useApp()
  const [showApiKey, setShowApiKey] = useState(false)
  const [apiKey, setApiKey] = useState(localStorage.getItem('enkash_anthropic_key') || '')
  const [saved, setSaved] = useState(false)

  function saveApiKey() {
    if (apiKey.trim()) {
      localStorage.setItem('enkash_anthropic_key', apiKey.trim())
    } else {
      localStorage.removeItem('enkash_anthropic_key')
    }
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const manager = getMemberById(currentUser?.manager_id)
  const reports = teamMembers.filter(m => m.manager_id === currentUser?.id)

  const groupedMembers = {
    admin: teamMembers.filter(m => m.role === 'admin'),
    manager: teamMembers.filter(m => m.role === 'manager'),
    employee: teamMembers.filter(m => m.role === 'employee'),
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-br from-navy to-primary px-4 pt-8 pb-6">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-lg">
            <span className="text-2xl font-bold text-primary">
              {currentUser.name.split(' ').map(n => n[0]).join('')}
            </span>
          </div>
          <div className="text-white">
            <h1 className="text-xl font-bold">{currentUser.name}</h1>
            <p className="text-blue-200 text-sm">{currentUser.email}</p>
            <span className={`inline-block mt-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-white/20 text-white`}>
              {roleIcon[currentUser.role]} {currentUser.role}
            </span>
          </div>
        </div>

        {currentUser.monthly_limit && (
          <div className="bg-white/15 rounded-xl px-4 py-3 text-sm text-white">
            Monthly limit: <span className="font-bold">{formatINR(currentUser.monthly_limit)}</span>
          </div>
        )}
      </div>

      <div className="p-4 space-y-4">
        {/* Manager info */}
        {manager && (
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
            <h2 className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3">Reports To</h2>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center text-white font-bold text-sm">
                {manager.name.split(' ').map(n => n[0]).join('')}
              </div>
              <div>
                <p className="font-semibold text-gray-800 text-sm">{manager.name}</p>
                <p className="text-xs text-gray-400">{manager.email}</p>
              </div>
            </div>
          </div>
        )}

        {/* Direct reports */}
        {reports.length > 0 && (
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
            <h2 className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3">
              Your Team ({reports.length})
            </h2>
            <div className="space-y-3">
              {reports.map(m => (
                <div key={m.id} className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-gray-100 rounded-xl flex items-center justify-center text-gray-600 font-bold text-sm">
                    {m.name.split(' ').map(n => n[0]).join('')}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-gray-700 text-sm">{m.name}</p>
                    <p className="text-xs text-gray-400">{m.email}</p>
                  </div>
                  <span className="text-xs text-gray-400">{formatINR(m.monthly_limit)}/mo</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Full team */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <h2 className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3">
            Acme Startups Team ({teamMembers.length})
          </h2>
          {(['admin', 'manager', 'employee']).map(role => (
            groupedMembers[role].length > 0 && (
              <div key={role} className="mb-4 last:mb-0">
                <p className="text-xs font-semibold text-gray-500 capitalize mb-2 flex items-center gap-1.5">
                  {roleIcon[role]} {role}s
                </p>
                <div className="space-y-2">
                  {groupedMembers[role].map(m => (
                    <div key={m.id} className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs ${
                        m.id === currentUser.id ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600'
                      }`}>
                        {m.name.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-700 truncate">
                          {m.name} {m.id === currentUser.id && <span className="text-primary text-xs">(you)</span>}
                        </p>
                      </div>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${roleColor[m.role]}`}>
                        {m.role}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )
          ))}
        </div>

        {/* API Key Settings */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <button
            onClick={() => setShowApiKey(!showApiKey)}
            className="w-full flex items-center justify-between"
          >
            <div>
              <h2 className="text-sm font-semibold text-gray-800">AI Receipt Scanning</h2>
              <p className="text-xs text-gray-400 mt-0.5">
                {apiKey ? '✓ API key configured' : 'No API key — enter to enable'}
              </p>
            </div>
            <svg
              className={`w-5 h-5 text-gray-400 transition-transform ${showApiKey ? 'rotate-180' : ''}`}
              fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {showApiKey && (
            <div className="mt-4 space-y-3">
              <p className="text-xs text-gray-500">
                Enter your Anthropic API key to enable AI-powered receipt scanning. Stored locally in your browser only.
              </p>
              <input
                type="password"
                placeholder="sk-ant-..."
                value={apiKey}
                onChange={e => setApiKey(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3.5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <button
                onClick={saveApiKey}
                className={`w-full rounded-xl py-3 text-sm font-semibold transition ${
                  saved ? 'bg-success text-white' : 'bg-primary text-white'
                }`}
              >
                {saved ? '✓ Saved!' : 'Save API Key'}
              </button>
            </div>
          )}
        </div>

        {/* Sign out */}
        <button
          onClick={logout}
          className="w-full bg-red-50 border border-red-100 text-danger rounded-2xl py-4 font-semibold text-sm transition active:scale-95"
        >
          Sign Out
        </button>

        <p className="text-center text-xs text-gray-300 pb-2">EnKash Lite v1.0 · Built for PM hiring · May 2026</p>
      </div>
    </div>
  )
}
