import { Role } from '@prisma/client'

// Workflow stages in order
export const COURSE_WORKFLOW: Role[] = [
  Role.INSTRUCTOR,
  Role.FACULTY_ADVISOR,
  Role.HOD,
  Role.JUNIOR_ASSISTANT,
  Role.SUPERINTENDENT,
  Role.DR_ACADEMICS,
  Role.DEAN,
]

export const NON_COURSE_WORKFLOW: Role[] = [
  Role.FACULTY_ADVISOR,
  Role.HOD,
  Role.JUNIOR_ASSISTANT,
  Role.SUPERINTENDENT,
  Role.DR_ACADEMICS,
  Role.DEAN,
]

export function getWorkflowStages(isCourseRelated: boolean): Role[] {
  return isCourseRelated ? COURSE_WORKFLOW : NON_COURSE_WORKFLOW
}

export function getStageLabel(role: Role): string {
  const labels: Record<Role, string> = {
    [Role.STUDENT]: 'Student',
    [Role.INSTRUCTOR]: 'Course Instructor',
    [Role.FACULTY_ADVISOR]: 'Faculty Advisor',
    [Role.HOD]: 'Head of Department',
    [Role.JUNIOR_ASSISTANT]: 'Junior Assistant',
    [Role.SUPERINTENDENT]: 'Superintendent',
    [Role.DR_ACADEMICS]: 'DR Academics',
    [Role.DEAN]: 'Dean of Academics',
  }
  return labels[role] || role
}

export function getNextRole(currentRole: Role, isCourseRelated: boolean): Role | null {
  const stages = getWorkflowStages(isCourseRelated)
  const idx = stages.indexOf(currentRole)
  if (idx === -1 || idx === stages.length - 1) return null
  return stages[idx + 1]
}

export function getCurrentStageFromRole(role: Role): string {
  const stageMap: Record<Role, string> = {
    [Role.STUDENT]: 'SUBMITTED',
    [Role.INSTRUCTOR]: 'INSTRUCTOR_REVIEW',
    [Role.FACULTY_ADVISOR]: 'ADVISOR_REVIEW',
    [Role.HOD]: 'HOD_REVIEW',
    [Role.JUNIOR_ASSISTANT]: 'JUNIOR_ASSISTANT_REVIEW',
    [Role.SUPERINTENDENT]: 'SUPERINTENDENT_REVIEW',
    [Role.DR_ACADEMICS]: 'DR_ACADEMICS_REVIEW',
    [Role.DEAN]: 'DEAN_REVIEW',
  }
  return stageMap[role] || 'SUBMITTED'
}
