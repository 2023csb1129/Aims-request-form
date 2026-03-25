import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { NextRequest } from 'next/server'

export async function GET(request: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const dept = searchParams.get('dept')

  const where: any = {}
  if (dept) where.department = dept

  const courses = await prisma.course.findMany({
    where,
    include: {
      instructor: {
        select: { id: true, name: true, email: true },
      },
    },
    orderBy: { courseCode: 'asc' },
  })

  return Response.json(courses)
}
