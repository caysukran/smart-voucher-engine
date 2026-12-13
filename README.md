<div align="center">

# 🔐 Smart Voucher & Entitlement Rule Engine
### Enterprise Quota, Time-Window & Anti-Double-Spend Backend Engine
*Kurumsal Dijital Hak, Kota, Zaman Penceresi ve Çift Kullanım Engelleme Kural Motoru*

<p align="center">
  <img src="https://img.shields.io/badge/LANGUAGE-TYPESCRIPT_5.6-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/SPEC-OPENAPI_3.1-6BA539?style=for-the-badge&logo=openapiinitiative&logoColor=white" alt="OpenAPI 3.1" />
  <img src="https://img.shields.io/badge/ARCHITECTURE-IDEMPOTENT_%26_ATOMIC-4F46E5?style=for-the-badge" alt="Atomic" />
  <img src="https://img.shields.io/badge/LICENSE-MIT-10B981?style=for-the-badge" alt="MIT License" />
</p>

</div>

---

## 🎯 Problem Statement / Proje Amacı

**🇬🇧 English:**  
Digital subsidy, meal-voucher, and municipal/corporate entitlement platforms face critical integrity challenges: **QR replay attacks (double-spending)**, **daily/weekly quota bypasses**, **off-hour redemptions**, and **venue capacity overflows**. **Smart Voucher Engine** implements a deterministic, single-transaction TypeScript business rule pipeline with formal OpenAPI 3.1 contracts.

**🇹🇷 Türkçe:**  
Kurumsal yemek desteği, burs/sosyal yardım kuponları ve dijital hak yönetim sistemlerinde en kritik teknik riskler; **30 saniyelik QR kodların aynı anda iki kez okutulması (çift kullanım / double-spend)**, **günlük/haftalık kota aşımı**, **öğün saati dışı kullanım** ve **işletme kontenjan taşmasıdır**. Bu proje, tüm iş kurallarını tek bir atomik işlemde doğrulayan modüler bir **TypeScript İş Kuralları Motoru** sunar.

---

## ⚙️ Business Rule Pipeline / İş Kuralları Hattı

```mermaid
sequenceDiagram
    participant POS as Cashier Terminal (POS)
    participant Engine as SmartVoucherEngine
    participant Ledger as Immutable Quota Ledger

    POS->>Engine: redeemAtomic(nonce, beneficiaryId, merchantId)
    Engine->>Engine: 1. Nonce Replay Guard (Anti-Double-Spend)
    Engine->>Engine: 2. Rotating QR TTL Validation (<= 30s)
    Engine->>Engine: 3. Beneficiary Active Status & Service Window
    Engine->>Ledger: 4. Verify Daily Limit, ISO-Week Cap & Venue Quota
    alt All Invariants Satisfied
        Engine->>Ledger: 5. Lock Nonce + Append Atomic Redemption Record
        Engine-->>POS: 200 OK (TX-ID & Remaining Quota)
    else Rule Violation
        Engine-->>POS: 409 / 422 Deterministic Rejection Code
    end
```

---

## ✨ Engineered Safeguards / Teknik Güvenceler

| Rule Layer | Invariant Enforced | Rejection Code |
| :--- | :--- | :--- |
| **Idempotency Lock** | Prevents concurrent or sequential QR replay | `TOKEN_ALREADY_CONSUMED` |
| **Rotating TTL Guard** | Rejects stale screenshots older than 30 seconds | `TOKEN_EXPIRED` |
| **Eligibility Guard** | Verifies active beneficiary status | `BENEFICIARY_INACTIVE` |
| **Schedule Policy** | Enforces service hours (e.g., 11:00–20:00) | `OUTSIDE_SERVICE_WINDOW` |
| **Quota Aggregator** | Enforces daily cap & ISO-8601 weekly cap | `DAILY_LIMIT_REACHED` / `WEEKLY_QUOTA_EXCEEDED` |
| **Venue Allocation** | Protects daily merchant portion capacity | `MERCHANT_CAPACITY_EXHAUSTED` |

---

## 📁 Repository Structure / Dosya Yapısı

```text
smart-voucher-engine/
├── src/
│   ├── types.ts            # Domain models, policy interfaces & rejection codes
│   ├── ruleEngine.ts       # Deterministic rule pipeline & atomic ledger commit
│   └── demo.ts             # Executable scenario simulation
├── tests/
│   └── ruleEngine.test.ts  # Automated unit tests for replay & quota invariants
├── openapi.yaml            # OpenAPI 3.1 REST contract specification
├── package.json
└── tsconfig.json
```

---

## 🚀 Quick Start / Kurulum ve Test

```bash
git clone https://github.com/caysukran/smart-voucher-engine.git
cd smart-voucher-engine
npm install

# Run automated rule engine tests
npm test

# Run interactive redemption & double-spend prevention demo
npm run demo
```

---

## 👩‍💻 Author / Geliştirici

**Şükran Çay** — Management Information Systems (MIS) · [@caysukran](https://github.com/caysukran)
