import { NextRequest, NextResponse } from 'next/server'
import crypto from 'node:crypto'
import { prisma } from '@/lib/db'
import { hashPassword } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin
  const returnTo = request.cookies.get('google-oauth-return')?.value || '/auth/signin'
  const expectedState = request.cookies.get('google-oauth-state')?.value

  const code = request.nextUrl.searchParams.get('code')
  const state = request.nextUrl.searchParams.get('state')
  const oauthError = request.nextUrl.searchParams.get('error')

  if (oauthError) {
    return NextResponse.redirect(new URL(`${returnTo}?googleError=access_denied`, origin))
  }

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(new URL(`${returnTo}?googleError=invalid_state`, origin))
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim()
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim()
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(new URL(`${returnTo}?googleError=not_configured`, origin))
  }

  try {
    const redirectUri = `${origin}/api/auth/google/callback`
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    })

    if (!tokenRes.ok) {
      return NextResponse.redirect(new URL(`${returnTo}?googleError=token_exchange_failed`, origin))
    }

    const tokens = await tokenRes.json()
    const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    })

    if (!userRes.ok) {
      return NextResponse.redirect(new URL(`${returnTo}?googleError=userinfo_failed`, origin))
    }

    const profile = await userRes.json()
    const email = String(profile.email ?? '').trim().toLowerCase()
    const name = String(profile.name ?? email.split('@')[0] ?? 'Google Admin').trim()

    if (!email || profile.email_verified !== true) {
      return NextResponse.redirect(new URL(`${returnTo}?googleError=unverified_email`, origin))
    }

    let admin = await prisma.admin.findUnique({ where: { email } })

    if (!admin) {
      let org = await prisma.organization.findFirst()
      if (!org) {
        org = await prisma.organization.create({
          data: { name: 'AssessFlow Organization' },
        })
      }
      const randomSecret = crypto.randomBytes(24).toString('hex')
      const passwordHash = await hashPassword(randomSecret)
      admin = await prisma.admin.create({
        data: {
          organizationId: org.id,
          email,
          name,
          passwordHash,
          role: 'EXAM_ADMIN',
        },
      })
    }

    const response = NextResponse.redirect(new URL('/admin/dashboard', origin))
    const isHttps = request.nextUrl.protocol === 'https:'
    response.cookies.set('admin-session', admin.id, {
      httpOnly: true,
      secure: isHttps,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 8,
    })
    response.cookies.set('google-oauth-state', '', { path: '/', maxAge: 0 })
    response.cookies.set('google-oauth-return', '', { path: '/', maxAge: 0 })

    return response
  } catch (error) {
    console.error('Google OAuth callback error:', error)
    return NextResponse.redirect(new URL(`${returnTo}?googleError=oauth_failed`, origin))
  }
}
