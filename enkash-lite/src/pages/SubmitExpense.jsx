import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useApp } from '../context/AppContext'

const CATEGORIES = ['Food', 'Travel', 'Software', 'Office', 'Utilities', 'Other']

const categoryIcon = {
  Food: '🍽️', Travel: '✈️', Software: '💻', Office: '🏢', Utilities: '⚡', Other: '📦'
}

async function extractReceiptData(base64Data, mediaType, apiKey) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1000,
      messages: [{
        role: 'user',
        content: [
          {
            type: 'image',
            source: { type: 'base64', media_type: mediaType, data: base64Data }
          },
          {
            type: 'text',
            text: `Extract expense details from this receipt. Return ONLY a JSON object with these fields:
{
  "merchant": "store/restaurant name",
  "amount": 0.00,
  "date": "YYYY-MM-DD",
  "category": one of ["Food", "Travel", "Software", "Office", "Utilities", "Other"]
}
If you cannot determine a value, use null. Return only the JSON, no other text.`
          }
        ]
      }]
    })
  })
  if (!response.ok) throw new Error(`API error: ${response.status}`)
  const data = await response.json()
  const text = data.content[0].text.trim()
  return JSON.parse(text.replace(/```json\n?|\n?```/g, '').trim())
}

export default function SubmitExpense() {
  const { currentUser, teamMembers, getManagerForUser, loadPendingCount } = useApp()
  const navigate = useNavigate()
  const fileRef = useRef(null)

  const [form, setForm] = useState({
    merchant: '', amount: '', category: '', expense_date: new Date().toISOString().split('T')[0], note: ''
  })
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)
  const [extracting, setExtracting] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')
  const [apiKeyMissing, setApiKeyMissing] = useState(false)
  const [tempApiKey, setTempApiKey] = useState('')

  const manager = getManagerForUser(currentUser)

  async function handleImageSelect(e) {
    const file = e.target.files[0]
    if (!file) return

    setImageFile(file)
    const reader = new FileReader()
    reader.onload = async (ev) => {
      const dataUrl = ev.target.result
      setImagePreview(dataUrl)

      const storedKey = localStorage.getItem('enkash_anthropic_key')
      if (!storedKey) {
        setApiKeyMissing(true)
        return
      }
      await doExtract(dataUrl, file.type, storedKey)
    }
    reader.readAsDataURL(file)
  }

  async function doExtract(dataUrl, mediaType, apiKey) {
    setExtracting(true)
    setError('')
    try {
      const base64 = dataUrl.split(',')[1]
      const validType = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(mediaType)
        ? mediaType : 'image/jpeg'
      const extracted = await extractReceiptData(base64, validType, apiKey)
      setForm(f => ({
        ...f,
        merchant: extracted.merchant || f.merchant,
        amount: extracted.amount?.toString() || f.amount,
        expense_date: extracted.date || f.expense_date,
        category: CATEGORIES.includes(extracted.category) ? extracted.category : f.category,
      }))
    } catch (err) {
      setError('Could not extract receipt data. Please fill in manually.')
    } finally {
      setExtracting(false)
    }
  }

  async function handleApiKeySubmit() {
    if (!tempApiKey.trim()) return
    localStorage.setItem('enkash_anthropic_key', tempApiKey.trim())
    setApiKeyMissing(false)
    if (imagePreview && imageFile) {
      await doExtract(imagePreview, imageFile.type, tempApiKey.trim())
    }
  }

  async function handleSubmit() {
    if (!form.merchant || !form.amount || !form.category) {
      setError('Please fill in merchant, amount, and category.')
      return
    }
    setSubmitting(true)
    setError('')

    const { error: dbErr } = await supabase.from('expenses').insert({
      company_id: currentUser.company_id,
      submitted_by: currentUser.id,
      merchant: form.merchant,
      amount: parseFloat(form.amount),
      currency: 'INR',
      category: form.category,
      expense_date: form.expense_date,
      note: form.note,
      receipt_url: imagePreview,
      status: 'pending',
    })

    if (dbErr) {
      setError('Failed to submit. Please try again.')
      setSubmitting(false)
      return
    }

    if (currentUser.role !== 'employee') {
      loadPendingCount(currentUser.company_id)
    }
    setSuccess(true)
    setSubmitting(false)
  }

  if (success) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 bg-white text-center">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-4">
          <svg className="w-10 h-10 text-success" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Submitted!</h2>
        <p className="text-gray-500 text-sm mb-1">
          {manager ? `Sent to ${manager.name} for approval` : 'Expense submitted for review'}
        </p>
        <p className="text-2xl font-bold text-primary mb-8">₹{parseFloat(form.amount).toLocaleString('en-IN')}</p>
        <button
          onClick={() => { setSuccess(false); setForm({ merchant: '', amount: '', category: '', expense_date: new Date().toISOString().split('T')[0], note: '' }); setImagePreview(null); setImageFile(null) }}
          className="bg-primary text-white px-8 py-3 rounded-xl font-semibold text-sm"
        >
          Submit Another
        </button>
        <button
          onClick={() => navigate('/expenses')}
          className="mt-3 text-gray-500 text-sm font-medium"
        >
          View My Expenses
        </button>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white sticky top-0 z-10 px-4 py-4 border-b border-gray-100">
        <h1 className="text-lg font-bold text-gray-800">Submit Expense</h1>
        <p className="text-xs text-gray-400">
          {manager ? `Goes to ${manager.name} for approval` : 'Submit for review'}
        </p>
      </div>

      <div className="px-4 py-4 space-y-4">
        {/* Receipt Upload */}
        <div
          onClick={() => fileRef.current?.click()}
          className="relative bg-white rounded-2xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center p-6 cursor-pointer transition hover:border-primary active:scale-98"
          style={{ minHeight: imagePreview ? 'auto' : '160px' }}
        >
          {imagePreview ? (
            <div className="w-full">
              <img src={imagePreview} alt="Receipt" className="w-full max-h-48 object-cover rounded-xl" />
              {extracting && (
                <div className="absolute inset-0 bg-white/80 rounded-2xl flex flex-col items-center justify-center gap-2">
                  <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
                  <p className="text-sm font-medium text-primary">Extracting with AI...</p>
                </div>
              )}
              <p className="text-xs text-center text-gray-400 mt-2">Tap to change receipt</p>
            </div>
          ) : (
            <>
              <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center mb-3">
                <svg className="w-7 h-7 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                </svg>
              </div>
              <p className="font-semibold text-gray-700 text-sm">Upload Receipt</p>
              <p className="text-xs text-gray-400 mt-1">AI will extract the details</p>
            </>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleImageSelect}
            className="hidden"
          />
        </div>

        {/* API Key Prompt */}
        {apiKeyMissing && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
            <p className="text-sm font-semibold text-amber-800 mb-1">Anthropic API Key needed</p>
            <p className="text-xs text-amber-600 mb-3">Enter your API key to enable AI receipt scanning. Stored locally only.</p>
            <input
              type="password"
              placeholder="sk-ant-..."
              value={tempApiKey}
              onChange={e => setTempApiKey(e.target.value)}
              className="w-full border border-amber-200 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 mb-2"
            />
            <button
              onClick={handleApiKeySubmit}
              disabled={!tempApiKey.trim()}
              className="w-full bg-amber-500 text-white rounded-xl py-2.5 text-sm font-semibold disabled:opacity-50"
            >
              Save & Extract
            </button>
            <button
              onClick={() => setApiKeyMissing(false)}
              className="w-full mt-2 text-amber-600 text-xs font-medium"
            >
              Skip — I'll fill manually
            </button>
          </div>
        )}

        {/* Form Fields */}
        <div className="bg-white rounded-2xl p-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Merchant *</label>
            <input
              type="text"
              placeholder="e.g. Swiggy, Uber, AWS"
              value={form.merchant}
              onChange={e => setForm(f => ({ ...f, merchant: e.target.value }))}
              className="w-full border border-gray-200 rounded-xl px-3.5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Amount (₹) *</label>
              <input
                type="number"
                placeholder="0.00"
                value={form.amount}
                onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                className="w-full border border-gray-200 rounded-xl px-3.5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Date *</label>
              <input
                type="date"
                value={form.expense_date}
                onChange={e => setForm(f => ({ ...f, expense_date: e.target.value }))}
                className="w-full border border-gray-200 rounded-xl px-3.5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Category *</label>
            <div className="grid grid-cols-3 gap-2">
              {CATEGORIES.map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setForm(f => ({ ...f, category: cat }))}
                  className={`flex flex-col items-center gap-1 py-3 px-2 rounded-xl border-2 text-xs font-medium transition ${
                    form.category === cat
                      ? 'border-primary bg-blue-50 text-primary'
                      : 'border-gray-100 bg-gray-50 text-gray-500'
                  }`}
                >
                  <span className="text-xl">{categoryIcon[cat]}</span>
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Note (optional)</label>
            <textarea
              placeholder="Add context for your manager..."
              value={form.note}
              onChange={e => setForm(f => ({ ...f, note: e.target.value }))}
              rows={3}
              className="w-full border border-gray-200 rounded-xl px-3.5 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
            />
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-100 rounded-xl px-4 py-3 text-sm text-danger font-medium">
            {error}
          </div>
        )}

        <button
          onClick={handleSubmit}
          disabled={submitting || extracting}
          className="w-full bg-primary text-white rounded-xl py-4 font-bold text-sm min-h-[52px] disabled:opacity-50 transition active:scale-95 shadow-md shadow-blue-200"
        >
          {submitting ? (
            <div className="flex items-center justify-center gap-2">
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Submitting...
            </div>
          ) : 'Submit for Approval →'}
        </button>
      </div>
    </div>
  )
}
