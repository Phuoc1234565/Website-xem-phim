// Enforce the same limit on chunked requests without Content-Length.
export async function readBoundedJson<T>(
  request: Request, limit: number, parse: (value: unknown) => T | null,
): Promise<T | 400 | 413> {
  if (Number(request.headers.get("content-length")) > limit) return 413;
  const reader = request.body?.getReader();
  if (!reader) return 400;
  const bytes = new Uint8Array(limit);
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (length + value.length > limit) {
        void reader.cancel().catch(() => {});
        return 413;
      }
      bytes.set(value, length);
      length += value.length;
    }
    const json = new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, length));
    return parse(JSON.parse(json)) ?? 400;
  } catch {
    return 400;
  } finally {
    reader.releaseLock();
  }
}
