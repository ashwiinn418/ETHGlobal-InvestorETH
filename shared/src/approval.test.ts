import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { type ApprovalTerms, approvalMessage, signedByApprover } from "./approval.ts";

const approver = privateKeyToAccount(generatePrivateKey());
const stranger = privateKeyToAccount(generatePrivateKey());
const terms: ApprovalTerms = { action: "APPROVE", offerId: "offer-1", ensName: "tagbot.agentvc.eth", amount: 4_000_000, reason: "" };
const sign = (t: ApprovalTerms, who = approver) => who.signMessage({ message: approvalMessage(t) });

describe("signedByApprover", () => {
  it("accepts the approver's signature on the same terms", async () => {
    assert.equal(await signedByApprover(terms, await sign(terms), approver.address), true);
  });

  it("rejects a signature from anyone else", async () => {
    assert.equal(await signedByApprover(terms, await sign(terms, stranger), approver.address), false);
  });

  it("rejects a signature moved to another action, offer, agent or amount", async () => {
    const signature = await sign(terms);
    for (const changed of [
      { ...terms, action: "REJECT" as const },
      { ...terms, offerId: "offer-2" },
      { ...terms, ensName: "translatebot.agentvc.eth" },
      { ...terms, amount: 5_000_000 },
      { ...terms, reason: "changed" },
    ]) {
      assert.equal(await signedByApprover(changed, signature, approver.address), false);
    }
  });

  it("rejects when there is no approver record or the signature is malformed", async () => {
    assert.equal(await signedByApprover(terms, await sign(terms), null), false);
    assert.equal(await signedByApprover(terms, "0x1234", approver.address), false);
  });
});
