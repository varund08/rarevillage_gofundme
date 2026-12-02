import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { COACH_DAILY_LIMIT, COACH_HISTORY, COACH_INSTRUCTIONS, COACH_MODEL, fundContext } from "@/lib/coach";

export const maxDuration = 300; // seconds (Vercel), for long drafts

async function authorize(fundId: string) {
  const user = await currentUser();
  if (!user) return null;
  if (user.role === "ADMIN") return user;
  const m = await db.fundMember.findUnique({ where: { userId_fundId: { userId: user.id, fundId } } });
  return m ? user : null;
}

const bodySchema = z.object({ message: z.string().trim().min(1).max(4000) });

export async function POST(req: Request, { params }: { params: Promise<{ fundId: string }> }) {
  const { fundId } = await params;
  const user = await authorize(fundId);
  if (!user) return new Response("Not found", { status: 404 });

  // Server actions get Next's Origin check for free; this route checks it itself.
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (!origin || !host || new URL(origin).host !== host) return new Response("Forbidden", { status: 403 });

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response("Please write a message (up to 4,000 characters).", { status: 400 });

  const today = new Date(new Date().toDateString());
  const used = await db.coachMessage.count({ where: { userId: user.id, role: "user", createdAt: { gte: today } } });
  if (used >= COACH_DAILY_LIMIT) {
    return new Response(`You've reached today's limit of ${COACH_DAILY_LIMIT} messages. The coach will be back tomorrow.`, { status: 429 });
  }

  const history = (
    await db.coachMessage.findMany({ where: { fundId, userId: user.id }, orderBy: { createdAt: "desc" }, take: COACH_HISTORY })
  ).reverse();
  await db.coachMessage.create({ data: { fundId, userId: user.id, role: "user", content: parsed.data.message } });

  const messages: Anthropic.Beta.BetaMessageParam[] = [
    ...history.map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
    { role: "user", content: parsed.data.message },
  ];
  // The API needs the conversation to start with the user; drop a leading reply.
  while (messages.length && messages[0].role !== "user") messages.shift();

  const context = await fundContext(fundId);
  const encoder = new TextEncoder();

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      let reply = ""; // everything shown to the family this turn
      let modelText = ""; // what Claude actually wrote
      try {
        // Created here so a missing API key becomes a friendly message, not a 500.
        const client = new Anthropic();
        const stream = client.beta.messages.stream({
          model: COACH_MODEL,
          max_tokens: 16000,
          output_config: { effort: "medium" },
          // On a safety decline, the API retries on a fallback model in the same call.
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          cache_control: { type: "ephemeral" },
          system: [
            { type: "text", text: COACH_INSTRUCTIONS },
            { type: "text", text: context },
          ],
          messages,
        });
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            reply += event.delta.text;
            modelText += event.delta.text;
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal") {
          const note = "\n\nI can't help with that one. Try asking another way, or reach out to the Rare Village team.";
          reply += note;
          controller.enqueue(encoder.encode(note));
        } else if (final.stop_reason === "max_tokens") {
          const note = "\n\n(That ran long and got cut off. Ask me to continue.)";
          reply += note;
          controller.enqueue(encoder.encode(note));
        }
      } catch (err) {
        let note = "Sorry, the coach couldn't answer just now. Please try again in a minute.";
        if (err instanceof Anthropic.AuthenticationError || (err instanceof Error && /api ?key|credentials/i.test(err.message))) {
          note = "The coach isn't connected yet. Rare Village needs to add an Anthropic API key (ANTHROPIC_API_KEY) to the site's settings.";
        } else if (err instanceof Anthropic.RateLimitError) {
          note = "The coach is busy right now. Please try again in a minute.";
        } else if (err instanceof Anthropic.APIError) {
          console.error("coach API error", err.status, err.message);
        } else {
          console.error("coach error", err);
        }
        const shown = (reply ? "\n\n" : "") + note;
        reply += shown;
        controller.enqueue(encoder.encode(shown));
      } finally {
        // Save only real answers, so error notes never become part of the
        // conversation that's sent back to Claude.
        if (modelText) await db.coachMessage.create({ data: { fundId, userId: user.id, role: "assistant", content: reply } });
        controller.close();
      }
    },
  });

  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ fundId: string }> }) {
  const { fundId } = await params;
  const user = await authorize(fundId);
  if (!user) return new Response("Not found", { status: 404 });
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== req.headers.get("host")) return new Response("Forbidden", { status: 403 });
  await db.coachMessage.deleteMany({ where: { fundId, userId: user.id } });
  return new Response(null, { status: 204 });
}
