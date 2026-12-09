import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const response = NextResponse.json({ success: true })

    response.cookies.set('student-session', '', { path: '/', maxAge: 0 })
    response.cookies.set('admin-session', '', { path: '/', maxAge: 0 })

    return response
  } catch (error) {
    console.error('Signout error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}