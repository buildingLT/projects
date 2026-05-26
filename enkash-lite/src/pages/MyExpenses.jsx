import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useApp } from '../context/AppContext'

const STATUS_FILTERS = ['All', 'Pending', 'Approved', 'Rejected']

const statusStyle = {
  pending: { bg: 'bg-yellow-100', text: 'text-yellow-700', dot: 'bg-yellow-400' },
  approved: { bg: 'bg-green-100', text: 'text-success', dot: 'bg-success' },
  rejected: { bg: 'bg-red-100', text: 'text-danger', dot: 'bg-danger' },
}

const categoryIcon = {
  Food: '🍽️', Travel: '✈️', Software: '💻', Office: '🏢', Utilities: '⚡', Other: '📦'
}

function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount)
}

function formatDate(d) {
  if (!d) return ''
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

export default function MyExpenses() {
  const { currentUser, getMemberById } = useApp()
  const [expenses, setExpenses] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('All')
  const [expanded, setExpanded] = useState(null)

  const now = new Date()
  const [exportMonth] = useState(now.getMonth())
  const [exportYear] = useState(now.getFullYear())

  useEffect(() => {
    loadExpenses()
  }, [currentUser])

  async function loadExpenses() {
    setLoading(true)
    const { data } = await supabase
      .from('expenses')
      .select('*')
      .eq('submitted_by', currentUser.id)
      .order('created_at', { ascending: false })
    setExpenses(data || [])
    setLoading(false)
  }

  const filtered = filter === 'All'
    ? expenses
    : expenses.filter(e => e.status === filter.toLowerCase())

  const monthTotal = expenses
    .filter(e => e.status === 'approved' && e.expense_date?.startsWith(`${exportYear}-${String(exportMonth + 1).padStart(2, '0')}`))
    .reduce((s, e) => s + e.amount, 0)

  function handleExport() {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    const monthStr = months[exportMonth]
    const printExpenses = expenses.filter(
      e => e.status === 'approved' &&
        e.expense_date?.startsWith(`${exportYear}-${String(exportMonth + 1).padStart(2, '0')}`)
    )

    const printWindow = window.open('', '_blank')
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Expenses — ${monthStr} ${exportYear}</title>
        <style>
          body { font-family: 'DM Sans', system-ui, sans-serif; margin: 40px; color: #111; }
          h1 { color: #1E3A5F; margin-bottom: 4px; font-size: 24px; }
          p.sub { color: #666; font-size: 14px; margin-bottom: 24px; }
          table { width: 100%; border-collapse: collapse; font-size: 14px; }
          th { background: #1E3A5F; color: white; padding: 10px 12px; text-align: left; }
          td { padding: 10px 12px; border-bottom: 1px solid #e5e7eb; }
          tr:last-child td { border-bottom: 2px solid #1E3A5F; }
          .total { font-weight: bold; text-align: right; padding: 12px; font-size: 16px; }
          .footer { margin-top: 32px; color: #999; font-size: 12px; }
        </style>
      </head>
      <body>
        <h1>EnKash Lite — Expense Report</h1>
        <p class="sub">${currentUser.name} · ${monthStr} ${exportYear}</p>
        <table>
          <tr>
            <th>Date</th><th>Merchant</th><th>Category</th><th>Note</th><th style="text-align:right">Amount</th>
          </tr>
          ${printExpenses.map(e => `
            <tr>
              <td>${e.expense_date}</td>
              <td>${e.merchant || '—'}</td>
              <td>${e.category}</td>
              <td>${e.note || '—'}</td>
              <td style="text-align:right">${formatINR(e.amount)}</td>
            </tr>
          `).join('')}
          <tr>
            <td colspan="4" class="total">Total:</td>
            <td style="text-align:right;font-weight:bold">${formatINR(printExpenses.reduce((s, e) => s + e.amount, 0))}</td>
          </tr>
        </table>
        <p class="footer">Generated ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })} · EnKash Lite v1.0</p>
      </body>
      </html>
    `)
    printWindow.document.close()
    printWindow.print()
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white sticky top-0 z-10 border-b border-gray-100">
        <div className="px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-gray-800">My Expenses</h1>
            <p className="text-xs text-gray-400">
              This month: <span className="font-semibold text-success">{formatINR(monthTotal)} approved</span>
            </p>
          </div>
          <button
            onClick={handleExport}
            className="flex items-center gap-1.5 bg-navy text-white text-xs font-semibold px-3 py-2 rounded-xl min-h-[36px]"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Export
          </button>
        </div>

        {/* Filters */}
        <div className="px-4 pb-3 flex gap-2 overflow-x-auto scrollbar-hide">
          {STATUS_FILTERS.map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                filter === f
                  ? 'bg-primary text-white shadow-sm shadow-blue-200'
                  : 'bg-gray-100 text-gray-500'
              }`}
            >
              {f}
              {f !== 'All' && (
                <span className="ml-1.5 opacity-70">
                  {expenses.filter(e => e.status === f.toLowerCase()).length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 space-y-3">
        {loading && (
          <div className="flex justify-center pt-12">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center pt-16 text-center px-6">
            <div className="text-5xl mb-4">📋</div>
            <h3 className="font-bold text-gray-700 mb-1">No expenses found</h3>
            <p className="text-gray-400 text-sm">
              {filter === 'All' ? "You haven't submitted any expenses yet." : `No ${filter.toLowerCase()} expenses.`}
            </p>
          </div>
        )}

        {filtered.map(exp => {
          const s = statusStyle[exp.status]
          const reviewer = getMemberById(exp.reviewed_by)
          const isExpanded = expanded === exp.id

          return (
            <div key={exp.id} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100">
              <button
                onClick={() => setExpanded(isExpanded ? null : exp.id)}
                className="w-full text-left px-4 py-4"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center text-xl flex-shrink-0">
                    {categoryIcon[exp.category] || '📦'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <p className="font-semibold text-gray-800 text-sm truncate">{exp.merchant || 'Unknown'}</p>
                      <p className="font-bold text-gray-900 text-base flex-shrink-0 ml-2">{formatINR(exp.amount)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${s.bg} ${s.text}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
                        {exp.status.charAt(0).toUpperCase() + exp.status.slice(1)}
                      </span>
                      <span className="text-xs text-gray-400">{formatDate(exp.expense_date)}</span>
                      <span className="text-xs text-gray-400">{exp.category}</span>
                    </div>
                  </div>
                </div>
              </button>

              {isExpanded && (
                <div className="px-4 pb-4 border-t border-gray-50 pt-3 space-y-2">
                  {exp.receipt_url && (
                    <img src={exp.receipt_url} alt="Receipt" className="w-full max-h-48 object-cover rounded-xl" />
                  )}
                  {exp.note && (
                    <div className="bg-gray-50 rounded-xl px-3 py-2.5">
                      <p className="text-xs text-gray-400 mb-0.5">Your note</p>
                      <p className="text-sm text-gray-600">{exp.note}</p>
                    </div>
                  )}
                  {exp.status === 'rejected' && exp.reviewer_comment && (
                    <div className="bg-red-50 border border-red-100 rounded-xl px-3 py-2.5">
                      <p className="text-xs font-semibold text-danger mb-0.5">
                        Rejected by {reviewer?.name || 'Manager'}
                      </p>
                      <p className="text-sm text-red-600">{exp.reviewer_comment}</p>
                    </div>
                  )}
                  {exp.status === 'approved' && (
                    <div className="bg-green-50 border border-green-100 rounded-xl px-3 py-2.5">
                      <p className="text-xs text-success font-semibold">
                        ✓ Approved by {reviewer?.name || 'Manager'}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
