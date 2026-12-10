import { renderCardOgResponse } from "@/lib/og/render-card-og";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  return renderCardOgResponse(request, slug, "back");
}
