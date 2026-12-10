import { getApiAdmin } from '@/lib/session'
import { issueSession } from '@/lib/session-token'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { hashPassword } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const name = String(body.name ?? '').trim()
    const email = String(body.email ?? '').trim().toLowerCase()
    const password = String(body.password ?? '')

    if (name.length < 2) {
      return NextResponse.json({ error: 'Name must be at least 2 characters' }, { status: 400 })
    }
    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: 'Please provide a valid email address' }, { status: 400 })
    }
    if (password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 })
    }

    const existing = await prisma.admin.findUnique({ where: { email } })
    if (existing) {
      return NextResponse.json({ error: 'An admin account with this email already exists' }, { status: 409 })
    }

    const issuer = await getApiAdmin(request)
    if (!issuer && (await prisma.admin.count() > 0 || (process.env.NODE_ENV === 'production' && (!process.env.ADMIN_BOOTSTRAP_TOKEN || body.bootstrapToken !== process.env.ADMIN_BOOTSTRAP_TOKEN)))) {
      return NextResponse.json({error: 'An existing administrator must create this account.'}, {status: 403})
    }
    let org = issuer ? await prisma.organization.findUnique({where: {id: issuer.organizationId}}) : await prisma.organization.findFirst()
    if (!org) {
      org = await prisma.organization.create({
        data: { name: 'AssessFlow Organization' },
      })
    }

    const passwordHash = await hashPassword(password)
    const admin = await prisma.admin.create({
      data: {
        organizationId: org.id,
        name,
        email,
        passwordHash,
        role: 'EXAM_ADMIN',
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        organizationId: true,
      },
    })

    const response = NextResponse.json({ success: true, admin }, { status: 201 })

    // Only auto-login if the caller requested it (default true for self-signup; false when admin creates another admin)
    if (body.autoSignIn !== false) {
      const isHttps = request.nextUrl.protocol === 'https:'
      response.cookies.set('admin-session', issueSession('admin', admin.id), {
        httpOnly: true,
        secure: isHttps,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 8,
      })
    }

    return response
  } catch (error) {
    console.error('Admin register error:', error)
    return NextResponse.json({ error: 'Failed to create admin account' }, { status: 500 })
  }
}
