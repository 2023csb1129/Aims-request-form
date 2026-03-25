'use client'

import { useState, useEffect } from 'react'
import { formatDate } from '@/lib/utils'

export default function LeaveProxySettings() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [assignments, setAssignments] = useState<any[]>([])

  const [substituteEmail, setSubstituteEmail] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [reason, setReason] = useState('')

  useEffect(() => {
    fetchAssignments()
  }, [])

  async function fetchAssignments() {
    try {
      const res = await fetch('/api/users/substitute')
      if (res.ok) {
        setAssignments(await res.json())
      }
    } catch (err) {
      console.error(err)
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const res = await fetch('/api/users/substitute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ substituteEmail, startDate, endDate, reason }),
      })

      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Failed to assign proxy')
      } else {
        setSubstituteEmail('')
        setStartDate('')
        setEndDate('')
        setReason('')
        fetchAssignments()
      }
    } catch {
      setError('Network error')
    } finally {
      setLoading(false)
    }
  }

  async function deactivateAssignment(id: string) {
    if (!confirm('Are you sure you want to revoke this substitution?')) return
    
    try {
      const res = await fetch(`/api/users/substitute?id=${id}`, { method: 'DELETE' })
      if (res.ok) fetchAssignments()
    } catch {}
  }

  return (
    <div className="card mt-6 border border-yellow-900/40">
      <h3 className="font-semibold text-white mb-2 flex items-center gap-2">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" strokeWidth="2">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
        </svg>
        Leave / Proxy Settings
      </h3>
      <p className="text-sm text-gray-400 mb-6">Assign a temporary proxy to approve requests on your behalf while you are on leave.</p>

      {error && (
        <div className="alert alert-error mb-4">
          {error}
        </div>
      )}

      {/* Existing Assignments */}
      {assignments.length > 0 && (
        <div className="mb-6 space-y-3">
          <h4 className="text-xs uppercase tracking-wider text-gray-500 font-semibold mb-2">Current & Past Proxies</h4>
          {assignments.map(a => (
             <div key={a.id} className={`p-4 rounded-lg bg-gray-900/50 flex flex-col gap-2 ${!a.isActive ? 'opacity-60' : 'border border-gray-700/50'}`}>
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-medium text-white">{a.substituteUser.name}</p>
                    <p className="text-xs text-gray-400">{a.substituteUser.email}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    {a.isActive ? (
                      <span className="badge badge-pending border-dashed border-yellow-500/30 text-yellow-300">Active</span>
                    ) : (
                      <span className="badge badge-rejected">Revoked/Expired</span>
                    )}
                    {a.isActive && (
                       <button onClick={() => deactivateAssignment(a.id)} className="text-xs text-red-400 hover:text-red-300 transition-colors">Revoke</button>
                    )}
                  </div>
                </div>
                <div className="mt-2 text-xs text-gray-400 flex gap-4">
                  <span>From: <span className="text-gray-300">{formatDate(a.startDate)}</span></span>
                  <span>To: <span className="text-gray-300">{formatDate(a.endDate)}</span></span>
                </div>
             </div>
          ))}
        </div>
      )}

      {/* Create New Assignment */}
      <div className="border border-gray-800 rounded-xl p-4 bg-gray-900/20">
        <h4 className="text-xs uppercase tracking-wider text-gray-500 font-semibold mb-4">Assign New Proxy</h4>
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="form-label">Substitute Staff / Faculty Email</label>
            <input type="email" required value={substituteEmail} onChange={e => setSubstituteEmail(e.target.value)} 
              className="input-field" placeholder="e.g. colleague@iitrpr.ac.in" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="form-label">Leave Start Date</label>
              <input type="datetime-local" required value={startDate} onChange={e => setStartDate(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="form-label">Leave End Date</label>
              <input type="datetime-local" required value={endDate} onChange={e => setEndDate(e.target.value)} className="input-field" />
            </div>
          </div>
          <div>
            <label className="form-label">Reason (Optional)</label>
            <input type="text" value={reason} onChange={e => setReason(e.target.value)} className="input-field" placeholder="e.g. Medical leave" />
          </div>
          <div className="flex justify-end pt-2">
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? 'Assigning...' : 'Assign Proxy'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
