import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { Role } from '@prisma/client'
import Link from 'next/link'
import { formatDate } from '@/lib/utils'

export default async function AllRequestsPage() {
  const session = await auth()
  if (!session?.user) redirect('/login')

  // Only allow global admins
  const isAdmin = ['DEAN', 'DR_ACADEMICS'].includes(String(session.user.role))
  if (!isAdmin) redirect('/dashboard')

  // Fetch all non-draft requests
  const requests = await prisma.request.findMany({
    where: { isDraft: false },
    orderBy: { createdAt: 'desc' },
    include: {
      student: { include: { user: true } },
      workflowSteps: {
        orderBy: { stepOrder: 'asc' },
        include: { approver: true }
      },
    },
    take: 100, // Limit for performance without a real pagination system
  })

  // Global counts
  const stats = {
    total: requests.length,
    pending: requests.filter((r: any) => r.status === 'PENDING').length,
    approved: requests.filter((r: any) => r.status === 'APPROVED').length,
    rejected: requests.filter((r: any) => r.status === 'REJECTED').length,
  }

  return (
    <div className="fade-in">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">All Academic Requests</h1>
        <p className="text-gray-400 mt-1">Global view of all submitted requests across departments</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        <StatCard label="Total Submissions" value={stats.total} color="indigo" />
        <StatCard label="Pending" value={stats.pending} color="yellow" />
        <StatCard label="Approved" value={stats.approved} color="green" />
        <StatCard label="Rejected" value={stats.rejected} color="red" />
      </div>

      {requests.length === 0 ? (
        <div className="card text-center py-16">
          <p className="text-gray-400">No requests found in the system yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((req: any) => {
            const totalSteps = req.workflowSteps.length
            const completedSteps = req.workflowSteps.filter((s: any) => s.status === 'APPROVED').length
            
            // Find who is currently holding it
            const activeStep = req.workflowSteps.find((s: any) => s.status === 'PENDING')
            let currentApproverStr = 'Completed'
            if (req.status === 'REJECTED') currentApproverStr = 'Rejected'
            else if (activeStep) {
              currentApproverStr = `Pending at: ${activeStep.role.replace(/_/g, ' ')} ${activeStep.approver ? `(${activeStep.approver.name})` : ''}`
            }

            return (
              <Link key={req.id} href={`/dashboard/requests/${req.id}`}
                className="card block hover:border-indigo-500/50 transition-all cursor-pointer group">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h3 className="font-semibold text-white group-hover:text-indigo-300 transition-colors">
                        {req.subject}
                      </h3>
                      {req.priority === 'URGENT' && <span className="badge badge-urgent">Urgent</span>}
                      {req.isCourseRelated && <span className="badge border border-indigo-500/30 text-indigo-300">Course</span>}
                    </div>
                    <p className="text-sm text-gray-400 mb-2">
                      <span className="text-gray-300 font-medium">{req.student.user.name}</span> ({req.student.entryNo}) 
                      <span className="mx-2">•</span> {req.requestType} 
                      <span className="mx-2">•</span> {formatDate(req.createdAt)}
                    </p>
                    <p className="text-xs text-indigo-400/80 mb-1">{currentApproverStr}</p>
                  </div>
                  
                  <div className="flex flex-col items-end gap-2">
                    <StatusBadge status={req.status} />
                    {totalSteps > 0 && (
                      <p className="text-xs text-gray-500">{completedSteps}/{totalSteps} steps</p>
                    )}
                  </div>
                </div>

                {/* Progress bar */}
                {totalSteps > 0 && (
                  <div className="mt-3 pt-3 border-t border-gray-800">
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

function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  const colorMap: Record<string, { bg: string; text: string }> = {
    indigo: { bg: 'rgba(99,102,241,0.1)', text: '#818cf8' },
    yellow: { bg: 'rgba(245,158,11,0.1)', text: '#fbbf24' },
    green: { bg: 'rgba(16,185,129,0.1)', text: '#34d399' },
    red: { bg: 'rgba(239,68,68,0.1)', text: '#f87171' },
  }
  const c = colorMap[color] || colorMap.indigo
  return (
    <div className="card text-center py-4">
      <p className="text-xs text-gray-400 uppercase tracking-wide font-medium mb-1">{label}</p>
      <p className="text-3xl font-bold" style={{ color: c.text }}>{value}</p>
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
