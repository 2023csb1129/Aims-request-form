import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { NextRequest } from 'next/server'

export async function GET(request: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!session.user.studentId) {
    return Response.json({ error: 'Not a student' }, { status: 400 })
  }

  const student = await prisma.student.findUnique({
    where: { id: session.user.studentId },
    include: {
      user: {
        select: { id: true, name: true, email: true, role: true, department: true },
      },
      advisor: {
        select: { id: true, name: true, email: true },
      },
    },
  })

  if (!student) {
    return Response.json({ error: 'Student not found' }, { status: 404 })
  }

  return Response.json({
    id: student.id,
    entryNo: student.entryNo,
    program: student.program,
    year: student.year,
    batch: student.batch,
    user: student.user,
    advisor: student.advisor,
  })
}
