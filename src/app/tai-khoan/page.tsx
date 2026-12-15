import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/features/auth/AuthForm";
import { safeNext } from "@/features/auth/validation";
import { serverClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
export default async function Account({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; next?: string; error?: string }>;
}) {
  const query = await searchParams;
  const client = await serverClient();
  if (!client)
    return (
      <div className="wrap inner">
        <section className="account-card">
          <h1>Tài khoản</h1>
          <p>
            Đăng nhập và đồng bộ chưa được cấu hình. Tủ phim và tiến độ xem của
            bạn đang lưu trên thiết bị này.
          </p>
          <Link className="button primary" href="/tu-phim">
            Mở tủ phim
          </Link>
        </section>
      </div>
    );
  const { data } = await client.auth.getUser();
  if (data.user && !query.error) redirect("/tai-khoan/ho-so");
  const mode =
    query.mode === "signup" || query.mode === "forgot" ? query.mode : "login";
  return (
    <div className="wrap inner">
      <AuthForm
        key={mode}
        mode={mode}
        next={safeNext(query.next)}
        error={
          query.error ? "Liên kết xác minh không hợp lệ hoặc đã hết hạn." : ""
        }
      />
    </div>
  );
}
