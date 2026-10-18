# Ticket 16 return record

Finding 6.1; no hard dependency. Shared parseDuration now matches the complete hours-and-minutes form before a minutes-only fragment. No second parser or new format is introduced. Existing clock, minutes-only, hours-only and short compound formats remain covered.

Acceptance: before changing the parser, a direct capture showed `1h 30min` became 30 through both parser and consuming workout conversion. Independent arithmetic pins 1 × 60 + 30 = 90, and 2 × 60 + 15 = 135. Both regression tests failed on baseline then passed. The production browser/CLI fixture stores 90 minutes; the scraper-to-sync regression pins the emitted calendar payload at 5400 seconds. See ticket-16-capture.txt, ticket-16-red.txt, final-tests.txt and real-run.md.

Shared source/check/doc/review/delivery details: SUMMARY.md, checks.md, documentation-impact.md and delivery.md. Review/publication pending at this snapshot. No GitHub issue number inferred from local ticket ID 16.
