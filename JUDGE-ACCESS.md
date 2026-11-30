# Decision Ledger — judge access

## Unlicensed Forge test copy

- App name: Decision Ledger Judge
- Forge app ID: `7e295089-51b9-4d26-89a0-1dc3ebb5b779`
- Version: `2.30.0` (production), `2.28.0` (development)
- Products: Jira Cloud and Confluence Cloud
- Distribution: Sharing with anyone

## Installation link

https://developer.atlassian.com/console/install/7e295089-51b9-4d26-89a0-1dc3ebb5b779?signature=AYABeCQ2LeToeHtdsx0SE33Ki2oAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBEIp3w9GRW%2FaIC63%2FAom%2BLgAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDLJ6hjDcYYZv5jMX8gIBEIA7sFLbwygeKD%2FtSacsbmgxYHIde0apac8aT9fi9i9u%2BDqHPISL1ROopuxYNIazCUxQEcEmsqBZswHH5DkAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgFHbIr1dzAM3Z0iMkFdrdeeAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMPTENVrvU8SYUY0ZnAgEQgDtpSx1H2Kkj7bVcj5CE3qbj8tUJdB%2F5m%2BhyHz8ng1q%2FeAjW4mAqxfMTcI0kDSaOLdaownm2bL7EzMktMQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAb3mvcM2zXPJKFeVNZNjeuwAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAwE1%2BlzSp1NOxVu6TUCARCAO8FuTJ6ncxmb91QiGL%2FJYtytiXmNJhtK6dpdeaABzGb687utoUt%2BAAjwAFq8qYTwibvgqfTvJfLWdCumAgAAAAAMAAAQAAAAAAAAAAAAAAAAACddQ4Q8Wwil3T%2FBAwYNrtn%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADIIFdv%2Fpov3KCMpLxFCskqu%2FtoFkCcw4ql1G4xt%2FnZo78YsbQ4O9wVB2O799zcs5nNxHKk8zXdy0gSa7o9gFkVvSiw%3D&product=jira&product=confluence

## Test steps

1. Open the installation link and install **Decision Ledger Judge** on a Jira + Confluence Cloud site where you are an admin.
2. In Jira, create or open an issue whose summary or description proposes a technology forbidden by an ADR. Demo issue: `PLAT-33510` — “Migrate billing ledger to MongoDB”.
3. In Confluence, create an ADR page containing “Financial records must use PostgreSQL. Do not use MongoDB.” Index it with the Decision Ledger webtrigger.
4. Reopen the Jira issue and open the **Decision Ledger** issue panel. The panel should show the conflicting excerpts and source links.
5. Ask the Decision Ledger Rovo Agent to search decisions or find contradictions.
6. Call the MCP webtrigger from a generic MCP client to retrieve the same evidence graph.

## Notes

- This copy is intentionally unlisted on Marketplace so judges can install it without a license.
- The Marketplace submission uses the main app `3f3365b9-251b-4fac-a389-26646a301541`, version `2.2.0` (`PUBLIC`), with the hardened release pending under `ECOHELP-191965`.
- The judge copy is already installed on the demo site. Open `PLAT-33510` to see the verified ADR-014 / MongoDB contradiction.
- Live judge query: <https://7e295089-51b9-4d26-89a0-1dc3ebb5b779.hello.atlassian-dev.net/x1/UsP5dU8IPAAvy_p81u2A41gq25Y>
- Live judge MCP: <https://7e295089-51b9-4d26-89a0-1dc3ebb5b779.hello.atlassian-dev.net/x1/PGiiQNBnTpe1-0DLC7j7BqllSzk>
- Source and verification instructions: <https://github.com/NaIWaniubi/decision-ledger-codegeist-2026>.
