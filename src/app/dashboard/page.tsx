import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { Role, RequestStatus } from '@prisma/client'
import Link from 'next/link'
import { formatDate } from '@/lib/utils'
import { getStageLabel } from '@/lib/workflow'

export default async function DashboardPage() {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const user = session.user

  if (user.role === Role.STUDENT) {
    return <StudentDashboard userId={user.id} studentId={user.studentId!} />
  }

  return <ApproverDashboard userId={user.id} role={user.role} />
}

async function StudentDashboard({ userId, studentId }: { userId: string; studentId: string }) {
  const requests = await prisma.request.findMany({
    where: { studentId },
    orderBy: { createdAt: 'desc' },
    take: 5,
    include: { workflowSteps: true },
  })

  const stats = {
    total: await prisma.request.count({ where: { studentId } }),
    pending: await prisma.request.count({ where: { studentId, status: RequestStatus.PENDING } }),
    approved: await prisma.request.count({ where: { studentId, status: RequestStatus.APPROVED } }),
    rejected: await prisma.request.count({ where: { studentId, status: RequestStatus.REJECTED } }),
  }

  return (
    <div className="fade-in">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Student Dashboard</h1>
        <p className="text-gray-400 mt-1">Track and manage your academic requests</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total Requests" value={stats.total} color="indigo" icon={
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        } />
        <StatCard label="Pending" value={stats.pending} color="yellow" icon={
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
        } />
        <StatCard label="Approved" value={stats.approved} color="green" icon={
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
        } />
        <StatCard label="Rejected" value={stats.rejected} color="red" icon={
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        } />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        <Link href="/dashboard/submit" id="new-request-btn"
          className="card flex items-center gap-4 hover:border-indigo-500 transition-all cursor-pointer group">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
              <line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/>
            </svg>
          </div>
          <div>
            <h3 className="font-semibold text-white group-hover:text-indigo-400 transition-colors">Submit New Request</h3>
            <p className="text-sm text-gray-400">Course or non-course academic requests</p>
          </div>
        </Link>

        <Link href="/dashboard/requests" id="view-requests-btn"
          className="card flex items-center gap-4 hover:border-indigo-500 transition-all cursor-pointer group">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
              <path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/>
            </svg>
          </div>
          <div>
            <h3 className="font-semibold text-white group-hover:text-green-400 transition-colors">View All Requests</h3>
            <p className="text-sm text-gray-400">Track the status of submitted requests</p>
          </div>
        </Link>
      </div>

      {/* Recent Requests */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-white">Recent Requests</h2>
          <Link href="/dashboard/requests" className="text-sm text-indigo-400 hover:text-indigo-300">
            View all →
          </Link>
        </div>
        {requests.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-12 h-12 rounded-full bg-gray-800 flex items-center justify-center mx-auto mb-3">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2">
                <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
              </svg>
            </div>
            <p className="text-gray-400 text-sm">No requests submitted yet</p>
            <Link href="/dashboard/submit" className="btn-primary mt-4 inline-flex">Submit your first request</Link>
          </div>
        ) : (
          <div className="space-y-3">
            {requests.map((req) => (
              <Link key={req.id} href={`/dashboard/requests/${req.id}`}
                className="flex items-center justify-between p-3 rounded-lg bg-gray-900/50 hover:bg-gray-800/50 transition-colors cursor-pointer">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-white text-sm truncate">{req.subject}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{formatDate(req.createdAt)} · {req.requestType}</p>
                </div>
                <StatusBadge status={req.status} />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

async function ApproverDashboard({ userId, role }: { userId: string; role: Role }) {
  // Find if this user is a substitute for anyone currently on leave
  const activeSubstitutions = await prisma.substituteAssignment.findMany({
    where: {
      substituteUserId: userId,
      isActive: true,
      startDate: { lte: new Date() },
      endDate: { gte: new Date() },
    },
    select: { originalUserId: true },
  })
  
  const approverIds = [userId, ...activeSubstitutions.map((s: { originalUserId: string }) => s.originalUserId)]

  // Fetch all PENDING steps for this approver including sibling steps for gating
  const allMyPendingSteps = await prisma.workflowStep.findMany({
    where: {
      approverId: { in: approverIds },
      status: 'PENDING',
    },
    include: {
      request: {
        include: {
          student: { include: { user: true } },
          workflowSteps: { orderBy: { stepOrder: 'asc' } },
        },
      },
    },
    orderBy: { createdAt: 'asc' },
    take: 50,
  })

  // Keep only steps where all earlier steps in the same request are done (not PENDING)
  const trulyActivePendingSteps = allMyPendingSteps.filter((step) => {
    const allSteps = step.request.workflowSteps
    const earlierSteps = allSteps.filter(s => s.stepOrder < step.stepOrder)
    return earlierSteps.every(s => s.status !== 'PENDING')
  }).slice(0, 10)

  const stats = {
    pending: trulyActivePendingSteps.length,
    approved: await prisma.workflowStep.count({ where: { approverId: userId, status: 'APPROVED' } }),
    rejected: await prisma.workflowStep.count({ where: { approverId: userId, status: 'REJECTED' } }),
  }

  const roleLabel: Record<Role, string> = {
    [Role.STUDENT]: 'Student',
    [Role.INSTRUCTOR]: 'Instructor',
    [Role.FACULTY_ADVISOR]: 'Faculty Advisor',
    [Role.HOD]: 'Head of Department',
    [Role.JUNIOR_ASSISTANT]: 'Junior Assistant',
    [Role.SUPERINTENDENT]: 'Superintendent',
    [Role.DR_ACADEMICS]: 'DR Academics',
    [Role.DEAN]: 'Dean of Academics',
  }

  return (
    <div className="fade-in">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">{roleLabel[role]} Dashboard</h1>
        <p className="text-gray-400 mt-1">Review and process academic requests</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <StatCard label="Awaiting Review" value={stats.pending} color="yellow" icon={
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
        } />
        <StatCard label="Approved" value={stats.approved} color="green" icon={
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
        } />
        <StatCard label="Rejected" value={stats.rejected} color="red" icon={
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        } />
      </div>

      {/* Pending Items */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-white">Requests Awaiting Your Review</h2>
          <Link href="/dashboard/pending" className="text-sm text-indigo-400 hover:text-indigo-300">View all →</Link>
        </div>
        {trulyActivePendingSteps.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-12 h-12 rounded-full bg-gray-800 flex items-center justify-center mx-auto mb-3">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            </div>
            <p className="text-gray-400 text-sm">No pending requests. You&apos;re all caught up!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {trulyActivePendingSteps.map((step) => (
              <Link key={step.id} href={`/dashboard/requests/${step.requestId}`}
                className="flex items-center justify-between p-3 rounded-lg bg-gray-900/50 hover:bg-gray-800/50 transition-colors cursor-pointer">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-white text-sm truncate">{step.request.subject}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    From: {step.request.student.user.name} · {formatDate(step.request.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2 ml-3">
                  {step.request.priority === 'URGENT' && (
                    <span className="badge badge-urgent">Urgent</span>
                  )}
                  <span className="badge badge-pending">Pending</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function StatCard({ label, value, color, icon }: {
  label: string; value: number; color: string; icon: React.ReactNode
}) {
  const colorMap: Record<string, { bg: string; text: string }> = {
    indigo: { bg: 'rgba(99,102,241,0.1)', text: '#818cf8' },
    yellow: { bg: 'rgba(245,158,11,0.1)', text: '#fbbf24' },
    green: { bg: 'rgba(16,185,129,0.1)', text: '#34d399' },
    red: { bg: 'rgba(239,68,68,0.1)', text: '#f87171' },
  }
  const c = colorMap[color] || colorMap.indigo
  return (
    <div className="card">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs text-gray-400 uppercase tracking-wide font-medium">{label}</p>
        <div className="p-2 rounded-lg" style={{ background: c.bg, color: c.text }}>{icon}</div>
      </div>
      <p className="text-2xl font-bold" style={{ color: c.text }}>{value}</p>
    </div>
  )
}

function StatusBadge({ status }: { status: RequestStatus }) {
  const map = {
    [RequestStatus.PENDING]: 'badge-pending',
    [RequestStatus.APPROVED]: 'badge-approved',
    [RequestStatus.REJECTED]: 'badge-rejected',
  }
  return <span className={`badge ${map[status]}`}>{status}</span>
}
