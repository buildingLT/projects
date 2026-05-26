import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useApp } from '../context/AppContext'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell
} from 'recharts'

const CATEGORY_COLORS = {
  Food: '#F97316', Travel: '#8B5CF6', Software: '#2563EB',
  Office: '#0EA5E9', Utilities: '#F59E0B', Other: '#6B7280'
}

function formatINR(amount) {
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(1)}K`
  return `₹${amount}`
}

function formatINRFull(amount) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount)
}

export default function Dashboard() {
  const { currentUser, teamMembers, pendingCount } = useApp()
  const navigate = useNavigate()
  const now = new Date()
  const [month, setMonth] = useState(now.getMonth())
  const [year, setYear] = useState(now.getFullYear())
  const [expenses, setExpenses] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
  }, [month, year, currentUser])

  async function loadData() {
    setLoading(true)
    const start = new Date(year, month, 1).toISOString().split('T')[0]
    const end = new Date(year, month + 1, 0).toISOString().split('T')[0]

    const { data } = await supabase
      .from('expenses')
      .select('*')
      .eq('company_id', currentUser.company_id)
      .eq('status', 'approved')
      .gte('expense_date', start)
      .lte('expense_date', end)
      .order('expense_date', { ascending: false })

    setExpenses(data || [])
    setLoading(false)
  }

  const totalSpend = expenses.reduce((s, e) => s + e.amount, 0)

  const byCategory = Object.entries(
    expenses.reduce((acc, e) => {
      acc[e.category] = (acc[e.category] || 0) + e.amount
      return acc
    }, {})
  )
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount)

  const byMember = Object.entries(
    expenses.reduce((acc, e) => {
      acc[e.submitted_by] = (acc[e.submitted_by] || 0) + e.amount
      return acc
    }, {})
  )
    .map(([id, amount]) => ({ member: teamMembers.find(m => m.id === id), amount }))
    .filter(x => x.member)
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5)

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

  function prevMonth() {
    if (month === 0) { setMonth(11); setYear(y => y - 1) }
    else setMonth(m => m - 1)
  }
  function nextMonth() {
    const next = new Date(year, month + 1)
    if (next > now) return
    if (month === 11) { setMonth(0); setYear(y => y + 1) }
    else setMonth(m => m + 1)
  }

  const isCurrentMonth = month === now.getMonth() && year === now.getFullYear()

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-br from-navy to-primary px-4 pt-8 pb-6 text-white">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-blue-200 text-xs font-medium">Welcome back</p>
            <h1 className="text-xl font-bold">{currentUser.name.split(' ')[0]}'s Dashboard</h1>
          </div>
          <button
            onClick={() => navigate('/approvals')}
            className="relative bg-white/20 rounded-xl px-3 py-2 text-xs font-semibold backdrop-blur"
          >
            {pendingCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-danger text-white text-xs w-4 h-4 rounded-full flex items-center justify-center font-bold">
                {pendingCount}
              </span>
            )}
            Pending
          </button>
        </div>

        {/* Month Selector */}
        <div className="flex items-center justify-between bg-white/15 rounded-xl px-3 py-2">
          <button onClick={prevMonth} className="p-1 text-blue-200 hover:text-white">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <span className="font-semibold text-sm">{months[month]} {year}</span>
          <button onClick={nextMonth} disabled={isCurrentMonth} className="p-1 text-blue-200 hover:text-white disabled:opacity-30">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* Total */}
        <div className="mt-4 text-center">
          <p className="text-blue-200 text-xs font-medium uppercase tracking-wide">Total Approved Spend</p>
          {loading ? (
            <div className="h-10 flex items-center justify-center">
              <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <p className="text-4xl font-bold mt-1">{formatINRFull(totalSpend)}</p>
          )}
          <p className="text-blue-200 text-xs mt-1">{expenses.length} approved expenses</p>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Pending badge */}
        {pendingCount > 0 && (
          <button
            onClick={() => navigate('/approvals')}
            className="w-full bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3.5 flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <span className="text-2xl">⏳</span>
              <div className="text-left">
                <p className="font-semibold text-amber-800 text-sm">{pendingCount} awaiting your approval</p>
                <p className="text-xs text-amber-600">Tap to review</p>
              </div>
            </div>
            <svg className="w-5 h-5 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        )}

        {/* Spend by category */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <h2 className="font-bold text-gray-800 mb-4 text-sm uppercase tracking-wide">Spend by Category</h2>
          {loading ? (
            <div className="flex justify-center py-8"><div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>
          ) : byCategory.length === 0 ? (
            <p className="text-center text-gray-400 text-sm py-6">No approved expenses this month</p>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={byCategory} layout="vertical" margin={{ left: 60, right: 20 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: '#6b7280' }} width={55} />
                  <Tooltip
                    formatter={(v) => [formatINRFull(v), 'Amount']}
                    contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 12 }}
                  />
                  <Bar dataKey="amount" radius={[0, 6, 6, 0]}>
                    {byCategory.map((entry) => (
                      <Cell key={entry.name} fill={CATEGORY_COLORS[entry.name] || '#6B7280'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </>
          )}
        </div>

        {/* Top spenders */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <h2 className="font-bold text-gray-800 mb-3 text-sm uppercase tracking-wide">Top Spenders MTD</h2>
          {loading ? (
            <div className="flex justify-center py-4"><div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>
          ) : byMember.length === 0 ? (
            <p className="text-center text-gray-400 text-sm py-4">No data</p>
          ) : (
            <div className="space-y-3">
              {byMember.map(({ member, amount }, i) => (
                <div key={member.id} className="flex items-center gap-3">
                  <span className="text-xs font-bold text-gray-400 w-4 flex-shrink-0">#{i + 1}</span>
                  <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-white font-bold text-xs flex-shrink-0">
                    {member.name.split(' ').map(n => n[0]).join('')}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-700 truncate">{member.name}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <div
                        className="h-1.5 rounded-full bg-primary"
                        style={{ width: `${Math.min(100, (amount / byMember[0].amount) * 100)}%`, minWidth: 8 }}
                      />
                    </div>
                  </div>
                  <p className="text-sm font-bold text-gray-800 flex-shrink-0">{formatINR(amount)}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent expenses */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <h2 className="font-bold text-gray-800 mb-3 text-sm uppercase tracking-wide">Recent Approved</h2>
          {loading ? (
            <div className="flex justify-center py-4"><div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>
          ) : expenses.length === 0 ? (
            <p className="text-center text-gray-400 text-sm py-4">No approved expenses</p>
          ) : (
            <div className="space-y-3">
              {expenses.slice(0, 10).map(exp => {
                const member = teamMembers.find(m => m.id === exp.submitted_by)
                return (
                  <div key={exp.id} className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-gray-50 rounded-xl flex items-center justify-center text-lg flex-shrink-0">
                      {({ Food: '🍽️', Travel: '✈️', Software: '💻', Office: '🏢', Utilities: '⚡', Other: '📦' })[exp.category]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-700 truncate">{exp.merchant}</p>
                      <p className="text-xs text-gray-400">{member?.name} · {exp.expense_date}</p>
                    </div>
                    <p className="text-sm font-bold text-gray-800 flex-shrink-0">{formatINR(exp.amount)}</p>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
