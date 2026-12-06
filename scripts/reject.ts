import { sendDecision } from "./approval.ts";

// Usage: pnpm run reject <offerId> <reason>. Declines a held deal; the worker then points its payTo back at itself.
const [offerId, ...reason] = process.argv.slice(2);
if (!offerId || !reason.length) throw new Error("Usage: pnpm run reject <offerId> <reason>");
await sendDecision("REJECT", offerId, reason.join(" "));
