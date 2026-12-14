import { authorizeRadius } from "@/lib/radius";

export async function POST(request: Request) {
  const body = await readRadiusBody(request);
  if (body === null) return Response.json({ error: "Invalid request body." }, { status: 400 });
  const result = await authorizeRadius(request, body);
  return Response.json(result.body, { status: result.status });
}

async function readRadiusBody(request: Request) {
  const text = await request.text();
  if (!text.trim()) return {};
  const type = request.headers.get("content-type") ?? "";
  if (type.includes("application/x-www-form-urlencoded")) {
    return Object.fromEntries(new URLSearchParams(text).entries());
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}
