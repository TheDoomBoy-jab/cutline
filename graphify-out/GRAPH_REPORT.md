# Graph Report - cutline-agentic-studio  (2026-12-06)

## Corpus Check
- 269 files · ~301,691 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 30 file(s) not represented in the graph (top: (none) 11, .css 11, .woff2 4)

## Summary
- 8436 nodes · 19184 edges · 194 communities (150 shown, 44 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 635 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3abe0622`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- test
- pattern-atlas/runtime/generated/agent-runner.bundle.js
- package.json
- creator-studio/runtime/generated/agent-runner.bundle.js
- bridge-actions.js
- St
- en
- St
- creator-studio/runtime/ui.js
- pattern-atlas/runtime/ui.js
- three.min.js
- creator-studio/runtime/action-transport.js
- pattern-atlas/runtime/action-transport.js
- bt
- ue
- creator-studio/runtime/engine.js
- pattern-atlas/runtime/engine.js
- h
- list
- Ae
- list
- h
- Ce
- reel-dashboard.js
- Lt
- vt
- creator-studio/runtime/runner.js
- WV
- pattern-atlas/runtime/runner.js
- invoke
- tn
- environment
- editor.js
- server.mjs
- parse
- WV
- bt
- ue
- w5
- creator-studio/runtime/kernel.js
- pattern-atlas/runtime/kernel.js
- Pe
- concat
- _tryToStartAnother
- check
- _tryToStartAnother
- check
- i
- sn
- X
- Ae
- app.js
- en
- updateRun
- TurnControl
- TurnControl
- invoke
- gt
- parse
- St
- app.js
- normalizeModelName
- Kn
- parseObject
- normalizeModelName
- dom-mini.js
- browser.js
- assessOpening
- us
- fetch
- instagram.js
- HoconParser
- zl
- HoconParser
- ffmpeg-core.js
- Ne
- music-worker/server.mjs
- OpenRouterConnect
- constructor
- At
- jc
- upload-page.mjs
- OpenRouterConnect
- creator-studio/site-actions.js
- xc
- F
- OtariConnect
- Lc
- respond
- OtariConnect
- yc
- Jt
- creator-studio/site.js
- yt
- worker.js
- Ls
- nc
- nl
- supabase.js
- Ae
- McpClient
- pattern-atlas/runtime/cruse-render.js
- ProviderError
- fe
- asyncLoad
- ml
- creator-studio/account-reels.js
- batch-ui.js
- P
- bt
- configure-reel-worker.mjs
- reel-vault.js
- yo
- creator-studio/live-insights.js
- _remapForProject
- t
- provenance.js
- I
- hn
- TraceBus
- motion.js
- batch-service/package.json
- finish.js
- ToolSandbox
- motion-template.py
- ri
- configure.mjs
- deflate
- makeRequest
- makeRequest
- viewer-tests.js
- inflate
- setupEditVersions
- ds
- creator-studio/runtime/turn-status.js
- McpClient
- .constructor
- At
- gzip
- _strftime
- log
- g
- creator-studio/runtime/cruse-render.js
- viewer-tests.test.mjs
- studio-interactions.js
- creator-studio/runtime/form-actions.js
- X
- zlib
- T
- unzip
- AsyncDecompress
- decompress
- _initializeOptions
- ZipPassThrough
- _debug
- n
- instagram-account-session.js
- reviews
- send
- creator-studio/runtime/sandbox-worker.js
- learning-policy.js
- pattern-atlas/runtime/sandbox-worker.js
- history-model.js
- getSocketFromFD
- kG
- setupEditor
- kG
- refreshJobs
- ExceptionInfo
- abort
- assert
- updateRun
- creator-studio/runtime/generated/sly_data.gen.mjs
- intArrayFromString
- pattern-atlas/runtime/generated/sly_data.gen.mjs
- [Symbol.for("nodejs.util.inspect.custom")]
- [Symbol.for("nodejs.util.inspect.custom")]
- pattern-atlas/runtime/turn-status.js
- creator-studio/vercel.json
- pattern-atlas/vercel.json
- callRuntimeCallbacks
- ref_node_assert
- FlateErrorCode
- creator-studio/package.json
- batch-packs.js
- X
- review.js
- getEnvStrings
- FFFSType

## God Nodes (most connected - your core abstractions)
1. `Lt` - 135 edges
2. `h()` - 116 edges
3. `h()` - 116 edges
4. `list()` - 93 edges
5. `list()` - 93 edges
6. `vt` - 90 edges
7. `setupEditor()` - 83 edges
8. `P()` - 83 edges
9. `ue()` - 67 edges
10. `ue()` - 67 edges

## Surprising Connections (you probably didn't know these)
- `fixture()` --calls--> `seal()`  [EXTRACTED]
  tests/reel-workflow.test.mjs → creator-studio/api/_lib/instagram.js
- `gt()` --indirect_call--> `j()`  [INFERRED]
  creator-studio/gentle-rain/vendor/three.min.js → creator-studio/vendor/framer-motion-14.14.0/dom-mini.js
- `reviewStoredVideo()` --calls--> `assessOpening()`  [EXTRACTED]
  batch-service/media.mjs → creator-studio/opening-analysis.js
- `config()` --calls--> `handler()`  [EXTRACTED]
  tests/vault-config.test.mjs → creator-studio/api/vault.js
- `xi()` --indirect_call--> `zi()`  [INFERRED]
  creator-studio/gentle-rain/vendor/three.min.js → creator-studio/vendor/supabase/supabase.js

## Import Cycles
- None detected.

## Communities (194 total, 44 thin omitted)

### Community 0 - "test"
Cohesion: 0.08
Nodes (24): jobs, test, node, name, on, pull_request, push, workflow_dispatch (+16 more)

### Community 1 - "pattern-atlas/runtime/generated/agent-runner.bundle.js"
Cohesion: 0.00
Nodes (211): _2(), $7(), A_(), a9(), addHandler(), addNode(), addTags(), annotationQueues() (+203 more)

### Community 2 - "package.json"
Cohesion: 0.18
Nodes (10): name, private, scripts, configure, dev, dev:atlas, instagram:draft, music:worker (+2 more)

### Community 3 - "creator-studio/runtime/generated/agent-runner.bundle.js"
Cohesion: 0.00
Nodes (210): _2(), $7(), A_(), a9(), addHandler(), addNode(), addTags(), annotationQueues() (+202 more)

### Community 5 - "St"
Cohesion: 0.07
Nodes (71): _addChildRun(), _addRunToRunMap(), Br(), _createRunForChainStart(), _createRunForChatModelStart(), _createRunForLLMStart(), _createRunForRetrieverStart(), _createRunForToolStart() (+63 more)

### Community 6 - "en"
Cohesion: 0.04
Nodes (26): Ao, bo, ci, Co, Da, v(), en, Ga (+18 more)

### Community 7 - "St"
Cohesion: 0.08
Nodes (66): _addChildRun(), _addRunToRunMap(), Br(), _createRunForChainStart(), _createRunForChatModelStart(), _createRunForLLMStart(), _createRunForRetrieverStart(), _createRunForToolStart() (+58 more)

### Community 8 - "creator-studio/runtime/ui.js"
Cohesion: 0.08
Nodes (55): setActionWindowPrompt(), canUseByokCookie(), clearTabByokSetup(), deleteByokProfile(), emptyStore(), getSelectedByokProfile(), guessByokProfileName(), loadByokStore() (+47 more)

### Community 9 - "pattern-atlas/runtime/ui.js"
Cohesion: 0.08
Nodes (58): setActionWindowPrompt(), canUseByokCookie(), clearTabByokSetup(), deleteByokProfile(), emptyStore(), getSelectedByokProfile(), guessByokProfileName(), loadByokStore() (+50 more)

### Community 10 - "three.min.js"
Cohesion: 0.02
Nodes (115): _allocateTargets(), ao(), _applyPMREM(), as(), Ba, bc, bind(), bindSkeletons() (+107 more)

### Community 11 - "creator-studio/runtime/action-transport.js"
Cohesion: 0.11
Nodes (29): ActionBridgeClient, discoverRemoteActions(), loadActionModule(), openActionWindow(), registerRemoteActions(), reviewActions(), sameOriginAsset(), serveActionBridge() (+21 more)

### Community 12 - "pattern-atlas/runtime/action-transport.js"
Cohesion: 0.08
Nodes (43): ActionBridgeClient, discoverRemoteActions(), loadActionModule(), openActionWindow(), registerRemoteActions(), reviewActions(), sameOriginAsset(), serveActionBridge() (+35 more)

### Community 13 - "bt"
Cohesion: 0.05
Nodes (72): ane(), Are(), bt(), cne(), da(), De(), dne(), Dp() (+64 more)

### Community 14 - "ue"
Cohesion: 0.03
Nodes (119): addRunsToAnnotationQueue(), agentExists(), clonePublicDataset(), cQ(), createAnnotationQueue(), createCommit(), _createCommitTags(), createComparativeExperiment() (+111 more)

### Community 15 - "creator-studio/runtime/engine.js"
Cohesion: 0.07
Nodes (21): interactionMessage(), ctx_chain(), Engine, hostOf(), isPublishedMockRouter(), isPublisherFundedRouter(), manifestAllowsPeer(), normOrigin() (+13 more)

### Community 16 - "pattern-atlas/runtime/engine.js"
Cohesion: 0.07
Nodes (21): interactionMessage(), ctx_chain(), Engine, hostOf(), isPublishedMockRouter(), isPublisherFundedRouter(), manifestAllowsPeer(), normOrigin() (+13 more)

### Community 17 - "h"
Cohesion: 0.02
Nodes (157): abort(), aborted(), _addChatCompletion(), _addMessage(), _addRun(), adoptRequestHeaders(), applyCurrentAuthHeaders(), assertRequest() (+149 more)

### Community 18 - "list"
Cohesion: 0.02
Nodes (168): _3(), _8(), a8(), Aae(), ab(), activate(), Az(), b3() (+160 more)

### Community 19 - "Ae"
Cohesion: 0.04
Nodes (57): Ae(), B2(), bZ(), cH(), Dr(), DV(), Dz(), e_() (+49 more)

### Community 20 - "list"
Cohesion: 0.03
Nodes (143): _3(), _8(), a8(), ab(), activate(), Az(), b3(), Bb() (+135 more)

### Community 21 - "h"
Cohesion: 0.02
Nodes (163): abort(), aborted(), _addChatCompletion(), _addMessage(), _addRun(), adoptRequestHeaders(), applyCurrentAuthHeaders(), assertRequest() (+155 more)

### Community 22 - "Ce"
Cohesion: 0.02
Nodes (14): Ce, ge, ia, kl, Ql, qn, $s, se (+6 more)

### Community 23 - "reel-dashboard.js"
Cohesion: 0.13
Nodes (25): handler(), advice, benchmark, benchmarkResults, benchmarkStatus, bindBenchmark(), byId(), dates (+17 more)

### Community 24 - "Lt"
Cohesion: 0.03
Nodes (10): hs, je, jn(), Lo, Lt, rh, update(), w() (+2 more)

### Community 25 - "vt"
Cohesion: 0.02
Nodes (10): bl, dc, eh, Fo, Ll, No, Oo, Rs (+2 more)

### Community 26 - "creator-studio/runtime/runner.js"
Cohesion: 0.12
Nodes (38): actionContext(), proposalRefs(), agentPresentationContext(), canonical(), consolidateIntakePresentations(), isPresentation(), kinds, normalizePresentation() (+30 more)

### Community 27 - "WV"
Cohesion: 0.05
Nodes (51): _4(), AX(), boe(), bre(), BV(), bX(), ca(), Ck() (+43 more)

### Community 28 - "pattern-atlas/runtime/runner.js"
Cohesion: 0.13
Nodes (36): agentPresentationContext(), canonical(), consolidateIntakePresentations(), isPresentation(), kinds, normalizePresentation(), object(), parseAgentResponse() (+28 more)

### Community 29 - "invoke"
Cohesion: 0.04
Nodes (89): _baseMessageContentToString(), _baseMessageToString(), batch(), _batchWithConfig(), bp(), _callWithConfig(), _combineCallOptions(), _combineLLMOutput() (+81 more)

### Community 30 - "tn"
Cohesion: 0.04
Nodes (14): _a, Do, dt(), $e(), fl, gl, Ho, Ke() (+6 more)

### Community 31 - "environment"
Cohesion: 0.06
Nodes (34): build, depends_on, environment, ports, restart, volumes, context, dockerfile (+26 more)

### Community 32 - "editor.js"
Cohesion: 0.09
Nodes (21): clamp(), easeInOutSine(), planSpeakerCameraAngles(), sampleCameraTransformAt(), scoreCueForCamera(), applyCutSuggestions(), exportFilter(), findProtectedOverlap() (+13 more)

### Community 33 - "server.mjs"
Cohesion: 0.09
Nodes (22): createBatchHandler(), send(), upload(), view(), filePath(), secretDigest(), active, admin (+14 more)

### Community 34 - "parse"
Cohesion: 0.05
Nodes (46): Aae(), asResponse(), bie(), Bs(), catch(), createResponse(), cV(), eae() (+38 more)

### Community 35 - "WV"
Cohesion: 0.05
Nodes (48): _4(), AX(), B2(), bre(), BV(), bX(), Ck(), d4() (+40 more)

### Community 36 - "bt"
Cohesion: 0.05
Nodes (10): Aa, bt, ct(), Es, gs, li(), Ra, rt (+2 more)

### Community 37 - "ue"
Cohesion: 0.03
Nodes (115): addRunsToAnnotationQueue(), agentExists(), clonePublicDataset(), createAnnotationQueue(), createCommit(), _createCommitTags(), createComparativeExperiment(), createDataset() (+107 more)

### Community 38 - "w5"
Cohesion: 0.09
Nodes (25): b5(), bG(), CN(), e5(), eM(), er(), hoe(), J5() (+17 more)

### Community 39 - "creator-studio/runtime/kernel.js"
Cohesion: 0.14
Nodes (22): agent_names(), classify_tool(), _contains(), find_front_man(), _get(), is_external_agent(), is_mcp_ref(), _spec_for() (+14 more)

### Community 40 - "pattern-atlas/runtime/kernel.js"
Cohesion: 0.14
Nodes (22): agent_names(), classify_tool(), _contains(), find_front_man(), _get(), is_external_agent(), is_mcp_ref(), _spec_for() (+14 more)

### Community 41 - "Pe"
Cohesion: 0.04
Nodes (80): a5(), Aa(), Af(), aJ(), ate(), attach(), Bae(), Bse() (+72 more)

### Community 42 - "concat"
Cohesion: 0.08
Nodes (34): Aw(), boe(), ca(), concat(), dG(), Du(), eB(), fg() (+26 more)

### Community 43 - "_tryToStartAnother"
Cohesion: 0.09
Nodes (24): add(), addAll(), Ar(), bU(), concurrency(), ensureReader(), HM(), _initializeIntervalIfNeeded() (+16 more)

### Community 44 - "check"
Cohesion: 0.04
Nodes (73): _addCheck(), aee(), bA(), base64(), base64url(), Bf(), check(), cidr() (+65 more)

### Community 45 - "_tryToStartAnother"
Cohesion: 0.09
Nodes (24): add(), addAll(), Ar(), bU(), concurrency(), ensureReader(), HM(), _initializeIntervalIfNeeded() (+16 more)

### Community 46 - "check"
Cohesion: 0.04
Nodes (69): _addCheck(), aee(), bA(), base64(), base64url(), Bf(), check(), cidr() (+61 more)

### Community 47 - "i"
Cohesion: 0.04
Nodes (28): r(), cl, t(), s(), C(), G(), H(), O() (+20 more)

### Community 48 - "sn"
Cohesion: 0.04
Nodes (12): ac, an, cn, dn, fn, hn, la, ln (+4 more)

### Community 49 - "X"
Cohesion: 0.03
Nodes (100): a5(), Af(), aJ(), ate(), attach(), Bae(), Bse(), BW() (+92 more)

### Community 50 - "Ae"
Cohesion: 0.05
Nodes (41): Ae(), bZ(), cH(), Dz(), eZ(), fz(), g9(), ga() (+33 more)

### Community 51 - "app.js"
Cohesion: 0.06
Nodes (37): writeAccountPrefs(), activeSource, analyzeCurrent(), editor, editorPanel, evidence, evidenceLabel, focusToggle (+29 more)

### Community 52 - "en"
Cohesion: 0.08
Nodes (4): jt(), Pt, Bt(), Nt()

### Community 53 - "updateRun"
Cohesion: 0.05
Nodes (66): _applyReplicaWorkspace(), _attachmentsToPatch(), awaitPendingTraceBatches(), batchIngestRuns(), _canBatchFeedback(), _checkFeedbackSessionId(), _cloneCurrentOTELContext(), _convertToCreate() (+58 more)

### Community 54 - "TurnControl"
Cohesion: 0.15
Nodes (4): AsyncEventQueue, createTurnEventStream(), preview(), TurnControl

### Community 55 - "TurnControl"
Cohesion: 0.15
Nodes (4): AsyncEventQueue, createTurnEventStream(), preview(), TurnControl

### Community 56 - "invoke"
Cohesion: 0.04
Nodes (87): Aa(), _baseMessageContentToString(), _baseMessageToString(), batch(), _batchWithConfig(), bp(), _callWithConfig(), _combineCallOptions() (+79 more)

### Community 57 - "gt"
Cohesion: 0.06
Nodes (43): bi(), bs, Ei(), es(), fi(), gi(), mi(), f() (+35 more)

### Community 58 - "parse"
Cohesion: 0.05
Nodes (50): asResponse(), bie(), Bj(), Bs(), By(), catch(), createResponse(), cV() (+42 more)

### Community 60 - "app.js"
Cohesion: 0.13
Nodes (24): exec, input, options, reviewStoredVideo(), videoPacketDuration(), analyzeAudio(), analyzeFrames(), analyzeLevels() (+16 more)

### Community 61 - "normalizeModelName"
Cohesion: 0.15
Nodes (11): InUseLine, browserMockCompletion(), hostOf(), isMockResponse(), LlmClient, assertModelForRouter(), effectiveModel(), isPlaceholderModel() (+3 more)

### Community 62 - "Kn"
Cohesion: 0.06
Nodes (5): fs, Kn, oi(), qc, xs

### Community 63 - "parseObject"
Cohesion: 0.07
Nodes (9): fa, Jl, $l, parseObject(), ta, tc, Ts, Wl (+1 more)

### Community 64 - "normalizeModelName"
Cohesion: 0.20
Nodes (8): InUseLine, browserMockCompletion(), hostOf(), isMockResponse(), LlmClient, assertModelForRouter(), isPlaceholderModel(), normalizeModelName()

### Community 65 - "dom-mini.js"
Cohesion: 0.15
Nodes (9): e(), et(), j(), nt(), p(), q(), v(), W() (+1 more)

### Community 66 - "browser.js"
Cohesion: 0.15
Nodes (11): AsyncGunzip(), AsyncUnzlib(), DecodeUTF8(), decompressSync(), gunzip, gunzipSync(), inflateSync(), unzipSync() (+3 more)

### Community 67 - "assessOpening"
Cohesion: 0.16
Nodes (16): renderOpening(), ARCHETYPES, clamp(), PERSONA_NAMES, seededRandom(), simulateAudiencePropagation(), evaluatePersona(), getAudienceSimReport() (+8 more)

### Community 68 - "us"
Cohesion: 0.11
Nodes (8): ai, cs, S(), y(), g(), us(), b(), M()

### Community 69 - "fetch"
Cohesion: 0.04
Nodes (68): accept(), _addVersion(), Aw(), B4(), bL(), c$(), _callerHeaders(), configure() (+60 more)

### Community 70 - "instagram.js"
Cohesion: 0.08
Nodes (64): cleanUrl(), handler(), metrics, watchMetrics, connected(), handler(), handler(), handler() (+56 more)

### Community 72 - "zl"
Cohesion: 0.09
Nodes (5): n(), dl, Ml(), parseShapes(), zl

### Community 74 - "ffmpeg-core.js"
Cohesion: 0.04
Nodes (36): bigintToI53Checked(), doCallback(), done(), doReadv(), doWritev(), _emscripten_asm_const_int(), exec(), exitJS() (+28 more)

### Community 75 - "Ne"
Cohesion: 0.04
Nodes (5): Ea(), ec, Ne, re, vi()

### Community 76 - "music-worker/server.mjs"
Cohesion: 0.07
Nodes (49): brightDataEndpoint(), browserMode(), openRemotePage(), waitForLucida(), waitForTrackResults(), clipLifetimeMs, clipSeconds(), fastCatalogSearch() (+41 more)

### Community 78 - "constructor"
Cohesion: 0.03
Nodes (97): accept(), _addVersion(), aQ(), asTool(), B4(), bindTools(), bL(), c$() (+89 more)

### Community 81 - "upload-page.mjs"
Cohesion: 0.23
Nodes (12): api(), download(), enqueue(), files, json(), progress, refresh(), start (+4 more)

### Community 83 - "creator-studio/site-actions.js"
Cohesion: 0.20
Nodes (11): getAccountReelsSnapshot(), collectLlmExportMarkdown(), getAgentTimelineState(), getEditorialState(), registerEditorialActions(), readEditorialState(), buildLlmExportMarkdown(), cleanText() (+3 more)

### Community 88 - "respond"
Cohesion: 0.11
Nodes (26): handler(), metrics, handler(), getWindsorKey(), openVault(), db(), vaultConfig(), VaultError (+18 more)

### Community 91 - "Jt"
Cohesion: 0.09
Nodes (4): Jt, i(), sc, yn()

### Community 92 - "creator-studio/site.js"
Cohesion: 0.10
Nodes (14): askPeerConsent(), validatePeerRequest(), addReceipt(), getReceipts(), receipts, TraceBus, emptyReceipts, entries (+6 more)

### Community 94 - "worker.js"
Cohesion: 0.06
Nodes (11): FFmpeg, CORE_URL, CORE_VERSION, FFMessageType, MIME_TYPE_JAVASCRIPT, MIME_TYPE_WASM, ERROR_IMPORT_FAILURE, ERROR_NOT_LOADED (+3 more)

### Community 98 - "supabase.js"
Cohesion: 0.01
Nodes (115): add(), an(), appendParams(), applyTransformOptsToQuery(), assertFieldSize(), _binaryDecode(), binaryEncode(), _binaryEncodeUserBroadcastPush() (+107 more)

### Community 99 - "Ae"
Cohesion: 0.03
Nodes (66): append(), bc(), Bj(), buildURL(), By(), catchall(), Cc(), clone() (+58 more)

### Community 100 - "McpClient"
Cohesion: 0.38
Nodes (4): hostOf(), McpClient, parseMaybeSse(), readJsonRpcResponse()

### Community 101 - "pattern-atlas/runtime/cruse-render.js"
Cohesion: 0.39
Nodes (11): dropContent, htmlTags, inline(), node(), PRESENTATION_CSS, renderChart(), renderMarkdown(), renderRichComponent() (+3 more)

### Community 102 - "ProviderError"
Cohesion: 0.14
Nodes (8): hostOf(), runAgentLangChain(), textOf(), ProviderError, hostOf(), runAgentLangChain(), textOf(), ProviderError

### Community 104 - "asyncLoad"
Cohesion: 0.16
Nodes (17): addOnInit(), addRunDependency(), asyncLoad(), createWasm(), receiveInstance(), receiveInstantiationResult(), _emscripten_get_heap_max(), emscripten_realloc_buffer() (+9 more)

### Community 105 - "ml"
Cohesion: 0.07
Nodes (5): Al, el, ml, Rl, Tl()

### Community 106 - "creator-studio/account-reels.js"
Cohesion: 0.14
Nodes (22): accounts(), activate(), callbackURL, connectionResult, connectionStatuses, directAccounts, disconnectAccount(), element() (+14 more)

### Community 107 - "batch-ui.js"
Cohesion: 0.16
Nodes (10): openJobs(), setupBatchReview(), renderLibrary(), compareReviews(), number(), opening(), setupReviewComparison(), render() (+2 more)

### Community 108 - "P"
Cohesion: 0.07
Nodes (93): _acquireLock(), _adminDeletePasskey(), _adminListPasskeys(), ai(), _approveAuthorization(), _authenticate(), _challenge(), _challengeAndVerify() (+85 more)

### Community 109 - "bt"
Cohesion: 0.05
Nodes (72): ane(), Are(), bt(), cne(), da(), De(), dne(), Dp() (+64 more)

### Community 111 - "reel-vault.js"
Cohesion: 0.18
Nodes (23): clearVaultProfileCache(), readAccountKeys(), readAccountPrefs(), readRecentSignins(), readVaultConfigCache(), readVaultProfileCache(), rememberSignin(), writeAccountKeys() (+15 more)

### Community 113 - "creator-studio/live-insights.js"
Cohesion: 0.11
Nodes (33): showReport(), authHeader(), currentAuth(), fields, form, library, link, loadLibrary() (+25 more)

### Community 114 - "_remapForProject"
Cohesion: 0.11
Nodes (20): _attachmentsToPatch(), _convertToCreate(), d2(), ete(), f2(), fc(), IX(), kX() (+12 more)

### Community 115 - "t"
Cohesion: 0.06
Nodes (48): bn(), cn(), createBucket(), createIndex(), createSignedUploadUrl(), createSignedUrl(), createSignedUrls(), D() (+40 more)

### Community 116 - "provenance.js"
Cohesion: 0.36
Nodes (7): AI_SOFTWARE_PATTERNS, CREDENTIAL_HINTS, decodeAsciiLossy(), EDITOR_PATTERNS, hasWord(), inspectMediaProvenance(), scanContainerMetadata()

### Community 118 - "hn"
Cohesion: 0.08
Nodes (31): asTool(), bindTools(), _convertChatOpenAIToolToCompletionsTool(), Dae(), gae(), getFormatInstructions(), Goe(), hae() (+23 more)

### Community 120 - "motion.js"
Cohesion: 0.24
Nodes (8): chapterObserver, chapters, reduced, rippleEffect(), animate(), schedule(), tags, waterObserver

### Community 121 - "batch-service/package.json"
Cohesion: 0.20
Nodes (10): dependencies, kafkajs@2.2.4, engines, node, name, private, scripts, start (+2 more)

### Community 122 - "finish.js"
Cohesion: 0.23
Nodes (8): makePack(), stamp(), subtitleFile(), deflateSync(), EncodeUTF8(), strToU8(), zip, zipSync()

### Community 123 - "ToolSandbox"
Cohesion: 0.27
Nodes (5): assertNoExternalImports(), ToolSandbox, verifyIntegrity(), trustedPolicy(), trustedScriptUrl()

### Community 126 - "ri"
Cohesion: 0.06
Nodes (40): append(), bc(), buildURL(), Cc(), defaultQuery(), EV(), fetchWithTimeout(), FT() (+32 more)

### Community 127 - "configure.mjs"
Cohesion: 0.11
Nodes (13): atlasNetwork, atlasPath, config, currentManifest, manifestPath, network, peer, peerTool (+5 more)

### Community 128 - "deflate"
Cohesion: 0.22
Nodes (4): AsyncDeflate(), AsyncZipDeflate(), deflate, ZipDeflate()

### Community 129 - "makeRequest"
Cohesion: 0.03
Nodes (75): adminAPIKeyAuth(), apiKeyAuth(), authHeaders(), Ay(), b5(), bG(), buildHeaders(), buildRequest() (+67 more)

### Community 130 - "makeRequest"
Cohesion: 0.05
Nodes (51): adminAPIKeyAuth(), apiKeyAuth(), authHeaders(), Ay(), buildHeaders(), buildRequest(), _buildWebSocketHeaders(), c2() (+43 more)

### Community 131 - "viewer-tests.js"
Cohesion: 0.09
Nodes (31): editedTimeFromSource(), deleteLocalViewerClips(), loadLocalViewerClips(), openDb(), saveLocalViewerClips(), currentEditedTime(), doneEl, form (+23 more)

### Community 132 - "inflate"
Cohesion: 0.31
Nodes (4): AsyncInflate(), AsyncUnzipInflate(), inflate, UnzipInflate()

### Community 133 - "setupEditVersions"
Cohesion: 0.18
Nodes (22): database(), loadEditDraft(), saveEditDraft(), transact(), describeOutcome(), setupEditVersions(), action(), persist() (+14 more)

### Community 134 - "ds"
Cohesion: 0.08
Nodes (15): Ah, ca, clone(), ds(), F(), G(), k(), V() (+7 more)

### Community 135 - "creator-studio/runtime/turn-status.js"
Cohesion: 0.83
Nodes (3): concise(), humanize(), statusTextForEvent()

### Community 136 - "McpClient"
Cohesion: 0.38
Nodes (4): hostOf(), McpClient, parseMaybeSse(), readJsonRpcResponse()

### Community 137 - ".constructor"
Cohesion: 0.33
Nodes (4): B(), g(), H(), r()

### Community 138 - "At"
Cohesion: 1.00
Nodes (3): At(), jt(), Mt()

### Community 139 - "gzip"
Cohesion: 0.33
Nodes (3): AsyncGzip(), gzip, gzipSync()

### Community 140 - "_strftime"
Cohesion: 0.16
Nodes (15): addDays(), arraySum(), __gmtime_js(), isLeapYear(), __localtime_js(), __mktime_js(), readI53FromI64(), _strftime() (+7 more)

### Community 141 - "log"
Cohesion: 0.05
Nodes (71): _cancelPendingDisconnect(), canPush(), channel(), clearHeartbeats(), connect(), connectionState(), connectWithFallback(), constructor() (+63 more)

### Community 142 - "g"
Cohesion: 0.67
Nodes (4): ee(), g(), h(), m()

### Community 143 - "creator-studio/runtime/cruse-render.js"
Cohesion: 0.39
Nodes (11): dropContent, htmlTags, inline(), node(), PRESENTATION_CSS, renderChart(), renderMarkdown(), renderRichComponent() (+3 more)

### Community 144 - "viewer-tests.test.mjs"
Cohesion: 0.17
Nodes (15): clipSeconds(), handler(), musicServices, readyMusicStatus(), readySearchStatus(), safeTracks(), sameOrigin(), sanitizeFastTracks() (+7 more)

### Community 145 - "studio-interactions.js"
Cohesion: 0.20
Nodes (6): cursor, finePointer, nameInput, nameLabel, reducedMotion, running

### Community 146 - "creator-studio/runtime/form-actions.js"
Cohesion: 0.14
Nodes (18): boundedText(), controls(), describe(), fill(), label(), ownUrl(), pageDocument(), registerFormActions() (+10 more)

### Community 147 - "X"
Cohesion: 0.04
Nodes (93): $1(), AD(), ag(), aH(), aM(), An(), Ao(), aS() (+85 more)

### Community 148 - "zlib"
Cohesion: 0.33
Nodes (3): AsyncZlib(), zlib, zlibSync()

### Community 150 - "unzip"
Cohesion: 0.33
Nodes (3): strFromU8(), unzip, UnzipPassThrough()

### Community 153 - "_initializeOptions"
Cohesion: 0.40
Nodes (5): _initializeOptions(), onHeartbeat(), vt(), _wrapHeartbeatCallback(), yt()

### Community 155 - "_debug"
Cohesion: 0.09
Nodes (37): qr(), ar(), _autoRefreshTokenTick(), _callRefreshToken(), ci(), _debug(), dispose(), Dr() (+29 more)

### Community 156 - "n"
Cohesion: 0.08
Nodes (29): Bi(), Br(), clone(), Cr(), ei(), invoke(), ji(), _listOAuthClients() (+21 more)

### Community 158 - "reviews"
Cohesion: 0.50
Nodes (3): reviews, path_filters, profile

### Community 159 - "send"
Cohesion: 0.11
Nodes (22): ajax(), batchSend(), cancelRefEvent(), cancelTimeout(), close(), closeAndRetry(), destroy(), endpointURL() (+14 more)

### Community 166 - "learning-policy.js"
Cohesion: 0.12
Nodes (27): advanceReel(), HOUR, addOutcome(), addOutcomes(), commitBatchWithSnapshot(), createPolicy(), newInstagramOutcomes(), parseOutcomes() (+19 more)

### Community 168 - "history-model.js"
Cohesion: 0.35
Nodes (7): assessHistory(), csvRows(), distance(), estimate(), parseHistory(), REQUIRED, setupHistory()

### Community 169 - "getSocketFromFD"
Cohesion: 0.18
Nodes (15): alignMemory(), getSocketAddress(), getSocketFromFD(), mmapAlloc(), ___syscall_accept4(), ___syscall_bind(), ___syscall_connect(), ___syscall_getpeername() (+7 more)

### Community 176 - "kG"
Cohesion: 0.67
Nodes (7): kG(), a(), i(), n(), o(), s(), u()

### Community 179 - "setupEditor"
Cohesion: 0.10
Nodes (58): motionScript(), buildFallbackPostCopy(), retainedSegments(), selectQuietCuts(), restoreLegacyDraft(), setupEditor(), applyCameraPreview(), applyHistorySnapshot() (+50 more)

### Community 184 - "kG"
Cohesion: 0.67
Nodes (7): kG(), a(), i(), n(), o(), s(), u()

### Community 186 - "refreshJobs"
Cohesion: 0.60
Nodes (5): panel, refresh(), refreshJobs(), request(), updateSound()

### Community 199 - "abort"
Cohesion: 0.17
Nodes (13): abort(), _dlopen(), ___dlsym(), getBinary(), getBinaryPromise(), getValue(), initRandomFill(), instantiateArrayBuffer() (+5 more)

### Community 202 - "assert"
Cohesion: 0.18
Nodes (13): assert(), ___assert_fail(), _getaddrinfo(), allocaddrinfo(), handleMessage(), inetNtop4(), inetNtop6(), inetPton4() (+5 more)

### Community 204 - "updateRun"
Cohesion: 0.05
Nodes (61): _applyReplicaWorkspace(), aQ(), awaitPendingTraceBatches(), batchIngestRuns(), _canBatchFeedback(), _checkFeedbackSessionId(), _cloneCurrentOTELContext(), cQ() (+53 more)

### Community 210 - "intArrayFromString"
Cohesion: 0.17
Nodes (9): _getnameinfo(), intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToNewUTF8(), stringToUTF8(), stringToUTF8Array(), ___syscall_getdents64() (+1 more)

### Community 226 - "[Symbol.for("nodejs.util.inspect.custom")]"
Cohesion: 0.50
Nodes (4): [Symbol.for("nodejs.util.inspect.custom")](), toString(), yG(), r()

### Community 233 - "[Symbol.for("nodejs.util.inspect.custom")]"
Cohesion: 0.50
Nodes (4): [Symbol.for("nodejs.util.inspect.custom")](), toString(), yG(), r()

### Community 329 - "pattern-atlas/runtime/turn-status.js"
Cohesion: 0.83
Nodes (3): concise(), humanize(), statusTextForEvent()

### Community 333 - "callRuntimeCallbacks"
Cohesion: 0.28
Nodes (9): addOnPostRun(), addOnPreRun(), callRuntimeCallbacks(), initRuntime(), postRun(), preRun(), run(), doRun() (+1 more)

### Community 334 - "ref_node_assert"
Cohesion: 0.14
Nodes (13): encodeMonoWavBase64(), hasCaptionAudio(), sanitizeCaptionText(), splitIntoReelCues(), transcribeWithGoogleGemini(), validateCuesAppropriateness(), verifyCaptionsWithGemini(), captionLines() (+5 more)

### Community 355 - "batch-packs.js"
Cohesion: 0.40
Nodes (4): button, links, selection, urls

### Community 357 - "X"
Cohesion: 0.04
Nodes (79): $1(), AD(), ag(), aH(), aM(), An(), Ao(), aS() (+71 more)

### Community 359 - "review.js"
Cohesion: 0.40
Nodes (3): notes, params, video

### Community 362 - "getEnvStrings"
Cohesion: 0.40
Nodes (5): _environ_get(), _environ_sizes_get(), getEnvStrings(), getExecutableName(), stringToAscii()

## Knowledge Gaps
- **5 isolated node(s):** `RFC-6902`, `RFC-6902`, `FlateErrorCode`, `FFFSType`, `RFC-1951`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 2049 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **44 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `renderHistory()` connect `reel-dashboard.js` to `gt`?**
  _High betweenness centrality (0.363) - this node is a cross-community bridge._
- **What connects `RFC-6902`, `RFC-6902`, `FlateErrorCode` to the rest of the system?**
  _5 weakly-connected nodes found - possible missing edges._
- **Should `test` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._
- **Why does `ns()` connect `gt` to `three.min.js`?**
  _High betweenness centrality (0.363) - this node is a cross-community bridge._
- **Should `pattern-atlas/runtime/generated/agent-runner.bundle.js` be split into smaller, more focused modules?**
  _Cohesion score 0.004206720803091193 - nodes in this community are weakly interconnected._
- **Why does `draw()` connect `gt` to `reel-dashboard.js`?**
  _High betweenness centrality (0.363) - this node is a cross-community bridge._
- **Should `creator-studio/runtime/generated/agent-runner.bundle.js` be split into smaller, more focused modules?**
  _Cohesion score 0.00422927100723428 - nodes in this community are weakly interconnected._