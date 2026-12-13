import { SmartVoucherEngine } from "./ruleEngine.js";

const engine = new SmartVoucherEngine({
  tokenTtlSeconds: 30,
  serviceStartHour: 11,
  serviceEndHour: 20,
  maxDailyRedemptions: 1,
  maxWeeklyRedemptions: 5
});

engine.registerBeneficiary({ id: "USR-101", fullName: "Ayşe Yılmaz", active: true, tier: "SCHOLARSHIP" });
engine.registerMerchant({ id: "MRC-01", name: "Kampüs Mutfak A", dailyCapacity: 150 });

const simTime = new Date("2026-12-13T13:15:00Z");
const qrToken = { nonce: "QR-982341-A", beneficiaryId: "USR-101", issuedAtMs: simTime.getTime() - 8000 };

console.log("1) First Redemption:", engine.redeemAtomic(qrToken, "MRC-01", simTime));
console.log("2) Replay / Double-Spend Attempt:", engine.redeemAtomic(qrToken, "MRC-01", simTime));
