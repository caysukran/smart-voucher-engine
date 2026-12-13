import test from "node:test";
import assert from "node:assert/strict";
import { SmartVoucherEngine } from "../src/ruleEngine.js";

test("approves valid token and blocks replay double-spend", () => {
  const engine = new SmartVoucherEngine({
    tokenTtlSeconds: 30,
    serviceStartHour: 10,
    serviceEndHour: 21,
    maxDailyRedemptions: 1,
    maxWeeklyRedemptions: 5
  });
  engine.registerBeneficiary({ id: "U1", fullName: "Test User", active: true, tier: "STANDARD" });
  engine.registerMerchant({ id: "M1", name: "Central Dining", dailyCapacity: 50 });

  const now = new Date("2026-12-13T12:00:00Z");
  const token = { nonce: "NONCE-1", beneficiaryId: "U1", issuedAtMs: now.getTime() - 5000 };

  const first = engine.redeemAtomic(token, "M1", now);
  assert.equal(first.approved, true);

  const replay = engine.redeemAtomic(token, "M1", now);
  assert.equal(replay.approved, false);
  if (!replay.approved) {
    assert.equal(replay.code, "TOKEN_ALREADY_CONSUMED");
  }
});

test("enforces daily limit and expired rotating QR TTL", () => {
  const engine = new SmartVoucherEngine({
    tokenTtlSeconds: 30,
    serviceStartHour: 10,
    serviceEndHour: 21,
    maxDailyRedemptions: 1,
    maxWeeklyRedemptions: 5
  });
  engine.registerBeneficiary({ id: "U2", fullName: "Test User 2", active: true, tier: "SCHOLARSHIP" });
  engine.registerMerchant({ id: "M1", name: "Central Dining", dailyCapacity: 50 });

  const now = new Date("2026-12-13T14:00:00Z");
  const expired = engine.redeemAtomic({ nonce: "OLD", beneficiaryId: "U2", issuedAtMs: now.getTime() - 45000 }, "M1", now);
  assert.equal(expired.approved, false);

  const ok = engine.redeemAtomic({ nonce: "FRESH-1", beneficiaryId: "U2", issuedAtMs: now.getTime() - 3000 }, "M1", now);
  assert.equal(ok.approved, true);

  const secondSameDay = engine.redeemAtomic({ nonce: "FRESH-2", beneficiaryId: "U2", issuedAtMs: now.getTime() - 2000 }, "M1", now);
  assert.equal(secondSameDay.approved, false);
  if (!secondSameDay.approved) {
    assert.equal(secondSameDay.code, "DAILY_LIMIT_REACHED");
  }
});
