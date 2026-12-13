export type RejectionCode =
  | "TOKEN_EXPIRED"
  | "TOKEN_ALREADY_CONSUMED"
  | "BENEFICIARY_INACTIVE"
  | "OUTSIDE_SERVICE_WINDOW"
  | "DAILY_LIMIT_REACHED"
  | "WEEKLY_QUOTA_EXCEEDED"
  | "MERCHANT_CAPACITY_EXHAUSTED";

export interface PolicyConfig {
  tokenTtlSeconds: number;
  serviceStartHour: number; // e.g., 11 (11:00)
  serviceEndHour: number;   // e.g., 21 (21:00)
  maxDailyRedemptions: number;
  maxWeeklyRedemptions: number;
}

export interface Beneficiary {
  id: string;
  fullName: string;
  active: boolean;
  tier: "STANDARD" | "SCHOLARSHIP";
}

export interface MerchantVenue {
  id: string;
  name: string;
  dailyCapacity: number;
}

export interface VoucherToken {
  nonce: string;
  beneficiaryId: string;
  issuedAtMs: number;
}

export interface RedemptionRecord {
  transactionId: string;
  nonce: string;
  beneficiaryId: string;
  merchantId: string;
  redeemedAtIso: string;
  dayKey: string;
  weekKey: string;
}

export type RedemptionOutcome =
  | {
      approved: true;
      transactionId: string;
      remainingWeeklyQuota: number;
      remainingMerchantCapacity: number;
      record: RedemptionRecord;
    }
  | {
      approved: false;
      code: RejectionCode;
      reason: string;
    };
