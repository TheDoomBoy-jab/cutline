# Graph Report - cutline-worker-fullsongs-20261207  (2026-12-07)

## Corpus Check
- 254 files · ~287,847 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 30 file(s) not represented in the graph (top: (none) 11, .css 11, .woff2 4)

## Summary
- 8336 nodes · 18891 edges · 203 communities (160 shown, 43 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 633 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `94fd725a`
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
- oi
- server.mjs
- parse
- WV
- yt
- ue
- concat
- creator-studio/runtime/kernel.js
- pattern-atlas/runtime/kernel.js
- X
- l4
- _tryToStartAnother
- check
- Ar
- check
- i
- sn
- Pe
- ProviderError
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
- be
- ai
- fetch
- be
- HoconParser
- instagram.js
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
- us
- xc
- F
- OtariConnect
- Lc
- respond
- OtariConnect
- yc
- TraceBus
- creator-studio/site.js
- fetch
- worker.js
- Ls
- nc
- nl
- supabase.js
- Ae
- McpClient
- pattern-atlas/runtime/cruse-render.js
- yo
- fe
- asyncLoad
- ml
- creator-studio/account-reels.js
- batch-ui.js
- P
- bt
- ri
- reel-vault.js
- constructor
- creator-studio/live-insights.js
- deflate
- t
- audience-sim.js
- I
- jz
- _remapForProject
- motion.js
- batch-service/package.json
- finish.js
- ToolSandbox
- motion-template.py
- ec
- Ze
- configure.mjs
- xe
- makeRequest
- makeRequest
- Ar
- creator-studio/runtime/cruse-render.js
- ri
- ds
- getClaims
- McpClient
- TraceBus
- music-worker/package.json
- _strftime
- log
- Are
- l4
- TurnControl
- studio-interactions.js
- creator-studio/runtime/form-actions.js
- X
- music-worker.test.mjs
- Kr
- ref_node_assert
- gzip
- zlib
- constructor
- inflate
- _debug
- n
- instagram-account-session.js
- reviews
- send
- unzip
- creator-studio/runtime/sandbox-worker.js
- jo
- qr
- learning-policy.js
- pattern-atlas/runtime/sandbox-worker.js
- history-model.js
- getSocketFromFD
- decompress
- ZipPassThrough
- qo
- configure-reel-worker.mjs
- zre
- AsyncDecompress
- kG
- setupEditor
- kG
- refreshJobs
- ExceptionInfo
- abort
- .constructor
- assert
- updateRun
- creator-studio/runtime/generated/sly_data.gen.mjs
- intArrayFromString
- pattern-atlas/runtime/generated/sly_data.gen.mjs
- [Symbol.for("nodejs.util.inspect.custom")]
- [Symbol.for("nodejs.util.inspect.custom")]
- T
- w5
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
7. `P()` - 83 edges
8. `setupEditor()` - 76 edges
9. `ue()` - 67 edges
10. `ue()` - 67 edges

## Surprising Connections (you probably didn't know these)
- `reviewStoredVideo()` --calls--> `summarizeTelemetry()`  [EXTRACTED]
  batch-service/media.mjs → creator-studio/analyzer.js
- `gt()` --indirect_call--> `j()`  [INFERRED]
  creator-studio/gentle-rain/vendor/three.min.js → creator-studio/vendor/framer-motion-14.14.0/dom-mini.js
- `config()` --calls--> `handler()`  [EXTRACTED]
  tests/vault-config.test.mjs → creator-studio/api/vault.js
- `yi()` --indirect_call--> `Bi()`  [INFERRED]
  creator-studio/gentle-rain/vendor/three.min.js → creator-studio/vendor/supabase/supabase.js
- `setupBatchReview()` --indirect_call--> `videoFileAllowed()`  [INFERRED]
  creator-studio/batch-ui.js → creator-studio/batch-queue.js

## Import Cycles
- None detected.

## Communities (203 total, 43 thin omitted)

### Community 0 - "test"
Cohesion: 0.08
Nodes (24): jobs, test, node, name, on, pull_request, push, workflow_dispatch (+16 more)

### Community 1 - "pattern-atlas/runtime/generated/agent-runner.bundle.js"
Cohesion: 0.00
Nodes (215): _2(), $7(), A_(), a9(), Aa(), addHandler(), addNode(), addTags() (+207 more)

### Community 2 - "package.json"
Cohesion: 0.18
Nodes (10): name, private, scripts, configure, dev, dev:atlas, instagram:draft, music:worker (+2 more)

### Community 3 - "creator-studio/runtime/generated/agent-runner.bundle.js"
Cohesion: 0.00
Nodes (200): _2(), A_(), a9(), addHandler(), addNode(), addTags(), annotationQueues(), _assembleMessage() (+192 more)

### Community 5 - "St"
Cohesion: 0.08
Nodes (63): _addChildRun(), _addRunToRunMap(), Br(), _createRunForChainStart(), _createRunForChatModelStart(), _createRunForLLMStart(), _createRunForRetrieverStart(), _createRunForToolStart() (+55 more)

### Community 6 - "en"
Cohesion: 0.03
Nodes (23): Ao, ci, clone(), Co, Da, en, Ga, gn() (+15 more)

### Community 7 - "St"
Cohesion: 0.08
Nodes (66): _addChildRun(), _addRunToRunMap(), Br(), _createRunForChainStart(), _createRunForChatModelStart(), _createRunForLLMStart(), _createRunForRetrieverStart(), _createRunForToolStart() (+58 more)

### Community 8 - "creator-studio/runtime/ui.js"
Cohesion: 0.08
Nodes (57): canUseByokCookie(), clearTabByokSetup(), deleteByokProfile(), emptyStore(), getSelectedByokProfile(), guessByokProfileName(), loadByokStore(), loadTabByokSetup() (+49 more)

### Community 9 - "pattern-atlas/runtime/ui.js"
Cohesion: 0.08
Nodes (58): setActionWindowPrompt(), canUseByokCookie(), clearTabByokSetup(), deleteByokProfile(), emptyStore(), getSelectedByokProfile(), guessByokProfileName(), loadByokStore() (+50 more)

### Community 10 - "three.min.js"
Cohesion: 0.02
Nodes (104): _allocateTargets(), ao(), _applyPMREM(), as(), Ba, bind(), bindSkeletons(), _blur() (+96 more)

### Community 11 - "creator-studio/runtime/action-transport.js"
Cohesion: 0.11
Nodes (30): ActionBridgeClient, discoverRemoteActions(), loadActionModule(), openActionWindow(), registerRemoteActions(), reviewActions(), sameOriginAsset(), serveActionBridge() (+22 more)

### Community 12 - "pattern-atlas/runtime/action-transport.js"
Cohesion: 0.08
Nodes (43): ActionBridgeClient, discoverRemoteActions(), loadActionModule(), openActionWindow(), registerRemoteActions(), reviewActions(), sameOriginAsset(), serveActionBridge() (+35 more)

### Community 13 - "bt"
Cohesion: 0.14
Nodes (26): ane(), bt(), cne(), dne(), Dre(), ene(), fne(), fP() (+18 more)

### Community 14 - "ue"
Cohesion: 0.03
Nodes (119): addRunsToAnnotationQueue(), agentExists(), clonePublicDataset(), cQ(), createAnnotationQueue(), createCommit(), _createCommitTags(), createComparativeExperiment() (+111 more)

### Community 15 - "creator-studio/runtime/engine.js"
Cohesion: 0.08
Nodes (18): ctx_chain(), Engine, hostOf(), isPublishedMockRouter(), isPublisherFundedRouter(), manifestAllowsPeer(), normOrigin(), sameRouter() (+10 more)

### Community 16 - "pattern-atlas/runtime/engine.js"
Cohesion: 0.07
Nodes (21): interactionMessage(), ctx_chain(), Engine, hostOf(), isPublishedMockRouter(), isPublisherFundedRouter(), manifestAllowsPeer(), normOrigin() (+13 more)

### Community 17 - "h"
Cohesion: 0.02
Nodes (145): abort(), aborted(), _addChatCompletion(), _addMessage(), _addRun(), adoptRequestHeaders(), assertRequest(), authorizePlannedRequest() (+137 more)

### Community 18 - "list"
Cohesion: 0.02
Nodes (159): _3(), _8(), a8(), ab(), activate(), Az(), b3(), Bb() (+151 more)

### Community 19 - "Ae"
Cohesion: 0.05
Nodes (41): Ae(), bZ(), Dz(), e_(), eE(), eZ(), fz(), g9() (+33 more)

### Community 20 - "list"
Cohesion: 0.02
Nodes (168): _3(), _8(), a8(), Aae(), ab(), activate(), Az(), b3() (+160 more)

### Community 21 - "h"
Cohesion: 0.02
Nodes (149): abort(), aborted(), _addChatCompletion(), _addMessage(), _addRun(), adoptRequestHeaders(), assertRequest(), authorizePlannedRequest() (+141 more)

### Community 22 - "Ce"
Cohesion: 0.03
Nodes (11): Ce, hh, ia, qn, p(), $s, se, sh (+3 more)

### Community 23 - "reel-dashboard.js"
Cohesion: 0.13
Nodes (25): handler(), advice, benchmark, benchmarkResults, benchmarkStatus, bindBenchmark(), byId(), dates (+17 more)

### Community 24 - "Lt"
Cohesion: 0.03
Nodes (10): hs, je, jn(), Lo, Lt, rh, update(), w() (+2 more)

### Community 25 - "vt"
Cohesion: 0.02
Nodes (10): bl, bo, dc, eh, fl, gl, Ll, No (+2 more)

### Community 26 - "creator-studio/runtime/runner.js"
Cohesion: 0.12
Nodes (39): actionContext(), proposalRefs(), agentPresentationContext(), canonical(), consolidateIntakePresentations(), interactionMessage(), isPresentation(), kinds (+31 more)

### Community 27 - "WV"
Cohesion: 0.05
Nodes (47): _4(), AX(), B2(), bre(), BV(), bX(), Ck(), d4() (+39 more)

### Community 28 - "pattern-atlas/runtime/runner.js"
Cohesion: 0.13
Nodes (36): agentPresentationContext(), canonical(), consolidateIntakePresentations(), isPresentation(), kinds, normalizePresentation(), object(), parseAgentResponse() (+28 more)

### Community 29 - "invoke"
Cohesion: 0.04
Nodes (81): _baseMessageContentToString(), _baseMessageToString(), batch(), _batchWithConfig(), bp(), _callWithConfig(), _combineCallOptions(), _combineLLMOutput() (+73 more)

### Community 30 - "tn"
Cohesion: 0.04
Nodes (13): _a, Do, dt(), $e(), Fo, Ho, Ke(), Ms (+5 more)

### Community 31 - "environment"
Cohesion: 0.06
Nodes (34): build, depends_on, environment, ports, restart, volumes, context, dockerfile (+26 more)

### Community 32 - "oi"
Cohesion: 0.05
Nodes (45): aQ(), asTool(), bindTools(), Cc(), CN(), _convertChatOpenAIToolToCompletionsTool(), Dae(), fetchWithTimeout() (+37 more)

### Community 33 - "server.mjs"
Cohesion: 0.09
Nodes (22): createBatchHandler(), send(), upload(), view(), filePath(), secretDigest(), active, admin (+14 more)

### Community 34 - "parse"
Cohesion: 0.05
Nodes (47): asResponse(), bie(), Bs(), catch(), createResponse(), cV(), eae(), eM() (+39 more)

### Community 35 - "WV"
Cohesion: 0.05
Nodes (47): _4(), AX(), B2(), bre(), BV(), bX(), Ck(), d4() (+39 more)

### Community 36 - "yt"
Cohesion: 0.03
Nodes (11): Aa, bt, ct(), Es, li(), Ra, Rs, rt (+3 more)

### Community 37 - "ue"
Cohesion: 0.03
Nodes (115): addRunsToAnnotationQueue(), agentExists(), clonePublicDataset(), createAnnotationQueue(), createCommit(), _createCommitTags(), createComparativeExperiment(), createDataset() (+107 more)

### Community 38 - "concat"
Cohesion: 0.07
Nodes (40): Aw(), boe(), ca(), _callerHeaders(), concat(), dG(), Du(), eB() (+32 more)

### Community 39 - "creator-studio/runtime/kernel.js"
Cohesion: 0.13
Nodes (24): agent_names(), classify_tool(), _contains(), find_front_man(), _get(), is_external_agent(), is_mcp_ref(), _spec_for() (+16 more)

### Community 40 - "pattern-atlas/runtime/kernel.js"
Cohesion: 0.14
Nodes (22): agent_names(), classify_tool(), _contains(), find_front_man(), _get(), is_external_agent(), is_mcp_ref(), _spec_for() (+14 more)

### Community 41 - "X"
Cohesion: 0.04
Nodes (85): a5(), Aa(), Af(), aJ(), ate(), attach(), Bae(), Bse() (+77 more)

### Community 42 - "l4"
Cohesion: 0.25
Nodes (9): DX(), l4(), LX(), mp(), ow(), R4(), T4(), _writeTraceToFallbackDir() (+1 more)

### Community 43 - "_tryToStartAnother"
Cohesion: 0.17
Nodes (16): add(), addAll(), concurrency(), ensureReader(), _initializeIntervalIfNeeded(), _isIntervalPaused(), _next(), _onInterval() (+8 more)

### Community 44 - "check"
Cohesion: 0.04
Nodes (68): _addCheck(), aee(), bA(), base64(), base64url(), Bf(), check(), cidr() (+60 more)

### Community 45 - "Ar"
Cohesion: 0.11
Nodes (18): add(), addAll(), Ar(), bU(), concurrency(), HM(), _initializeIntervalIfNeeded(), _isIntervalPaused() (+10 more)

### Community 46 - "check"
Cohesion: 0.04
Nodes (68): _addCheck(), aee(), bA(), base64(), base64url(), Bf(), check(), cidr() (+60 more)

### Community 47 - "i"
Cohesion: 0.04
Nodes (25): cl, dl, s(), G(), H(), O(), U(), z() (+17 more)

### Community 48 - "sn"
Cohesion: 0.04
Nodes (12): ac, an, cn, dn, fn, hn, la, ln (+4 more)

### Community 49 - "Pe"
Cohesion: 0.11
Nodes (37): a5(), Af(), aJ(), CD(), cJ(), $D(), dJ(), ej() (+29 more)

### Community 50 - "ProviderError"
Cohesion: 0.14
Nodes (8): hostOf(), runAgentLangChain(), textOf(), ProviderError, hostOf(), runAgentLangChain(), textOf(), ProviderError

### Community 51 - "app.js"
Cohesion: 0.05
Nodes (50): writeAccountPrefs(), getAccountReelsSnapshot(), activeSource, collectLlmExportMarkdown(), editor, editorPanel, evidence, evidenceLabel (+42 more)

### Community 52 - "en"
Cohesion: 0.05
Nodes (6): jt(), Jt, Mh, Pt, Dt(), Nt()

### Community 53 - "updateRun"
Cohesion: 0.04
Nodes (74): _applyReplicaWorkspace(), _attachmentsToPatch(), awaitPendingTraceBatches(), batchIngestRuns(), _canBatchFeedback(), _checkFeedbackSessionId(), _cloneCurrentOTELContext(), _convertToCreate() (+66 more)

### Community 54 - "TurnControl"
Cohesion: 0.33
Nodes (3): AsyncEventQueue, createTurnEventStream(), preview()

### Community 55 - "TurnControl"
Cohesion: 0.15
Nodes (4): AsyncEventQueue, createTurnEventStream(), preview(), TurnControl

### Community 56 - "invoke"
Cohesion: 0.04
Nodes (98): _baseMessageContentToString(), _baseMessageToString(), batch(), _batchWithConfig(), bp(), call(), _callWithConfig(), callWithOptions() (+90 more)

### Community 57 - "gt"
Cohesion: 0.05
Nodes (44): bi(), bs, ei, Ei(), Et, fi(), gi(), C() (+36 more)

### Community 58 - "parse"
Cohesion: 0.05
Nodes (50): asResponse(), bie(), Bj(), Bs(), By(), catch(), createResponse(), cV() (+42 more)

### Community 60 - "app.js"
Cohesion: 0.09
Nodes (33): exec, input, options, reviewStoredVideo(), videoPacketDuration(), analyzeAudio(), analyzeFrames(), analyzeLevels() (+25 more)

### Community 61 - "normalizeModelName"
Cohesion: 0.15
Nodes (12): InUseLine, browserMockCompletion(), hostOf(), isMockResponse(), LlmClient, assertModelForRouter(), effectiveModel(), fallbackModel() (+4 more)

### Community 62 - "Kn"
Cohesion: 0.07
Nodes (6): fs, gs, Kn, oi(), Vl, ys

### Community 63 - "parseObject"
Cohesion: 0.08
Nodes (10): Ah, fa, fh, $l, parseObject(), ta, tc, Ts (+2 more)

### Community 64 - "normalizeModelName"
Cohesion: 0.20
Nodes (8): InUseLine, browserMockCompletion(), hostOf(), isMockResponse(), LlmClient, assertModelForRouter(), isPlaceholderModel(), normalizeModelName()

### Community 65 - "dom-mini.js"
Cohesion: 0.15
Nodes (9): e(), et(), j(), nt(), p(), q(), v(), W() (+1 more)

### Community 66 - "browser.js"
Cohesion: 0.15
Nodes (11): AsyncGunzip(), AsyncUnzlib(), DecodeUTF8(), decompressSync(), gunzip, gunzipSync(), inflateSync(), unzipSync() (+3 more)

### Community 67 - "be"
Cohesion: 0.13
Nodes (21): be(), concat(), cR(), doe(), Du(), fromRunLogPatch(), gR(), It() (+13 more)

### Community 68 - "ai"
Cohesion: 0.05
Nodes (9): ai, n(), Jl, kl, parseShapes(), Ql, vl(), Yl (+1 more)

### Community 69 - "fetch"
Cohesion: 0.03
Nodes (98): accept(), _addVersion(), applyCurrentAuthHeaders(), aQ(), asTool(), aV(), B4(), bindTools() (+90 more)

### Community 70 - "be"
Cohesion: 0.07
Nodes (29): awaitPendingTraceBatches(), be(), bk(), c7(), call(), callWithOptions(), callWithRetries(), cR() (+21 more)

### Community 72 - "instagram.js"
Cohesion: 0.08
Nodes (66): cleanUrl(), handler(), metrics, watchMetrics, connected(), handler(), handler(), handler() (+58 more)

### Community 74 - "ffmpeg-core.js"
Cohesion: 0.04
Nodes (36): bigintToI53Checked(), doCallback(), done(), doReadv(), doWritev(), _emscripten_asm_const_int(), exec(), exitJS() (+28 more)

### Community 75 - "Ne"
Cohesion: 0.06
Nodes (3): Ea(), Ne, re

### Community 76 - "music-worker/server.mjs"
Cohesion: 0.11
Nodes (35): openRemotePage(), waitForLucida(), clipLifetimeMs, clipSeconds(), fastCatalogSearch(), ffmpegArgs(), findFastPreviewUrl(), isAllowedPreviewUrl() (+27 more)

### Community 78 - "constructor"
Cohesion: 0.03
Nodes (85): accept(), _addVersion(), Aw(), B4(), bL(), c$(), c2(), _callerHeaders() (+77 more)

### Community 79 - "At"
Cohesion: 0.05
Nodes (5): At, qc, ti, updateMatrixWorld(), xs

### Community 81 - "upload-page.mjs"
Cohesion: 0.23
Nodes (12): api(), download(), enqueue(), files, json(), progress, refresh(), start (+4 more)

### Community 83 - "us"
Cohesion: 0.07
Nodes (16): cs, v(), S(), y(), Jn, g(), i(), pi() (+8 more)

### Community 88 - "respond"
Cohesion: 0.10
Nodes (29): handler(), metrics, clipSeconds(), handler(), musicServices, readyMusicStatus(), readySearchStatus(), safeTracks() (+21 more)

### Community 91 - "TraceBus"
Cohesion: 0.24
Nodes (5): assertNoExternalImports(), ToolSandbox, verifyIntegrity(), trustedPolicy(), trustedScriptUrl()

### Community 92 - "creator-studio/site.js"
Cohesion: 0.12
Nodes (12): askPeerConsent(), validatePeerRequest(), addReceipt(), TraceBus, emptyReceipts, entries, ledger, record() (+4 more)

### Community 93 - "fetch"
Cohesion: 0.10
Nodes (22): applyCurrentAuthHeaders(), aV(), bue(), fetch(), g5(), getProfileManagedAuthorizationHeader(), gue(), h5() (+14 more)

### Community 94 - "worker.js"
Cohesion: 0.06
Nodes (11): FFmpeg, CORE_URL, CORE_VERSION, FFMessageType, MIME_TYPE_JAVASCRIPT, MIME_TYPE_WASM, ERROR_IMPORT_FAILURE, ERROR_NOT_LOADED (+3 more)

### Community 98 - "supabase.js"
Cohesion: 0.01
Nodes (104): add(), an(), appendParams(), applyTransformOptsToQuery(), assertFieldSize(), At(), _binaryDecode(), binaryEncode() (+96 more)

### Community 99 - "Ae"
Cohesion: 0.04
Nodes (60): adminAPIKeyAuth(), Ae(), apiKeyAuth(), authHeaders(), boe(), buildHeaders(), buildRequest(), _buildWebSocketHeaders() (+52 more)

### Community 100 - "McpClient"
Cohesion: 0.33
Nodes (4): hostOf(), McpClient, parseMaybeSse(), readJsonRpcResponse()

### Community 101 - "pattern-atlas/runtime/cruse-render.js"
Cohesion: 0.39
Nodes (11): dropContent, htmlTags, inline(), node(), PRESENTATION_CSS, renderChart(), renderMarkdown(), renderRichComponent() (+3 more)

### Community 104 - "asyncLoad"
Cohesion: 0.16
Nodes (17): addOnInit(), addRunDependency(), asyncLoad(), createWasm(), receiveInstance(), receiveInstantiationResult(), _emscripten_get_heap_max(), emscripten_realloc_buffer() (+9 more)

### Community 105 - "ml"
Cohesion: 0.08
Nodes (5): Al, el, ml, Rl, Tl()

### Community 106 - "creator-studio/account-reels.js"
Cohesion: 0.12
Nodes (31): accounts(), activate(), callbackURL, connectionResult, connectionStatuses, directAccounts, disconnectAccount(), element() (+23 more)

### Community 107 - "batch-ui.js"
Cohesion: 0.16
Nodes (10): openJobs(), setupBatchReview(), renderLibrary(), compareReviews(), number(), opening(), setupReviewComparison(), render() (+2 more)

### Community 108 - "P"
Cohesion: 0.07
Nodes (97): _adminDeletePasskey(), _adminListPasskeys(), _approveAuthorization(), _authenticate(), Bi(), _challenge(), _challengeAndVerify(), _createCustomProvider() (+89 more)

### Community 109 - "bt"
Cohesion: 0.06
Nodes (65): ane(), Are(), bt(), cne(), da(), De(), dne(), Dp() (+57 more)

### Community 110 - "ri"
Cohesion: 0.04
Nodes (51): append(), bc(), Bj(), By(), catchall(), clone(), describe(), e9() (+43 more)

### Community 111 - "reel-vault.js"
Cohesion: 0.18
Nodes (23): clearVaultProfileCache(), readAccountKeys(), readAccountPrefs(), readRecentSignins(), readVaultConfigCache(), readVaultProfileCache(), rememberSignin(), writeAccountKeys() (+15 more)

### Community 112 - "constructor"
Cohesion: 0.08
Nodes (11): bc, r(), constructor(), d(), u(), t(), ge, l() (+3 more)

### Community 113 - "creator-studio/live-insights.js"
Cohesion: 0.13
Nodes (23): authHeader(), currentAuth(), fields, form, library, link, params, pause() (+15 more)

### Community 114 - "deflate"
Cohesion: 0.22
Nodes (4): AsyncDeflate(), AsyncZipDeflate(), deflate, ZipDeflate()

### Community 115 - "t"
Cohesion: 0.06
Nodes (45): bn(), cn(), createBucket(), createIndex(), createSignedUploadUrl(), createSignedUrl(), createSignedUrls(), D() (+37 more)

### Community 116 - "audience-sim.js"
Cohesion: 0.21
Nodes (13): ARCHETYPES, clamp(), PERSONA_NAMES, seededRandom(), simulateAudiencePropagation(), evaluatePersona(), getAudienceSimReport(), setupAudienceSim() (+5 more)

### Community 118 - "jz"
Cohesion: 0.10
Nodes (21): Aae(), Dae(), Dp(), Fj(), gae(), hae(), Im(), iN() (+13 more)

### Community 119 - "_remapForProject"
Cohesion: 0.11
Nodes (20): _attachmentsToPatch(), _convertToCreate(), d2(), ete(), f2(), fc(), IX(), kX() (+12 more)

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

### Community 126 - "Ze"
Cohesion: 0.07
Nodes (36): $7(), buildURL(), Cc(), defaultQuery(), DI(), E7(), fetchWithTimeout(), FT() (+28 more)

### Community 127 - "configure.mjs"
Cohesion: 0.14
Nodes (10): atlasNetwork, atlasPath, config, currentManifest, manifestPath, network, peer, peerTool (+2 more)

### Community 128 - "xe"
Cohesion: 0.17
Nodes (17): Ere(), g6(), Gre(), lne(), nne(), nx(), one(), rne() (+9 more)

### Community 129 - "makeRequest"
Cohesion: 0.05
Nodes (47): Ay(), b5(), bG(), calculateDefaultRetryTimeoutMillis(), cM(), e5(), er(), fi() (+39 more)

### Community 130 - "makeRequest"
Cohesion: 0.04
Nodes (56): adminAPIKeyAuth(), apiKeyAuth(), authHeaders(), Ay(), buildHeaders(), buildRequest(), _buildWebSocketHeaders(), c2() (+48 more)

### Community 131 - "Ar"
Cohesion: 0.21
Nodes (6): Ar(), bU(), HM(), p7(), $v(), wg()

### Community 132 - "creator-studio/runtime/cruse-render.js"
Cohesion: 0.39
Nodes (11): dropContent, htmlTags, inline(), node(), PRESENTATION_CSS, renderChart(), renderMarkdown(), renderRichComponent() (+3 more)

### Community 133 - "ri"
Cohesion: 0.21
Nodes (6): append(), bc(), grow(), KY(), ri(), zY()

### Community 134 - "ds"
Cohesion: 0.29
Nodes (6): ds(), F(), G(), k(), V(), z()

### Community 135 - "getClaims"
Cohesion: 0.20
Nodes (10): xi(), ai(), fetchJwk(), getClaims(), ii(), kr(), Rr(), Tr() (+2 more)

### Community 136 - "McpClient"
Cohesion: 0.38
Nodes (4): hostOf(), McpClient, parseMaybeSse(), readJsonRpcResponse()

### Community 139 - "music-worker/package.json"
Cohesion: 0.20
Nodes (10): dependencies, playwright-core@1.58.2, engines, node, name, private, scripts, start (+2 more)

### Community 140 - "_strftime"
Cohesion: 0.16
Nodes (15): addDays(), arraySum(), __gmtime_js(), isLeapYear(), __localtime_js(), __mktime_js(), readI53FromI64(), _strftime() (+7 more)

### Community 141 - "log"
Cohesion: 0.07
Nodes (54): _cancelPendingDisconnect(), channel(), clearHeartbeats(), connect(), connectionState(), connectWithFallback(), disconnect(), flushSendBuffer() (+46 more)

### Community 142 - "Are"
Cohesion: 0.25
Nodes (9): Are(), da(), Ire(), kre(), Ore(), Pre(), $re(), Sre() (+1 more)

### Community 143 - "l4"
Cohesion: 0.25
Nodes (9): DX(), l4(), LX(), mp(), ow(), R4(), T4(), _writeTraceToFallbackDir() (+1 more)

### Community 145 - "studio-interactions.js"
Cohesion: 0.20
Nodes (6): cursor, finePointer, nameInput, nameLabel, reducedMotion, running

### Community 146 - "creator-studio/runtime/form-actions.js"
Cohesion: 0.30
Nodes (12): boundedText(), controls(), describe(), fill(), label(), ownUrl(), pageDocument(), registerFormActions() (+4 more)

### Community 147 - "X"
Cohesion: 0.05
Nodes (69): $1(), AD(), ag(), aH(), aM(), An(), Ao(), aS() (+61 more)

### Community 148 - "music-worker.test.mjs"
Cohesion: 0.36
Nodes (4): brightDataEndpoint(), browserMode(), waitForTrackResults(), createWorkQueue()

### Community 149 - "Kr"
Cohesion: 0.29
Nodes (7): De(), ine(), Kr(), Np(), PF(), vre(), wre()

### Community 150 - "ref_node_assert"
Cohesion: 0.14
Nodes (14): clamp(), easeInOutSine(), planSpeakerCameraAngles(), sampleCameraTransformAt(), scoreCueForCamera(), exportFilter(), sourceTimeFromEdited(), splitSegmentsByAngles() (+6 more)

### Community 151 - "gzip"
Cohesion: 0.33
Nodes (3): AsyncGzip(), gzip, gzipSync()

### Community 152 - "zlib"
Cohesion: 0.33
Nodes (3): AsyncZlib(), zlib, zlibSync()

### Community 153 - "constructor"
Cohesion: 0.08
Nodes (24): Bt(), constructor(), _getPayloadRecords(), Gn(), _handleTokenChanged(), _initializeOptions(), _initRealtimeClient(), _initSupabaseAuthClient() (+16 more)

### Community 154 - "inflate"
Cohesion: 0.31
Nodes (4): AsyncInflate(), AsyncUnzipInflate(), inflate, UnzipInflate()

### Community 155 - "_debug"
Cohesion: 0.12
Nodes (34): _acquireLock(), ar(), _autoRefreshTokenTick(), _callRefreshToken(), ci(), _debug(), dispose(), _emitInitialSession() (+26 more)

### Community 156 - "n"
Cohesion: 0.11
Nodes (24): Br(), clone(), Cr(), ei(), invoke(), ji(), n(), c() (+16 more)

### Community 158 - "reviews"
Cohesion: 0.50
Nodes (3): reviews, path_filters, profile

### Community 159 - "send"
Cohesion: 0.08
Nodes (29): ajax(), batchSend(), cancelRefEvent(), cancelTimeout(), canPush(), close(), closeAndRetry(), destroy() (+21 more)

### Community 160 - "unzip"
Cohesion: 0.33
Nodes (3): strFromU8(), unzip, UnzipPassThrough()

### Community 165 - "qr"
Cohesion: 0.25
Nodes (8): qr(), ee(), g(), h(), m(), $r(), Xr(), zr()

### Community 166 - "learning-policy.js"
Cohesion: 0.14
Nodes (17): HOUR, addOutcome(), addOutcomes(), commitBatchWithSnapshot(), createPolicy(), newInstagramOutcomes(), parseOutcomes(), recommend() (+9 more)

### Community 168 - "history-model.js"
Cohesion: 0.35
Nodes (7): assessHistory(), csvRows(), distance(), estimate(), parseHistory(), REQUIRED, setupHistory()

### Community 169 - "getSocketFromFD"
Cohesion: 0.18
Nodes (15): alignMemory(), getSocketAddress(), getSocketFromFD(), mmapAlloc(), ___syscall_accept4(), ___syscall_bind(), ___syscall_connect(), ___syscall_getpeername() (+7 more)

### Community 174 - "zre"
Cohesion: 0.67
Nodes (3): Hre(), Sc(), zre()

### Community 176 - "kG"
Cohesion: 0.67
Nodes (7): kG(), a(), i(), n(), o(), s(), u()

### Community 179 - "setupEditor"
Cohesion: 0.08
Nodes (65): motionScript(), summarizeTelemetry(), buildFallbackPostCopy(), applyCutSuggestions(), editedTimeFromSource(), findProtectedOverlap(), retainedSegments(), selectQuietCuts() (+57 more)

### Community 184 - "kG"
Cohesion: 0.67
Nodes (7): kG(), a(), i(), n(), o(), s(), u()

### Community 186 - "refreshJobs"
Cohesion: 0.60
Nodes (5): panel, refresh(), refreshJobs(), request(), updateSound()

### Community 199 - "abort"
Cohesion: 0.17
Nodes (13): abort(), _dlopen(), ___dlsym(), getBinary(), getBinaryPromise(), getValue(), initRandomFill(), instantiateArrayBuffer() (+5 more)

### Community 200 - ".constructor"
Cohesion: 0.33
Nodes (4): B(), g(), H(), r()

### Community 202 - "assert"
Cohesion: 0.18
Nodes (13): assert(), ___assert_fail(), _getaddrinfo(), allocaddrinfo(), handleMessage(), inetNtop4(), inetNtop6(), inetPton4() (+5 more)

### Community 204 - "updateRun"
Cohesion: 0.05
Nodes (59): _applyReplicaWorkspace(), batchIngestRuns(), _canBatchFeedback(), _checkFeedbackSessionId(), _cloneCurrentOTELContext(), cQ(), createFeedback(), _createMultipartStream() (+51 more)

### Community 210 - "intArrayFromString"
Cohesion: 0.17
Nodes (9): _getnameinfo(), intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToNewUTF8(), stringToUTF8(), stringToUTF8Array(), ___syscall_getdents64() (+1 more)

### Community 226 - "[Symbol.for("nodejs.util.inspect.custom")]"
Cohesion: 0.50
Nodes (4): [Symbol.for("nodejs.util.inspect.custom")](), toString(), yG(), r()

### Community 233 - "[Symbol.for("nodejs.util.inspect.custom")]"
Cohesion: 0.50
Nodes (4): [Symbol.for("nodejs.util.inspect.custom")](), toString(), yG(), r()

### Community 265 - "w5"
Cohesion: 0.09
Nodes (25): b5(), bG(), e5(), eM(), er(), g5(), h5(), J5() (+17 more)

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
Cohesion: 0.03
Nodes (95): $1(), AD(), ag(), aM(), An(), Ao(), aS(), ate() (+87 more)

### Community 359 - "review.js"
Cohesion: 0.40
Nodes (3): notes, params, video

### Community 362 - "getEnvStrings"
Cohesion: 0.40
Nodes (5): _environ_get(), _environ_sizes_get(), getEnvStrings(), getExecutableName(), stringToAscii()

## Knowledge Gaps
- **5 isolated node(s):** `RFC-6902`, `RFC-6902`, `FlateErrorCode`, `FFFSType`, `RFC-1951`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 2027 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **43 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `ns()` connect `three.min.js` to `gt`?**
  _High betweenness centrality (0.377) - this node is a cross-community bridge._
- **What connects `RFC-6902`, `RFC-6902`, `FlateErrorCode` to the rest of the system?**
  _5 weakly-connected nodes found - possible missing edges._
- **Should `test` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._
- **Why does `renderHistory()` connect `reel-dashboard.js` to `three.min.js`?**
  _High betweenness centrality (0.377) - this node is a cross-community bridge._
- **Should `pattern-atlas/runtime/generated/agent-runner.bundle.js` be split into smaller, more focused modules?**
  _Cohesion score 0.004192436100924963 - nodes in this community are weakly interconnected._
- **Why does `draw()` connect `three.min.js` to `reel-dashboard.js`?**
  _High betweenness centrality (0.377) - this node is a cross-community bridge._
- **Should `creator-studio/runtime/generated/agent-runner.bundle.js` be split into smaller, more focused modules?**
  _Cohesion score 0.004261665089334366 - nodes in this community are weakly interconnected._