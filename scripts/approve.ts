import { sendDecision } from "./approval.ts";

// Usage: pnpm run approve <offerId> [reason]. Releases the held tranche once the investor verifies the signature.
const [offerId, ...reason] = process.argv.slice(2);
if (!offerId) throw new Error("Usage: pnpm run approve <offerId> [reason]");
await sendDecision("APPROVE", offerId, reason.join(" "));
