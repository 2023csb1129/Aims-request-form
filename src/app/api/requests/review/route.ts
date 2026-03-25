import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { Role, WorkflowStepStatus, RequestStatus } from '@prisma/client'
import { NextRequest } from 'next/server'
import { getWorkflowStages } from '@/lib/workflow'

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (session.user.role === Role.STUDENT) {
      return Response.json({ error: 'Students cannot review requests' }, { status: 403 })
    }

    const body = await request.json()
    const { stepId, requestId, action, remarks, isCourseRelated } = body

    if (!stepId || !requestId || !action) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Verify the step belongs to this approver
    const step = await prisma.workflowStep.findUnique({
      where: { id: stepId },
      include: { request: true },
    })

    if (!step) {
      return Response.json({ error: 'Step not found' }, { status: 404 })
    }

    if (step.approverId !== session.user.id) {
      return Response.json({ error: 'You are not authorized to review this step' }, { status: 403 })
    }

    if (step.status !== WorkflowStepStatus.PENDING) {
      return Response.json({ error: 'This step has already been processed' }, { status: 400 })
    }

    const newStatus = action === 'approve' ? WorkflowStepStatus.APPROVED : WorkflowStepStatus.REJECTED

    // Update the current step
    await prisma.workflowStep.update({
      where: { id: stepId },
      data: {
        status: newStatus,
        remarks: remarks || null,
        timestamp: new Date(),
      },
    })

    if (action === 'reject') {
      // Reject the entire request
      await prisma.request.update({
        where: { id: requestId },
        data: {
          status: RequestStatus.REJECTED,
          currentStage: 'REJECTED',
        },
      })
      return Response.json({ success: true, message: 'Request rejected' })
    }

    // Get all workflow steps ordered
    const allSteps = await prisma.workflowStep.findMany({
      where: { requestId },
      orderBy: { stepOrder: 'asc' },
    })

    const currentIdx = allSteps.findIndex(s => s.id === stepId)
    const nextStep = allSteps[currentIdx + 1]

    if (nextStep) {
      // Activate next step
      await prisma.workflowStep.update({
        where: { id: nextStep.id },
        data: { status: WorkflowStepStatus.PENDING },
      })
      // Update request stage
      await prisma.request.update({
        where: { id: requestId },
        data: { currentStage: `${nextStep.role}_REVIEW` },
      })
    } else {
      // All steps complete — approve
      await prisma.request.update({
        where: { id: requestId },
        data: {
          status: RequestStatus.APPROVED,
          currentStage: 'COMPLETED',
        },
      })
    }

    return Response.json({ success: true, message: 'Review submitted successfully' })
  } catch (error) {
    console.error('Review error:', error)
    return Response.json({ error: 'Internal server error' }, { status: 500 })
  }
}
