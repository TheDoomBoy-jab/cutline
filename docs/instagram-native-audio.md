# Enable native Instagram Reel audio

Use the Instagram API with Facebook Login. A Creator or Business Instagram account must be linked to a Facebook Page that the person signing in can manage.

1. Create a Meta developer app and add the Instagram API with Facebook Login. For a pilot, add the person who manages the linked Page to the app's roles. For users outside app roles, complete the applicable Meta review and access requirements.
2. Add `https://creator-studio-pi-three.vercel.app/api/instagram/callback` as a valid OAuth redirect URI. Use the exact origin of the deployment when configuring another environment.
3. Enable the app permissions `pages_show_list`, `pages_read_engagement`, `instagram_basic`, `instagram_content_publish`, and `instagram_manage_insights` if Cutline will collect Insights. If using Facebook Login for Business, configure it to issue a User access token with these permissions.
4. In the Cutline Vercel project, set `CUTLINE_INSTAGRAM_LOGIN=facebook`, `CUTLINE_INSTAGRAM_APP_ID`, `CUTLINE_INSTAGRAM_APP_SECRET`, and `CUTLINE_PUBLIC_ORIGIN`. Keep the existing `CUTLINE_SESSION_KEY` if one is configured. Set `CUTLINE_FACEBOOK_LOGIN_CONFIG_ID` when using a Facebook Login for Business configuration. If the authorized Facebook user has several linked Professional accounts, set `CUTLINE_FACEBOOK_IG_ACCOUNT_ID` for this pilot or grant access to just one Page. Keep the app secret and all tokens out of chat and Git.
5. Configure the existing Cutline Reel publishing worker with its Redis and scheduler credentials before enabling publishing. Check `/api/instagram/status` after connecting and look for `canUseAudio`, `canPublish`, and `workerOnline`.
6. In Cutline, open **Share your Reel**, connect through Facebook, and leave the sound search empty for trending tracks. Enter a direct HTTPS video URL, pick a sound, and review the sound and both volume levels. After explicit approval, verify the published Reel has the selected native audio on Instagram.

Meta applies the audio during Reel publication. Its Audio API does not provide a combined video preview. Track selection depends on the catalog available to the connected account.

[Meta's Instagram Audio API guide](https://developers.facebook.com/documentation/instagram-platform/content-publishing/audio-api)
