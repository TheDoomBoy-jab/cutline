# Server-managed creator AI

Camera planning and song recommendations call `/api/vault?action=creator-ai`. Signed-in creators do not need to supply an API key. The endpoint authenticates the existing vault session, including its MFA requirement, before contacting Gemini.

Production configuration:

- `CUTLINE_CREATOR_GEMINI_API_KEY`: secret, server-only Gemini key.
- `CUTLINE_CREATOR_AI_MODEL`: the model tested and enabled by the operator.

The GET response exposes only availability and the configured model. The POST response contains the generated content, never the credential or raw provider errors. Requests have bounded input/output sizes and timeouts. The current per-instance guard allows two concurrent requests and twelve starts per minute per account; it is not a globally distributed quota.

A user's saved provider is a fallback when server AI is not configured. Keys saved in browser settings are sent only to that configured provider.

Camera suggestions still require review. Failed AI analysis leaves the current spans unchanged. Lack of captions does not justify inferring a speaker's emotion from audio-energy peaks. Valid suggestions pass retained-footage and motion checks; manual Camera Span Studio controls remain available.

Verification: run `npm ci --prefix music-worker --ignore-scripts`, then `npm test`. Install FFmpeg and ffprobe to include the rendered export synchronization regression. The tests cover authentication refusal, cross-origin refusal, private credentials, request limits, and provider-error handling.
