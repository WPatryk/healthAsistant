# Ticket 03 return record

Finding 4.2; no hard dependency. Explicit week/day reading failures now throw, the scraper returns null on failure, and its CLI exits 1 before saving. The combined workflow awaits the scraper, so no calendar client/sync step starts after rejection. Confirmed empty days produce no date-only entries. Extraction returning null also fails the full read rather than saving an incomplete plan.

Acceptance: page tests reject unverified week, invisible/missing day and absent activities; orchestration regression persists/syncs only the valid session alongside six rest days. The real local browser baseline invented seven entries; final valid week saves one, empty week saves zero, and missing/unreadable/wrong-week combined runs preserve prior bytes and never start sync. See real-run.md and final-cli.json. No live calendar writes performed. All-rest standalone sync still rejects an empty plan before calendar access; changing that policy is outside the ticket.

Shared source/check/doc/review/delivery details: SUMMARY.md, checks.md, documentation-impact.md and delivery.md. Review/publication pending at this snapshot. GitHub issue mapping was not available on the implementation base; local ticket ID is not assumed to be an issue number.
