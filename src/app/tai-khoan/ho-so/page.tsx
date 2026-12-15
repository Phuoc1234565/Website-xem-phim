import { published } from "@/features/catalog/public";
import { redirect } from "next/navigation";
import { serverClient } from "@/lib/supabase/server";
import { Profile } from "@/features/auth/Profile";
export const dynamic = "force-dynamic";
export default async function AccountProfile() {
  const client = await serverClient();
  const user = client ? (await client.auth.getUser()).data.user : null;
  if (!user) redirect("/tai-khoan");
  return (
    <div className="wrap inner">
      <Profile titles={await published()} owner={user.id} email={user.email ?? ""} />
    </div>
  );
}
