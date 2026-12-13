import crypto from "node:crypto";
import {
  Beneficiary,
  MerchantVenue,
  PolicyConfig,
  RedemptionOutcome,
  RedemptionRecord,
  VoucherToken
} from "./types.js";

export class SmartVoucherEngine {
  private readonly policy: PolicyConfig;
  private readonly beneficiaries = new Map<string, Beneficiary>();
  private readonly merchants = new Map<string, MerchantVenue>();
  private readonly consumedNonces = new Set<string>();
  private readonly ledger: RedemptionRecord[] = [];

  constructor(policy: PolicyConfig) {
    this.policy = policy;
  }

  registerBeneficiary(b: Beneficiary): void {
    this.beneficiaries.set(b.id, b);
  }

  registerMerchant(m: MerchantVenue): void {
    this.merchants.set(m.id, m);
  }

  getLedgerSnapshot(): readonly RedemptionRecord[] {
    return [...this.ledger];
  }

  /**
   * Executes deterministic MIS entitlement validation and atomic single-use redemption.
   * Guarantees zero double-spend on token nonces and strict quota invariants.
   */
  redeemAtomic(token: VoucherToken, merchantId: string, now: Date = new Date()): RedemptionOutcome {
    // 1. Replay / Double-Spend Guard (Idempotency Lock)
    if (this.consumedNonces.has(token.nonce)) {
      return {
        approved: false,
        code: "TOKEN_ALREADY_CONSUMED",
        reason: "Rotating QR/Voucher nonce has already been redeemed."
      };
    }

    // 2. Dynamic Token TTL Check (e.g., 30-second rotating QR code)
    const ageSeconds = (now.getTime() - token.issuedAtMs) / 1000;
    if (ageSeconds < 0 || ageSeconds > this.policy.tokenTtlSeconds) {
      return {
        approved: false,
        code: "TOKEN_EXPIRED",
        reason: `Token age (${ageSeconds.toFixed(1)}s) exceeds TTL of ${this.policy.tokenTtlSeconds}s.`
      };
    }

    // 3. Beneficiary Eligibility Check
    const beneficiary = this.beneficiaries.get(token.beneficiaryId);
    if (!beneficiary || !beneficiary.active) {
      return {
        approved: false,
        code: "BENEFICIARY_INACTIVE",
        reason: "Beneficiary account is missing or suspended."
      };
    }

    // 4. Operational Time-Window Check
    const hour = now.getUTCHours();
    if (hour < this.policy.serviceStartHour || hour >= this.policy.serviceEndHour) {
      return {
        approved: false,
        code: "OUTSIDE_SERVICE_WINDOW",
        reason: `Redemption hour (${hour}:00 UTC) is outside allowed window (${this.policy.serviceStartHour}:00-${this.policy.serviceEndHour}:00 UTC).`
      };
    }

    // 5. Daily & ISO-Week Quota Evaluation
    const dayKey = now.toISOString().slice(0, 10);
    const weekKey = this.computeIsoWeekKey(now);

    const userDailyCount = this.ledger.filter(
      (r) => r.beneficiaryId === beneficiary.id && r.dayKey === dayKey
    ).length;
    if (userDailyCount >= this.policy.maxDailyRedemptions) {
      return {
        approved: false,
        code: "DAILY_LIMIT_REACHED",
        reason: `Beneficiary already used ${userDailyCount}/${this.policy.maxDailyRedemptions} daily allowance on ${dayKey}.`
      };
    }

    const userWeeklyCount = this.ledger.filter(
      (r) => r.beneficiaryId === beneficiary.id && r.weekKey === weekKey
    ).length;
    if (userWeeklyCount >= this.policy.maxWeeklyRedemptions) {
      return {
        approved: false,
        code: "WEEKLY_QUOTA_EXCEEDED",
        reason: `Beneficiary reached weekly cap (${this.policy.maxWeeklyRedemptions}) for ${weekKey}.`
      };
    }

    // 6. Merchant Daily Capacity Check
    const merchant = this.merchants.get(merchantId);
    if (!merchant) {
      return {
        approved: false,
        code: "MERCHANT_CAPACITY_EXHAUSTED",
        reason: "Unregistered merchant terminal."
      };
    }

    const merchantUsedToday = this.ledger.filter(
      (r) => r.merchantId === merchant.id && r.dayKey === dayKey
    ).length;
    if (merchantUsedToday >= merchant.dailyCapacity) {
      return {
        approved: false,
        code: "MERCHANT_CAPACITY_EXHAUSTED",
        reason: `Venue '${merchant.name}' exhausted its daily quota (${merchant.dailyCapacity}).`
      };
    }

    // 7. Atomic Commit (Single-step nonce lock + immutable ledger append)
    this.consumedNonces.add(token.nonce);
    const record: RedemptionRecord = {
      transactionId: `TX-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      nonce: token.nonce,
      beneficiaryId: beneficiary.id,
      merchantId: merchant.id,
      redeemedAtIso: now.toISOString(),
      dayKey,
      weekKey
    };
    this.ledger.push(record);

    return {
      approved: true,
      transactionId: record.transactionId,
      remainingWeeklyQuota: this.policy.maxWeeklyRedemptions - (userWeeklyCount + 1),
      remainingMerchantCapacity: merchant.dailyCapacity - (merchantUsedToday + 1),
      record
    };
  }

  private computeIsoWeekKey(date: Date): string {
    const tmp = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
    const dayNum = tmp.getUTCDay() || 7;
    tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((tmp.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
    return `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
  }
}
