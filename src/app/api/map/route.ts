import {NextRequest,NextResponse} from 'next/server';
import {searchCitationMap} from '@/lib/citation-map.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(request:NextRequest) {
  const p=request.nextUrl.searchParams;
  const query=p.get('q')??'';
  const raw=p.get('count')??'3';
  const count=/^(3|10|15|20|25|30)$/.test(raw)?Number(raw):NaN;
  try {
    const data=await searchCitationMap({query,count,mode:p.get('mode')??'sample',apiKey:process.env.OPENALEX_API_KEY??''});
    return NextResponse.json(data,{headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
  }catch(error){
    const message=error instanceof Error?error.message:'Unable to load citation map.';
    const status=/Invalid |Enter a research|Paper count/.test(message)?400:/rate limit/.test(message)?429:502;
    return NextResponse.json({error:message},{status,headers:{'Cache-Control':'no-store'}});
  }
}
