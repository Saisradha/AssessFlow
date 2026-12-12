import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

interface StoredProfile {
  studentId: string
  passwordHash: string
  isActive: boolean
  lastLogin?: Date | null
}

interface StoredStudent {
  id: string
  organizationId: string
  rollNumber: string
  email: string | null
  name: string
  branch: string | null
  section: string | null
  graduationYear: number | null
  profile: StoredProfile | null
}

interface StoredAdmin {
  id: string
  organizationId: string
  email: string
  name: string
  role: string
  passwordHash: string
}

const state = vi.hoisted(() => ({
  students: [] as StoredStudent[],
  admins: [] as StoredAdmin[],
  currentAdmin: {
    id: 'admin-1',
    name: 'Admin One',
    email: 'admin1@gcet.edu.in',
    role: 'EXAM_ADMIN',
    organizationId: 'org-2',
  },
  seq: 1,
}))

function matchesInsensitive(actual: string | null | undefined, cond: unknown): boolean {
  if (typeof cond === 'string') return actual === cond
  if (cond && typeof cond === 'object' && 'equals' in cond) {
    const target = String((cond as { equals: string }).equals)
    const mode = (cond as { mode?: string }).mode
    if (actual == null) return false
    return mode === 'insensitive' ? actual.toLowerCase() === target.toLowerCase() : actual === target
  }
  return true
}

function matchStudent(s: StoredStudent, where: Record<string, unknown>): boolean {
  if (where.id && s.id !== where.id) return false
  if (where.organizationId && s.organizationId !== where.organizationId) return false
  if (where.rollNumber && !matchesInsensitive(s.rollNumber, where.rollNumber)) return false
  if (where.email && !matchesInsensitive(s.email, where.email)) return false
  if (Array.isArray(where.OR)) {
    return where.OR.some((clause) => matchStudent(s, clause as Record<string, unknown>))
  }
  return true
}

vi.mock('@/lib/db', () => ({
  prisma: {
    student: {
      findMany: vi.fn(async ({ where }: { where: Record<string, unknown> }) =>
        state.students.filter((s) => matchStudent(s, where))
      ),
      findFirst: vi.fn(async ({ where }: { where: Record<string, unknown> }) =>
        state.students.find((s) => matchStudent(s, where)) ?? null
      ),
      findUnique: vi.fn(async ({ where }: { where: { id?: string } }) =>
        state.students.find((s) => s.id === where.id) ?? null
      ),
      update: vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const student = state.students.find((s) => s.id === where.id)
        if (!student) return null
        if (data.profile && typeof data.profile === 'object' && 'update' in data.profile && student.profile) {
          Object.assign(student.profile, (data.profile as { update: Partial<StoredProfile> }).update)
        }
        return student
      }),
      create: vi.fn(
        async ({
          data,
        }: {
          data: {
            organizationId: string
            rollNumber: string
            email?: string | null
            name: string
            branch?: string | null
            section?: string | null
            graduationYear?: number | null
            profile: { create: { passwordHash: string; isActive: boolean } }
          }
        }) => {
          const id = `stu-${state.seq++}`
          const created: StoredStudent = {
            id,
            organizationId: data.organizationId,
            rollNumber: data.rollNumber,
            email: data.email ?? null,
            name: data.name,
            branch: data.branch ?? null,
            section: data.section ?? null,
            graduationYear: data.graduationYear ?? null,
            profile: {
              studentId: id,
              passwordHash: data.profile.create.passwordHash,
              isActive: data.profile.create.isActive,
            },
          }
          state.students.push(created)
          return created
        }
      ),
    },
    studentProfile: {
      update: vi.fn(async ({ where, data }: { where: { studentId: string }; data: Partial<StoredProfile> }) => {
        const student = state.students.find((s) => s.id === where.studentId)
        if (student?.profile) Object.assign(student.profile, data)
        return student?.profile ?? null
      }),
      upsert: vi.fn(
        async ({
          where,
          create,
          update,
        }: {
          where: { studentId: string }
          create: { studentId: string; passwordHash: string; isActive: boolean }
          update: Partial<StoredProfile>
        }) => {
          const student = state.students.find((s) => s.id === where.studentId)
          if (!student) return null
          if (!student.profile) {
            student.profile = { ...create }
          } else {
            Object.assign(student.profile, update)
          }
          return student.profile
        }
      ),
    },
    admin: {
      findFirst: vi.fn(async ({ where }: { where: { email?: unknown } }) =>
        state.admins.find((a) => matchesInsensitive(a.email, where.email)) ?? null
      ),
      findUnique: vi.fn(async ({ where }: { where: { email?: string; id?: string } }) =>
        state.admins.find((a) => (where.email ? a.email === where.email : a.id === where.id)) ?? null
      ),
    },
    assessment: {
      findMany: vi.fn(async () => []),
    },
    candidateAssignment: {
      createMany: vi.fn(async () => ({ count: 0 })),
      create: vi.fn(async () => ({})),
    },
  },
}))

vi.mock('@/lib/session', () => ({
  getApiAdmin: vi.fn(async () => state.currentAdmin),
}))

import { hashPassword } from '@/lib/auth'
import { POST as studentSignIn } from '@/app/api/auth/signin/route'
import { POST as adminSignIn } from '@/app/api/auth/admin-signin/route'
import { POST as createCandidate } from '@/app/api/admin/candidates/route'
import { PATCH as updateCandidate } from '@/app/api/admin/candidates/[id]/route'

function jsonRequest(url: string, method: string, body: unknown) {
  return new NextRequest(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

beforeEach(() => {
  process.env.SESSION_SECRET = 'test-session-secret'
  state.students = []
  state.admins = []
  state.seq = 1
})

describe('authentication and candidate credential routes', () => {
  it('authenticates matching student across organizations without colliding on rollNumber', async () => {
    state.students.push({
      id: 'stu-org1',
      organizationId: 'org-1',
      rollNumber: '23R11A6707',
      email: 'other@example.com',
      name: 'Other Student',
      branch: 'CSE',
      section: 'A',
      graduationYear: 2027,
      profile: {
        studentId: 'stu-org1',
        passwordHash: await hashPassword('Other@123'),
        isActive: true,
      },
    })

    const createRes = await createCandidate(
      jsonRequest('http://localhost/api/admin/candidates', 'POST', {
        rollNumber: '23r11a6707',
        name: 'GCET Student',
        email: '23r11a6707@gcet.edu.in',
        password: ' Gcet@123 ',
      })
    )
    expect(createRes.status).toBe(201)

    const loginByEmail = await studentSignIn(
      jsonRequest('http://localhost/api/auth/signin', 'POST', {
        email: '23r11a6707@gcet.edu.in',
        password: 'Gcet@123',
        role: 'student',
      })
    )
    expect(loginByEmail.status).toBe(200)
    const emailPayload = await loginByEmail.json()
    expect(emailPayload.studentId).toBe('stu-1')

    const loginByRollWithSpace = await studentSignIn(
      jsonRequest('http://localhost/api/auth/signin', 'POST', {
        email: '23r11a6707',
        password: 'Gcet@123 ',
        role: 'student',
      })
    )
    expect(loginByRollWithSpace.status).toBe(200)
  })

  it('rejects short passwords on candidate create and reset, and authenticates after password reset', async () => {
    const shortCreate = await createCandidate(
      jsonRequest('http://localhost/api/admin/candidates', 'POST', {
        rollNumber: '23R11A6708',
        name: 'Short Pass',
        password: '123',
      })
    )
    expect(shortCreate.status).toBe(400)

    const createRes = await createCandidate(
      jsonRequest('http://localhost/api/admin/candidates', 'POST', {
        rollNumber: '23R11A6708',
        name: 'Reset Target',
        email: '23r11a6708@gcet.edu.in',
      })
    )
    expect(createRes.status).toBe(201)
    const created = await createRes.json()
    const studentId = created.student?.id ?? created.id
    expect(studentId).toBeTruthy()
    const generated = created.tempPassword ?? created.password ?? created.generatedPassword
    if (typeof generated !== 'string') {
      throw new Error(`Unexpected response payload keys: ${JSON.stringify(created)}`)
    }
    expect(generated.length).toBeGreaterThanOrEqual(6)

    const shortPatch = await updateCandidate(
      jsonRequest(`http://localhost/api/admin/candidates/${studentId}`, 'PATCH', {
        newPassword: '  abc ',
      }),
      { params: Promise.resolve({ id: studentId }) }
    )
    expect(shortPatch.status).toBe(400)

    const patchRes = await updateCandidate(
      jsonRequest(`http://localhost/api/admin/candidates/${studentId}`, 'PATCH', {
        newPassword: '  Gcet@456 ',
      }),
      { params: Promise.resolve({ id: studentId }) }
    )
    expect(patchRes.status).toBe(200)

    const loginRes = await studentSignIn(
      jsonRequest('http://localhost/api/auth/signin', 'POST', {
        email: '23r11a6708@gcet.edu.in',
        password: 'Gcet@456',
        role: 'student',
      })
    )
    expect(loginRes.status).toBe(200)
  })

  it('authenticates admin case-insensitively with trimmed email', async () => {
    state.admins.push({
      id: 'admin-1',
      organizationId: 'org-2',
      email: 'saisradha888@gmail.com',
      name: 'Sai Sradha',
      role: 'EXAM_ADMIN',
      passwordHash: await hashPassword('Admin@123'),
    })

    const res = await adminSignIn(
      jsonRequest('http://localhost/api/auth/admin-signin', 'POST', {
        email: '  Saisradha888@GMAIL.com ',
        password: 'Admin@123',
      })
    )
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.adminId).toBe('admin-1')
  })
})
