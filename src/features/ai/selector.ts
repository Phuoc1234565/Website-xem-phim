import "server-only";

type Evidence = { id: string; text: string };
export type SelectionRequest = {
  intent: "summary" | "fact";
  evidence: Evidence[];
};
export type Selector = (request: SelectionRequest, signal: AbortSignal) => Promise<unknown>;

const local: Selector = async ({ evidence }) => ({ kind: "answer", id: evidence[0].id });

// No remote provider is provisioned. An approved adapter must accept only
// this projection and return parsed JSON, never a model-written answer.
export function configuredSelector(approvedAdapter?: Selector): Selector {
  return process.env.FILM_AI_MODE === "model" && approvedAdapter ? approvedAdapter : local;
}

export async function selectId(
  request: SelectionRequest, select: Selector, timeoutMs = 2500,
): Promise<string | null> {
  if (!request.evidence.length) return null;
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let output: unknown;
  try {
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(new Error("timeout"));
      }, timeoutMs);
    });
    output = await Promise.race([select(structuredClone(request), controller.signal), timeout]);
  } catch {
    output = await local(request, new AbortController().signal);
  } finally {
    clearTimeout(timer);
  }
  if (!output || typeof output !== "object" || Array.isArray(output) ||
      Object.keys(output).length !== 2 || !("kind" in output) || output.kind !== "answer" ||
      !("id" in output) || typeof output.id !== "string") return null;
  return request.evidence.some(n => n.id === output.id) ? output.id : null;
}
