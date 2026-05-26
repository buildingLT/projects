import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useApp } from '../context/AppContext'

const statusColor = {
  pending: 'bg-yellow-100 text-yellow-700',
  approved: 'bg-green-100 text-success',
  rejected: 'bg-red-100 text-danger',
}

const categoryIcon = {
  Food: '🍽️', Travel: '✈️', Software: '💻', Office: '🏢', Utilities: '⚡', Other: '📦'
}

function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount)
}

function formatDate(d) {
  if (!d) return ''
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function Approvals() {
  const { currentUser, getMemberById, loadPendingCount } = useApp()
  const [expenses, setExpenses] = useState([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState(null)
  const [rejectComment, setRejectComment] = useState('')
  const [actioning, setActioning] = useState(null)

  useEffect(() => {
    loadExpenses()
  }, [currentUser])

  async function loadExpenses() {
    setLoading(true)
    const { data } = await supabase
      .from('expenses')
      .select('*')
      .eq('company_id', currentUser.company_id)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
    setExpenses(data || [])
    setLoading(false)
  }

  async function handleAction(id, status) {
    if (status === 'rejected' && !rejectComment.trim()) return
    setActioning(id)
    const { error } = await supabase
      .from('expenses')
      .update({
        status,
        reviewed_by: currentUser.id,
        reviewer_comment: status === 'rejected' ? rejectComment : null,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', id)

    if (!error) {
      setExpenses(e => e.filter(x => x.id !== id))
      setExpanded(null)
      setRejectComment('')
      loadPendingCount(currentUser.company_id)
    }
    setActioning(null)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-white px-4 py-4 border-b border-gray-100">
          <h1 className="text-lg font-bold text-gray-800">Approvals Inbox</h1>
        </div>
        <div className="flex items-center justify-center pt-20">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white sticky top-0 z-10 px-4 py-4 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-gray-800">Approvals Inbox</h1>
            <p className="text-xs text-gray-400">{expenses.length} pending review</p>
          </div>
          {expenses.length > 0 && (
            <span className="bg-danger text-white text-xs font-bold px-2.5 py-1 rounded-full">
              {expenses.length}
            </span>
          )}
        </div>
      </div>

      <div className="p-4 space-y-3">
        {expenses.length === 0 && (
          <div className="flex flex-col items-center justify-center pt-20 text-center px-6">
            <div className="text-5xl mb-4">🎉</div>
            <h3 className="font-bold text-gray-700 text-lg mb-1">All caught up!</h3>
            <p className="text-gray-400 text-sm">No pending approvals — your team is on top of it.</p>
          </div>
        )}

        {expenses.map(exp => {
          const submitter = getMemberById(exp.submitted_by)
          const isExpanded = expanded === exp.id

          return (
            <div
              key={exp.id}
              className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100"
            >
              {/* Card header */}
              <button
                onClick={() => setExpanded(isExpanded ? null : exp.id)}
                className="w-full text-left px-4 py-4"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                    {submitter?.name.split(' ').map(n => n[0]).join('') || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <p className="font-semibold text-gray-800 text-sm">{submitter?.name}</p>
                      <p className="font-bold text-gray-900 text-base">{formatINR(exp.amount)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500">{categoryIcon[exp.category]} {exp.merchant}</span>
                      <span className="text-gray-300">·</span>
                      <span className="text-xs text-gray-400">{formatDate(exp.expense_date)}</span>
                    </div>
                  </div>
                </div>
              </button>

              {/* Expanded details */}
              {isExpanded && (
                <div className="px-4 pb-4 border-t border-gray-50">
                  {exp.receipt_url && (
                    <img
                      src={exp.receipt_url}
                      alt="Receipt"
                      className="w-full max-h-56 object-cover rounded-xl mb-3 mt-3"
                    />
                  )}
                  {!exp.receipt_url && <div className="h-3" />}

                  <div className="grid grid-cols-2 gap-2 mb-3 text-xs">
                    <div className="bg-gray-50 rounded-lg p-3">
                      <p className="text-gray-400 mb-0.5">Category</p>
                      <p className="font-semibold text-gray-700">{categoryIcon[exp.category]} {exp.category}</p>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-3">
                      <p className="text-gray-400 mb-0.5">Date</p>
                      <p className="font-semibold text-gray-700">{formatDate(exp.expense_date)}</p>
                    </div>
                  </div>

                  {exp.note && (
                    <div className="bg-blue-50 rounded-xl px-3 py-2.5 mb-3">
                      <p className="text-xs text-blue-600 font-medium">Note from {submitter?.name}</p>
                      <p className="text-xs text-blue-700 mt-0.5">{exp.note}</p>
                    </div>
                  )}

                  <textarea
                    placeholder="Add a comment (required for rejection)"
                    value={rejectComment}
                    onChange={e => setRejectComment(e.target.value)}
                    rows={2}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none mb-3"
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => handleAction(exp.id, 'rejected')}
                      disabled={actioning === exp.id || !rejectComment.trim()}
                      className="flex items-center justify-center gap-2 bg-red-50 text-danger border-2 border-red-100 rounded-xl py-3 font-semibold text-sm disabled:opacity-40 transition"
                    >
                      {actioning === exp.id ? (
                        <div className="w-4 h-4 border-2 border-danger border-t-transparent rounded-full animate-spin" />
                      ) : '✗'} Reject
                    </button>
                    <button
                      onClick={() => handleAction(exp.id, 'approved')}
                      disabled={actioning === exp.id}
                      className="flex items-center justify-center gap-2 bg-success text-white rounded-xl py-3 font-semibold text-sm disabled:opacity-40 transition shadow-md shadow-green-100"
                    >
                      {actioning === exp.id ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : '✓'} Approve
                    </button>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
