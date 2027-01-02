# Freight accounts and save recovery

Open **HQ → Colony supply** to see upcoming and overdue upkeep, orbital and surface stocks, and the first surface shortage if no more supplies arrive or are produced. The company cash line measures upkeep coverage above the existing reserve before other spending. It uses shared company cash. Paid upkeep appears alongside operating costs, which include upkeep when it comes due.

**Freight cash reconciliation** shows the opening and closing available and held balances. Transfers into the account and escrow holds are movements of cash. Cargo purchases and carrier payments spend it. Company ship costs, return sales, and return commissions use company cash directly. The account starts recording from the first movement after an older save is loaded.

In **Bridge → Freight network**, compare delivery costs, the estimate if the return earns zero, and the estimate when the buyer pays for the quoted return cargo. Mark **Sell available surplus on the return leg** when posting a manual job to a colony with an active supply agreement. The quote uses today's cargo, prices, and buyer demand. Other ships can reach the stock first. The receipt compares the saved booking estimate with the completed trip. HQ shows the same booking estimate for standing routes.

## 56-day replay

The earlier fresh Normal Derelict career was replayed from its survey checkpoint through both settlements and the day 735–791 operating window. It used the existing staffing, relief and funding decisions, with a save/reload in transit. Both colonies ended at 100% health with no overdue upkeep. Lark Sluice lost 40,550 GT from operations and Silt Basin lost 34,255 GT. The accounting changes preserved the earlier result.

| Restricted freight cash, days 736–791 | Available | Held |
| --- | ---: | ---: |
| Opening | 38,750 GT | 21,230 GT |
| Company transfers | +200,000 GT | — |
| Awards moved into escrow | −221,966 GT | +221,966 GT |
| Unused escrow released | +26,650 GT | −26,650 GT |
| Cargo purchases | — | −74,564 GT |
| Carrier freight paid | — | −124,577 GT |
| Closing | 43,434 GT | 17,405 GT |
| Unclassified movement | 0 GT | 0 GT |

Each site accrued and paid 14,720 GT in upkeep during that window. The other costs on the site reports include repairs, cargo and assigned ship costs. The table reconciles the restricted network cash. Consolidating the entire company account and its ship expenses remains a separate step.

Order 158 delivered all 16 metals from Slag Hook to Silt Basin. At booking its estimated net was +1,423 GT if the buyer paid for the quoted return cargo. It ended at −3,709 GT with no return sale. On late or lost loads, the existing delivery and payment rules still apply.

## Verification

All 526 automated checks passed. Tests cover denied or full storage, fallback after a damaged primary, freight balances through reload, and paid, missed, and owned-ship return loads. In the browser, Continue recovered the day 791 save after a deliberately damaged primary, and the next reload found the restored primary. The HQ receipts and stock reports were checked at desktop and phone widths. A short 90-day Classic bot sweep matched v3.6.84 with the same settings.
