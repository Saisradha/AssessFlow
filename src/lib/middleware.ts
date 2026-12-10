import { readSession } from './session-token'
import { NextRequest } from 'next/server'
import { prisma } from './db'

export async function authenticateStudent(request: NextRequest) {
  const session = readSession(request.cookies.get('student-session')?.value, 'student')

  if (!session) return null

  const student = await prisma.student.findUnique({
    where: { id: session },
    include: { profile: true },
  })

  if (!student || !student.profile?.isActive) return null

  return {
    id: student.id,
    rollNumber: student.rollNumber,
    name: student.name,
    email: student.email,
    branch: student.branch,
    section: student.section,
    graduationYear: student.graduationYear,
  }
}

export async function authenticateAdmin(request: NextRequest) {
  const session = readSession(request.cookies.get('admin-session')?.value, 'admin')

  if (!session) return null

  const admin = await prisma.admin.findUnique({
    where: { id: session },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      organizationId: true,
    },
  })

  if (!admin) return null

  return admin
}

export function requireAuth(role: 'student' | 'admin') {
  return async (request: NextRequest) => {
    if (role === 'student') {
      return await authenticateStudent(request)
    } else {
      return await authenticateAdmin(request)
    }
  }
}