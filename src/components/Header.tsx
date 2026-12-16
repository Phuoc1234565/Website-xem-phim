"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, Search } from "lucide-react";
export function Brand() {
  return (
    <Link
      className="brand"
      href="/"
      aria-label="Xem Phim AI Mỗi Ngày, trang chủ"
    >
      <svg width="47" height="38" viewBox="0 0 52 40" aria-hidden="true">
        <path
          d="M5 29V11c0-4 3-6 7-4l16 8c4 2 4 6 0 8l-16 9c-4 2-7 1-7-3Z"
          fill="none"
          stroke="#ff7567"
          strokeWidth="6"
        />
        <path
          d="M7 35c14 3 34-9 39-23"
          fill="none"
          stroke="#ffe6c3"
          strokeWidth="2.3"
        />
        <path d="m44 1 2 5 5 1-5 2-2 5-1-5-5-2 5-1Z" fill="#ffe6c3" />
      </svg>
      <span>Xem Phim AI Mỗi Ngày</span>
    </Link>
  );
}
export function Header() {
  const path = usePathname();
  return (
    <header className="mast">
      <div className="mast-inner">
        <Brand />
        <nav aria-label="Điều hướng chính">
          {[
            ["/", "Trang chủ"],
            ["/kham-pha", "Khám phá"],
            ["/lich-phat", "Lịch phát"],
            ["/tu-phim", "Tủ phim"],
            ["/tai-khoan", "Tài khoản"],
          ].map(([href, label]) => (
            <Link
              key={href}
              href={
                href === "/tai-khoan" && !path.startsWith("/tai-khoan")
                  ? href + "?next=" + encodeURIComponent(path)
                  : href
              }
              onClick={
                href === "/tai-khoan" && !path.startsWith("/tai-khoan")
                  ? (event) => {
                      if (
                        event.metaKey ||
                        event.ctrlKey ||
                        event.shiftKey ||
                        event.altKey
                      )
                        return;
                      event.preventDefault();
                      location.assign(
                        href +
                          "?next=" +
                          encodeURIComponent(
                            location.pathname + location.search + location.hash,
                          ),
                      );
                    }
                  : undefined
              }
              aria-current={path === href ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
        <form className="nav-search" action="/kham-pha" role="search" aria-label="Tìm nhanh">
          <button aria-label="Tìm kiếm">
            <Search size={18} />
          </button>
          <input
            name="q"
            aria-label="Tìm phim AI"
            placeholder="Tìm phim"
            maxLength={100}
          />
        </form>
        <Link className="shelf-icon" aria-label="Mở tủ phim" href="/tu-phim">
          <Bookmark size={19} />
        </Link>
      </div>
    </header>
  );
}
