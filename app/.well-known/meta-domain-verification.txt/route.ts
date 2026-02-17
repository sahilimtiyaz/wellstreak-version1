export async function GET() {
  const token = process.env.META_DOMAIN_VERIFICATION_TOKEN ?? "";
  return new Response(token, {
    status: token ? 200 : 404,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
