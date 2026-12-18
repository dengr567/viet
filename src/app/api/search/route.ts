import { getData } from "@/catalogue";
export async function POST(request: Request) {
  return Response.json(
    await getData(true, new URL(request.url).searchParams.get("city") || ""),
  );
}
