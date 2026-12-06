# Graph Report - cutline-agentic-studio  (2026-12-06)

## Corpus Check
- 265 files · ~296,038 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 30 file(s) not represented in the graph (top: (none) 11, .css 11, .woff2 4)

## Summary
- 8406 nodes · 19101 edges · 197 communities (159 shown, 38 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 635 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e8d726e3`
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
- jz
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
- X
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
- se
- ai
- fetch
- publish.js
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
- ct
- creator-studio/site.js
- Jt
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
- xe
- ri
- reel-vault.js
- bc
- creator-studio/live-insights.js
- fetch
- t
- be
- I
- hn
- deflate
- motion.js
- batch-service/package.json
- finish.js
- ToolSandbox
- motion-template.py
- reel-workflow.test.mjs
- ri
- configure.mjs
- bt
- makeRequest
- makeRequest
- viewer-test.js
- instagram-oauth.test.mjs
- setupEditVersions
- ds
- Ar
- McpClient
- TraceBus
- ge
- music-worker/package.json
- _strftime
- log
- qr
- creator-studio/runtime/cruse-render.js
- music.js
- studio-interactions.js
- creator-studio/runtime/form-actions.js
- X
- Ye
- l4
- ref_node_assert
- TraceBus
- creator-studio/runtime/turn-status.js
- constructor
- inflate
- _debug
- n
- instagram-account-session.js
- reviews
- send
- music-worker.test.mjs
- Are
- creator-studio/runtime/sandbox-worker.js
- spotify-reference.test.mjs
- gzip
- zip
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
7. `P()` - 83 edges
8. `setupEditor()` - 81 edges
9. `ue()` - 67 edges
10. `ue()` - 67 edges

## Surprising Connections (you probably didn't know these)
- `config()` --calls--> `handler()`  [EXTRACTED]
  tests/vault-config.test.mjs → creator-studio/api/vault.js
- `setup()` --calls--> `seal()`  [EXTRACTED]
  tests/instagram-account-reels.test.mjs → creator-studio/api/_lib/instagram.js
- `fixture()` --calls--> `seal()`  [EXTRACTED]
  tests/reel-workflow.test.mjs → creator-studio/api/_lib/instagram.js
- `gt()` --indirect_call--> `j()`  [INFERRED]
  creator-studio/gentle-rain/vendor/three.min.js → creator-studio/vendor/framer-motion-14.14.0/dom-mini.js
- `setupBatchReview()` --indirect_call--> `videoFileAllowed()`  [INFERRED]
  creator-studio/batch-ui.js → creator-studio/batch-queue.js

## Import Cycles
- None detected.

## Communities (197 total, 38 thin omitted)

### Community 0 - "test"
Cohesion: 0.08
Nodes (24): jobs, test, node, name, on, pull_request, push, workflow_dispatch (+16 more)

### Community 1 - "pattern-atlas/runtime/generated/agent-runner.bundle.js"
Cohesion: 0.00
Nodes (223): _2(), $7(), A_(), a9(), addHandler(), addNode(), addTags(), annotationQueues() (+215 more)

### Community 2 - "package.json"
Cohesion: 0.18
Nodes (10): name, private, scripts, configure, dev, dev:atlas, instagram:draft, music:worker (+2 more)

### Community 3 - "creator-studio/runtime/generated/agent-runner.bundle.js"
Cohesion: 0.00
Nodes (212): _2(), $7(), A_(), a9(), addHandler(), addNode(), addTags(), aH() (+204 more)

### Community 5 - "St"
Cohesion: 0.08
Nodes (66): _addChildRun(), _addRunToRunMap(), Br(), _createRunForChainStart(), _createRunForChatModelStart(), _createRunForLLMStart(), _createRunForRetrieverStart(), _createRunForToolStart() (+58 more)

### Community 6 - "en"
Cohesion: 0.04
Nodes (30): Ah, Ao, bo, ca, ci, clone(), Co, constructor() (+22 more)

### Community 7 - "St"
Cohesion: 0.07
Nodes (72): _addChildRun(), _addRunToRunMap(), Br(), _createRunForChainStart(), _createRunForChatModelStart(), _createRunForLLMStart(), _createRunForRetrieverStart(), _createRunForToolStart() (+64 more)

### Community 8 - "creator-studio/runtime/ui.js"
Cohesion: 0.07
Nodes (58): setActionWindowPrompt(), canUseByokCookie(), clearTabByokSetup(), deleteByokProfile(), emptyStore(), getSelectedByokProfile(), guessByokProfileName(), loadByokStore() (+50 more)

### Community 9 - "pattern-atlas/runtime/ui.js"
Cohesion: 0.08
Nodes (58): setActionWindowPrompt(), canUseByokCookie(), clearTabByokSetup(), deleteByokProfile(), emptyStore(), getSelectedByokProfile(), guessByokProfileName(), loadByokStore() (+50 more)

### Community 10 - "three.min.js"
Cohesion: 0.02
Nodes (97): _allocateTargets(), ao(), _applyPMREM(), as(), Ba, bindSkeletons(), _blur(), br() (+89 more)

### Community 11 - "creator-studio/runtime/action-transport.js"
Cohesion: 0.11
Nodes (29): ActionBridgeClient, discoverRemoteActions(), loadActionModule(), openActionWindow(), registerRemoteActions(), reviewActions(), sameOriginAsset(), serveActionBridge() (+21 more)

### Community 12 - "pattern-atlas/runtime/action-transport.js"
Cohesion: 0.08
Nodes (43): ActionBridgeClient, discoverRemoteActions(), loadActionModule(), openActionWindow(), registerRemoteActions(), reviewActions(), sameOriginAsset(), serveActionBridge() (+35 more)

### Community 13 - "bt"
Cohesion: 0.05
Nodes (75): ane(), Are(), bt(), cne(), da(), De(), dne(), Dp() (+67 more)

### Community 14 - "ue"
Cohesion: 0.03
Nodes (119): addRunsToAnnotationQueue(), agentExists(), clonePublicDataset(), cQ(), createAnnotationQueue(), createCommit(), _createCommitTags(), createComparativeExperiment() (+111 more)

### Community 15 - "creator-studio/runtime/engine.js"
Cohesion: 0.07
Nodes (20): interactionMessage(), ctx_chain(), Engine, hostOf(), isPublishedMockRouter(), isPublisherFundedRouter(), manifestAllowsPeer(), normOrigin() (+12 more)

### Community 16 - "pattern-atlas/runtime/engine.js"
Cohesion: 0.07
Nodes (21): interactionMessage(), ctx_chain(), Engine, hostOf(), isPublishedMockRouter(), isPublisherFundedRouter(), manifestAllowsPeer(), normOrigin() (+13 more)

### Community 17 - "h"
Cohesion: 0.02
Nodes (160): abort(), aborted(), _addChatCompletion(), _addMessage(), _addRun(), adminAPIKeyAuth(), adoptRequestHeaders(), apiKeyAuth() (+152 more)

### Community 18 - "list"
Cohesion: 0.02
Nodes (161): _3(), _8(), a8(), Aae(), ab(), activate(), Az(), b3() (+153 more)

### Community 19 - "Ae"
Cohesion: 0.04
Nodes (50): Ae(), bZ(), cH(), Dz(), e_(), Ed(), eE(), eZ() (+42 more)

### Community 20 - "list"
Cohesion: 0.02
Nodes (159): _3(), _8(), a8(), ab(), activate(), Az(), b3(), Bb() (+151 more)

### Community 21 - "h"
Cohesion: 0.02
Nodes (158): abort(), aborted(), _addChatCompletion(), _addMessage(), _addRun(), adminAPIKeyAuth(), adoptRequestHeaders(), apiKeyAuth() (+150 more)

### Community 22 - "Ce"
Cohesion: 0.04
Nodes (7): Ce, ge, hh, $s, sh, ts(), Vl

### Community 23 - "reel-dashboard.js"
Cohesion: 0.13
Nodes (25): handler(), advice, benchmark, benchmarkResults, benchmarkStatus, bindBenchmark(), byId(), dates (+17 more)

### Community 24 - "Lt"
Cohesion: 0.03
Nodes (13): hs, je, jn(), Lo, Lt, rh, update(), w() (+5 more)

### Community 25 - "vt"
Cohesion: 0.02
Nodes (12): bl, dc, dl, eh, Ll, Ml(), No, Oo (+4 more)

### Community 26 - "creator-studio/runtime/runner.js"
Cohesion: 0.12
Nodes (38): actionContext(), proposalRefs(), agentPresentationContext(), canonical(), consolidateIntakePresentations(), isPresentation(), kinds, normalizePresentation() (+30 more)

### Community 27 - "WV"
Cohesion: 0.06
Nodes (46): _4(), AX(), B2(), bre(), BV(), bX(), Ck(), d4() (+38 more)

### Community 28 - "pattern-atlas/runtime/runner.js"
Cohesion: 0.13
Nodes (36): agentPresentationContext(), canonical(), consolidateIntakePresentations(), isPresentation(), kinds, normalizePresentation(), object(), parseAgentResponse() (+28 more)

### Community 29 - "invoke"
Cohesion: 0.04
Nodes (86): Aa(), _baseMessageContentToString(), _baseMessageToString(), batch(), _batchWithConfig(), bp(), _callWithConfig(), _combineCallOptions() (+78 more)

### Community 30 - "tn"
Cohesion: 0.04
Nodes (14): _a, Do, dt(), $e(), fl, Fo, gl, Ho (+6 more)

### Community 31 - "environment"
Cohesion: 0.06
Nodes (34): build, depends_on, environment, ports, restart, volumes, context, dockerfile (+26 more)

### Community 32 - "jz"
Cohesion: 0.10
Nodes (21): Aae(), Dae(), Dp(), Fj(), gae(), hae(), Im(), iN() (+13 more)

### Community 33 - "server.mjs"
Cohesion: 0.09
Nodes (22): createBatchHandler(), send(), upload(), view(), filePath(), secretDigest(), active, admin (+14 more)

### Community 34 - "parse"
Cohesion: 0.06
Nodes (41): asResponse(), bie(), Bs(), catch(), createResponse(), cV(), eae(), finally() (+33 more)

### Community 35 - "WV"
Cohesion: 0.05
Nodes (48): _4(), AX(), B2(), bre(), BV(), bX(), Ck(), d4() (+40 more)

### Community 36 - "bt"
Cohesion: 0.03
Nodes (19): Aa, bt, ei, gs, hl, ii, li(), parseImages() (+11 more)

### Community 37 - "ue"
Cohesion: 0.03
Nodes (119): addRunsToAnnotationQueue(), agentExists(), clonePublicDataset(), cQ(), createAnnotationQueue(), createCommit(), _createCommitTags(), createComparativeExperiment() (+111 more)

### Community 38 - "concat"
Cohesion: 0.07
Nodes (40): Aw(), boe(), ca(), _callerHeaders(), concat(), dG(), Du(), eB() (+32 more)

### Community 39 - "creator-studio/runtime/kernel.js"
Cohesion: 0.14
Nodes (22): agent_names(), classify_tool(), _contains(), find_front_man(), _get(), is_external_agent(), is_mcp_ref(), _spec_for() (+14 more)

### Community 40 - "pattern-atlas/runtime/kernel.js"
Cohesion: 0.14
Nodes (22): agent_names(), classify_tool(), _contains(), find_front_man(), _get(), is_external_agent(), is_mcp_ref(), _spec_for() (+14 more)

### Community 41 - "Pe"
Cohesion: 0.08
Nodes (44): a5(), Af(), aJ(), CD(), cJ(), $D(), dJ(), Dy() (+36 more)

### Community 42 - "concat"
Cohesion: 0.07
Nodes (40): Aw(), boe(), ca(), _callerHeaders(), concat(), dG(), Du(), eB() (+32 more)

### Community 43 - "_tryToStartAnother"
Cohesion: 0.09
Nodes (24): add(), addAll(), Ar(), bU(), concurrency(), ensureReader(), HM(), _initializeIntervalIfNeeded() (+16 more)

### Community 44 - "check"
Cohesion: 0.04
Nodes (73): _addCheck(), aee(), bA(), base64(), base64url(), Bf(), check(), cidr() (+65 more)

### Community 45 - "_tryToStartAnother"
Cohesion: 0.17
Nodes (16): add(), addAll(), concurrency(), ensureReader(), _initializeIntervalIfNeeded(), _isIntervalPaused(), _next(), _onInterval() (+8 more)

### Community 46 - "check"
Cohesion: 0.04
Nodes (68): _addCheck(), aee(), bA(), base64(), base64url(), Bf(), check(), cidr() (+60 more)

### Community 47 - "i"
Cohesion: 0.05
Nodes (21): cl, s(), C(), G(), H(), O(), U(), z() (+13 more)

### Community 48 - "sn"
Cohesion: 0.05
Nodes (11): ac, an, cn, dn, fn, hn, ln, on (+3 more)

### Community 49 - "X"
Cohesion: 0.03
Nodes (90): a5(), Aa(), Af(), aJ(), ate(), attach(), Bae(), Bse() (+82 more)

### Community 50 - "ProviderError"
Cohesion: 0.14
Nodes (8): hostOf(), runAgentLangChain(), textOf(), ProviderError, hostOf(), runAgentLangChain(), textOf(), ProviderError

### Community 51 - "app.js"
Cohesion: 0.05
Nodes (48): writeAccountPrefs(), getAccountReelsSnapshot(), activeSource, analyzeCurrent(), collectLlmExportMarkdown(), editor, editorPanel, evidence (+40 more)

### Community 52 - "en"
Cohesion: 0.08
Nodes (4): jt(), Mh, Pt, Bt()

### Community 53 - "updateRun"
Cohesion: 0.05
Nodes (64): _applyReplicaWorkspace(), _attachmentsToPatch(), awaitPendingTraceBatches(), batchIngestRuns(), _canBatchFeedback(), _checkFeedbackSessionId(), _cloneCurrentOTELContext(), _convertToCreate() (+56 more)

### Community 54 - "TurnControl"
Cohesion: 0.15
Nodes (4): AsyncEventQueue, createTurnEventStream(), preview(), TurnControl

### Community 55 - "TurnControl"
Cohesion: 0.15
Nodes (4): AsyncEventQueue, createTurnEventStream(), preview(), TurnControl

### Community 56 - "invoke"
Cohesion: 0.04
Nodes (90): _baseMessageContentToString(), _baseMessageToString(), batch(), _batchWithConfig(), bp(), call(), _callWithConfig(), callWithOptions() (+82 more)

### Community 57 - "gt"
Cohesion: 0.06
Nodes (44): bi(), bs, Ei(), Et, fi(), gi(), mi(), f() (+36 more)

### Community 58 - "parse"
Cohesion: 0.05
Nodes (50): asResponse(), bie(), Bj(), Bs(), By(), catch(), createResponse(), cV() (+42 more)

### Community 60 - "app.js"
Cohesion: 0.07
Nodes (44): exec, input, options, reviewStoredVideo(), videoPacketDuration(), analyzeAudio(), analyzeFrames(), analyzeLevels() (+36 more)

### Community 61 - "normalizeModelName"
Cohesion: 0.23
Nodes (8): browserMockCompletion(), hostOf(), isMockResponse(), LlmClient, assertModelForRouter(), effectiveModel(), fallbackModel(), routeModel()

### Community 62 - "Kn"
Cohesion: 0.07
Nodes (6): fs, Kn, oi(), ti, updateMatrixWorld(), xs

### Community 63 - "parseObject"
Cohesion: 0.09
Nodes (7): fa, $l, parseObject(), tc, Ts, Wl, xa

### Community 64 - "normalizeModelName"
Cohesion: 0.20
Nodes (8): InUseLine, browserMockCompletion(), hostOf(), isMockResponse(), LlmClient, assertModelForRouter(), isPlaceholderModel(), normalizeModelName()

### Community 65 - "dom-mini.js"
Cohesion: 0.12
Nodes (13): B(), e(), et(), g(), H(), j(), nt(), p() (+5 more)

### Community 66 - "browser.js"
Cohesion: 0.10
Nodes (14): AsyncDecompress(), AsyncGunzip(), AsyncUnzlib(), DecodeUTF8(), decompress, decompressSync(), EncodeUTF8(), gunzip (+6 more)

### Community 67 - "se"
Cohesion: 0.04
Nodes (10): r(), en, t(), l(), o(), ia, se, Si() (+2 more)

### Community 68 - "ai"
Cohesion: 0.05
Nodes (9): ai, n(), Jl, kl, parseShapes(), Ql, vl(), Yl (+1 more)

### Community 69 - "fetch"
Cohesion: 0.03
Nodes (88): accept(), _addVersion(), applyCurrentAuthHeaders(), asTool(), aV(), B4(), bindTools(), bL() (+80 more)

### Community 70 - "publish.js"
Cohesion: 0.10
Nodes (28): cleanUrl(), handler(), metrics, watchMetrics, handler(), handler(), handler(), handler() (+20 more)

### Community 72 - "instagram.js"
Cohesion: 0.18
Nodes (29): connected(), handler(), handler(), exchangeFacebookCode(), FACEBOOK_INSIGHTS, FACEBOOK_PUBLISH, FACEBOOK_SCOPES, facebookGraphVersion() (+21 more)

### Community 74 - "ffmpeg-core.js"
Cohesion: 0.04
Nodes (36): bigintToI53Checked(), doCallback(), done(), doReadv(), doWritev(), _emscripten_asm_const_int(), exec(), exitJS() (+28 more)

### Community 75 - "Ne"
Cohesion: 0.04
Nodes (4): Ea(), ec, Ne, re

### Community 76 - "music-worker/server.mjs"
Cohesion: 0.11
Nodes (35): openRemotePage(), waitForLucida(), clipLifetimeMs, clipSeconds(), fastCatalogSearch(), ffmpegArgs(), findFastPreviewUrl(), isAllowedPreviewUrl() (+27 more)

### Community 78 - "constructor"
Cohesion: 0.03
Nodes (78): accept(), _addVersion(), aQ(), asTool(), B4(), bindTools(), bL(), c$() (+70 more)

### Community 80 - "jc"
Cohesion: 0.06
Nodes (4): bind(), getValue(), jc, setValue()

### Community 81 - "upload-page.mjs"
Cohesion: 0.23
Nodes (12): api(), download(), enqueue(), files, json(), progress, refresh(), start (+4 more)

### Community 83 - "us"
Cohesion: 0.07
Nodes (14): v(), S(), y(), Jn, la, g(), pi(), qn (+6 more)

### Community 88 - "respond"
Cohesion: 0.12
Nodes (28): handler(), metrics, handler(), isPublicHttpsUrl(), readJsonBody(), respond(), getWindsorKey(), openVault() (+20 more)

### Community 91 - "ct"
Cohesion: 0.07
Nodes (6): ct(), Es, i(), qc, sc, yn()

### Community 92 - "creator-studio/site.js"
Cohesion: 0.09
Nodes (18): pollMusicJob(), waitForMusicPreparation(), waitForMusicSearch(), createOutcomeRecord(), askPeerConsent(), validatePeerRequest(), addReceipt(), getReceipts() (+10 more)

### Community 94 - "worker.js"
Cohesion: 0.06
Nodes (11): FFmpeg, CORE_URL, CORE_VERSION, FFMessageType, MIME_TYPE_JAVASCRIPT, MIME_TYPE_WASM, ERROR_IMPORT_FAILURE, ERROR_NOT_LOADED (+3 more)

### Community 98 - "supabase.js"
Cohesion: 0.02
Nodes (88): add(), an(), appendParams(), applyTransformOptsToQuery(), assertFieldSize(), _binaryDecode(), binaryEncode(), _binaryEncodeUserBroadcastPush() (+80 more)

### Community 99 - "Ae"
Cohesion: 0.03
Nodes (78): Ae(), Bj(), By(), bZ(), Cc(), cH(), Dz(), e_() (+70 more)

### Community 100 - "McpClient"
Cohesion: 0.38
Nodes (4): hostOf(), McpClient, parseMaybeSse(), readJsonRpcResponse()

### Community 101 - "pattern-atlas/runtime/cruse-render.js"
Cohesion: 0.39
Nodes (11): dropContent, htmlTags, inline(), node(), PRESENTATION_CSS, renderChart(), renderMarkdown(), renderRichComponent() (+3 more)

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
Nodes (81): _adminDeletePasskey(), _adminListPasskeys(), ai(), _approveAuthorization(), _challenge(), _challengeAndVerify(), _createCustomProvider(), _createOAuthClient() (+73 more)

### Community 109 - "xe"
Cohesion: 0.15
Nodes (19): Ere(), Gre(), Hre(), lne(), nne(), nx(), one(), rne() (+11 more)

### Community 110 - "ri"
Cohesion: 0.18
Nodes (8): append(), bc(), grow(), ine(), KY(), Np(), ri(), zY()

### Community 111 - "reel-vault.js"
Cohesion: 0.18
Nodes (23): clearVaultProfileCache(), readAccountKeys(), readAccountPrefs(), readRecentSignins(), readVaultConfigCache(), readVaultProfileCache(), rememberSignin(), writeAccountKeys() (+15 more)

### Community 113 - "creator-studio/live-insights.js"
Cohesion: 0.11
Nodes (33): showReport(), authHeader(), currentAuth(), fields, form, library, link, loadLibrary() (+25 more)

### Community 114 - "fetch"
Cohesion: 0.08
Nodes (30): applyCurrentAuthHeaders(), b5(), bG(), bue(), eM(), er(), fetch(), g5() (+22 more)

### Community 115 - "t"
Cohesion: 0.05
Nodes (49): At(), bn(), cn(), createBucket(), createIndex(), createSignedUploadUrl(), createSignedUrl(), createSignedUrls() (+41 more)

### Community 116 - "be"
Cohesion: 0.13
Nodes (19): be(), call(), callWithOptions(), callWithRetries(), cR(), doe(), gL(), gR() (+11 more)

### Community 118 - "hn"
Cohesion: 0.04
Nodes (58): aQ(), b5(), bG(), Cc(), CN(), Dae(), e5(), eM() (+50 more)

### Community 119 - "deflate"
Cohesion: 0.13
Nodes (7): AsyncDeflate(), AsyncZipDeflate(), AsyncZlib(), deflate, ZipDeflate(), zlib, zlibSync()

### Community 120 - "motion.js"
Cohesion: 0.24
Nodes (8): chapterObserver, chapters, reduced, rippleEffect(), animate(), schedule(), tags, waterObserver

### Community 121 - "batch-service/package.json"
Cohesion: 0.20
Nodes (10): dependencies, kafkajs@2.2.4, engines, node, name, private, scripts, start (+2 more)

### Community 122 - "finish.js"
Cohesion: 0.54
Nodes (6): editedCaptions(), makePack(), stamp(), subtitleFile(), strToU8(), zipSync()

### Community 123 - "ToolSandbox"
Cohesion: 0.27
Nodes (5): assertNoExternalImports(), ToolSandbox, verifyIntegrity(), trustedPolicy(), trustedScriptUrl()

### Community 125 - "reel-workflow.test.mjs"
Cohesion: 0.21
Nodes (9): digest(), handler(), unseal(), advanceReel(), HOUR, config, edit, fixture() (+1 more)

### Community 126 - "ri"
Cohesion: 0.05
Nodes (43): append(), bc(), catchall(), clone(), describe(), e9(), EP(), f9() (+35 more)

### Community 127 - "configure.mjs"
Cohesion: 0.14
Nodes (10): atlasNetwork, atlasPath, config, currentManifest, manifestPath, network, peer, peerTool (+2 more)

### Community 128 - "bt"
Cohesion: 0.14
Nodes (16): ane(), bt(), cne(), Dre(), Fre(), gP(), jre(), kp() (+8 more)

### Community 129 - "makeRequest"
Cohesion: 0.06
Nodes (41): Ay(), c2(), calculateDefaultRetryTimeoutMillis(), cM(), fi(), fromSSEResponse(), u(), gc() (+33 more)

### Community 130 - "makeRequest"
Cohesion: 0.06
Nodes (40): Ay(), c2(), calculateDefaultRetryTimeoutMillis(), cM(), fi(), fromSSEResponse(), u(), gc() (+32 more)

### Community 131 - "viewer-test.js"
Cohesion: 0.17
Nodes (11): doneEl, form, init(), params, questionLabel, readLocalStore(), statusEl, titleEl (+3 more)

### Community 132 - "instagram-oauth.test.mjs"
Cohesion: 0.18
Nodes (4): origin, request, env, originalEnv

### Community 133 - "setupEditVersions"
Cohesion: 0.12
Nodes (34): database(), loadEditDraft(), restoreLegacyDraft(), saveEditDraft(), transact(), describeOutcome(), setupEditVersions(), action() (+26 more)

### Community 134 - "ds"
Cohesion: 0.19
Nodes (7): ds(), F(), G(), k(), V(), z(), jo

### Community 135 - "Ar"
Cohesion: 0.21
Nodes (6): Ar(), bU(), HM(), p7(), $v(), wg()

### Community 136 - "McpClient"
Cohesion: 0.38
Nodes (4): hostOf(), McpClient, parseMaybeSse(), readJsonRpcResponse()

### Community 138 - "ge"
Cohesion: 0.23
Nodes (13): dne(), ene(), fne(), fP(), g6(), ge(), gne(), hne() (+5 more)

### Community 139 - "music-worker/package.json"
Cohesion: 0.20
Nodes (10): dependencies, playwright-core@1.58.2, engines, node, name, private, scripts, start (+2 more)

### Community 140 - "_strftime"
Cohesion: 0.16
Nodes (15): addDays(), arraySum(), __gmtime_js(), isLeapYear(), __localtime_js(), __mktime_js(), readI53FromI64(), _strftime() (+7 more)

### Community 141 - "log"
Cohesion: 0.07
Nodes (54): _cancelPendingDisconnect(), channel(), clearHeartbeats(), connect(), connectionState(), connectWithFallback(), disconnect(), flushSendBuffer() (+46 more)

### Community 142 - "qr"
Cohesion: 0.22
Nodes (9): qr(), ee(), g(), h(), jr(), m(), $r(), Xr() (+1 more)

### Community 143 - "creator-studio/runtime/cruse-render.js"
Cohesion: 0.39
Nodes (11): dropContent, htmlTags, inline(), node(), PRESENTATION_CSS, renderChart(), renderMarkdown(), renderRichComponent() (+3 more)

### Community 144 - "music.js"
Cohesion: 0.36
Nodes (9): clipSeconds(), handler(), musicServices, readyMusicStatus(), readySearchStatus(), safeTracks(), sameOrigin(), searchInput() (+1 more)

### Community 145 - "studio-interactions.js"
Cohesion: 0.20
Nodes (6): cursor, finePointer, nameInput, nameLabel, reducedMotion, running

### Community 146 - "creator-studio/runtime/form-actions.js"
Cohesion: 0.15
Nodes (18): boundedText(), controls(), describe(), fill(), label(), ownUrl(), pageDocument(), registerFormActions() (+10 more)

### Community 147 - "X"
Cohesion: 0.04
Nodes (86): $1(), AD(), ag(), aM(), An(), Ao(), aS(), ate() (+78 more)

### Community 148 - "Ye"
Cohesion: 0.47
Nodes (6): onJoinPayload(), onLeavePayload(), Qe(), transformState(), Xe(), Ye()

### Community 149 - "l4"
Cohesion: 0.22
Nodes (10): DX(), l4(), LX(), mp(), ow(), R4(), T4(), _writeTraceToFallbackDir() (+2 more)

### Community 150 - "ref_node_assert"
Cohesion: 0.12
Nodes (22): motionScript(), clamp(), easeInOutSine(), planSpeakerCameraAngles(), sampleCameraTransformAt(), scoreCueForCamera(), patterns, applyCutSuggestions() (+14 more)

### Community 152 - "creator-studio/runtime/turn-status.js"
Cohesion: 0.83
Nodes (3): concise(), humanize(), statusTextForEvent()

### Community 153 - "constructor"
Cohesion: 0.07
Nodes (29): constructor(), decorateFetch(), fe(), from(), _getPayloadRecords(), Gn(), _handleTokenChanged(), _initializeOptions() (+21 more)

### Community 154 - "inflate"
Cohesion: 0.31
Nodes (4): AsyncInflate(), AsyncUnzipInflate(), inflate, UnzipInflate()

### Community 155 - "_debug"
Cohesion: 0.09
Nodes (50): _acquireLock(), ar(), _authenticate(), _autoRefreshTokenTick(), _callRefreshToken(), ci(), _debug(), dispose() (+42 more)

### Community 156 - "n"
Cohesion: 0.08
Nodes (31): xi(), Bi(), Br(), clone(), Cr(), ei(), invoke(), kr() (+23 more)

### Community 158 - "reviews"
Cohesion: 0.50
Nodes (3): reviews, path_filters, profile

### Community 159 - "send"
Cohesion: 0.08
Nodes (29): ajax(), batchSend(), cancelRefEvent(), cancelTimeout(), canPush(), close(), closeAndRetry(), destroy() (+21 more)

### Community 160 - "music-worker.test.mjs"
Cohesion: 0.36
Nodes (4): brightDataEndpoint(), browserMode(), waitForTrackResults(), createWorkQueue()

### Community 161 - "Are"
Cohesion: 0.25
Nodes (9): Are(), da(), Ire(), kre(), Ore(), Pre(), $re(), Sre() (+1 more)

### Community 164 - "gzip"
Cohesion: 0.33
Nodes (3): AsyncGzip(), gzip, gzipSync()

### Community 166 - "learning-policy.js"
Cohesion: 0.21
Nodes (18): addOutcome(), addOutcomes(), commitBatchWithSnapshot(), createPolicy(), newInstagramOutcomes(), parseOutcomes(), recommend(), recommendUCB() (+10 more)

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
Cohesion: 0.12
Nodes (52): buildFallbackPostCopy(), retainedSegments(), selectQuietCuts(), setupEditor(), applyCameraPreview(), applyHistorySnapshot(), applyStressTestEdit(), captureSnapshot() (+44 more)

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
Nodes (66): _applyReplicaWorkspace(), _attachmentsToPatch(), awaitPendingTraceBatches(), batchIngestRuns(), _canBatchFeedback(), _checkFeedbackSessionId(), _cloneCurrentOTELContext(), _convertToCreate() (+58 more)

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
Nodes (89): $1(), AD(), ag(), aH(), aM(), An(), Ao(), aS() (+81 more)

### Community 359 - "review.js"
Cohesion: 0.40
Nodes (3): notes, params, video

### Community 362 - "getEnvStrings"
Cohesion: 0.40
Nodes (5): _environ_get(), _environ_sizes_get(), getEnvStrings(), getExecutableName(), stringToAscii()

## Knowledge Gaps
- **5 isolated node(s):** `RFC-6902`, `RFC-6902`, `FlateErrorCode`, `FFFSType`, `RFC-1951`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 2039 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **38 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `ns()` connect `three.min.js` to `gt`?**
  _High betweenness centrality (0.404) - this node is a cross-community bridge._
- **What connects `RFC-6902`, `RFC-6902`, `FlateErrorCode` to the rest of the system?**
  _5 weakly-connected nodes found - possible missing edges._
- **Should `test` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._
- **Why does `renderHistory()` connect `reel-dashboard.js` to `three.min.js`?**
  _High betweenness centrality (0.404) - this node is a cross-community bridge._
- **Should `pattern-atlas/runtime/generated/agent-runner.bundle.js` be split into smaller, more focused modules?**
  _Cohesion score 0.0041712940576329365 - nodes in this community are weakly interconnected._
- **Why does `draw()` connect `three.min.js` to `reel-dashboard.js`?**
  _High betweenness centrality (0.404) - this node is a cross-community bridge._
- **Should `creator-studio/runtime/generated/agent-runner.bundle.js` be split into smaller, more focused modules?**
  _Cohesion score 0.004206720803091193 - nodes in this community are weakly interconnected._