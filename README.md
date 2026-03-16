## 💖 Support This Free Tool — Donate to Keep It Running!
This tool is 100% free. If it saved you time or money, please consider a small donation:
- **Bitcoin (BTC):** `bc1pzwa89e05x3ym25729tdduc0t77ktpe2xf24mwlw6ryamx3dz6v9q478eul`
- **Solana (SOL):** `DScse4Skd1JpW3sc7RrdMeJdZVkUpXw6X98B28Uv9Gmp`

Your support keeps this project free for everyone. Thank you! 🙏

---

# 401k Calculator USA 2025 | Retirement Savings and Employer Match Tool

A free, fully client-side 401(k) retirement savings calculator with 2025 IRS limits, employer match modeling, Traditional vs. Roth comparison, compound growth projections, and a year-by-year balance table — no sign-up, no data collection, no server.

Or simply visit: https://DarnOsint.github.io/us-401k-calculator

---

## Features

- **2025 IRS Contribution Limits** — $23,500 (under 50) / $31,000 (50+, with $7,500 catch-up); total cap $70,000 / $77,500
- **Employer Match Modeling** — calculates your employer's match and flags "free money" left on the table
- **Traditional vs. Roth Toggle** — pre-tax vs. post-tax comparison with tax impact estimation
- **Compound Growth Projection** — uses the standard Future Value formula with annual compounding
- **Year-by-Year Balance Table** — see every year from today to retirement
- **Interactive Growth Chart** — canvas-based visualization of your projected balance over time
- **Monthly Retirement Income Estimate** — based on the 4% safe withdrawal rule
- **IRS Limit Enforcement** — warns when contributions exceed 2025 IRS caps
- **Early Withdrawal Warning** — 10% penalty + income tax note for withdrawals before age 59½
- **RMD Note** — Required Minimum Distributions begin at age 73 (SECURE 2.0 Act)
- **Social Security Milestones** — early (62), full (67), and delayed (70) benefit notes
- **Mobile-First Dark Theme** — responsive layout, works on any device
- **No Backend, No Tracking** — 100% client-side HTML/CSS/JS

---

## Install & Run Locally

```bash
git clone https://github.com/DarnOsint/us-401k-calculator.git
cd us-401k-calculator
open index.html        # macOS
# or: xdg-open index.html   (Linux)
# or: start index.html      (Windows)
```

No build step, no dependencies, no Node.js required. Just open `index.html` in any modern browser.

---

## 2025 IRS 401(k) Reference

| Limit | Under 50 | Age 50+ |
|---|---|---|
| Employee Contribution Limit | $23,500 | $31,000 |
| Catch-Up Contribution (50+) | — | $7,500 |
| Total Limit (Employee + Employer) | $70,000 | $77,500 |
| RMD Start Age | 73 | 73 |

---

## How the Math Works

**Compound Growth (Future Value):**
```
FV = (currentBalance × (1 + r)^n) + annualContribution × ((1 + r)^n − 1) / r × (1 + r)
```
Where `r` = annual return rate, `n` = years to retirement.

**Monthly Retirement Income (4% Rule):**
```
monthlyIncome = (projectedBalance × 0.04) / 12
```

---

## License

MIT License — see [LICENSE](LICENSE)

© 2025 DarnOsint
