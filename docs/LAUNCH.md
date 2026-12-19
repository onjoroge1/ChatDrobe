# ChatDrobe 0.9.2 launch checklist

19 December 2026 • Desktop Chrome • Private beta • Paid launch blocked

## What works in this branch

- 14 Free themes, reading controls, notes, prompts, shortcuts, timer and saved appearances. No account needed for these.
- Premium adds five themes, three Living Worlds, the natural cat and optional motion. In Read, save a named workspace with a 5, 25, 45 or 90 minute duration. Start restores the layout and runs the timer. Apply changes appearance alone. Starting another timed workspace while a timer runs is blocked. Profiles stay local and can be backed up.
- The home page previews Write, Code and Read scenes without creating timers. Premium and pricing explain the difference. The $3.99 monthly plan is for simulated payments only. The $29 annual alternative is a planned option. Use a new monthly test price ID before enabling any sandbox and reconcile old test subscriptions separately.
- Local evidence includes 81 website, 289 extension and 135 server checks under Node 22 plus eight isolated PostgreSQL tests. Simulated providers exercise checkout, account recovery, webhook handling, refunds, disputes and cancellation. Browser fixtures cover previews, account UI, motion and timed workspace controls. Full native package and installed upgrade checks need a runner with Chrome extension support.
- The production website responded at www.chatdrobe.com. The public health checks reported owner login available, public email login unavailable, billing off and extension signing ready with matching public key. These findings apply to the existing deployment. Preview uses separate configuration.

## P0 • Before inviting external testers

- [ ] Require all four CI workflows on the candidate. Review the combined changes from #28, #29 and #30 together. Reconcile older #12 and #18 against the current renderer before closing or extracting any unique work.
- [ ] Confirm sending verification in Resend. Four outbound records were added and checked in Vercel. Incoming MX was left alone. Set or verify AUTH_EMAIL_FROM and a domain-scoped RESEND_API_KEY on the correct deployment. Redeploy, check public status, then test delivery, resend limits, expiration and login in a fresh profile. Confirm support replies reach a monitored inbox.
- [ ] Test Free, admin and eligible subscriber sign-in with the installed package. Verify exact extension ID allowlisting, optional host permission, pairing code approval, signed access and the selected scene on the correct tab. Test offline, 429, clock skew, revocation, link expiry, browser restart, stale proof and recovery. Confirm local work survives loss of access.
- [ ] Run [native acceptance](PREMIUM-REPAIR-ACCEPTANCE.md) on signed-in ChatGPT. Include short and long threads, side panels, zoom, dark mode, reduced motion, keyboard, streaming, voice, input composition, overlays and draft preservation. Measure CPU and memory on a long thread. Document minimum usable width and fallback behavior.
- [ ] Test upgrade in place from 0.7.0 and 0.9.1 with real local data, backups, malformed imports, storage pressure, uninstall and reset. Verify restored data cannot enable text sampling or start timers.
- [ ] Approve one versioned review ZIP and SHA-256, verify clean install with a second tester, and document rollback. Keep the private build away from the public install CTA until distribution is ready.

## P0 • Before charging

- [ ] Keep payments simulated until a dedicated ChatDrobe sandbox is authorized. Never reuse another product's credentials. Verify a licensed per-unit $3.99 USD monthly test price, portal cancellation, webhook endpoint, signing secret, event selection and account-mode separation. See [test pilot](PAYMENTS-TEST-PILOT.md).
- [ ] Run purchase through activation with real sandbox events. Cover duplicate clicks, interrupted return, delayed and repeated webhooks, declined/renewal payments, cancellation at term, expiry, refund, dispute, account relink and payment recovery. Reconcile Stripe, database and signed access after each event. Never let checkout return alone unlock Premium.
- [ ] Decide final price, operator identity, tax treatment, renewal notices, refund terms and support process. Review account deletion, retention, privacy, terms, consent for Word Bites and data disclosures.
- [ ] Implement and separately review live billing. Current code deliberately rejects live mode. Isolate keys, objects, customer IDs, webhook verification, issuer, audience and production config. Verify production migrations, backups, monitoring, incident owner and emergency checkout shutdown. Require explicit approval before any live transaction.

## P1 • Distribution and website

- [ ] Resolve #4 by verifying canonical URL, redirect and hosting. Set siteUrl, prepare store listing, screenshots, support link, privacy and permission explanations. Remove sandbox branding only for an approved production build. Resolve #5 with verified storeUrl or approved downloadUrl and checksum. Resolve #6 only after the payment and disclosure checks.
- [ ] Verify the complete visitor journey on phone and desktop, including realistic motion, accessible controls, Free install, Premium activation, billing management and help. Update outdated plan names and version references in historical documentation. Enable indexing only after public URLs and install links work.
- [ ] Roll out to a small cohort. Measure install success, first saved setup, repeat starts, conversion, failed activation and cancellations with consent or voluntary feedback. Do not collect prompt bodies or conversations.

## Premium experiments after launch gates

1. Pin favorite sessions to the first panel for faster repeat use. Measure second-week repeat starts.
2. Offer optional time-of-day profiles with an explicit manual override and no surprise motion.
3. Test local session history and curated route packs before a second paid tier. Keep basic reading controls, backups and accessibility available to everyone.
