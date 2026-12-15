"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="wrap inner empty" role="alert">
      <h2>Tạm thời chưa tải được nội dung</h2>
      <button className="button secondary" onClick={reset}>
        Thử lại
      </button>
    </section>
  );
}
