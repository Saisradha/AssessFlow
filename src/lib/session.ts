import { cookies } from 'next/headers'
import { NextRequest } from 'next/server'
import { prisma } from './db'

export async function getServerAdmin() {
  const cookieStore = await cookies()
  const sessionId = cookieStore.get('admin-session')?.value
  if (!sessionId) return null

  return prisma.admin.findUnique({
    where: { id: sessionId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      organizationId: true,
      organization: { select: { name: true } },
    },
  })
}

export async function getServerStudent() {
  const cookieStore = await cookies()
  const sessionId = cookieStore.get('student-session')?.value
  if (!sessionId) return null

  const student = await prisma.student.findUnique({
    where: { id: sessionId },
    include: {
      profile: { select: { isActive: true } },
      organization: { select: { name: true } },
    },
  })

  if (!student || !student.profile?.isActive) return null
  return student
}

export async function getApiAdmin(request: NextRequest) {
  const sessionId = request.cookies.get('admin-session')?.value
  if (!sessionId) return null

  return prisma.admin.findUnique({
    where: { id: sessionId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      organizationId: true,
    },
  })
}

export async function getApiStudent(request: NextRequest) {
  const sessionId = request.cookies.get('student-session')?.value
  if (!sessionId) return null

  const student = await prisma.student.findUnique({
    where: { id: sessionId },
    include: {
      profile: { select: { isActive: true } },
    },
  })

  if (!student || !student.profile?.isActive) return null
  return student
}
