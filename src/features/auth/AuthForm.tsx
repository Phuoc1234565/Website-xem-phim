"use client";
import { useState } from "react";
import Link from "next/link";
import { browserClient } from "@/lib/supabase/browser";
import { formError, Mode, safeNext } from "./validation";
const labels = {
  login: "Đăng nhập",
  signup: "Đăng ký",
  forgot: "Gửi liên kết đặt lại",
  reset: "Đổi mật khẩu",
};
export function AuthForm({
  mode,
  next,
  error: initialError = "",
}: {
  mode: Mode;
  next: string;
  error?: string;
}) {
  const [pending, setPending] = useState(false),
    [message, setMessage] = useState(initialError);
  const destination = safeNext(next);
  const account = (mode: Mode) =>
    "/tai-khoan?mode=" + mode + "&next=" + encodeURIComponent(destination);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const values = new FormData(event.currentTarget);
    const email = String(values.get("email") ?? "").trim(),
      password = String(values.get("password") ?? ""),
      confirm = String(values.get("confirm") ?? "");
    const invalid = formError(mode, email, password, confirm);
    if (invalid) {
      setMessage(invalid);
      return;
    }
    const client = browserClient();
    if (!client) {
      setMessage("Tài khoản chưa được cấu hình.");
      return;
    }
    setPending(true);
    setMessage("");
    const callback = new URL("/auth/callback", location.origin);
    callback.searchParams.set(
      "next",
      mode === "forgot" ? "/tai-khoan/doi-mat-khau" : destination,
    );
    try {
      if (mode === "signup") {
        const { data, error } = await client.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: callback.href },
        });
        if (error) throw error;
        if (!data.session) {
          setMessage(
            "Đã tiếp nhận đăng ký. Kiểm tra hộp thư để xác minh nếu email đủ điều kiện.",
          );
          return;
        }
      } else if (mode === "forgot") {
        const { error } = await client.auth.resetPasswordForEmail(email, {
          redirectTo: callback.href,
        });
        if (error) throw error;
        setMessage(
          "Đã tiếp nhận yêu cầu đặt lại mật khẩu. Kiểm tra hộp thư của bạn.",
        );
        return;
      } else if (mode === "reset") {
        const { error } = await client.auth.updateUser({ password });
        if (error) throw error;
      } else {
        const { error } = await client.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      }
      location.replace(destination);
    } catch (e) {
      setMessage(
        e instanceof Error
          ? "Không thực hiện được. " + e.message
          : "Không kết nối được dịch vụ tài khoản.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <section className="account-card">
      <h1>{mode === "forgot" ? "Quên mật khẩu" : labels[mode]}</h1>
      <form onSubmit={submit} noValidate>
        {mode !== "reset" && (
          <label>
            Email
            <input type="email" name="email" autoComplete="email" required />
          </label>
        )}
        {mode !== "forgot" && (
          <label>
            Mật khẩu
            <input
              type="password"
              name="password"
              required
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
            />
          </label>
        )}
        {(mode === "signup" || mode === "reset") && (
          <label>
            Nhập lại mật khẩu
            <input
              type="password"
              name="confirm"
              required
              autoComplete="new-password"
            />
          </label>
        )}
        {message && <p role="status">{message}</p>}
        <button disabled={pending} className="button primary">
          {pending ? "Đang xử lý…" : labels[mode]}
        </button>
      </form>
      <div className="actions">
        {mode !== "login" && <Link href={account("login")}>Đăng nhập</Link>}
        {mode === "login" && (
          <>
            <Link href={account("signup")}>Tạo tài khoản</Link>
            <Link href={account("forgot")}>Quên mật khẩu?</Link>
          </>
        )}
      </div>
    </section>
  );
}
