import { type Hex, encodeAbiParameters, keccak256 } from "viem";
import { z } from "zod";

export const MAX_ROUNDS = 2;

export const Pitch = z.object({ ensName: z.string(), requestedAmount: z.number().int().positive() });
export type Pitch = z.infer<typeof Pitch>;

export const Offer = z.object({
  offerId: z.string(),
  ensName: z.string(),
  round: z.number().int().min(1).max(MAX_ROUNDS),
  amount: z.number().int().positive(),
  sharePct: z.number().positive(),
  cap: z.number().positive(),
  expiresAt: z.string(),
});
export type Offer = z.infer<typeof Offer>;

// What the investor answers to a pitch or a counter.
export const InvestorReply = z.discriminatedUnion("status", [
  z.object({ status: z.literal("OFFER"), offer: Offer }),
  z.object({ status: z.literal("REJECTED"), reason: z.string() }),
  z.object({ status: z.literal("PENDING_APPROVAL"), reason: z.string() }),
  z.object({ status: z.literal("ACCEPTED"), offer: Offer, splitContract: z.string() }),
  z.object({ status: z.literal("FUNDED"), offerId: z.string(), tranche: z.number().int(), txId: z.string() }),
]);
export type InvestorReply = z.infer<typeof InvestorReply>;

// What the worker answers to an offer.
export const WorkerReply = z.discriminatedUnion("action", [
  z.object({ action: z.literal("ACCEPT"), offerId: z.string(), signature: z.string().regex(/^0x[0-9a-fA-F]+$/) }),
  z.object({ action: z.literal("COUNTER"), offerId: z.string(), amount: z.number().int().positive(), sharePct: z.number().positive() }),
  z.object({ action: z.literal("REJECT"), offerId: z.string(), reason: z.string() }),
]);
export type WorkerReply = z.infer<typeof WorkerReply>;

// After ACCEPTED the worker points its payTo at the split contract, then tells the investor.
export const DealReady = z.object({ offerId: z.string() });

// Share and cap go in as basis points so the hash is the same however the numbers are formatted.
export function offerHash(offer: Offer): Hex {
  return keccak256(
    encodeAbiParameters(
      [
        { type: "string" },
        { type: "string" },
        { type: "uint8" },
        { type: "uint256" },
        { type: "uint256" },
        { type: "uint256" },
        { type: "uint256" },
      ],
      [
        offer.offerId,
        offer.ensName,
        offer.round,
        BigInt(offer.amount),
        BigInt(Math.round(offer.sharePct * 100)),
        BigInt(Math.round(offer.cap * 100)),
        BigInt(Math.floor(Date.parse(offer.expiresAt) / 1000)),
      ],
    ),
  );
}
