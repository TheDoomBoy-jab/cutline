# Current production flow: Windsor

Google/GitHub remain the sign-in methods. Direct Instagram sign-in and its setup
panel are deferred. The multi-Reel library uses the encrypted Windsor key already
saved in the signed-in user's vault through POST /api/instagram/live-insights (action: discover).
It requests account/media metadata and metrics together, without manual media IDs.
30/90/365-day ranges select posts by publication date; account filtering is local.
Up to 500 deduplicated Reels are shown, with explicit truncation messaging.

Cutline checks every two minutes while visible, but does not force Windsor's cache
to refresh. Source data_fetched_at timestamps drive chart history; fetching the same
cached report does not create a new observation. Missing metrics remain blank.
Pending/errors retain the prior display. Device history is scoped to the vault user,
and account changes/sign-out abort requests and clear visible data.

Validated against the connected Instagram account through the Windsor plugin:
a recent Reel was discovered with actual metrics. Browser regression coverage uses
mocked data for multiple Reels, mobile/desktop, and existing sign-in/insights flows.

---
The following describes the deferred direct-Meta integration:

# Instagram account tracking

The new account library discovers Reels through Instagram Business Login and
refreshes selected Reels every two minutes while the page is visible. Six recent
Reels are initially selected. Load more discovers older posts. Trends use bounded
15-minute observations in account-scoped IndexedDB; history stays on this device.
This is not a background account-wide collector.

Instagram login uses the existing encrypted HttpOnly server cookie. It does not
unlock Supabase rows or bypass a Supabase MFA challenge. The existing cloud vault
and optional authenticator still use Google/GitHub sign-in. The insights endpoint
accepts only owner-bound, signed selections obtained from the authenticated account's
media listing, with at most 12 Reels per batch and three concurrent Graph calls.
Missing metrics are not treated as zero; per-Reel errors retain old snapshots.

## Activation still required

Production reported `configured: false` during implementation. Configure the Meta
Instagram product and set these server-only variables: CUTLINE_INSTAGRAM_APP_ID,
CUTLINE_INSTAGRAM_APP_SECRET, CUTLINE_PUBLIC_ORIGIN, and CUTLINE_SESSION_KEY
(32 random bytes encoded as base64url). Optional CUTLINE_INSTAGRAM_GRAPH_VERSION
defaults to v27.0 for the account library.

Register https://creator-studio-pi-three.vercel.app/api/instagram/callback as the
redirect URI. Permissions: instagram_business_basic and
instagram_business_manage_insights; existing publishing also requests
instagram_business_content_publish. A Creator or Business account is required.
Use app roles for testing; other creators require Meta Advanced Access/app review.
Never commit secrets. Reconnect when the token expires or access is revoked.

58 Node tests pass. Mocked browser tests at 390px and 1440px cover Instagram login,
two-Reel tracking, pause, plus existing vault/Windsor regression flows. Real Meta
login and live account discovery still require configuration and validation.

Official references:
- https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login
- https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/get-started
- https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights
