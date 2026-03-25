import { auth } from '@/lib/auth'
import { redirect, notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { Role, WorkflowStepStatus } from '@prisma/client'
import { formatDate, DEPT_CODES } from '@/lib/utils'
import { getStageLabel } from '@/lib/workflow'
import ApprovalPanel from '@/components/ApprovalPanel'
import PdfDownloadButton from '@/components/PdfDownloadButton'

export default async function RequestDetailPage(props: {
  params: Promise<{ id: string }>
}) {
  const { id } = await props.params
  const session = await auth()
  if (!session?.user) redirect('/login')

  const request = await prisma.request.findUnique({
    where: { id },
    include: {
      student: {
        include: {
          user: true,
          advisor: true,
        },
      },
      workflowSteps: {
        orderBy: { stepOrder: 'asc' },
        include: {
          approver: true,
        },
      },
      attachments: true,
      course: true,
    },
  })

  if (!request) notFound()

  // Fetch proxies: if this user is a substitute for others
  const activeSubstitutions = await prisma.substituteAssignment.findMany({
    where: {
      substituteUserId: session.user.id,
      isActive: true,
      startDate: { lte: new Date() },
      endDate: { gte: new Date() },
    },
    select: { originalUserId: true },
  })
  const myApproverIds = [session.user.id, ...activeSubstitutions.map((s: { originalUserId: string }) => s.originalUserId)]

  // Check access: student can only see their own, approvers can see requests assigned to them
  const isOwner = session.user.role === Role.STUDENT && request.student.userId === session.user.id
  const isApprover = session.user.role !== Role.STUDENT &&
    request.workflowSteps.some(s => s.approverId && myApproverIds.includes(s.approverId))
  
  // Admins can see ALL requests globally
  const isAdmin = ['DEAN', 'DR_ACADEMICS'].includes(String(session.user.role))

  if (!isOwner && !isApprover && !isAdmin) {
    redirect('/dashboard')
  }

  // Find the completely active step for this approver (meaning no earlier steps are PENDING)
  const activeStep = request.workflowSteps.find((s) => {
    if (!s.approverId || !myApproverIds.includes(s.approverId) || s.status !== WorkflowStepStatus.PENDING) return false
    
    // Verify it is genuinely this approver's turn
    const earlierSteps = request.workflowSteps.filter(prev => prev.stepOrder < s.stepOrder)
    return earlierSteps.every(prev => prev.status !== WorkflowStepStatus.PENDING)
  })

  return (
    <div className="fade-in max-w-4xl">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2 text-sm text-gray-400 mb-2">
              <a href="/dashboard" className="hover:text-gray-200">Dashboard</a>
              <span>→</span>
              <a href="/dashboard/requests" className="hover:text-gray-200">Requests</a>
              <span>→</span>
              <span className="text-gray-300">#{id.slice(0, 8)}</span>
            </div>
            <h1 className="text-2xl font-bold text-white">{request.subject}</h1>
            <div className="flex items-center gap-3 mt-2 flex-wrap">
              <StatusBadge status={request.status} />
              {request.priority === 'URGENT' && <span className="badge badge-urgent">🔴 Urgent</span>}
              {request.isCourseRelated && <span className="badge" style={{ background: 'rgba(99,102,241,0.1)', color: '#a78bfa', border: '1px solid rgba(99,102,241,0.2)' }}>Course-Related</span>}
              <span className="text-sm text-gray-400">{formatDate(request.createdAt)}</span>
            </div>
          </div>
          <div className="flex gap-2">
            <PdfDownloadButton targetId="request-details-container" fileName={`Request_${request.student.entryNo}_${request.id.slice(0, 8)}`} />
          </div>
        </div>
      </div>

      <div id="request-details-container" className="grid grid-cols-1 lg:grid-cols-3 gap-6 bg-gray-950 p-2 rounded-xl">
        {/* Left: Main Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Request Details */}
          <div className="card">
            <h2 className="font-semibold text-white mb-4">Request Details</h2>
            <div className="space-y-4">
              <InfoRow label="Request Type" value={request.requestType} />
              <InfoRow label="Reason Category" value={request.reasonCategory} />
              {request.affectedSemester && <InfoRow label="Affected Semester" value={request.affectedSemester} />}
              <div>
                <p className="form-label">Description</p>
                <p className="text-sm text-gray-300 leading-relaxed bg-gray-900/50 p-3 rounded-lg">
                  {request.description}
                </p>
              </div>
            </div>
          </div>

          {/* Course Info */}
          {request.isCourseRelated && (
            <div className="card">
              <h2 className="font-semibold text-white mb-4">Course Information</h2>
              <div className="space-y-3">
                {request.courseCode && <InfoRow label="Course Code" value={request.courseCode} />}
                {request.courseName && <InfoRow label="Course Name" value={request.courseName} />}
                {request.instructorName && <InfoRow label="Instructor" value={request.instructorName} />}
                {request.instructorEmail && <InfoRow label="Instructor Email" value={request.instructorEmail} />}
              </div>
            </div>
          )}

          {/* Student Info */}
          <div className="card">
            <h2 className="font-semibold text-white mb-4">Student Information</h2>
            <div className="space-y-3">
              <InfoRow label="Name" value={request.student.user.name} />
              <InfoRow label="Entry No." value={request.student.entryNo} />
              <InfoRow label="Email" value={request.student.user.email} />
              <InfoRow label="Department" value={request.student.user.department || '-'} />
              <InfoRow label="Program" value={request.student.program} />
              <InfoRow label="Year" value={String(request.student.year)} />
              {request.advisorName && <InfoRow label="Faculty Advisor" value={request.advisorName} />}
            </div>
          </div>

          {/* Attachments */}
          {request.attachments.length > 0 && (
            <div className="card">
              <h2 className="font-semibold text-white mb-4">Attachments</h2>
              <div className="space-y-2">
                {request.attachments.map((att) => (
                  <a key={att.id} href={att.fileUrl} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-3 p-3 rounded-lg bg-gray-900/50 hover:bg-gray-800/50 transition-colors">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="2">
                      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
                      <polyline points="14 2 14 8 20 8"/>
                    </svg>
                    <span className="text-sm text-blue-400 hover:underline">{att.fileName}</span>
                    <span className="text-xs text-gray-500 ml-auto">{att.fileType}</span>
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Approval Panel for Approvers */}
          {activeStep && session.user.role !== Role.STUDENT && (
            <div className="no-print">
              <ApprovalPanel
                stepId={activeStep.id}
                requestId={request.id}
                role={session.user.role}
                isCourseRelated={request.isCourseRelated}
              />
            </div>
          )}
        </div>

        {/* Right: Timeline */}
        <div className="lg:col-span-1">
          <div className="card sticky top-6">
            <h2 className="font-semibold text-white mb-4">Approval Timeline</h2>
            <div className="space-y-0">
              {/* Submitted step */}
              <TimelineStep
                label="Submitted"
                status="approved"
                role="STUDENT"
                timestamp={request.createdAt}
                remarks={null}
                approver={request.student.user.name}
              />
              {request.workflowSteps.map((step, idx) => (
                <TimelineStep
                  key={step.id}
                  label={getStageLabel(step.role)}
                  status={
                    step.status === WorkflowStepStatus.APPROVED ? 'approved' :
                    step.status === WorkflowStepStatus.REJECTED ? 'rejected' :
                    step.status === WorkflowStepStatus.SKIPPED ? 'skipped' :
                    idx === 0 || request.workflowSteps[idx - 1]?.status === 'APPROVED' ? 'active' : 'pending'
                  }
                  role={step.role}
                  timestamp={step.timestamp}
                  remarks={step.remarks}
                  approver={step.approver?.name}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-4">
      <span className="form-label w-32 flex-shrink-0 mt-0.5">{label}</span>
      <span className="text-sm text-gray-200">{value}</span>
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

function TimelineStep({ label, status, role, timestamp, remarks, approver }: {
  label: string
  status: 'pending' | 'active' | 'approved' | 'rejected' | 'skipped'
  role: string
  timestamp: Date | null | undefined
  remarks: string | null | undefined
  approver?: string | null
}) {
  const dotClass = {
    pending: 'timeline-dot-pending',
    active: 'timeline-dot-active',
    approved: 'timeline-dot-approved',
    rejected: 'timeline-dot-rejected',
    skipped: 'timeline-dot-pending opacity-50',
  }[status]

  const icon = {
    pending: '○',
    active: '◔',
    approved: '✓',
    rejected: '✗',
    skipped: '—',
  }[status]

  return (
    <div className="timeline-step pb-4">
      <div className={`timeline-dot ${dotClass}`}>{icon}</div>
      <div className="pt-1 pb-2">
        <p className="text-sm font-medium text-white">{label}</p>
        {approver && <p className="text-xs text-gray-500">{approver}</p>}
        {timestamp && <p className="text-xs text-gray-500 mt-0.5">{formatDate(timestamp)}</p>}
        {remarks && (
          <p className="text-xs text-gray-400 mt-1 bg-gray-900/50 p-2 rounded">"{remarks}"</p>
        )}
      </div>
    </div>
  )
}
