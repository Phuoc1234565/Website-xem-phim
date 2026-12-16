"use client";
import Link from "next/link";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <section className="wrap inner empty" role="alert">
      <h1>Tạm thời chưa tải được nội dung</h1>
      <button className="button secondary" onClick={() => retry()}>
        Thử lại
      </button>
      <Link href="/">Trở về trang chủ</Link>
    </section>
  );
}
