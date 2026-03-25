import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { Role } from '@prisma/client'
import Link from 'next/link'
import { formatDate } from '@/lib/utils'
import { getStageLabel } from '@/lib/workflow'

export default async function PendingPage() {
  const session = await auth()
  if (!session?.user) redirect('/login')
  if (session.user.role === Role.STUDENT) redirect('/dashboard/requests')

  // Find if this user is a substitute for anyone currently on leave
  const activeSubstitutions = await prisma.substituteAssignment.findMany({
    where: {
      substituteUserId: session.user.id,
      isActive: true,
      startDate: { lte: new Date() },
      endDate: { gte: new Date() },
    },
    select: { originalUserId: true },
  })
  const approverIds = [session.user.id, ...activeSubstitutions.map((s: { originalUserId: string }) => s.originalUserId)]

  // Fetch all PENDING steps for this approver (or their proxied users), including sibling steps for gating
  const allMyPendingSteps = await prisma.workflowStep.findMany({
    where: {
      approverId: { in: approverIds },
      status: 'PENDING',
    },
    include: {
      request: {
        include: {
          student: {
            include: {
              user: {
                select: { name: true, email: true, department: true },
              },
            },
          },
          // Include all steps so we can gate by stepOrder
          workflowSteps: { orderBy: { stepOrder: 'asc' } },
        },
      },
    },
    orderBy: [
      { request: { priority: 'desc' } },
      { createdAt: 'asc' },
    ],
  })

  // Only show steps where all earlier steps (lower stepOrder) are NOT still pending
  // This ensures an approver only sees requests that have actually reached their stage
  const pendingSteps = allMyPendingSteps.filter((step) => {
    const earlierSteps = step.request.workflowSteps.filter(
      (s) => s.stepOrder < step.stepOrder
    )
    return earlierSteps.every((s) => s.status !== 'PENDING')
  })

  return (
    <div className="fade-in">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Pending Reviews</h1>
        <p className="text-gray-400 mt-1">
          {pendingSteps.length} request{pendingSteps.length !== 1 ? 's' : ''} awaiting your attention as{' '}
          <span className="text-indigo-400">{getStageLabel(session.user.role as Role)}</span>
        </p>
      </div>

      {pendingSteps.length === 0 ? (
        <div className="card text-center py-16">
          <div className="w-16 h-16 rounded-full bg-green-900/20 flex items-center justify-center mx-auto mb-4 border border-green-700/30">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#34d399" strokeWidth="2">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </div>
          <h2 className="text-lg font-semibold text-white mb-2">All caught up! 🎉</h2>
          <p className="text-gray-400">No requests pending your review at this time.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {pendingSteps.map((step) => (
            <Link key={step.id} href={`/dashboard/requests/${step.requestId}`}
              className="card block hover:border-indigo-500/50 transition-all cursor-pointer group">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <h3 className="font-semibold text-white group-hover:text-indigo-300 transition-colors">
                      {step.request.subject}
                    </h3>
                    {step.request.priority === 'URGENT' && (
                      <span className="badge badge-urgent">🔴 Urgent</span>
                    )}
                    {step.request.isCourseRelated && (
                      <span className="badge" style={{ background: 'rgba(99,102,241,0.1)', color: '#a78bfa', border: '1px solid rgba(99,102,241,0.2)' }}>
                        Course
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-400 mb-1">
                    <span className="font-medium text-gray-300">{step.request.student.user.name}</span>
                    {' · '}{step.request.student.user.department}
                  </p>
                  <p className="text-xs text-gray-500">
                    {step.request.requestType} · Submitted {formatDate(step.request.createdAt)}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2 flex-shrink-0">
                  <span className="badge badge-pending">Pending Review</span>
                  <span className="text-xs text-indigo-400 group-hover:underline">Review →</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
