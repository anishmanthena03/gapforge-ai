import { NextRequest, NextResponse } from 'next/server';
import { searchPapers } from '@/lib/openalex.mjs';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const query = params.get('q') ?? '';
  const parseYear = (value: string | null) => value === null || value === '' ? null : /^\d{4}$/.test(value) ? Number(value) : NaN;
  const from = parseYear(params.get('from'));
  const to = parseYear(params.get('to'));
  const countRaw = params.get('count');
  const count = countRaw == null ? 20 : /^\d{1,2}$/.test(countRaw) ? Number(countRaw) : NaN;
  try {
    const data = await searchPapers({query,yearFrom:from,yearTo:to,count,apiKey:process.env.OPENALEX_API_KEY ?? ''});
    return NextResponse.json({...data,query},{headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Search failed.';
    const invalid = /Enter a research|Invalid |Ending year|Paper count/.test(message);
    const status = invalid ? 400 : message.includes('rate limit') ? 429 : 502;
    return NextResponse.json({error:message},{status,headers:{'Cache-Control':'no-store'}});
  }
}
