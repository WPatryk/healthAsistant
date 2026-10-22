# R1: Fitatu integration research (2026-10-21)

**Status:** the research is complete and the user decided on 2026-10-21 (see [Decision](#decision-2026-10-21)). Nothing has been implemented.

**Author:** a read-only research subagent (Claude Opus), working from public web pages only. It used no credentials or live accounts, installed nothing and ran no third-party code.

**Scope:** decision D32, including unofficial MCP servers. This is software research, not legal advice. Where the reading of the Terms of Service is uncertain, that is flagged.

## Findings

| Route | Terms of Service | Credentials | Fields | Reliability | Privacy | Automatable |
|---|---|---|---|---|---|---|
| **CSV export (current)** | Allowed. It is an official Premium feature ([help](https://www.fitatu.com/pl/help/jak-dziala-funkcja-%22eksport-danych%22)). | None in our code | Meals with kcal, macros and optional fiber. Goals are not mentioned. | High. Premium only, export from the app, at most 30 days per export. | Best | Import only. Exporting stays a manual step on the phone. |
| **Health Connect (Android)** | Allowed. It is an official Premium sync ([Terms §III](https://www.fitatu.com/pl/regulations), [help](https://www.fitatu.com/en/help/can-fitatu-sync-with-other-devices-and-apps)). | Phone only | Fitatu says it sends "meals". **Not verified:** whether macros, fiber or meal type come through. | Medium. Built-in exports are backup ZIPs, so a third-party reader app is needed. | Third-party app | Partly |
| **Apple Health (iOS)** | Allowed. Official sync. | Phone only | Same open question as Health Connect | Medium. Automation needs a paid app such as Health Auto Export. | Third-party app | Yes, with a paid app |
| **Private API / scraping** | **Prohibited, as read.** [Terms](https://www.fitatu.com/pl/regulations) §VI.4(a) bans automated use "z wykorzystaniem botów, skryptów". §VI.4(b) bans bypassing technical limits, and §V.5 bans decompiling. The penalty is a block or termination (§VI.5, §V.7). | Email and password, or a browser token, held by our code | Richest. This is the only route that also returns **goals**. | Low. Reverse-engineered, so it can change without notice. | Our code would hold the credentials | Fully |
| **Community MCP servers** | Same as private API. One README itself warns it "may breach Fitatu's ToS". | **Third-party code holds the Fitatu credentials** | See below | Low to medium | Highest risk | Fully |
| **Our own MCP server** | Depends on the route it wraps | — | — | — | — | Adds no new data source. If built, it should be read-only and serve the stored weekly logs. |

Unofficial MCP servers and clients found (none are official). The most mature are listed first:
- [Jezue/fitatu_library](https://github.com/Jezue/fitatu_library): Python, PyPI `fitatu-api`, MIT licence. It is in the MCP Registry and has a read-only mode.
- [AndekQR/fitatu-mcp-unofficial](https://github.com/AndekQR/fitatu-mcp-unofficial): TypeScript, MIT licence. Its Dockerfile copies `.env` into the image, and its remote URL has no authentication.
- [karolswitala/fitatu-mcp](https://github.com/karolswitala/fitatu-mcp): read-only, returns fiber, has no licence.
- [MaciejWiatr/fitatu-mcp](https://github.com/MaciejWiatr/fitatu-mcp)
- [Kymylyy/fitatu-wrapper](https://github.com/Kymylyy/fitatu-wrapper)
- [teziovsky](https://github.com/teziovsky/fitatu-mcp-unofficial), a fork of AndekQR

The quick search on 2026-10-21 that found "no published MCP server" is superseded by this list.

Stars, dates and feature lists are as reported by the researcher on 2026-10-21. Re-check them before relying on them.

## Recommendation (as proposed)

1. **Primary route: keep the CSV export.** It is the only route that is clearly allowed. It keeps credentials out of our code, and the parser already exists. Possible small improvements: export one week at a time, and save the file to a fixed folder that the import picks up.
2. **Fallback route: Health Connect or Apple Health,** but only after a one-meal field test shows that per-meal kcal and macros come through. Building a parser is a separate implementation group.
3. **Not recommended:** community MCP servers or our own private-API client, because of the Terms risk (account block or termination) and the risk of handing credentials to third-party code. If the user accepts that risk explicitly, the least-bad option is Jezue's library in read-only mode, run locally, pinned and code-reviewed, and placed behind our own import that writes the weekly log.
4. **D33 is unchanged.** Fitatu goals can only be read through the prohibited routes, so targets stay in the nutritionist plan.

## Decision (2026-10-21)

The user accepted the recommendations:

- **D34: no automated access.** That rules out community MCP servers, a private-API client of our own, and scraping.
- **D35: CSV export stays the primary route.** Two convenience improvements are noted as candidates and are not scheduled: one-week exports, and a fixed folder that `fitatu:import` picks files up from. Adding them would need its own approved implementation group.
- **D36: the user declined the Health Connect / Apple Health field test.** That route stays closed unless the user reopens it.
- **Q37, asking Fitatu (help@fitatu.com) for an official API or written permission for personal automation:** deferred by the user on 2026-10-21; no email is planned. If the user reopens this, they send it themselves. Written permission could reopen D34.

R1 is closed. No design contract changed.
