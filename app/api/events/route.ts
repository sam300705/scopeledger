import { readHistory } from "@/features/activity/history";
import { failure, json } from "@/lib/server";

export async function GET(request: Request) {
  try {
    return json(await readHistory(new URL(request.url).searchParams));
  } catch (error) {
    return failure(error);
  }
}
