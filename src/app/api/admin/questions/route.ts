import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getApiAdmin } from '@/lib/session'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const admin = await getApiAdmin(request)
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const type = searchParams.get('type')
  const difficulty = searchParams.get('difficulty')
  const search = searchParams.get('search')?.trim()

  const questions = await prisma.question.findMany({
    where: {
      ...(type && type !== 'ALL' ? { type: type as any } : {}),
      ...(difficulty && difficulty !== 'ALL' ? { difficulty: difficulty as any } : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' } },
              { description: { contains: search, mode: 'insensitive' } },
              { topic: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    },
    include: {
      options: { orderBy: { order: 'asc' } },
      testCases: true,
      _count: { select: { assessments: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json({ questions })
}

export async function POST(request: NextRequest) {
  const admin = await getApiAdmin(request)
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const {
      type = 'MCQ_SINGLE',
      title,
      description,
      categoryId,
      topic,
      difficulty = 'MEDIUM',
      marks = 4,
      negativeMarks = 0,
      explanation,
      options = [],
      testCases = [],
    } = body

    if (!title || typeof title !== 'string' || !title.trim()) {
      return NextResponse.json({ error: 'Question title is required' }, { status: 400 })
    }

    const question = await prisma.question.create({
      data: {
        type,
        title: title.trim(),
        description: description?.trim() || null,
        categoryId: categoryId || null,
        topic: topic?.trim() || null,
        difficulty,
        marks: Math.max(1, Number(marks) || 1),
        negativeMarks: Math.max(0, Number(negativeMarks) || 0),
        explanation: explanation?.trim() || null,
        options:
          Array.isArray(options) && options.length > 0
            ? {
                create: options.map((opt: { text: string; isCorrect?: boolean }, idx: number) => ({
                  text: String(opt.text ?? ''),
                  isCorrect: Boolean(opt.isCorrect),
                  order: idx + 1,
                })),
              }
            : undefined,
        testCases:
          Array.isArray(testCases) && testCases.length > 0
            ? {
                create: testCases.map(
                  (tc: { input?: string; expectedOutput?: string; points?: number; isHidden?: boolean }) => ({
                    input: tc.input ?? '',
                    expectedOutput: tc.expectedOutput ?? '',
                    points: Math.max(1, Number(tc.points) || 1),
                    isHidden: Boolean(tc.isHidden),
                  })
                ),
              }
            : undefined,
      },
      include: {
        options: { orderBy: { order: 'asc' } },
        testCases: true,
      },
    })

    return NextResponse.json({ question }, { status: 201 })
  } catch (error) {
    console.error('Create question error:', error)
    return NextResponse.json({ error: 'Failed to create question' }, { status: 500 })
  }
}
