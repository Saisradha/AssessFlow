import { NextRequest, NextResponse } from 'next/server'
import crypto from 'node:crypto'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim()
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim()
  const returnTo = request.nextUrl.searchParams.get('from') === 'admin' ? '/auth/admin-signin' : '/auth/signin'

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(new URL(`${returnTo}?googleError=not_configured`, request.nextUrl.origin))
  }

  const state = crypto.randomBytes(24).toString('hex')
  const redirectUri = `${request.nextUrl.origin}/api/auth/google/callback`

  const googleUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  googleUrl.searchParams.set('client_id', clientId)
  googleUrl.searchParams.set('redirect_uri', redirectUri)
  googleUrl.searchParams.set('response_type', 'code')
  googleUrl.searchParams.set('scope', 'openid email profile')
  googleUrl.searchParams.set('state', state)
  googleUrl.searchParams.set('prompt', 'select_account')

  const response = NextResponse.redirect(googleUrl)
  const isHttps = request.nextUrl.protocol === 'https:'
  response.cookies.set('google-oauth-state', state, {
    httpOnly: true,
    secure: isHttps,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 10,
  })
  response.cookies.set('google-oauth-return', returnTo, {
    httpOnly: true,
    secure: isHttps,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 10,
  })

  return response
}
