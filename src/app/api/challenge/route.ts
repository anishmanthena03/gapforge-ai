import { challenge, valid } from "@/lib/challenge.mjs";
export async function POST(req: Request) {
  const body = await req.text();
  if (body.length > 32000)
    return Response.json({ error: "Request too large." }, { status: 413 });
  let input;
  try {
    input = JSON.parse(body);
  } catch {
    input = null;
  }
  if (!valid(input))
    return Response.json(
      {
        error:
          "Enter a descriptive idea (3–1000 characters). Each optional field accepts up to 1000 characters.",
      },
      { status: 400 },
    );
  try {
    return Response.json(await challenge(input), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json(
      { error: "Review unavailable. Please retry." },
      { status: 502 },
    );
  }
}
