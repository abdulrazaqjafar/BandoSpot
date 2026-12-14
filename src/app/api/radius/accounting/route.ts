import { accountRadius } from "@/lib/radius";

export async function POST(request: Request) {
  const text = await request.text();
  let body: unknown = {};
  if (text.trim()) {
    const type = request.headers.get("content-type") ?? "";
    if (type.includes("application/x-www-form-urlencoded")) {
      body = Object.fromEntries(new URLSearchParams(text).entries());
    } else {
      try {
        body = JSON.parse(text) as unknown;
      } catch {
        return Response.json({ error: "Invalid request body." }, { status: 400 });
      }
    }
  }
  const result = await accountRadius(request, body);
  return Response.json(result.body, { status: result.status });
}
