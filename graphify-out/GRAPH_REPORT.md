# Graph Report - cutline-agentic-studio  (2026-12-06)

## Corpus Check
- 269 files · ~298,943 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 30 file(s) not represented in the graph (top: (none) 11, .css 11, .woff2 4)

## Summary
- 8429 nodes · 19162 edges · 199 communities (159 shown, 40 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 635 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `24370948`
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
- bt
- ue
- concat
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
- Pe
- He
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
- ai
- fetch
- instagram.js
- HoconParser
- fetch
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
- ct
- creator-studio/site.js
- published-reels.js
- worker.js
- Ls
- nc
- nl
- supabase.js
- Ae
- McpClient
- pattern-atlas/runtime/cruse-render.js
- l4
- fe
- asyncLoad
- ml
- creator-studio/account-reels.js
- batch-ui.js
- P
- xe
- ri
- reel-vault.js
- bc
- creator-studio/live-insights.js
- be
- t
- provenance.js
- I
- iN
- deflate
- motion.js
- batch-service/package.json
- finish.js
- ToolSandbox
- motion-template.py
- ri
- configure.mjs
- bt
- makeRequest
- makeRequest
- viewer-tests.js
- zlib
- setupEditVersions
- ds
- Ar
- McpClient
- .constructor
- ge
- VU
- _strftime
- log
- qr
- creator-studio/runtime/cruse-render.js
- viewer-tests.test.mjs
- studio-interactions.js
- ToolSandbox
- X
- Ye
- T
- AsyncDecompress
- decompress
- zre
- constructor
- inflate
- _debug
- n
- instagram-account-session.js
- reviews
- send
- Are
- creator-studio/runtime/sandbox-worker.js
- ref_node_test
- gzip
- learning-policy.js
- pattern-atlas/runtime/sandbox-worker.js
- history-model.js
- getSocketFromFD
- unzip
- ZipPassThrough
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
- `config()` --calls--> `handler()`  [EXTRACTED]
  tests/vault-config.test.mjs → creator-studio/api/vault.js
- `fixture()` --calls--> `advanceReel()`  [EXTRACTED]
  tests/reel-workflow.test.mjs → creator-studio/api/_lib/reel-workflow.js
- `fixture()` --calls--> `seal()`  [EXTRACTED]
  tests/reel-workflow.test.mjs → creator-studio/api/_lib/instagram.js
- `gt()` --indirect_call--> `j()`  [INFERRED]
  creator-studio/gentle-rain/vendor/three.min.js → creator-studio/vendor/framer-motion-14.14.0/dom-mini.js
- `reviewStoredVideo()` --calls--> `assessOpening()`  [EXTRACTED]
  batch-service/media.mjs → creator-studio/opening-analysis.js

## Import Cycles
- None detected.

## Communities (199 total, 40 thin omitted)

### Community 0 - "test"
Cohesion: 0.08
Nodes (24): jobs, test, node, name, on, pull_request, push, workflow_dispatch (+16 more)

### Community 1 - "pattern-atlas/runtime/generated/agent-runner.bundle.js"
Cohesion: 0.00
Nodes (197): _2(), A_(), a9(), Aa(), addHandler(), addNode(), addTags(), annotationQueues() (+189 more)

### Community 2 - "package.json"
Cohesion: 0.18
Nodes (10): name, private, scripts, configure, dev, dev:atlas, instagram:draft, music:worker (+2 more)

### Community 3 - "creator-studio/runtime/generated/agent-runner.bundle.js"
Cohesion: 0.00
Nodes (210): _2(), $7(), A_(), a9(), addHandler(), addNode(), addTags(), annotationQueues() (+202 more)

### Community 5 - "St"
Cohesion: 0.08
Nodes (65): _addChildRun(), _addRunToRunMap(), Br(), _createRunForChainStart(), _createRunForChatModelStart(), _createRunForLLMStart(), _createRunForRetrieverStart(), _createRunForToolStart() (+57 more)

### Community 6 - "en"
Cohesion: 0.03
Nodes (32): Ah, Ao, bo, ci, clone(), Co, Da, v() (+24 more)

### Community 7 - "St"
Cohesion: 0.08
Nodes (66): _addChildRun(), _addRunToRunMap(), Br(), _createRunForChainStart(), _createRunForChatModelStart(), _createRunForLLMStart(), _createRunForRetrieverStart(), _createRunForToolStart() (+58 more)

### Community 8 - "creator-studio/runtime/ui.js"
Cohesion: 0.08
Nodes (57): setActionWindowPrompt(), canUseByokCookie(), clearTabByokSetup(), deleteByokProfile(), emptyStore(), getSelectedByokProfile(), guessByokProfileName(), loadByokStore() (+49 more)

### Community 9 - "pattern-atlas/runtime/ui.js"
Cohesion: 0.08
Nodes (57): setActionWindowPrompt(), canUseByokCookie(), clearTabByokSetup(), deleteByokProfile(), emptyStore(), getSelectedByokProfile(), guessByokProfileName(), loadByokStore() (+49 more)

### Community 10 - "three.min.js"
Cohesion: 0.02
Nodes (105): _allocateTargets(), ao(), _applyPMREM(), as(), Ba, bind(), bindSkeletons(), _blur() (+97 more)

### Community 11 - "creator-studio/runtime/action-transport.js"
Cohesion: 0.08
Nodes (42): ActionBridgeClient, discoverRemoteActions(), loadActionModule(), openActionWindow(), registerRemoteActions(), reviewActions(), sameOriginAsset(), serveActionBridge() (+34 more)

### Community 12 - "pattern-atlas/runtime/action-transport.js"
Cohesion: 0.08
Nodes (42): ActionBridgeClient, discoverRemoteActions(), loadActionModule(), openActionWindow(), registerRemoteActions(), reviewActions(), sameOriginAsset(), serveActionBridge() (+34 more)

### Community 13 - "bt"
Cohesion: 0.06
Nodes (65): ane(), Are(), bt(), cne(), da(), De(), dne(), Dp() (+57 more)

### Community 14 - "ue"
Cohesion: 0.03
Nodes (117): addRunsToAnnotationQueue(), agentExists(), clonePublicDataset(), createAnnotationQueue(), createCommit(), _createCommitTags(), createComparativeExperiment(), createDataset() (+109 more)

### Community 15 - "creator-studio/runtime/engine.js"
Cohesion: 0.07
Nodes (21): interactionMessage(), ctx_chain(), Engine, hostOf(), isPublishedMockRouter(), isPublisherFundedRouter(), manifestAllowsPeer(), normOrigin() (+13 more)

### Community 16 - "pattern-atlas/runtime/engine.js"
Cohesion: 0.07
Nodes (21): interactionMessage(), ctx_chain(), Engine, hostOf(), isPublishedMockRouter(), isPublisherFundedRouter(), manifestAllowsPeer(), normOrigin() (+13 more)

### Community 17 - "h"
Cohesion: 0.02
Nodes (162): abort(), aborted(), _addChatCompletion(), _addMessage(), _addRun(), adminAPIKeyAuth(), adoptRequestHeaders(), apiKeyAuth() (+154 more)

### Community 18 - "list"
Cohesion: 0.02
Nodes (158): _3(), _8(), a8(), ab(), activate(), Az(), b3(), Bb() (+150 more)

### Community 19 - "Ae"
Cohesion: 0.03
Nodes (68): Ae(), aV(), B2(), Bj(), bZ(), cH(), Dr(), DV() (+60 more)

### Community 20 - "list"
Cohesion: 0.03
Nodes (141): _3(), _8(), a8(), Aae(), ab(), activate(), Az(), b3() (+133 more)

### Community 21 - "h"
Cohesion: 0.02
Nodes (150): abort(), aborted(), _addChatCompletion(), _addMessage(), _addRun(), adminAPIKeyAuth(), adoptRequestHeaders(), apiKeyAuth() (+142 more)

### Community 22 - "Ce"
Cohesion: 0.03
Nodes (9): Ce, ge, ia, qn, $s, se, sh, ts() (+1 more)

### Community 23 - "reel-dashboard.js"
Cohesion: 0.15
Nodes (23): advice, benchmark, benchmarkResults, benchmarkStatus, bindBenchmark(), byId(), dates, format (+15 more)

### Community 24 - "Lt"
Cohesion: 0.03
Nodes (10): hs, je, jn(), Lo, Lt, rh, update(), w() (+2 more)

### Community 25 - "vt"
Cohesion: 0.03
Nodes (9): bl, dc, eh, No, Oo, Rs, Vs, vt (+1 more)

### Community 26 - "creator-studio/runtime/runner.js"
Cohesion: 0.12
Nodes (38): actionContext(), proposalRefs(), agentPresentationContext(), canonical(), consolidateIntakePresentations(), isPresentation(), kinds, normalizePresentation() (+30 more)

### Community 27 - "WV"
Cohesion: 0.08
Nodes (34): _4(), AX(), bre(), BV(), bX(), Ck(), d4(), dump() (+26 more)

### Community 28 - "pattern-atlas/runtime/runner.js"
Cohesion: 0.12
Nodes (38): actionContext(), proposalRefs(), agentPresentationContext(), canonical(), consolidateIntakePresentations(), isPresentation(), kinds, normalizePresentation() (+30 more)

### Community 29 - "invoke"
Cohesion: 0.04
Nodes (93): _baseMessageContentToString(), _baseMessageToString(), batch(), _batchWithConfig(), bp(), call(), _callWithConfig(), callWithOptions() (+85 more)

### Community 30 - "tn"
Cohesion: 0.04
Nodes (14): _a, Do, dt(), $e(), fl, Fo, gl, Ho (+6 more)

### Community 31 - "environment"
Cohesion: 0.06
Nodes (34): build, depends_on, environment, ports, restart, volumes, context, dockerfile (+26 more)

### Community 32 - "oi"
Cohesion: 0.07
Nodes (32): aQ(), asTool(), bindTools(), _convertChatOpenAIToolToCompletionsTool(), Dae(), gae(), getFormatInstructions(), Goe() (+24 more)

### Community 33 - "server.mjs"
Cohesion: 0.09
Nodes (22): createBatchHandler(), send(), upload(), view(), filePath(), secretDigest(), active, admin (+14 more)

### Community 34 - "parse"
Cohesion: 0.04
Nodes (53): asResponse(), bie(), Bj(), Bs(), catch(), createResponse(), cV(), eae() (+45 more)

### Community 35 - "WV"
Cohesion: 0.05
Nodes (48): _4(), AX(), B2(), bre(), BV(), bX(), Ck(), d4() (+40 more)

### Community 36 - "bt"
Cohesion: 0.04
Nodes (10): Aa, bt, gs, li(), Ra, rt, Tt, vi() (+2 more)

### Community 37 - "ue"
Cohesion: 0.03
Nodes (115): addRunsToAnnotationQueue(), agentExists(), clonePublicDataset(), createAnnotationQueue(), createCommit(), _createCommitTags(), createComparativeExperiment(), createDataset() (+107 more)

### Community 38 - "concat"
Cohesion: 0.08
Nodes (34): Aw(), boe(), ca(), concat(), dG(), Du(), eB(), fg() (+26 more)

### Community 39 - "creator-studio/runtime/kernel.js"
Cohesion: 0.14
Nodes (23): agent_names(), classify_tool(), _contains(), find_front_man(), _get(), is_external_agent(), is_mcp_ref(), _spec_for() (+15 more)

### Community 40 - "pattern-atlas/runtime/kernel.js"
Cohesion: 0.14
Nodes (22): agent_names(), classify_tool(), _contains(), find_front_man(), _get(), is_external_agent(), is_mcp_ref(), _spec_for() (+14 more)

### Community 41 - "Pe"
Cohesion: 0.04
Nodes (85): a5(), Aa(), Af(), aJ(), ate(), attach(), Bae(), Bse() (+77 more)

### Community 42 - "concat"
Cohesion: 0.08
Nodes (34): Aw(), boe(), ca(), concat(), dG(), Du(), eB(), fg() (+26 more)

### Community 43 - "_tryToStartAnother"
Cohesion: 0.09
Nodes (24): add(), addAll(), Ar(), bU(), concurrency(), ensureReader(), HM(), _initializeIntervalIfNeeded() (+16 more)

### Community 44 - "check"
Cohesion: 0.04
Nodes (68): _addCheck(), aee(), bA(), base64(), base64url(), Bf(), check(), cidr() (+60 more)

### Community 45 - "_tryToStartAnother"
Cohesion: 0.17
Nodes (16): add(), addAll(), concurrency(), ensureReader(), _initializeIntervalIfNeeded(), _isIntervalPaused(), _next(), _onInterval() (+8 more)

### Community 46 - "check"
Cohesion: 0.04
Nodes (69): _addCheck(), aee(), bA(), base64(), base64url(), Bf(), check(), cidr() (+61 more)

### Community 47 - "i"
Cohesion: 0.04
Nodes (28): r(), cl, t(), s(), C(), G(), H(), O() (+20 more)

### Community 48 - "sn"
Cohesion: 0.03
Nodes (24): ac, an, cn, cs, dn, S(), y(), fn (+16 more)

### Community 49 - "Pe"
Cohesion: 0.11
Nodes (37): a5(), Af(), aJ(), CD(), cJ(), $D(), dJ(), ej() (+29 more)

### Community 50 - "He"
Cohesion: 0.08
Nodes (33): BW(), cH(), Ed(), eE(), FO(), fW(), g1(), H1() (+25 more)

### Community 51 - "app.js"
Cohesion: 0.06
Nodes (39): writeAccountPrefs(), activeSource, analyzeCurrent(), editor, editorPanel, evidence, evidenceLabel, focusToggle (+31 more)

### Community 52 - "en"
Cohesion: 0.05
Nodes (5): jt(), Jt, Mh, Pt, Bt()

### Community 53 - "updateRun"
Cohesion: 0.05
Nodes (69): _applyReplicaWorkspace(), _attachmentsToPatch(), awaitPendingTraceBatches(), batchIngestRuns(), _canBatchFeedback(), _checkFeedbackSessionId(), _cloneCurrentOTELContext(), _convertToCreate() (+61 more)

### Community 54 - "TurnControl"
Cohesion: 0.15
Nodes (4): AsyncEventQueue, createTurnEventStream(), preview(), TurnControl

### Community 55 - "TurnControl"
Cohesion: 0.15
Nodes (4): AsyncEventQueue, createTurnEventStream(), preview(), TurnControl

### Community 56 - "invoke"
Cohesion: 0.04
Nodes (82): _baseMessageContentToString(), _baseMessageToString(), batch(), _batchWithConfig(), bp(), _callWithConfig(), _combineCallOptions(), _combineLLMOutput() (+74 more)

### Community 57 - "gt"
Cohesion: 0.05
Nodes (47): bi(), bs, ei, Ei(), es(), Et, fi(), gi() (+39 more)

### Community 58 - "parse"
Cohesion: 0.04
Nodes (53): Aae(), asResponse(), bie(), Bs(), catch(), createResponse(), cV(), eae() (+45 more)

### Community 60 - "app.js"
Cohesion: 0.13
Nodes (24): exec, input, options, reviewStoredVideo(), videoPacketDuration(), analyzeAudio(), analyzeFrames(), analyzeLevels() (+16 more)

### Community 61 - "normalizeModelName"
Cohesion: 0.10
Nodes (15): InUseLine, hostOf(), runAgentLangChain(), textOf(), browserMockCompletion(), hostOf(), isMockResponse(), LlmClient (+7 more)

### Community 62 - "Kn"
Cohesion: 0.08
Nodes (6): fs, Kn, oi(), ti, updateMatrixWorld(), xs

### Community 63 - "parseObject"
Cohesion: 0.08
Nodes (8): fa, $l, parseObject(), ta, tc, Ts, Wl, xa

### Community 64 - "normalizeModelName"
Cohesion: 0.12
Nodes (12): InUseLine, hostOf(), runAgentLangChain(), textOf(), browserMockCompletion(), hostOf(), isMockResponse(), LlmClient (+4 more)

### Community 65 - "dom-mini.js"
Cohesion: 0.15
Nodes (9): e(), et(), j(), nt(), p(), q(), v(), W() (+1 more)

### Community 66 - "browser.js"
Cohesion: 0.15
Nodes (11): AsyncGunzip(), AsyncUnzlib(), DecodeUTF8(), decompressSync(), gunzip, gunzipSync(), inflateSync(), unzipSync() (+3 more)

### Community 67 - "assessOpening"
Cohesion: 0.16
Nodes (16): renderOpening(), ARCHETYPES, clamp(), PERSONA_NAMES, seededRandom(), simulateAudiencePropagation(), evaluatePersona(), getAudienceSimReport() (+8 more)

### Community 68 - "ai"
Cohesion: 0.07
Nodes (6): ai, Jl, kl, Ql, vl(), Yl

### Community 69 - "fetch"
Cohesion: 0.03
Nodes (80): accept(), _addVersion(), aQ(), asTool(), B4(), bindTools(), bL(), c$() (+72 more)

### Community 70 - "instagram.js"
Cohesion: 0.07
Nodes (66): origin, request, cleanUrl(), handler(), metrics, watchMetrics, connected(), handler() (+58 more)

### Community 72 - "fetch"
Cohesion: 0.14
Nodes (18): applyCurrentAuthHeaders(), bue(), DI(), fetch(), getProfileManagedAuthorizationHeader(), gue(), hasExplicitAuthHeader(), hue() (+10 more)

### Community 74 - "ffmpeg-core.js"
Cohesion: 0.04
Nodes (36): bigintToI53Checked(), doCallback(), done(), doReadv(), doWritev(), _emscripten_asm_const_int(), exec(), exitJS() (+28 more)

### Community 75 - "Ne"
Cohesion: 0.04
Nodes (4): Ea(), ec, Ne, re

### Community 76 - "music-worker/server.mjs"
Cohesion: 0.07
Nodes (49): brightDataEndpoint(), browserMode(), openRemotePage(), waitForLucida(), waitForTrackResults(), clipLifetimeMs, clipSeconds(), fastCatalogSearch() (+41 more)

### Community 78 - "constructor"
Cohesion: 0.02
Nodes (122): accept(), _addVersion(), ate(), attach(), aV(), B4(), Bae(), bL() (+114 more)

### Community 81 - "upload-page.mjs"
Cohesion: 0.23
Nodes (12): api(), download(), enqueue(), files, json(), progress, refresh(), start (+4 more)

### Community 83 - "creator-studio/site-actions.js"
Cohesion: 0.28
Nodes (9): getAccountReelsSnapshot(), collectLlmExportMarkdown(), getAgentTimelineState(), getEditorialState(), registerEditorialActions(), buildLlmExportMarkdown(), cleanText(), formatMetric() (+1 more)

### Community 88 - "respond"
Cohesion: 0.13
Nodes (16): handler(), metrics, handler(), handler(), isPublicHttpsUrl(), getWindsorKey(), openVault(), db() (+8 more)

### Community 91 - "ct"
Cohesion: 0.07
Nodes (6): ct(), Es, i(), qc, sc, yn()

### Community 92 - "creator-studio/site.js"
Cohesion: 0.10
Nodes (14): askPeerConsent(), validatePeerRequest(), addReceipt(), getReceipts(), receipts, TraceBus, emptyReceipts, entries (+6 more)

### Community 93 - "published-reels.js"
Cohesion: 0.35
Nodes (10): showReport(), loadLibrary(), remember(), clearPublishedReels(), databases, listPublishedReels(), openDatabase(), savePublishedReel() (+2 more)

### Community 94 - "worker.js"
Cohesion: 0.06
Nodes (11): FFmpeg, CORE_URL, CORE_VERSION, FFMessageType, MIME_TYPE_JAVASCRIPT, MIME_TYPE_WASM, ERROR_IMPORT_FAILURE, ERROR_NOT_LOADED (+3 more)

### Community 97 - "nl"
Cohesion: 0.05
Nodes (7): n(), il(), nl, parseShapes(), qo, yo, zl

### Community 98 - "supabase.js"
Cohesion: 0.01
Nodes (101): add(), an(), appendParams(), applyTransformOptsToQuery(), assertFieldSize(), _binaryDecode(), binaryEncode(), _binaryEncodeUserBroadcastPush() (+93 more)

### Community 99 - "Ae"
Cohesion: 0.03
Nodes (86): Ae(), By(), bZ(), catchall(), Cc(), clone(), describe(), Dp() (+78 more)

### Community 100 - "McpClient"
Cohesion: 0.38
Nodes (4): hostOf(), McpClient, parseMaybeSse(), readJsonRpcResponse()

### Community 101 - "pattern-atlas/runtime/cruse-render.js"
Cohesion: 0.39
Nodes (11): dropContent, htmlTags, inline(), node(), PRESENTATION_CSS, renderChart(), renderMarkdown(), renderRichComponent() (+3 more)

### Community 102 - "l4"
Cohesion: 0.25
Nodes (9): DX(), l4(), LX(), mp(), ow(), R4(), T4(), _writeTraceToFallbackDir() (+1 more)

### Community 104 - "asyncLoad"
Cohesion: 0.16
Nodes (17): addOnInit(), addRunDependency(), asyncLoad(), createWasm(), receiveInstance(), receiveInstantiationResult(), _emscripten_get_heap_max(), emscripten_realloc_buffer() (+9 more)

### Community 105 - "ml"
Cohesion: 0.05
Nodes (8): Al, dl, el, Ll, ml, Ml(), Rl, Tl()

### Community 106 - "creator-studio/account-reels.js"
Cohesion: 0.14
Nodes (22): accounts(), activate(), callbackURL, connectionResult, connectionStatuses, directAccounts, disconnectAccount(), element() (+14 more)

### Community 107 - "batch-ui.js"
Cohesion: 0.16
Nodes (10): openJobs(), setupBatchReview(), renderLibrary(), compareReviews(), number(), opening(), setupReviewComparison(), render() (+2 more)

### Community 108 - "P"
Cohesion: 0.07
Nodes (99): _acquireLock(), _adminDeletePasskey(), _adminListPasskeys(), ai(), _approveAuthorization(), _authenticate(), Bi(), _challenge() (+91 more)

### Community 109 - "xe"
Cohesion: 0.18
Nodes (16): Ere(), Gre(), lne(), nne(), nx(), one(), rne(), sne() (+8 more)

### Community 110 - "ri"
Cohesion: 0.21
Nodes (6): append(), bc(), grow(), ine(), Np(), ri()

### Community 111 - "reel-vault.js"
Cohesion: 0.18
Nodes (23): clearVaultProfileCache(), readAccountKeys(), readAccountPrefs(), readRecentSignins(), readVaultConfigCache(), readVaultProfileCache(), rememberSignin(), writeAccountKeys() (+15 more)

### Community 113 - "creator-studio/live-insights.js"
Cohesion: 0.13
Nodes (23): authHeader(), currentAuth(), fields, form, library, link, params, pause() (+15 more)

### Community 114 - "be"
Cohesion: 0.05
Nodes (45): applyCurrentAuthHeaders(), be(), bk(), c7(), call(), callWithOptions(), callWithRetries(), cR() (+37 more)

### Community 115 - "t"
Cohesion: 0.08
Nodes (30): At(), bn(), cn(), createIndex(), createSignedUploadUrl(), createSignedUrl(), createSignedUrls(), D() (+22 more)

### Community 116 - "provenance.js"
Cohesion: 0.36
Nodes (7): AI_SOFTWARE_PATTERNS, CREDENTIAL_HINTS, decodeAsciiLossy(), EDITOR_PATTERNS, hasWord(), inspectMediaProvenance(), scanContainerMetadata()

### Community 118 - "iN"
Cohesion: 0.18
Nodes (13): Dae(), gae(), hae(), Im(), iN(), KZ(), Lae(), Mae() (+5 more)

### Community 119 - "deflate"
Cohesion: 0.22
Nodes (4): AsyncDeflate(), AsyncZipDeflate(), deflate, ZipDeflate()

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
Cohesion: 0.13
Nodes (6): assertNoExternalImports(), ToolSandbox, verifyIntegrity(), TraceBus, trustedPolicy(), trustedScriptUrl()

### Community 126 - "ri"
Cohesion: 0.04
Nodes (50): append(), bc(), By(), catchall(), Cc(), clone(), describe(), e9() (+42 more)

### Community 127 - "configure.mjs"
Cohesion: 0.11
Nodes (13): atlasNetwork, atlasPath, config, currentManifest, manifestPath, network, peer, peerTool (+5 more)

### Community 128 - "bt"
Cohesion: 0.14
Nodes (16): ane(), bt(), cne(), Dre(), Fre(), gP(), jre(), kp() (+8 more)

### Community 129 - "makeRequest"
Cohesion: 0.04
Nodes (59): Ay(), b5(), bG(), calculateDefaultRetryTimeoutMillis(), cM(), CN(), e5(), eM() (+51 more)

### Community 130 - "makeRequest"
Cohesion: 0.05
Nodes (52): Ay(), b5(), bG(), c2(), calculateDefaultRetryTimeoutMillis(), cM(), e5(), er() (+44 more)

### Community 131 - "viewer-tests.js"
Cohesion: 0.09
Nodes (34): vaultConfig(), handleViewerTests(), sameOrigin(), sbFetch(), signClipUrl(), supabaseServiceConfig(), deleteLocalViewerClips(), loadLocalViewerClips() (+26 more)

### Community 132 - "zlib"
Cohesion: 0.33
Nodes (3): AsyncZlib(), zlib, zlibSync()

### Community 133 - "setupEditVersions"
Cohesion: 0.18
Nodes (22): database(), loadEditDraft(), restoreLegacyDraft(), saveEditDraft(), transact(), describeOutcome(), setupEditVersions(), action() (+14 more)

### Community 134 - "ds"
Cohesion: 0.19
Nodes (7): ds(), F(), G(), k(), V(), z(), jo

### Community 135 - "Ar"
Cohesion: 0.21
Nodes (6): Ar(), bU(), HM(), p7(), $v(), wg()

### Community 136 - "McpClient"
Cohesion: 0.38
Nodes (4): hostOf(), McpClient, parseMaybeSse(), readJsonRpcResponse()

### Community 137 - ".constructor"
Cohesion: 0.33
Nodes (4): B(), g(), H(), r()

### Community 138 - "ge"
Cohesion: 0.23
Nodes (13): dne(), ene(), fne(), fP(), g6(), ge(), gne(), hne() (+5 more)

### Community 139 - "VU"
Cohesion: 0.40
Nodes (5): $7(), E7(), HU(), Ik(), VU()

### Community 140 - "_strftime"
Cohesion: 0.16
Nodes (15): addDays(), arraySum(), __gmtime_js(), isLeapYear(), __localtime_js(), __mktime_js(), readI53FromI64(), _strftime() (+7 more)

### Community 141 - "log"
Cohesion: 0.08
Nodes (51): _cancelPendingDisconnect(), channel(), clearHeartbeats(), connect(), connectionState(), connectWithFallback(), disconnect(), flushSendBuffer() (+43 more)

### Community 142 - "qr"
Cohesion: 0.22
Nodes (9): qr(), ee(), g(), h(), jr(), m(), $r(), Xr() (+1 more)

### Community 143 - "creator-studio/runtime/cruse-render.js"
Cohesion: 0.39
Nodes (11): dropContent, htmlTags, inline(), node(), PRESENTATION_CSS, renderChart(), renderMarkdown(), renderRichComponent() (+3 more)

### Community 144 - "viewer-tests.test.mjs"
Cohesion: 0.18
Nodes (15): clipSeconds(), handler(), musicServices, readyMusicStatus(), readySearchStatus(), safeTracks(), sameOrigin(), sanitizeFastTracks() (+7 more)

### Community 145 - "studio-interactions.js"
Cohesion: 0.20
Nodes (6): cursor, finePointer, nameInput, nameLabel, reducedMotion, running

### Community 146 - "ToolSandbox"
Cohesion: 0.24
Nodes (5): assertNoExternalImports(), ToolSandbox, verifyIntegrity(), trustedPolicy(), trustedScriptUrl()

### Community 147 - "X"
Cohesion: 0.04
Nodes (77): $1(), AD(), ag(), aH(), aM(), An(), Ao(), aS() (+69 more)

### Community 148 - "Ye"
Cohesion: 0.47
Nodes (6): onJoinPayload(), onLeavePayload(), Qe(), transformState(), Xe(), Ye()

### Community 152 - "zre"
Cohesion: 0.67
Nodes (3): Hre(), Sc(), zre()

### Community 153 - "constructor"
Cohesion: 0.07
Nodes (31): constructor(), _getPayloadRecords(), Gn(), _handleTokenChanged(), _initializeOptions(), _initRealtimeClient(), _initSupabaseAuthClient(), inPendingSyncState() (+23 more)

### Community 154 - "inflate"
Cohesion: 0.31
Nodes (4): AsyncInflate(), AsyncUnzipInflate(), inflate, UnzipInflate()

### Community 155 - "_debug"
Cohesion: 0.11
Nodes (32): ar(), _autoRefreshTokenTick(), _callRefreshToken(), ci(), _debug(), dispose(), Dr(), _emitInitialSession() (+24 more)

### Community 156 - "n"
Cohesion: 0.07
Nodes (40): Br(), clone(), createBucket(), deleteBucket(), deleteIndex(), ei(), fi(), generateLink() (+32 more)

### Community 158 - "reviews"
Cohesion: 0.50
Nodes (3): reviews, path_filters, profile

### Community 159 - "send"
Cohesion: 0.08
Nodes (29): ajax(), batchSend(), cancelRefEvent(), cancelTimeout(), canPush(), close(), closeAndRetry(), destroy() (+21 more)

### Community 161 - "Are"
Cohesion: 0.25
Nodes (9): Are(), da(), Ire(), kre(), Ore(), Pre(), $re(), Sre() (+1 more)

### Community 163 - "ref_node_test"
Cohesion: 0.18
Nodes (10): handler(), handleChat(), handler(), handleTranscribe(), sameOriginChat(), pollMusicJob(), waitForMusicPreparation(), waitForMusicSearch() (+2 more)

### Community 164 - "gzip"
Cohesion: 0.33
Nodes (3): AsyncGzip(), gzip, gzipSync()

### Community 166 - "learning-policy.js"
Cohesion: 0.13
Nodes (24): HOUR, addOutcome(), addOutcomes(), commitBatchWithSnapshot(), createPolicy(), newInstagramOutcomes(), parseOutcomes(), recommend() (+16 more)

### Community 168 - "history-model.js"
Cohesion: 0.35
Nodes (7): assessHistory(), csvRows(), distance(), estimate(), parseHistory(), REQUIRED, setupHistory()

### Community 169 - "getSocketFromFD"
Cohesion: 0.18
Nodes (15): alignMemory(), getSocketAddress(), getSocketFromFD(), mmapAlloc(), ___syscall_accept4(), ___syscall_bind(), ___syscall_connect(), ___syscall_getpeername() (+7 more)

### Community 170 - "unzip"
Cohesion: 0.33
Nodes (3): strFromU8(), unzip, UnzipPassThrough()

### Community 176 - "kG"
Cohesion: 0.67
Nodes (7): kG(), a(), i(), n(), o(), s(), u()

### Community 179 - "setupEditor"
Cohesion: 0.09
Nodes (61): motionScript(), applyCutSuggestions(), editedTimeFromSource(), findProtectedOverlap(), retainedSegments(), selectQuietCuts(), createEditHistory(), setupEditor() (+53 more)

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
Cohesion: 0.04
Nodes (73): _applyReplicaWorkspace(), _attachmentsToPatch(), awaitPendingTraceBatches(), batchIngestRuns(), _canBatchFeedback(), _checkFeedbackSessionId(), _cloneCurrentOTELContext(), _convertToCreate() (+65 more)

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
Cohesion: 0.09
Nodes (27): clamp(), easeInOutSine(), planSpeakerCameraAngles(), sampleCameraTransformAt(), scoreCueForCamera(), buildFallbackPostCopy(), encodeMonoWavBase64(), hasCaptionAudio() (+19 more)

### Community 355 - "batch-packs.js"
Cohesion: 0.40
Nodes (4): button, links, selection, urls

### Community 357 - "X"
Cohesion: 0.04
Nodes (76): $1(), AD(), ag(), aH(), aM(), An(), Ao(), aS() (+68 more)

### Community 359 - "review.js"
Cohesion: 0.40
Nodes (3): notes, params, video

### Community 362 - "getEnvStrings"
Cohesion: 0.40
Nodes (5): _environ_get(), _environ_sizes_get(), getEnvStrings(), getExecutableName(), stringToAscii()

## Knowledge Gaps
- **5 isolated node(s):** `RFC-6902`, `RFC-6902`, `FlateErrorCode`, `FFFSType`, `RFC-1951`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 2047 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **40 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `ns()` connect `gt` to `three.min.js`?**
  _High betweenness centrality (0.344) - this node is a cross-community bridge._
- **What connects `RFC-6902`, `RFC-6902`, `FlateErrorCode` to the rest of the system?**
  _5 weakly-connected nodes found - possible missing edges._
- **Should `test` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._
- **Why does `renderHistory()` connect `reel-dashboard.js` to `gt`?**
  _High betweenness centrality (0.344) - this node is a cross-community bridge._
- **Should `pattern-atlas/runtime/generated/agent-runner.bundle.js` be split into smaller, more focused modules?**
  _Cohesion score 0.004261850910803472 - nodes in this community are weakly interconnected._
- **Why does `draw()` connect `gt` to `reel-dashboard.js`?**
  _High betweenness centrality (0.344) - this node is a cross-community bridge._
- **Should `creator-studio/runtime/generated/agent-runner.bundle.js` be split into smaller, more focused modules?**
  _Cohesion score 0.004209650582362729 - nodes in this community are weakly interconnected._