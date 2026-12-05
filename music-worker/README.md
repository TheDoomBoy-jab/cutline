# Cutline music worker

This persistent service searches Lucida in a saved Chromium profile. It downloads the chosen result, uses FFmpeg to make an MP3 clip no longer than the Reel, and gives the browser a one-time URL. Full audio files never pass through the Vercel function.

## Local setup

1. Run `npm install --prefix music-worker` and make sure Chrome and FFmpeg are installed.
2. Generate a random secret of at least 32 characters. Use the **same** value for `CUTLINE_MUSIC_WORKER_TOKEN` in the worker and Vercel.
3. Set `CUTLINE_MUSIC_PUBLIC_URL` to the HTTPS URL that the user's browser can reach; set `CUTLINE_MUSIC_WORKER_URL` in Vercel to that same worker URL. Set `CUTLINE_MUSIC_ALLOWED_ORIGIN` to Cutline's exact site origin.
4. Run `npm run music:worker` from the repository root. On first start, complete any Lucida browser verification in the worker's Chrome window. The browser profile is retained on disk.

The worker needs a persistent host and profile volume. A stateless Vercel Function cannot host it. For container deployment, build with `docker build -f music-worker/Dockerfile .`; mount `/data` persistently and expose `PORT`. The provided container uses Xvfb, so its browser is not visible to an operator by default. Complete Lucida verification in a visible local or VNC-backed browser using the same persistent profile before running it unattended. If verification expires, the worker reports that condition instead of claiming the download succeeded.

## Bright Data Browser API mode

Set `BRIGHTDATA_BROWSER_USERNAME` and `BRIGHTDATA_BROWSER_PASSWORD` on the worker to use a Bright Data Browser API zone instead of its local Chrome profile. The worker connects to Bright Data's fixed CDP endpoint for each search or download, allowing its managed browser to handle verification. Keep these credentials server-side; Cutline and Vercel receive neither value. The worker still needs its own HTTPS host for the short MP3 clip and FFmpeg conversion. This mode does not require a browser profile volume, though the same container supports either mode.

Create a **Browser API** zone in Bright Data and copy the zone username and password from its Overview page. A normal Bright Data API key is not the CDP credential. Search and download both need a live end-to-end test with your zone: challenge handling alone does not establish that Lucida's download can be transferred from the remote browser. If it fails, the worker returns an error and the user can upload audio or finish the music in Instagram.

All search and prepare requests require the shared token. The browser receives only a random, single-use clip URL that expires after five minutes. The worker allows cross-origin clip requests only from `CUTLINE_MUSIC_ALLOWED_ORIGIN`.

`GET /health` is a public liveness check for the container host. `GET /status` requires the shared token and reports whether Lucida needs browser verification.

The user still needs rights to synchronize the selected recording with a Reel. Permission to automate Lucida does not grant those recording rights.
