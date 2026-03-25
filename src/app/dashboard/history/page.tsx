import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { Role } from '@prisma/client'
import Link from 'next/link'
import { formatDate } from '@/lib/utils'

export default async function HistoryPage() {
  const session = await auth()
  if (!session?.user) redirect('/login')
  if (session.user.role === Role.STUDENT) redirect('/dashboard/requests')

  const reviewedSteps = await prisma.workflowStep.findMany({
    where: {
      approverId: session.user.id,
      status: { in: ['APPROVED', 'REJECTED'] },
    },
    include: {
      request: {
        include: {
          student: {
            include: {
              user: { select: { name: true, department: true } },
            },
          },
        },
      },
    },
    orderBy: { timestamp: 'desc' },
  })

  return (
    <div className="fade-in">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Review History</h1>
        <p className="text-gray-400 mt-1">{reviewedSteps.length} requests previously reviewed</p>
      </div>

      {reviewedSteps.length === 0 ? (
        <div className="card text-center py-16">
          <p className="text-gray-400">No review history yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {reviewedSteps.map((step) => (
            <Link key={step.id} href={`/dashboard/requests/${step.requestId}`}
              className="card flex items-center justify-between gap-4 hover:border-gray-700 transition-all cursor-pointer">
              <div className="flex-1 min-w-0">
                <p className="font-medium text-white truncate">{step.request.subject}</p>
                <p className="text-sm text-gray-400 mt-0.5">{step.request.student.user.name} · {step.request.student.user.department}</p>
                {step.timestamp && <p className="text-xs text-gray-500 mt-0.5">Reviewed: {formatDate(step.timestamp)}</p>}
                {step.remarks && <p className="text-xs text-gray-400 mt-1 italic">"{step.remarks}"</p>}
              </div>
              <span className={`badge flex-shrink-0 ${step.status === 'APPROVED' ? 'badge-approved' : 'badge-rejected'}`}>
                {step.status}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
