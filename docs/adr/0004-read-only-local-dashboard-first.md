---
status: accepted
---

# The local API and dashboard start read-only; web-triggered actions (task 3.4) are deferred

Iteration 3 exposes only GET endpoints, listens only on `127.0.0.1` and has no login. Error responses name the type of file that failed but never include file contents or paths. Task 3.4 (POST sync/import endpoints and an in-memory job queue) is in the original plan, but it conflicts with the same plan's "read-only MVP" goal and would add remote writes, concurrency and authorization questions to a local personal-data tool. The task stays in the roadmap as deferred. Revisit it once the read-only dashboard is in use and the user wants to start imports from the browser. The `importFitatu()` command extracted for the terminal menu is the intended reuse point when that happens (D5, D20, D25).
