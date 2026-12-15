export type Mode = "login" | "signup" | "forgot" | "reset";
export function safeNext(raw: unknown) {
  const fallback = "/tai-khoan/ho-so";
  if (
    typeof raw !== "string" ||
    !raw.startsWith("/") ||
    raw.startsWith("//") ||
    /[\\\u0000-\u001f\u007f]/.test(raw)
  )
    return fallback;
  try {
    const url = new URL(raw, "https://internal.invalid");
    if (
      url.origin !== "https://internal.invalid" ||
      url.pathname.startsWith("//")
    )
      return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}
export function formError(
  mode: Mode,
  email: string,
  password: string,
  confirm: string,
) {
  if (mode !== "reset" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return "Nhập địa chỉ email hợp lệ.";
  if (mode !== "forgot" && !password) return "Nhập mật khẩu.";
  if (mode === "signup" || mode === "reset") {
    if (password.length < 8) return "Mật khẩu cần ít nhất 8 ký tự.";
    if (password !== confirm) return "Hai mật khẩu chưa khớp.";
  }
  return "";
}
