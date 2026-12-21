import {NextRequest,NextResponse} from 'next/server';
import {expandCitationMap} from '@/lib/citation-map.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(request:NextRequest){
  try{
    const data=await expandCitationMap({exclude:(request.nextUrl.searchParams.get('exclude')??'').split(',').slice(0,200),id:request.nextUrl.searchParams.get('id')??'',apiKey:process.env.OPENALEX_API_KEY??''});
    return NextResponse.json(data,{headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
  }catch(error){
    const message=error instanceof Error?error.message:'Unable to expand citations.';
    const status=message.startsWith('Invalid')?400:/rate limit/.test(message)?429:502;
    return NextResponse.json({error:message},{status,headers:{'Cache-Control':'no-store'}});
  }
}
