import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { formatDate } from '@/lib/utils'
import LeaveProxySettings from '@/components/LeaveProxySettings'

export default async function ProfilePage() {
  const session = await auth()
  if (!session?.user) redirect('/login')

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: {
      student: {
        include: { advisor: { select: { name: true, email: true } } },
      },
    },
  })

  if (!user) redirect('/login')

  const roleColors: Record<string, string> = {
    STUDENT: 'from-blue-500 to-blue-600',
    INSTRUCTOR: 'from-purple-500 to-purple-600',
    FACULTY_ADVISOR: 'from-cyan-500 to-cyan-600',
    HOD: 'from-orange-500 to-orange-600',
    JUNIOR_ASSISTANT: 'from-green-500 to-green-600',
    SUPERINTENDENT: 'from-teal-500 to-teal-600',
    DR_ACADEMICS: 'from-red-500 to-red-600',
    DEAN: 'from-yellow-500 to-yellow-600',
  }

  const roleLabel: Record<string, string> = {
    STUDENT: 'Student',
    INSTRUCTOR: 'Course Instructor',
    FACULTY_ADVISOR: 'Faculty Advisor',
    HOD: 'Head of Department',
    JUNIOR_ASSISTANT: 'Junior Assistant',
    SUPERINTENDENT: 'Superintendent',
    DR_ACADEMICS: 'DR Academics',
    DEAN: 'Dean of Academics',
  }

  return (
    <div className="fade-in max-w-2xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">My Profile</h1>
        <p className="text-gray-400 mt-1">Your account information</p>
      </div>

      <div className="card mb-6">
        <div className="flex items-center gap-4 mb-6">
          <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${roleColors[user.role] || 'from-gray-500 to-gray-600'} flex items-center justify-center text-white font-bold text-2xl`}>
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">{user.name}</h2>
            <p className="text-gray-400 text-sm">{user.email}</p>
            <span className="badge" style={{ background: 'rgba(99,102,241,0.1)', color: '#a78bfa', border: '1px solid rgba(99,102,241,0.2)', marginTop: '4px', display: 'inline-flex' }}>
              {roleLabel[user.role]}
            </span>
          </div>
        </div>

        <div className="space-y-3 pt-4 border-t border-gray-800">
          <InfoRow label="Email" value={user.email} />
          <InfoRow label="Role" value={roleLabel[user.role]} />
          {user.department && <InfoRow label="Department" value={user.department} />}
          <InfoRow label="Member Since" value={formatDate(user.createdAt)} />
        </div>
      </div>

      {user.student && (
        <div className="card">
          <h3 className="font-semibold text-white mb-4">Academic Information</h3>
          <div className="space-y-3">
            <InfoRow label="Entry Number" value={user.student.entryNo} />
            <InfoRow label="Program" value={user.student.program} />
            <InfoRow label="Current Year" value={`Year ${user.student.year}`} />
            <InfoRow label="Batch" value={String(user.student.batch)} />
            {user.student.advisor && (
              <>
                <InfoRow label="Faculty Advisor" value={user.student.advisor.name} />
                <InfoRow label="Advisor Email" value={user.student.advisor.email} />
              </>
            )}
          </div>
        </div>
      )}

      {user.role !== 'STUDENT' && (
        <LeaveProxySettings />
      )}
    </div>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-4">
      <span className="form-label w-36 flex-shrink-0 mt-0.5">{label}</span>
      <span className="text-sm text-gray-200">{value}</span>
    </div>
  )
}
