import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { Role } from '@prisma/client'
import Link from 'next/link'
import { formatDate } from '@/lib/utils'

export default async function RequestsPage() {
  const session = await auth()
  if (!session?.user) redirect('/login')
  if (session.user.role !== Role.STUDENT) redirect('/dashboard/pending')

  const requests = await prisma.request.findMany({
    where: { studentId: session.user.studentId! },
    orderBy: { createdAt: 'desc' },
    include: {
      workflowSteps: {
        orderBy: { stepOrder: 'asc' },
      },
    },
  })

  return (
    <div className="fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">My Requests</h1>
          <p className="text-gray-400 mt-1">All your submitted academic requests</p>
        </div>
        <Link href="/dashboard/submit" id="new-request-link" className="btn-primary">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          New Request
        </Link>
      </div>

      {requests.length === 0 ? (
        <div className="card text-center py-16">
          <div className="w-16 h-16 rounded-full bg-gray-800 flex items-center justify-center mx-auto mb-4">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
            </svg>
          </div>
          <h2 className="text-lg font-semibold text-white mb-2">No requests yet</h2>
          <p className="text-gray-400 mb-4">Submit your first academic request to get started</p>
          <Link href="/dashboard/submit" className="btn-primary inline-flex">Submit a Request</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => {
            const totalSteps = req.workflowSteps.length
            const completedSteps = req.workflowSteps.filter(s => s.status === 'APPROVED').length

            return (
              <Link key={req.id} href={req.isDraft ? `/dashboard/submit?draft=${req.id}` : `/dashboard/requests/${req.id}`}
                className={`card block hover:border-indigo-500/50 transition-all cursor-pointer group ${req.isDraft ? 'border-dashed border-gray-700' : ''}`}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h3 className="font-semibold text-white group-hover:text-indigo-300 transition-colors">
                        {req.subject}
                      </h3>
                      {req.priority === 'URGENT' && (
                        <span className="badge badge-urgent">Urgent</span>
                      )}
                      {req.isCourseRelated && (
                        <span className="badge" style={{ background: 'rgba(99,102,241,0.1)', color: '#a78bfa', border: '1px solid rgba(99,102,241,0.2)' }}>
                          Course
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-400 mb-2">
                      {req.requestType} · {req.reasonCategory} · {formatDate(req.createdAt)}
                    </p>
                    <p className="text-xs text-gray-500 line-clamp-1">{req.description}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    {req.isDraft ? (
                      <span className="badge badge-pending opacity-70 border-dashed">Draft</span>
                    ) : (
                      <StatusBadge status={req.status} />
                    )}
                    {!req.isDraft && totalSteps > 0 && (
                      <p className="text-xs text-gray-500">{completedSteps}/{totalSteps} steps</p>
                    )}
                  </div>
                </div>

                {/* Progress bar */}
                {!req.isDraft && totalSteps > 0 && (
                  <div className="mt-3 pt-3 border-t border-gray-800">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-xs text-gray-500">Stage: <span className="text-gray-300">{req.currentStage.replace(/_/g, ' ')}</span></p>
                    </div>
                    <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${(completedSteps / totalSteps) * 100}%`,
                          background: req.status === 'REJECTED' ? '#ef4444' : req.status === 'APPROVED' ? '#10b981' : '#6366f1',
                        }}
                      />
                    </div>
                  </div>
                )}
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    PENDING: 'badge-pending',
    APPROVED: 'badge-approved',
    REJECTED: 'badge-rejected',
  }
  return <span className={`badge ${map[status] || 'badge-pending'}`}>{status}</span>
}
