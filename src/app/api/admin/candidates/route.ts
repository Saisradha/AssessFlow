import { randomBytes } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getApiAdmin } from '@/lib/session'
import { hashPassword } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const admin = await getApiAdmin(request)
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const search = searchParams.get('search')?.trim()
  const branch = searchParams.get('branch')
  const limit = Math.min(250, Math.max(10, Number(searchParams.get('limit')) || 50))

  const where = {
    organizationId: admin.organizationId,
    ...(branch && branch !== 'ALL' ? { branch } : {}),
    ...(search
      ? {
          OR: [
            { rollNumber: { contains: search, mode: 'insensitive' as const } },
            { name: { contains: search, mode: 'insensitive' as const } },
            { email: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {}),
  }

  const [students, total] = await Promise.all([
    prisma.student.findMany({
      where,
      include: {
        profile: { select: { isActive: true, lastLogin: true } },
        _count: { select: { candidateAssignments: true, attempts: true } },
      },
      orderBy: { rollNumber: 'asc' },
      take: limit,
    }),
    prisma.student.count({ where: { organizationId: admin.organizationId } }),
  ])

  return NextResponse.json({ students, total })
}

export async function POST(request: NextRequest) {
  const admin = await getApiAdmin(request)
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { rollNumber, name, email, branch, section, graduationYear, password, assignToLive = true } = body

    if (!rollNumber || !name) {
      return NextResponse.json({ error: 'Roll number and name are required' }, { status: 400 })
    }

    const cleanRoll = String(rollNumber).trim().toUpperCase()
    const existing = await prisma.student.findUnique({
      where: {
        organizationId_rollNumber: {
          organizationId: admin.organizationId,
          rollNumber: cleanRoll,
        },
      },
    })

    if (existing) {
      return NextResponse.json({ error: 'A student with this roll number already exists' }, { status: 409 })
    }

    const trimmedPassword =
      password !== undefined && password !== null ? String(password).trim() : ''
    if (trimmedPassword.length > 0 && trimmedPassword.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters' },
        { status: 400 }
      )
    }
    const rawPassword =
      trimmedPassword.length >= 6 ? trimmedPassword : randomBytes(15).toString('base64url')
    const passwordHash = await hashPassword(rawPassword)

    const student = await prisma.student.create({
      data: {
        organizationId: admin.organizationId,
        rollNumber: cleanRoll,
        name: String(name).trim(),
        email: email?.trim() || null,
        branch: branch?.trim() || null,
        section: section?.trim() || null,
        graduationYear: graduationYear ? Number(graduationYear) : null,
        profile: {
          create: {
            passwordHash,
            isActive: true,
          },
        },
      },
      include: {
        profile: { select: { isActive: true, lastLogin: true } },
        _count: { select: { candidateAssignments: true, attempts: true } },
      },
    })

    if (assignToLive) {
      const liveAssessments = await prisma.assessment.findMany({
        where: { organizationId: admin.organizationId, status: { in: ['LIVE', 'PUBLISHED', 'SCHEDULED'] } },
        select: { id: true },
      })
      if (liveAssessments.length > 0) {
        await prisma.candidateAssignment.createMany({
          data: liveAssessments.map((a) => ({
            assessmentId: a.id,
            studentId: student.id,
            isActive: true,
          })),
          skipDuplicates: true,
        })
      }
    }

    return NextResponse.json({ student, generatedPassword: rawPassword }, { status: 201 })
  } catch (error) {
    console.error('Create student error:', error)
    return NextResponse.json({ error: 'Failed to create student' }, { status: 500 })
  }
}
