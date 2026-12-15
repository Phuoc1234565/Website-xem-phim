import { NextRequest, NextResponse } from "next/server";
import { serverClient } from "@/lib/supabase/server";
import { safeNext } from "@/features/auth/validation";
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const client = await serverClient();
  const code = params.get("code"),
    hash = params.get("token_hash"),
    type = params.get("type");
  let verified = false;
  if (client) {
    if (code)
      verified = !(await client.auth.exchangeCodeForSession(code)).error;
    else if (
      hash &&
      (type === "email" || type === "signup" || type === "recovery")
    )
      verified = !(await client.auth.verifyOtp({ token_hash: hash, type }))
        .error;
  }
  const next =
    type === "recovery"
      ? "/tai-khoan/doi-mat-khau"
      : safeNext(params.get("next"));
  const response = new NextResponse(null, {
    status: 303,
    headers: {
      Location: verified ? next : "/tai-khoan?error=verification",
      "Referrer-Policy": "no-referrer",
    },
  });
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
