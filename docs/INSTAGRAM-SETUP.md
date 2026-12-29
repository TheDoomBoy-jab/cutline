# Instagram setup

One Meta login covers signing in with Instagram, account folders, Reel numbers, posting, and songs. Without the settings below, the editor still works and Insights says that Instagram login is not switched on.

## What a creator needs

- An Instagram **Business or Creator** account. Personal accounts cannot use Meta's API. Switching is free in the Instagram app.
- No Facebook Page. Meta's login offers both Instagram and Facebook, and may ask the creator to pick or create a business portfolio.

## Create the Meta app

1. In [Meta for Developers](https://developers.facebook.com/apps/), create an app that a **business portfolio** owns, with the use case **Manage messaging & content on Instagram**.
2. Under **Customize → API setup with Unified login**, create a login configuration that carries the **Instagram Login Compatible** label. It needs `instagram_basic`, `instagram_content_publish` and `instagram_manage_insights`. The dashboard also requires `instagram_manage_messages`, which Cutline does not use.
3. Add `https://YOUR-CUTLINE-DOMAIN/api/instagram/callback` as a redirect URI. It must match `CUTLINE_PUBLIC_ORIGIN` exactly.
4. In the Vercel project, set the variables below, then redeploy. Never put secrets in `config.json` or in chat.

| Variable | Value |
|---|---|
| `CUTLINE_INSTAGRAM_APP_ID` | The Meta app ID |
| `CUTLINE_INSTAGRAM_APP_SECRET` | The Meta app secret |
| `CUTLINE_INSTAGRAM_LOGIN_CONFIG_ID` | The login configuration ID |
| `CUTLINE_PUBLIC_ORIGIN` | The site's exact HTTPS origin, no trailing slash |
| `CUTLINE_SESSION_KEY` | 32 random bytes, base64url (see `creator-studio/.env.example`) |
| `CUTLINE_GRAPH_VERSION` | Optional. Defaults to `v27.0` |

5. Run `supabase/migrations/202612280001_instagram_connections.sql` on the vault's Supabase project. It stores each connected account, encrypted with `CUTLINE_VAULT_KEY`.

`CUTLINE_INSTAGRAM_LOGIN_CONFIG_ID` can stay empty to use the older Instagram Login with the *Instagram* app ID and secret. That version has no songs.

**Who can connect.** While the app is in development, only people with a role on it can. Everyone else needs Meta's App Review and business verification first. The site says connecting is invite-only before anyone leaves for Instagram, and guests get a sample account with made-up numbers. Once the app is approved, remove `INVITE_ONLY` in `creator-studio/instagram-client.js` and the label in `index.html`.

## How the login is kept

- **Signed in to Cutline (Google or GitHub):** each connected account is a row only its owner can read, with the token encrypted by the server. Up to 12 accounts.
- **Signed in with Instagram:** the login lives in an encrypted cookie that page scripts cannot read. Saved Reels stay in that browser, because there is no Cutline account to keep them in.
- The page never receives a token.

## Songs

Instagram's [Audio API](https://developers.facebook.com/documentation/instagram-platform/content-publishing/audio-api) lets Cutline search and play music and original sounds, and Instagram adds the chosen one **when the Reel is posted**.

- The song is not in the downloaded MP4, and there is no preview of the finished Reel with the song.
- Instagram chooses which part of the song plays; the API has no setting for it.
- Only songs Instagram clears for other apps appear, which is fewer than in the Instagram app.
- The file behind the listen button is a temporary preview, so Cutline never saves it or mixes it into an export.

## Posting

Instagram fetches the video from a public link. Paste one, or let Cutline upload the MP4 to your own Cloudinary account first. Nothing is posted until the creator confirms the account, video, caption and song. The tab stays open until Instagram is done, unless the optional [background worker](SETUP.md#optional-posting-in-the-background-and-24-hour-results) is on.

## Moving from Windsor

Earlier versions read Instagram through Windsor. Saved Reels still open. Any Windsor key kept in the browser is deleted on the next visit. Once this version is live and working, run `supabase/migrations/202612280002_drop_windsor.sql` to delete the keys saved on the server. That cannot be undone.

## References

- [Unified Login](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/get-started)
- [Media insights](https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights)
