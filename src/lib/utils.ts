export const DEPT_CODES: Record<string, string> = {
  aib: 'Artificial Intelligence',
  chb: 'Chemical Engineering',
  ceb: 'Civil Engineering',
  csb: 'Computer Science',
  epb: 'Engineering Physics',
  eeb: 'Electrical Engineering',
  mcb: 'Maths & Computing',
  meb: 'Mechanical Engineering',
  mmb: 'Metallurgical Engineering',
}

export function parseEntryNo(entryNo: string): {
  year: number
  deptCode: string
  department: string
  rollNo: string
  currentYear: number
} | null {
  // Format: YYYY<dept_code>B<roll> (base email without +XYZ)
  const match = entryNo.match(/^(\d{4})([a-z]+)(\d+)$/i)
  if (!match) return null

  const year = parseInt(match[1])
  const deptCode = match[2].toLowerCase()
  const rollNo = match[3]
  const department = DEPT_CODES[deptCode]

  if (!department) return null

  const currentYear = new Date().getFullYear()
  const academicYear = currentYear - year + 1

  return {
    year,
    deptCode,
    department,
    rollNo,
    currentYear: Math.min(Math.max(1, academicYear), 4),
  }
}

export function parseStudentEmail(email: string): {
  entryNo: string
  year: number
  deptCode: string
  department: string
} | null {
  // Remove +XYZ suffix - only for test accounts
  const baseEmail = email.replace(/\+[^@]*/, '')
  const localPart = baseEmail.split('@')[0]

  const parsed = parseEntryNo(localPart)
  if (!parsed) return null

  return {
    entryNo: localPart,
    year: parsed.year,
    deptCode: parsed.deptCode,
    department: parsed.department,
  }
}

export function isStudentEmail(email: string): boolean {
  const baseEmail = email.replace(/\+[^@]*/, '')
  const localPart = baseEmail.split('@')[0]
  return /^\d{4}[a-z]+\d+$/.test(localPart)
}

export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ')
}

export function formatDate(date: Date | string): string {
  const d = new Date(date)
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
