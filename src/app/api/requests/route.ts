import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { Role } from '@prisma/client'
import { NextRequest } from 'next/server'
import { getWorkflowStages, getCurrentStageFromRole } from '@/lib/workflow'

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }
    if (session.user.role !== Role.STUDENT) {
      return Response.json({ error: 'Only students can submit requests' }, { status: 403 })
    }

    const body = await request.json()
    const {
      id, // if updating an existing draft
      isDraft,
      requestType, subject, description,
      courseCode, courseName, instructorName, instructorEmail, courseId,
      advisorName, advisorEmail, advisorId,
      priority, affectedSemester, reasonCategory,
      isCourseRelated,
    } = body

    if (!isDraft && (!requestType || !subject || !description)) {
      return Response.json({ error: 'Missing required fields for submission' }, { status: 400 })
    }

    const student = await prisma.student.findUnique({
      where: { id: session.user.studentId! },
      include: { user: true, advisor: true },
    })

    if (!student) {
      return Response.json({ error: 'Student record not found' }, { status: 404 })
    }

    // Determine workflow stages
    const stages = getWorkflowStages(isCourseRelated)

    // Find approvers for each stage
    const approverMap: Partial<Record<Role, string | null>> = {}

    // Instructor (if course-related)
    if (isCourseRelated && instructorEmail) {
      const instructor = await prisma.user.findUnique({ where: { email: instructorEmail } })
      approverMap[Role.INSTRUCTOR] = instructor?.id || null
    }

    // Faculty Advisor
    if (advisorId) {
      approverMap[Role.FACULTY_ADVISOR] = advisorId
    } else if (student.advisorId) {
      approverMap[Role.FACULTY_ADVISOR] = student.advisorId
    }

    // HOD — auto-detect from department + year
    const deptName = student.user.department || ''
    const hodMapping = await prisma.hODMapping.findFirst({
      where: { department: deptName },
      orderBy: { year: 'desc' },
    })
    approverMap[Role.HOD] = hodMapping?.hodId || null

    // Academic section roles — find available users with those roles
    for (const role of [Role.JUNIOR_ASSISTANT, Role.SUPERINTENDENT, Role.DR_ACADEMICS, Role.DEAN]) {
      const user = await prisma.user.findFirst({ where: { role } })
      approverMap[role] = user?.id || null
    }

    // Create or update request with workflow steps in a transaction
    const savedRequest = await prisma.$transaction(async (tx) => {
      let req;
      
      const reqData = {
        requestType: requestType || 'Draft',
        subject: subject || 'Untitled Request',
        description: description || '',
        courseId: courseId || null,
        courseCode: courseCode || null,
        courseName: courseName || null,
        instructorName: instructorName || null,
        instructorEmail: instructorEmail || null,
        advisorName: advisorName || student.advisor?.name || null,
        advisorEmail: advisorEmail || student.advisor?.email || null,
        priority: priority || 'NORMAL',
        affectedSemester: affectedSemester || null,
        reasonCategory: reasonCategory || 'ACADEMIC',
        isCourseRelated: !!isCourseRelated,
        currentStage: isDraft ? 'DRAFT' : getCurrentStageFromRole(stages[0]),
        isDraft: !!isDraft,
      };

      if (id) {
        // Updating existing draft
        const existing = await tx.request.findUnique({ where: { id } });
        if (!existing || existing.studentId !== student.id || !existing.isDraft) {
          throw new Error('Cannot update this request');
        }
        req = await tx.request.update({
          where: { id },
          data: reqData,
        });
      } else {
        // New request (draft or final)
        req = await tx.request.create({
          data: {
            studentId: student.id,
            ...reqData,
          },
        });
      }

      // Only create workflow steps if it's NOT a draft
      if (!isDraft) {
        for (let i = 0; i < stages.length; i++) {
          const role = stages[i]
          const originalApproverId = approverMap[role] || null
          
          // Check if there is an active substitute for this approver
          let finalApproverId = originalApproverId
          let delegationNote = null
          
          if (originalApproverId) {
            const activeSub = await tx.substituteAssignment.findFirst({
              where: {
                originalUserId: originalApproverId,
                isActive: true,
                startDate: { lte: new Date() },
                endDate: { gte: new Date() },
              },
              include: { substituteUser: true, originalUser: true }
            });
            
            if (activeSub) {
              finalApproverId = activeSub.substituteUserId;
              delegationNote = `Auto-assigned to ${activeSub.substituteUser.name} on behalf of ${activeSub.originalUser.name} (On Leave)`;
            }
          }

          await tx.workflowStep.create({
            data: {
              requestId: req.id,
              role,
              approverId: finalApproverId,
              status: 'PENDING',
              stepOrder: i + 1,
              delegationNote,
            },
          })
        }
      }

      return req
    })

    return Response.json({ success: true, requestId: savedRequest.id }, { status: 201 })
  } catch (error) {
    console.error('Submit request error:', error)
    return Response.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  const session = await auth()
  if (!session?.user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const studentId = session.user.studentId

  if (session.user.role === Role.STUDENT && studentId) {
    const requests = await prisma.request.findMany({
      where: { studentId },
      orderBy: { createdAt: 'desc' },
      include: { workflowSteps: true },
    })
    return Response.json(requests)
  }

  return Response.json({ error: 'Forbidden' }, { status: 403 })
}
