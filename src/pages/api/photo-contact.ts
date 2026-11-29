import type { APIRoute } from "astro";
import { z } from "zod";
import { posthogProjectToken } from "@/utils/posthog";

export const prerender = false;

const contactSchema = z.object({
  name: z.string().trim().max(200),
  email: z
    .string()
    .trim()
    .max(254)
    .regex(/^\S+@\S+\.\S+$/)
    .pipe(z.email({ pattern: z.regexes.html5Email })),
  note: z
    .string()
    .transform((value) => value.replace(/\r\n?/g, "\n"))
    .pipe(z.string().max(5000).trim()),
  submissionId: z.uuidv4().optional(),
  submittedAt: z.iso.datetime({ precision: 3 }).optional(),
  attempt: z
    .string()
    .regex(/^[1-9]\d{0,5}$/)
    .optional(),
});

const sendError = "Your message couldn’t be sent. Please try again.";
// Allow for UTF-8 percent encoding of every character in the text fields.
const maxBodyBytes = 64 * 1024;

async function readFormBody(body: ReadableStream<Uint8Array>) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return text + decoder.decode();
      bytes += value.byteLength;
      if (bytes > maxBodyBytes) {
        void reader.cancel().catch(() => {});
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
}

export const POST: APIRoute = async ({ request }) => {
  const contentType = request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase();
  if (contentType !== "application/x-www-form-urlencoded") {
    return new Response("Use the contact form to send your message.", { status: 415 });
  }
  if (!request.body) return new Response("Invalid form submission.", { status: 400 });

  let body: string | null;
  try {
    body = await readFormBody(request.body);
  } catch {
    return new Response("Invalid form submission.", { status: 400 });
  }
  if (body === null) return new Response("Your message is too large.", { status: 413 });

  const form = new URLSearchParams(body);
  const parsed = contactSchema.safeParse({
    name: form.get("name") ?? "",
    email: form.get("email"),
    note: form.get("note") ?? "",
    submissionId: form.get("submissionId") ?? undefined,
    submittedAt: form.get("submittedAt") ?? undefined,
    attempt: form.get("attempt") ?? undefined,
  });
  if (!parsed.success) {
    return new Response("Check your email address and message, then try again.", { status: 400 });
  }

  const { name, email, note, submissionId, submittedAt, attempt } = parsed.data;
  const id = submissionId?.toLowerCase() ?? crypto.randomUUID();
  const now = new Date().toISOString();

  try {
    const response = await fetch("https://eu.i.posthog.com/i/v1/analytics/events", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${posthogProjectToken}`,
        "Content-Type": "application/json",
        "User-Agent": "oscarama.dev/1.0",
        "PostHog-Sdk-Info": "oscarama.dev/1.0",
        "PostHog-Request-Id": id,
        "PostHog-Attempt": attempt ?? "1",
        "PostHog-Request-Timestamp": now,
      },
      body: JSON.stringify({
        created_at: now,
        batch: [
          {
            event: "photography_contact_form_submitted",
            uuid: id,
            distinct_id: id,
            timestamp: submittedAt ?? now,
            options: { process_person_profile: false },
            properties: { name, email, note, source: "photo_portfolio" },
          },
        ],
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (response.ok) {
      const data = (await response.json()) as { results?: Record<string, { result: string }> };
      const result = data.results?.[id]?.result;
      if (result === "ok" || result === "warning") return new Response("Message sent.");
    }
  } catch {
    // Leave the submission available to retry if PostHog is unreachable.
  }

  return new Response(sendError, { status: 502 });
};
