import Link from "next/link";
import { EditorialError, staff } from "@/features/editorial/server";
import { Workspace } from "@/features/editorial/Workspace";
import "./studio.css";

export const metadata = {
  title: "Quản trị nội dung",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function Admin() {
  try {
    await staff();
  } catch (err) {
    return (
      <div className="wrap inner">
        <section className="account-card">
          <h1>Quản trị nội dung</h1>
          <p role="status">
            {err instanceof EditorialError
              ? err.message
              : "Chưa tải được khu quản trị."}
          </p>
          {err instanceof EditorialError && err.status === 401 && (
            <Link className="button primary" href="/tai-khoan?next=%2Fquan-tri">
              Đăng nhập
            </Link>
          )}
          <Link className="back" href="/">
            ← Về trang chủ
          </Link>
        </section>
      </div>
    );
  }
  return <Workspace />;
}
