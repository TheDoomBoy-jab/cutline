# Graph Report - cutline-music-debug-20261205  (2026-12-06)

## Corpus Check
- 257 files · ~289,631 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 30 file(s) not represented in the graph (top: (none) 11, .css 11, .woff2 4)

## Summary
- 8354 nodes · 18954 edges · 195 communities (153 shown, 42 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 635 edges (avg confidence: 0.85)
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
- hn
- server.mjs
- parse
- WV
- bt
- ue
- concat
- creator-studio/runtime/kernel.js
- pattern-atlas/runtime/kernel.js
- Pe
- be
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
- en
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
- yt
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
- bt
- ri
- reel-vault.js
- bc
- creator-studio/live-insights.js
- ff
- t
- audience-sim.js
- I
- hn
- zl
- motion.js
- batch-service/package.json
- finish.js
- ToolSandbox
- motion-template.py
- instagram/account-reels.js
- ri
- configure.mjs
- He
- makeRequest
- makeRequest
- creator-studio/site-actions.js
- ref_node_assert
- setupEditVersions
- ds
- renderMusicWindow
- McpClient
- TraceBus
- getClaims
- _strftime
- log
- published-reels.js
- creator-studio/runtime/cruse-render.js
- music.js
- studio-interactions.js
- creator-studio/runtime/form-actions.js
- X
- Ye
- music-search.js
- ref_node_assert
- buildLlmExportMarkdown
- creator-studio/runtime/turn-status.js
- constructor
- _debug
- n
- instagram-account-session.js
- reviews
- send
- creator-studio/runtime/sandbox-worker.js
- jo
- learning-policy.js
- pattern-atlas/runtime/sandbox-worker.js
- history-model.js
- getSocketFromFD
- qo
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
- `gt()` --indirect_call--> `j()`  [INFERRED]
  creator-studio/gentle-rain/vendor/three.min.js → creator-studio/vendor/framer-motion-14.14.0/dom-mini.js
- `fixture()` --calls--> `seal()`  [EXTRACTED]
  tests/reel-workflow.test.mjs → creator-studio/api/_lib/instagram.js
- `setup()` --calls--> `configFromEnv()`  [EXTRACTED]
  tests/instagram-account-reels.test.mjs → creator-studio/api/_lib/instagram.js
- `config()` --calls--> `handler()`  [EXTRACTED]
  tests/vault-config.test.mjs → creator-studio/api/vault.js
- `reviewStoredVideo()` --calls--> `summarizeTelemetry()`  [EXTRACTED]
  batch-service/media.mjs → creator-studio/analyzer.js

## Import Cycles
- None detected.

## Communities (195 total, 42 thin omitted)

### Community 0 - "test"
Cohesion: 0.08
Nodes (24): jobs, test, node, name, on, pull_request, push, workflow_dispatch (+16 more)

### Community 1 - "pattern-atlas/runtime/generated/agent-runner.bundle.js"
Cohesion: 0.00
Nodes (218): _2(), $7(), A_(), a9(), Aa(), addHandler(), addNode(), addTags() (+210 more)

### Community 2 - "package.json"
Cohesion: 0.18
Nodes (10): name, private, scripts, configure, dev, dev:atlas, instagram:draft, music:worker (+2 more)

### Community 3 - "creator-studio/runtime/generated/agent-runner.bundle.js"
Cohesion: 0.00
Nodes (210): _2(), $7(), A_(), a9(), Aa(), addHandler(), addNode(), addTags() (+202 more)

### Community 5 - "St"
Cohesion: 0.08
Nodes (66): _addChildRun(), _addRunToRunMap(), Br(), _createRunForChainStart(), _createRunForChatModelStart(), _createRunForLLMStart(), _createRunForRetrieverStart(), _createRunForToolStart() (+58 more)

### Community 6 - "en"
Cohesion: 0.04
Nodes (27): Ah, Ao, bo, ci, clone(), Co, Da, fh (+19 more)

### Community 7 - "St"
Cohesion: 0.08
Nodes (63): _addChildRun(), _addRunToRunMap(), Br(), _createRunForChainStart(), _createRunForChatModelStart(), _createRunForLLMStart(), _createRunForRetrieverStart(), _createRunForToolStart() (+55 more)

### Community 8 - "creator-studio/runtime/ui.js"
Cohesion: 0.08
Nodes (55): setActionWindowPrompt(), canUseByokCookie(), clearTabByokSetup(), deleteByokProfile(), emptyStore(), getSelectedByokProfile(), guessByokProfileName(), loadByokStore() (+47 more)

### Community 9 - "pattern-atlas/runtime/ui.js"
Cohesion: 0.08
Nodes (58): setActionWindowPrompt(), canUseByokCookie(), clearTabByokSetup(), deleteByokProfile(), emptyStore(), getSelectedByokProfile(), guessByokProfileName(), loadByokStore() (+50 more)

### Community 10 - "three.min.js"
Cohesion: 0.02
Nodes (101): _allocateTargets(), ao(), _applyPMREM(), as(), Ba, bind(), bindSkeletons(), _blur() (+93 more)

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
Nodes (21): interactionMessage(), ctx_chain(), Engine, hostOf(), isPublishedMockRouter(), isPublisherFundedRouter(), manifestAllowsPeer(), normOrigin() (+13 more)

### Community 16 - "pattern-atlas/runtime/engine.js"
Cohesion: 0.07
Nodes (21): interactionMessage(), ctx_chain(), Engine, hostOf(), isPublishedMockRouter(), isPublisherFundedRouter(), manifestAllowsPeer(), normOrigin() (+13 more)

### Community 17 - "h"
Cohesion: 0.02
Nodes (158): abort(), aborted(), _addChatCompletion(), _addMessage(), _addRun(), adminAPIKeyAuth(), adoptRequestHeaders(), apiKeyAuth() (+150 more)

### Community 18 - "list"
Cohesion: 0.03
Nodes (144): _3(), _8(), a8(), Aae(), ab(), activate(), Az(), b3() (+136 more)

### Community 19 - "Ae"
Cohesion: 0.05
Nodes (45): Ae(), Bj(), bZ(), Dz(), e_(), eE(), eZ(), fz() (+37 more)

### Community 20 - "list"
Cohesion: 0.02
Nodes (167): _3(), _8(), a8(), Aae(), ab(), activate(), Az(), b3() (+159 more)

### Community 21 - "h"
Cohesion: 0.02
Nodes (159): abort(), aborted(), _addChatCompletion(), _addMessage(), _addRun(), adminAPIKeyAuth(), adoptRequestHeaders(), apiKeyAuth() (+151 more)

### Community 22 - "Ce"
Cohesion: 0.03
Nodes (9): Ce, ge, ia, qn, $s, se, sh, ts() (+1 more)

### Community 23 - "reel-dashboard.js"
Cohesion: 0.13
Nodes (22): advice, benchmark, benchmarkResults, benchmarkStatus, bindBenchmark(), byId(), dates, format (+14 more)

### Community 24 - "Lt"
Cohesion: 0.03
Nodes (7): hs, je, Lo, Lt, rh, update(), w()

### Community 25 - "vt"
Cohesion: 0.03
Nodes (9): bl, dc, eh, Fo, No, Oo, Rs, Vs (+1 more)

### Community 26 - "creator-studio/runtime/runner.js"
Cohesion: 0.12
Nodes (38): actionContext(), proposalRefs(), agentPresentationContext(), canonical(), consolidateIntakePresentations(), isPresentation(), kinds, normalizePresentation() (+30 more)

### Community 27 - "WV"
Cohesion: 0.05
Nodes (48): _4(), AX(), B2(), bre(), BV(), bX(), Ck(), d4() (+40 more)

### Community 28 - "pattern-atlas/runtime/runner.js"
Cohesion: 0.13
Nodes (36): agentPresentationContext(), canonical(), consolidateIntakePresentations(), isPresentation(), kinds, normalizePresentation(), object(), parseAgentResponse() (+28 more)

### Community 29 - "invoke"
Cohesion: 0.04
Nodes (92): _baseMessageContentToString(), _baseMessageToString(), batch(), _batchWithConfig(), bp(), call(), _callWithConfig(), callWithOptions() (+84 more)

### Community 30 - "tn"
Cohesion: 0.04
Nodes (14): _a, Do, dt(), $e(), fl, gl, Ho, Ke() (+6 more)

### Community 31 - "environment"
Cohesion: 0.06
Nodes (34): build, depends_on, environment, ports, restart, volumes, context, dockerfile (+26 more)

### Community 32 - "hn"
Cohesion: 0.07
Nodes (30): aQ(), asTool(), bindTools(), CN(), _convertChatOpenAIToolToCompletionsTool(), Dae(), gae(), getFormatInstructions() (+22 more)

### Community 33 - "server.mjs"
Cohesion: 0.08
Nodes (22): createBatchHandler(), send(), upload(), view(), filePath(), secretDigest(), active, admin (+14 more)

### Community 34 - "parse"
Cohesion: 0.04
Nodes (60): asResponse(), B2(), bie(), Bj(), Bs(), catch(), createResponse(), cV() (+52 more)

### Community 35 - "WV"
Cohesion: 0.05
Nodes (50): _4(), AX(), boe(), bre(), BV(), bX(), ca(), Ck() (+42 more)

### Community 36 - "bt"
Cohesion: 0.06
Nodes (11): Aa, bt, ei, gs, ii, li(), parseTextures(), Ra (+3 more)

### Community 37 - "ue"
Cohesion: 0.03
Nodes (119): addRunsToAnnotationQueue(), agentExists(), clonePublicDataset(), cQ(), createAnnotationQueue(), createCommit(), _createCommitTags(), createComparativeExperiment() (+111 more)

### Community 38 - "concat"
Cohesion: 0.13
Nodes (23): Aw(), _callerHeaders(), concat(), dG(), Du(), fg(), fromRunLogPatch(), gN() (+15 more)

### Community 39 - "creator-studio/runtime/kernel.js"
Cohesion: 0.14
Nodes (22): agent_names(), classify_tool(), _contains(), find_front_man(), _get(), is_external_agent(), is_mcp_ref(), _spec_for() (+14 more)

### Community 40 - "pattern-atlas/runtime/kernel.js"
Cohesion: 0.14
Nodes (22): agent_names(), classify_tool(), _contains(), find_front_man(), _get(), is_external_agent(), is_mcp_ref(), _spec_for() (+14 more)

### Community 41 - "Pe"
Cohesion: 0.11
Nodes (37): a5(), Af(), aJ(), CD(), cJ(), $D(), dJ(), ej() (+29 more)

### Community 42 - "be"
Cohesion: 0.09
Nodes (31): Aw(), be(), concat(), cR(), dG(), doe(), Du(), fg() (+23 more)

### Community 43 - "_tryToStartAnother"
Cohesion: 0.09
Nodes (24): add(), addAll(), Ar(), bU(), concurrency(), ensureReader(), HM(), _initializeIntervalIfNeeded() (+16 more)

### Community 44 - "check"
Cohesion: 0.04
Nodes (74): _addCheck(), aee(), bA(), base64(), base64url(), Bf(), check(), cidr() (+66 more)

### Community 45 - "Ar"
Cohesion: 0.11
Nodes (18): add(), addAll(), Ar(), bU(), concurrency(), HM(), _initializeIntervalIfNeeded(), _isIntervalPaused() (+10 more)

### Community 46 - "check"
Cohesion: 0.04
Nodes (68): _addCheck(), aee(), bA(), base64(), base64url(), Bf(), check(), cidr() (+60 more)

### Community 47 - "i"
Cohesion: 0.04
Nodes (24): cl, s(), C(), G(), H(), O(), U(), z() (+16 more)

### Community 48 - "sn"
Cohesion: 0.05
Nodes (11): ac, an, cn, dn, fn, hn, ln, on (+3 more)

### Community 49 - "Pe"
Cohesion: 0.09
Nodes (41): a5(), Af(), aJ(), CD(), cJ(), $D(), dJ(), Dy() (+33 more)

### Community 50 - "ProviderError"
Cohesion: 0.14
Nodes (8): hostOf(), runAgentLangChain(), textOf(), ProviderError, hostOf(), runAgentLangChain(), textOf(), ProviderError

### Community 51 - "app.js"
Cohesion: 0.07
Nodes (35): activeSource, analyzeCurrent(), editor, editorPanel, evidence, evidenceLabel, formatTime(), historyDetails (+27 more)

### Community 52 - "en"
Cohesion: 0.07
Nodes (6): jt(), Mh, Pt, Dt(), Bt(), Nt()

### Community 53 - "updateRun"
Cohesion: 0.04
Nodes (74): _applyReplicaWorkspace(), _attachmentsToPatch(), awaitPendingTraceBatches(), batchIngestRuns(), _canBatchFeedback(), _checkFeedbackSessionId(), _cloneCurrentOTELContext(), _convertToCreate() (+66 more)

### Community 54 - "TurnControl"
Cohesion: 0.15
Nodes (4): AsyncEventQueue, createTurnEventStream(), preview(), TurnControl

### Community 55 - "TurnControl"
Cohesion: 0.15
Nodes (4): AsyncEventQueue, createTurnEventStream(), preview(), TurnControl

### Community 56 - "invoke"
Cohesion: 0.04
Nodes (83): _baseMessageContentToString(), _baseMessageToString(), batch(), _batchWithConfig(), bp(), _callWithConfig(), _combineCallOptions(), _combineLLMOutput() (+75 more)

### Community 57 - "gt"
Cohesion: 0.05
Nodes (46): bi(), bs, Ei(), es(), Et, fi(), gi(), mi() (+38 more)

### Community 58 - "parse"
Cohesion: 0.04
Nodes (51): asResponse(), bie(), Bs(), catch(), createResponse(), cV(), eae(), eM() (+43 more)

### Community 60 - "app.js"
Cohesion: 0.10
Nodes (29): exec, input, options, reviewStoredVideo(), videoPacketDuration(), analyzeAudio(), analyzeFrames(), analyzeLevels() (+21 more)

### Community 61 - "normalizeModelName"
Cohesion: 0.15
Nodes (11): InUseLine, browserMockCompletion(), hostOf(), isMockResponse(), LlmClient, assertModelForRouter(), effectiveModel(), isPlaceholderModel() (+3 more)

### Community 62 - "Kn"
Cohesion: 0.05
Nodes (6): ct(), Es, fs, Kn, oi(), qc

### Community 63 - "parseObject"
Cohesion: 0.08
Nodes (8): fa, $l, parseObject(), ta, tc, Ts, Wl, xa

### Community 64 - "normalizeModelName"
Cohesion: 0.20
Nodes (8): InUseLine, browserMockCompletion(), hostOf(), isMockResponse(), LlmClient, assertModelForRouter(), isPlaceholderModel(), normalizeModelName()

### Community 65 - "dom-mini.js"
Cohesion: 0.15
Nodes (9): e(), et(), j(), nt(), p(), q(), v(), W() (+1 more)

### Community 66 - "browser.js"
Cohesion: 0.05
Nodes (31): AsyncDecompress(), AsyncDeflate(), AsyncGunzip(), AsyncGzip(), AsyncInflate(), AsyncUnzipInflate(), AsyncUnzlib(), AsyncZipDeflate() (+23 more)

### Community 67 - "en"
Cohesion: 0.06
Nodes (11): r(), en, t(), l(), o(), a(), o(), Si() (+3 more)

### Community 68 - "ai"
Cohesion: 0.07
Nodes (6): ai, Jl, kl, Ql, vl(), Yl

### Community 69 - "fetch"
Cohesion: 0.02
Nodes (115): _addVersion(), applyCurrentAuthHeaders(), ate(), attach(), aV(), B4(), Bae(), bL() (+107 more)

### Community 70 - "publish.js"
Cohesion: 0.18
Nodes (18): handler(), handler(), handler(), handler(), digest(), handler(), audioConfiguration(), findInstagramAudio() (+10 more)

### Community 72 - "instagram.js"
Cohesion: 0.16
Nodes (30): connected(), handler(), handler(), exchangeFacebookCode(), FACEBOOK_INSIGHTS, FACEBOOK_PUBLISH, FACEBOOK_SCOPES, facebookGraphVersion() (+22 more)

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
Cohesion: 0.03
Nodes (91): accept(), _addVersion(), applyCurrentAuthHeaders(), B4(), bL(), bue(), c$(), c2() (+83 more)

### Community 81 - "upload-page.mjs"
Cohesion: 0.23
Nodes (12): api(), download(), enqueue(), files, json(), progress, refresh(), start (+4 more)

### Community 83 - "us"
Cohesion: 0.06
Nodes (15): cs, v(), S(), y(), Jn, la, g(), pi() (+7 more)

### Community 88 - "respond"
Cohesion: 0.16
Nodes (17): handler(), metrics, handler(), handler(), isPublicHttpsUrl(), respond(), getWindsorKey(), openVault() (+9 more)

### Community 92 - "creator-studio/site.js"
Cohesion: 0.10
Nodes (14): askPeerConsent(), validatePeerRequest(), addReceipt(), getReceipts(), receipts, TraceBus, emptyReceipts, entries (+6 more)

### Community 93 - "Jt"
Cohesion: 0.11
Nodes (4): Jt, i(), sc, yn()

### Community 94 - "worker.js"
Cohesion: 0.06
Nodes (11): FFmpeg, CORE_URL, CORE_VERSION, FFMessageType, MIME_TYPE_JAVASCRIPT, MIME_TYPE_WASM, ERROR_IMPORT_FAILURE, ERROR_NOT_LOADED (+3 more)

### Community 98 - "supabase.js"
Cohesion: 0.01
Nodes (98): add(), an(), appendParams(), applyTransformOptsToQuery(), assertFieldSize(), At(), _binaryDecode(), binaryEncode() (+90 more)

### Community 99 - "Ae"
Cohesion: 0.04
Nodes (52): Ae(), bZ(), cH(), Dz(), e_(), Ed(), eE(), eZ() (+44 more)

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
Cohesion: 0.05
Nodes (8): Al, dl, el, Ll, ml, Ml(), Rl, Tl()

### Community 106 - "creator-studio/account-reels.js"
Cohesion: 0.14
Nodes (22): accounts(), activate(), callbackURL, connectionResult, connectionStatuses, directAccounts, disconnectAccount(), element() (+14 more)

### Community 107 - "batch-ui.js"
Cohesion: 0.16
Nodes (10): openJobs(), setupBatchReview(), renderLibrary(), compareReviews(), number(), opening(), setupReviewComparison(), render() (+2 more)

### Community 108 - "P"
Cohesion: 0.08
Nodes (88): _acquireLock(), _adminDeletePasskey(), _adminListPasskeys(), _approveAuthorization(), _authenticate(), _challenge(), _challengeAndVerify(), _createCustomProvider() (+80 more)

### Community 109 - "bt"
Cohesion: 0.05
Nodes (75): ane(), Are(), bt(), cne(), da(), De(), dne(), Dp() (+67 more)

### Community 110 - "ri"
Cohesion: 0.04
Nodes (57): append(), bc(), By(), catchall(), Cc(), clone(), describe(), DI() (+49 more)

### Community 111 - "reel-vault.js"
Cohesion: 0.17
Nodes (25): clearVaultProfileCache(), readAccountKeys(), readAccountPrefs(), readRecentSignins(), readVaultConfigCache(), readVaultProfileCache(), rememberSignin(), writeAccountKeys() (+17 more)

### Community 113 - "creator-studio/live-insights.js"
Cohesion: 0.13
Nodes (24): authHeader(), currentAuth(), fields, form, library, link, params, pause() (+16 more)

### Community 114 - "ff"
Cohesion: 0.09
Nodes (27): accept(), boe(), ca(), downloadRecording(), eB(), EX(), ff(), fork() (+19 more)

### Community 115 - "t"
Cohesion: 0.06
Nodes (47): ar(), bn(), cn(), createBucket(), createIndex(), createSignedUploadUrl(), createSignedUrl(), createSignedUrls() (+39 more)

### Community 116 - "audience-sim.js"
Cohesion: 0.17
Nodes (15): renderOpening(), ARCHETYPES, clamp(), PERSONA_NAMES, seededRandom(), simulateAudiencePropagation(), evaluatePersona(), setupAudienceSim() (+7 more)

### Community 118 - "hn"
Cohesion: 0.07
Nodes (30): aQ(), asTool(), bindTools(), CN(), _convertChatOpenAIToolToCompletionsTool(), Dae(), gae(), getFormatInstructions() (+22 more)

### Community 120 - "motion.js"
Cohesion: 0.24
Nodes (8): chapterObserver, chapters, reduced, rippleEffect(), animate(), schedule(), tags, waterObserver

### Community 121 - "batch-service/package.json"
Cohesion: 0.20
Nodes (10): dependencies, kafkajs@2.2.4, engines, node, name, private, scripts, start (+2 more)

### Community 122 - "finish.js"
Cohesion: 0.16
Nodes (12): encode(), captionImage(), editedCaptions(), makePack(), png(), stamp(), subtitleFile(), deflateSync() (+4 more)

### Community 123 - "ToolSandbox"
Cohesion: 0.27
Nodes (5): assertNoExternalImports(), ToolSandbox, verifyIntegrity(), trustedPolicy(), trustedScriptUrl()

### Community 125 - "instagram/account-reels.js"
Cohesion: 0.26
Nodes (12): cleanUrl(), handler(), metrics, watchMetrics, directConnection(), INSIGHTS_SCOPE, postFromSameOrigin(), readJsonBody() (+4 more)

### Community 126 - "ri"
Cohesion: 0.04
Nodes (51): append(), bc(), By(), catchall(), Cc(), clone(), describe(), e9() (+43 more)

### Community 127 - "configure.mjs"
Cohesion: 0.18
Nodes (10): atlasNetwork, atlasPath, config, currentManifest, manifestPath, network, peer, peerTool (+2 more)

### Community 128 - "He"
Cohesion: 0.10
Nodes (25): BW(), cH(), fW(), g1(), H1(), He(), hW(), hz() (+17 more)

### Community 129 - "makeRequest"
Cohesion: 0.04
Nodes (61): Ay(), b5(), bG(), calculateDefaultRetryTimeoutMillis(), cM(), e5(), eM(), er() (+53 more)

### Community 130 - "makeRequest"
Cohesion: 0.05
Nodes (53): Ay(), b5(), bG(), c2(), calculateDefaultRetryTimeoutMillis(), cM(), e5(), er() (+45 more)

### Community 131 - "creator-studio/site-actions.js"
Cohesion: 0.26
Nodes (9): getAccountReelsSnapshot(), collectLlmExportMarkdown(), getAgentTimelineState(), getEditorialState(), getAudienceSimReport(), registerEditorialActions(), readEditorialState(), registerActions() (+1 more)

### Community 132 - "ref_node_assert"
Cohesion: 0.09
Nodes (13): origin, request, handler(), vaultConfig(), handleChat(), handler(), handleTranscribe(), sameOriginChat() (+5 more)

### Community 133 - "setupEditVersions"
Cohesion: 0.28
Nodes (12): database(), loadEditDraft(), saveEditDraft(), transact(), describeOutcome(), setupEditVersions(), action(), persist() (+4 more)

### Community 134 - "ds"
Cohesion: 0.33
Nodes (6): ds(), F(), G(), k(), V(), z()

### Community 135 - "renderMusicWindow"
Cohesion: 0.32
Nodes (12): decodeMusicWaveform(), editedReelDuration(), renderMusicWindow(), setMusicFile(), syncMusicState(), syncMusicToVideo(), updateMusicOffset(), clampMusicOffset() (+4 more)

### Community 136 - "McpClient"
Cohesion: 0.38
Nodes (4): hostOf(), McpClient, parseMaybeSse(), readJsonRpcResponse()

### Community 139 - "getClaims"
Cohesion: 0.18
Nodes (11): xi(), ai(), fetchJwk(), getClaims(), ii(), kr(), Rr(), Tr() (+3 more)

### Community 140 - "_strftime"
Cohesion: 0.16
Nodes (15): addDays(), arraySum(), __gmtime_js(), isLeapYear(), __localtime_js(), __mktime_js(), readI53FromI64(), _strftime() (+7 more)

### Community 141 - "log"
Cohesion: 0.07
Nodes (58): _cancelPendingDisconnect(), canPush(), channel(), clearHeartbeats(), connect(), connectionState(), connectWithFallback(), disconnect() (+50 more)

### Community 142 - "published-reels.js"
Cohesion: 0.35
Nodes (10): showReport(), loadLibrary(), remember(), clearPublishedReels(), databases, listPublishedReels(), openDatabase(), savePublishedReel() (+2 more)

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
Cohesion: 0.14
Nodes (18): boundedText(), controls(), describe(), fill(), label(), ownUrl(), pageDocument(), registerFormActions() (+10 more)

### Community 147 - "X"
Cohesion: 0.05
Nodes (73): $1(), AD(), ag(), aH(), aM(), An(), Ao(), aS() (+65 more)

### Community 148 - "Ye"
Cohesion: 0.47
Nodes (6): onJoinPayload(), onLeavePayload(), Qe(), transformState(), Xe(), Ye()

### Community 149 - "music-search.js"
Cohesion: 0.60
Nodes (3): pollMusicJob(), waitForMusicPreparation(), waitForMusicSearch()

### Community 150 - "ref_node_assert"
Cohesion: 0.13
Nodes (23): motionScript(), clamp(), easeInOutSine(), planSpeakerCameraAngles(), sampleCameraTransformAt(), scoreCueForCamera(), applyCutSuggestions(), editedTimeFromSource() (+15 more)

### Community 151 - "buildLlmExportMarkdown"
Cohesion: 0.70
Nodes (3): buildLlmExportMarkdown(), cleanText(), formatMetric()

### Community 152 - "creator-studio/runtime/turn-status.js"
Cohesion: 0.83
Nodes (3): concise(), humanize(), statusTextForEvent()

### Community 153 - "constructor"
Cohesion: 0.06
Nodes (34): jn(), constructor(), Fn(), _getPayloadRecords(), Gn(), _handleTokenChanged(), _initializeOptions(), _initRealtimeClient() (+26 more)

### Community 155 - "_debug"
Cohesion: 0.09
Nodes (38): qr(), _autoRefreshTokenTick(), _callRefreshToken(), ci(), _debug(), dispose(), ee(), _emitInitialSession() (+30 more)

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
Cohesion: 0.15
Nodes (19): advanceReel(), HOUR, addOutcome(), addOutcomes(), commitBatchWithSnapshot(), createPolicy(), newInstagramOutcomes(), parseOutcomes() (+11 more)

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
Cohesion: 0.17
Nodes (36): summarizeTelemetry(), restoreLegacyDraft(), setupEditor(), applyCameraPreview(), applyHistorySnapshot(), applyStressTestEdit(), captureSnapshot(), charts() (+28 more)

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
Nodes (14): buildFallbackPostCopy(), encodeMonoWavBase64(), hasCaptionAudio(), sanitizeCaptionText(), splitIntoReelCues(), transcribeWithGoogleGemini(), validateCuesAppropriateness(), verifyCaptionsWithGemini() (+6 more)

### Community 355 - "batch-packs.js"
Cohesion: 0.40
Nodes (4): button, links, selection, urls

### Community 357 - "X"
Cohesion: 0.04
Nodes (89): $1(), AD(), ag(), aM(), An(), Ao(), aS(), ate() (+81 more)

### Community 359 - "review.js"
Cohesion: 0.40
Nodes (3): notes, params, video

### Community 362 - "getEnvStrings"
Cohesion: 0.40
Nodes (5): _environ_get(), _environ_sizes_get(), getEnvStrings(), getExecutableName(), stringToAscii()

## Knowledge Gaps
- **5 isolated node(s):** `RFC-6902`, `RFC-6902`, `FlateErrorCode`, `FFFSType`, `RFC-1951`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 2028 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **42 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `renderHistory()` connect `reel-dashboard.js` to `gt`, `creator-studio/live-insights.js`?**
  _High betweenness centrality (0.357) - this node is a cross-community bridge._
- **What connects `RFC-6902`, `RFC-6902`, `FlateErrorCode` to the rest of the system?**
  _5 weakly-connected nodes found - possible missing edges._
- **Should `test` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._
- **Why does `ns()` connect `gt` to `three.min.js`?**
  _High betweenness centrality (0.357) - this node is a cross-community bridge._
- **Should `pattern-atlas/runtime/generated/agent-runner.bundle.js` be split into smaller, more focused modules?**
  _Cohesion score 0.004178227694442036 - nodes in this community are weakly interconnected._
- **Why does `draw()` connect `gt` to `reel-dashboard.js`?**
  _High betweenness centrality (0.357) - this node is a cross-community bridge._
- **Should `creator-studio/runtime/generated/agent-runner.bundle.js` be split into smaller, more focused modules?**
  _Cohesion score 0.004209650582362729 - nodes in this community are weakly interconnected._