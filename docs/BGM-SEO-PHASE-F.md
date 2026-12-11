# BGM SEO Engine — Phase F

## Result

Phase F adds one English-language international customer guide and extends the existing local enquiry brief with country, business type, product interest, customization requirements, and preferred contact method. The guide is not a translated or country-specific doorway page. Existing product names, URLs, payment, prices, checkout, delivery, support and database records were not changed.

## Market readiness

- **Nigeria is the first supported market** because the current storefront checkout is NGN-only and several products are designed around Nigerian workflows. This indicates product and payment setup, not measured market demand.
- **Other African countries, the US, Canada, UK, Europe and the Middle East are exploratory audiences.** The repository contains no verified country-level search, enquiry or sales evidence to rank them. Digital guides and the Windows document-pack tool may be relevant, but product pages remain authoritative for actual compatibility and fit.
- **Payment readiness is limited.** Current `PAYSTACK_CURRENCIES` is `NGN`; USD figures are references, not enabled checkout. The Paystack account's international card eligibility was not verified. Enabling another currency or making a payment promise is outside this phase.
- No localized pages or `hreflang` tags were added. Revisit localization only when reviewed, genuinely market-specific copy and demand evidence are available.

Paystack states that international card acceptance depends on account eligibility and enablement. See [international payment enablement](https://support.paystack.com/en/articles/2130690), [eligibility requirements](https://support.paystack.com/en/articles/2127682), and the [supported currencies API documentation](https://paystack.com/docs/api/). BGM's dashboard status is unverified.

## Measurement

The existing analytics endpoint can record `international_page_viewed`, `service_enquiry_brief_prepared`, and `service_enquiry_contact_opened`. These are anonymous interest and handoff signals, not verified leads, location, completed purchases or proof that a message was sent. Analytics receives only a fixed page ID, a known service ID, and (for handoffs) `email` or `whatsapp`. It never receives enquiry form values. Do not interpret these events as country-level acquisition data.

## Changed files

- Added `international.html`; linked it from the storefront navigation.
- Added the page to static SEO rendering, sitemap generation and the public build asset list.
- Extended the existing on-device enquiry form and its explicit email/WhatsApp sharing action.
- Allowed narrowly validated, non-PII events through `api/store-status.js`.
- Added tests for page canonicalization, sitemap inclusion, form contents, analytics payload privacy, and event validation.

## Data, configuration and security

- Database and migrations: none.
- New environment variables: none.
- Payment, currency and pricing code: unchanged.
- Enquiry form data stays in the browser unless the customer clicks the sharing link. The user must still send the prepared message in their email or WhatsApp app.
- Analytics contains no country, contact information, message content, or product customer record. Analytics-provider availability is optional; events are discarded when it is not configured.

## Validation

- `npm.cmd test`: **160 passed, 0 failed**.
- `npm.cmd run check`: passed; syntax/config checks covered 99 JavaScript files.
- `npm.cmd run build`: passed; 24 public assets generated, including the static international page.
- `git diff --check`: passed.
- No real transaction, external enquiry, email or WhatsApp message was sent. No production performance baseline or Search Console market-demand export was available, so no before/after performance or market-demand claim is made.

## Deploy and rollback

The work is on branch `preview-phase-f` in `work/phase-f-git`. The Phase F Preview deployment `bgm-digital-solutions-58xbnyssz-babatunde1.vercel.app` reached `READY`; `/international.html` and `/sitemap.xml` returned HTTP 200, the sitemap contains the canonical international URL, and the Preview response has `X-Robots-Tag: noindex`.

On 11 December 2026, the reviewed branch commit `90cdce8949587fe4933227b7b56e5ee05dab1e9b` was staged with Production environment settings and no domain assignment, checked, then promoted as deployment `dpl_22uzULxm4f9wr4NSNaa2cNnfQyCh`. This release contains the cumulative approved Phase A–F changes because Production had been at `4c0c0a3` before rollout. Live checks returned HTTP 200 for the homepage, `/international.html`, `/sitemap.xml`, `/product.html?id=client-pack-assembler`, `/campus-bursary.html`, `/services.html`, and `/app.js`. The homepage navigation links to the international page; canonical and sitemap URL are correct; Production pages do not carry `X-Robots-Tag: noindex`. The deployed app script still contains the product-comparison and Campus video-preview code. Vercel reported no runtime errors for the release in the first 30-minute check. No checkout or transaction was initiated.

The Phase E SEO content workspace remains disabled in Production: its production feature flag and admin credential are not configured, and its additive tables were applied only to the isolated Preview database. The storefront release does not expose those drafts or require that migration. The enquiry brief was validated locally without sending it; analytics records only the privacy-limited events described above.

For a later Preview refresh, push the reviewed `preview-phase-f` branch. Do not enable the private content workspace or apply its migration to Production without a separate reviewed rollout and valid owner-managed credential. Keep payment currencies and checkout environment unchanged.

If this release causes an issue, roll Production back in Vercel to its previous deployment, `dpl_Ca9JeYVaM549kNGfPTudagJc3gTm`. Source rollback is to revert the Phase F changes on `preview-phase-f`; do not reset or overwrite the separate, uncommitted main workspace.

## Limitations and next step

This page does not establish international demand, international payment acceptance, local regulatory compliance, or product compatibility beyond what each product page says. Before promoting overseas checkout, verify Paystack account eligibility and the actual customer payment journey in a safe test environment. Prioritize further markets only after reviewing Search Console country data and actual enquiry/purchase records.
