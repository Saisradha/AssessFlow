import { issueSession } from '@/lib/session-token'
import { NextRequest, NextResponse } from 'next/server'
import { authenticateStudent, authenticateAdmin } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password, role } = body

    if (!email || !password || !role) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    if (role === 'student') {
      const identifier = String(email).trim()
      // Students must log in strictly with their assigned roll number or email
      const students = await prisma.student.findMany({
        where: {
          OR: [
            { rollNumber: { equals: identifier, mode: 'insensitive' } },
            { email: { equals: identifier, mode: 'insensitive' } },
          ],
        },
      })

      if (students.length === 0) {
        return NextResponse.json({ error: 'Student not found' }, { status: 404 })
      }

      const rawPassword = String(password)
      const passwordCandidates =
        rawPassword.trim() !== rawPassword ? [rawPassword, rawPassword.trim()] : [rawPassword]

      let student = students[0]
      let result: { studentId: string | null; error?: string } = {
        studentId: null,
        error: 'Invalid credentials',
      }

      for (const candidate of students) {
        for (const pw of passwordCandidates) {
          const attempt = await authenticateStudent(candidate.rollNumber, pw, candidate.organizationId)
          if (attempt.studentId) {
            student = candidate
            result = attempt
            break
          }
          if (attempt.error === 'Account is disabled' && result.error !== 'Account is disabled') {
            result = attempt
          }
        }
        if (result.studentId) break
      }

      if (result.error || !result.studentId) {
        return NextResponse.json({ error: result.error || 'Invalid credentials' }, { status: 401 })
      }

      const response = NextResponse.json({
        success: true,
        studentId: result.studentId,
        rollNumber: student.rollNumber,
        name: student.name,
        role: 'student',
      })

      const isHttps = request.nextUrl.protocol === 'https:'
      response.cookies.set('student-session', issueSession('student', result.studentId!), {
        httpOnly: true,
        secure: isHttps,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24, // 24 hours
      })

      return response
    } else if (role === 'admin') {
      const result = await authenticateAdmin(email, password)

      if (result.error) {
        return NextResponse.json({ error: result.error }, { status: 401 })
      }

      const admin = await prisma.admin.findUnique({
        where: { id: result.adminId ?? undefined },
        select: { id: true, name: true, email: true, role: true, organizationId: true },
      })

      const response = NextResponse.json({
        success: true,
        adminId: result.adminId,
        name: admin?.name,
        email: admin?.email,
        role: admin?.role,
        organizationId: admin?.organizationId,
      })

      const isHttps = request.nextUrl.protocol === 'https:'
      response.cookies.set('admin-session', issueSession('admin', result.adminId!), {
        httpOnly: true,
        secure: isHttps,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 8, // 8 hours
      })

      return response
    } else {
      return NextResponse.json({ error: 'Invalid role' }, { status: 400 })
    }
  } catch (error) {
    console.error('Signin error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}