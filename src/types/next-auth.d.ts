import type { DefaultSession } from 'next-auth'
import type { Role } from '@prisma/client'

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      role: Role
      department?: string
      studentId?: string
      entryNo?: string
    } & DefaultSession['user']
  }

  interface User {
    role: Role
    department?: string
    studentId?: string
    entryNo?: string
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    role: Role
    department?: string
    studentId?: string
    entryNo?: string
  }
}
