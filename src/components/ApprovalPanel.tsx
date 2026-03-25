'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Role } from '@prisma/client'
import { getStageLabel } from '@/lib/workflow'

interface ApprovalPanelProps {
  stepId: string
  requestId: string
  role: Role
  isCourseRelated: boolean
}

export default function ApprovalPanel({ stepId, requestId, role, isCourseRelated }: ApprovalPanelProps) {
  const [remarks, setRemarks] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  async function handleAction(action: 'approve' | 'reject') {
    if (action === 'reject' && !remarks.trim()) {
      setError('Please provide remarks when rejecting a request.')
      return
    }
    setError('')
    setLoading(true)

    try {
      const res = await fetch('/api/requests/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stepId,
          requestId,
          action,
          remarks: remarks.trim(),
          isCourseRelated,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Failed to process review')
      } else {
        router.refresh()
      }
    } catch (e) {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card border-indigo-500/30">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
        <h2 className="font-semibold text-white">Your Review — {getStageLabel(role)}</h2>
      </div>

      {error && (
        <div className="alert alert-error mb-4">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="flex-shrink-0">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/>
          </svg>
          {error}
        </div>
      )}

      <div className="mb-4">
        <label className="form-label" htmlFor="review-remarks">Remarks / Comments</label>
        <textarea
          id="review-remarks"
          value={remarks}
          onChange={e => setRemarks(e.target.value)}
          className="input-field resize-none"
          rows={4}
          placeholder="Add your remarks, notes, or reasons for decision..."
          disabled={loading}
        />
        <p className="text-xs text-gray-500 mt-1">* Required when rejecting</p>
      </div>

      <div className="flex gap-3">
        <button
          id="approve-btn"
          onClick={() => handleAction('approve')}
          disabled={loading}
          className="btn-success flex-1 justify-center"
        >
          {loading ? (
            <svg className="animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 12a9 9 0 11-6.219-8.56"/>
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          )}
          Approve
        </button>
        <button
          id="reject-btn"
          onClick={() => handleAction('reject')}
          disabled={loading}
          className="btn-danger flex-1 justify-center"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
          Reject
        </button>
      </div>
    </div>
  )
}
