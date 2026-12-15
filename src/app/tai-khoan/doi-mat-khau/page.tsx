import { redirect } from "next/navigation";
import { serverClient } from "@/lib/supabase/server";
import { AuthForm } from "@/features/auth/AuthForm";
export const dynamic = "force-dynamic";
export default async function Reset() {
  const client = await serverClient();
  if (!client || !(await client.auth.getUser()).data.user)
    redirect("/tai-khoan?mode=forgot");
  return (
    <div className="wrap inner">
      <AuthForm mode="reset" next="/tai-khoan/ho-so" />
    </div>
  );
}
