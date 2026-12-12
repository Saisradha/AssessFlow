import bcrypt from 'bcrypt'
import { prisma } from './db'

export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 12
  return bcrypt.hash(password, saltRounds)
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

export async function createStudent(
  data: {
    organizationId: string
    rollNumber: string
    name: string
    email?: string
    branch?: string
    section?: string
    graduationYear?: number
  }
): Promise<{ studentId: string; password: string }> {
  // Generate a temporary random password
  const tempPassword = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
  const passwordHash = await hashPassword(tempPassword)

  const student = await prisma.student.create({
    data: {
      organizationId: data.organizationId,
      rollNumber: data.rollNumber,
      name: data.name,
      email: data.email,
      branch: data.branch,
      section: data.section,
      graduationYear: data.graduationYear,
      profile: {
        create: {
          passwordHash,
          isActive: true,
        },
      },
    },
  })

  return { studentId: student.id, password: tempPassword }
}

export async function authenticateStudent(
  rollNumber: string,
  password: string,
  organizationId?: string
): Promise<{ studentId: string | null; error?: string }> {
  const cleanRoll = rollNumber.trim()
  const student = await prisma.student.findFirst({
    where: {
      rollNumber: { equals: cleanRoll, mode: 'insensitive' },
      ...(organizationId && { organizationId }),
    },
    include: { profile: true },
  })

  if (!student) {
    return { studentId: null, error: 'Invalid credentials' }
  }

  if (!student.profile) {
    return { studentId: null, error: 'Account not configured' }
  }

  if (!student.profile.isActive) {
    return { studentId: null, error: 'Account is deactivated' }
  }

  const isValid = await verifyPassword(password, student.profile.passwordHash)

  if (!isValid) {
    return { studentId: null, error: 'Invalid credentials' }
  }

  // Update last login
  await prisma.student.update({
    where: { id: student.id },
    data: {
      profile: {
        update: {
          lastLogin: new Date(),
        },
      },
    },
  })

  return { studentId: student.id }
}

export async function authenticateAdmin(
  email: string,
  password: string
): Promise<{ adminId: string | null; error?: string }> {
  const admin = await prisma.admin.findUnique({
    where: { email },
  })

  if (!admin) {
    return { adminId: null, error: 'Invalid credentials' }
  }

  const isValid = await verifyPassword(password, admin.passwordHash)

  if (!isValid) {
    return { adminId: null, error: 'Invalid credentials' }
  }

  return { adminId: admin.id }
}

export async function createAdmin(
  data: {
    organizationId: string
    email: string
    name: string
    role: 'SUPER_ADMIN' | 'EXAM_ADMIN'
  },
  password: string
): Promise<string> {
  const passwordHash = await hashPassword(password)

  const admin = await prisma.admin.create({
    data: {
      organizationId: data.organizationId,
      email: data.email,
      name: data.name,
      passwordHash,
      role: data.role,
    },
  })

  return admin.id
}