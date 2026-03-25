import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { NextRequest } from 'next/server'
import { Role } from '@prisma/client'

export async function GET(request: NextRequest) {
  const session = await auth()
  if (!session?.user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  // Students don't have proxies
  if (session.user.role === Role.STUDENT) {
    return Response.json([])
  }

  const assignments = await prisma.substituteAssignment.findMany({
    where: {
      originalUserId: session.user.id,
    },
    include: {
      substituteUser: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

  return Response.json(assignments)
}

export async function POST(request: NextRequest) {
  const session = await auth()
  if (!session?.user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  if (session.user.role === Role.STUDENT) {
    return Response.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await request.json()
  const { substituteEmail, startDate, endDate, reason } = body

  if (!substituteEmail || !startDate || !endDate) {
    return Response.json({ error: 'Missing required fields' }, { status: 400 })
  }

  // Find the substitute user
  const substitute = await prisma.user.findUnique({ where: { email: substituteEmail } })
  if (!substitute) {
    return Response.json({ error: 'Substitute user not found' }, { status: 404 })
  }

  if (substitute.id === session.user.id) {
    return Response.json({ error: 'Cannot substitute yourself' }, { status: 400 })
  }

  // Create the assignment
  const assignment = await prisma.substituteAssignment.create({
    data: {
      originalUserId: session.user.id,
      substituteUserId: substitute.id,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      reason,
      isActive: true,
    },
  })

  return Response.json({ success: true, assignment })
}

export async function DELETE(request: NextRequest) {
  const session = await auth()
  if (!session?.user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')

  if (!id) return Response.json({ error: 'Missing id' }, { status: 400 })

  const assignment = await prisma.substituteAssignment.findUnique({ where: { id } })
  if (!assignment || assignment.originalUserId !== session.user.id) {
    return Response.json({ error: 'Not found' }, { status: 404 })
  }

  await prisma.substituteAssignment.update({
    where: { id },
    data: { isActive: false },
  })

  return Response.json({ success: true })
}
