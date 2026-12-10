import {NextRequest, NextResponse} from 'next/server'
import {getApiAdmin} from '@/lib/session'
import {prisma} from '@/lib/db'

export async function GET(request: NextRequest, context:{params:Promise<{id:string}>}) {
  const admin = await getApiAdmin(request)
  if (!admin) return new NextResponse(null,{status:401})
  const {id} = await context.params
  const event = await prisma.proctoringEvent.findFirst({where:{id,eventType:'SUSPICIOUS_ACTIVITY',attempt:{assessment:{organizationId:admin.organizationId}}},select:{metadata:true}})
  if (!event?.metadata?.startsWith('data:image/jpeg;base64,')) return new NextResponse(null,{status:404})
  return new NextResponse(new Uint8Array(Buffer.from(event.metadata.split(',')[1],'base64')), {headers:{'Content-Type':'image/jpeg','Cache-Control':'private, no-store'}})
}
