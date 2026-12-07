# Graph Report - cutline-agentic-studio  (2026-12-07)

## Corpus Check
- 272 files · ~305,992 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 30 file(s) not represented in the graph (top: (none) 11, .css 11, .woff2 4)

## Summary
- 8459 nodes · 19283 edges · 202 communities (156 shown, 46 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 636 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f3ac89b7`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- test
- pattern-atlas/runtime/generated/agent-runner.bundle.js
- package.json
- creator-studio/runtime/generated/agent-runner.bundle.js
- bridge-actions.js
- St
- se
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
- ref_node_assert
- server.mjs
- parse
- WV
- bt
- ue
- hn
- creator-studio/runtime/kernel.js
- pattern-atlas/runtime/kernel.js
- Pe
- instagram.js
- _tryToStartAnother
- check
- _tryToStartAnother
- check
- i
- sn
- Pe
- Ae
- app.js
- en
- ff
- TurnControl
- TurnControl
- invoke
- gt
- parse
- St
- app.js
- normalizeModelName
- Kn
- concat
- normalizeModelName
- dom-mini.js
- browser.js
- us
- ai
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
- updateRun
- xc
- F
- creator-studio/runtime/byok.js
- ff
- respond
- OtariConnect
- yc
- ProviderError
- creator-studio/site.js
- hn
- worker.js
- Ls
- nc
- nl
- supabase.js
- Ae
- McpClient
- pattern-atlas/runtime/cruse-render.js
- parseObject
- Lc
- asyncLoad
- ml
- creator-studio/account-reels.js
- batch-ui.js
- P
- bt
- ct
- reel-vault.js
- yo
- creator-studio/live-insights.js
- He
- t
- TraceBus
- I
- configure.mjs
- TraceBus
- motion.js
- batch-service/package.json
- finish.js
- ToolSandbox
- motion-template.py
- pattern-atlas/runtime/turn-status.js
- ri
- fe
- deflate
- makeRequest
- makeRequest
- viewer-test.js
- inflate
- setupEditVersions
- ds
- creator-studio/runtime/form-actions.js
- McpClient
- music-worker.test.mjs
- music-worker/package.json
- setupViewerTestsUI
- _strftime
- log
- _binaryEncodeUserBroadcastPush
- reel-workflow.test.mjs
- viewer-tests.test.mjs
- studio-interactions.js
- runMusicSearch
- X
- spotify-reference.test.mjs
- trigger
- unzip
- published-reels.js
- captions-ai.js
- constructor
- ZipPassThrough
- _debug
- n
- instagram-account-session.js
- reviews
- send
- qr
- bc
- creator-studio/runtime/sandbox-worker.js
- Ye
- instagram-account-folders.test.mjs
- learning-policy.js
- pattern-atlas/runtime/sandbox-worker.js
- history-model.js
- getSocketFromFD
- createWorkQueue
- qo
- kG
- setupEditor
- AsyncDecompress
- decompress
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
- creator-studio/vercel.json
- pattern-atlas/vercel.json
- callRuntimeCallbacks
- editor.js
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
4. `setupEditor()` - 93 edges
5. `list()` - 93 edges
6. `list()` - 93 edges
7. `vt` - 90 edges
8. `P()` - 83 edges
9. `ue()` - 67 edges
10. `ue()` - 67 edges

## Surprising Connections (you probably didn't know these)
- `fixture()` --calls--> `seal()`  [EXTRACTED]
  tests/reel-workflow.test.mjs → creator-studio/api/_lib/instagram.js
- `config()` --calls--> `handler()`  [EXTRACTED]
  tests/vault-config.test.mjs → creator-studio/api/vault.js
- `gt()` --indirect_call--> `j()`  [INFERRED]
  creator-studio/gentle-rain/vendor/three.min.js → creator-studio/vendor/framer-motion-14.14.0/dom-mini.js
- `setup()` --calls--> `configFromEnv()`  [EXTRACTED]
  tests/instagram-account-reels.test.mjs → creator-studio/api/_lib/instagram.js
- `xi()` --indirect_call--> `zi()`  [INFERRED]
  creator-studio/gentle-rain/vendor/three.min.js → creator-studio/vendor/supabase/supabase.js

## Import Cycles
- None detected.

## Communities (202 total, 46 thin omitted)

### Community 0 - "test"
Cohesion: 0.08
Nodes (24): jobs, test, node, name, on, pull_request, push, workflow_dispatch (+16 more)

### Community 1 - "pattern-atlas/runtime/generated/agent-runner.bundle.js"
Cohesion: 0.00
Nodes (212): _2(), $7(), A_(), a9(), addHandler(), addNode(), addTags(), annotationQueues() (+204 more)

### Community 2 - "package.json"
Cohesion: 0.18
Nodes (10): name, private, scripts, configure, dev, dev:atlas, instagram:draft, music:worker (+2 more)

### Community 3 - "creator-studio/runtime/generated/agent-runner.bundle.js"
Cohesion: 0.00
Nodes (210): _2(), $7(), A_(), a9(), Aa(), addHandler(), addNode(), addTags() (+202 more)

### Community 5 - "St"
Cohesion: 0.08
Nodes (66): _addChildRun(), _addRunToRunMap(), Br(), _createRunForChainStart(), _createRunForChatModelStart(), _createRunForLLMStart(), _createRunForRetrieverStart(), _createRunForToolStart() (+58 more)

### Community 6 - "se"
Cohesion: 0.03
Nodes (13): r(), en, t(), l(), o(), ia, a(), o() (+5 more)

### Community 7 - "St"
Cohesion: 0.08
Nodes (63): _addChildRun(), _addRunToRunMap(), Br(), _createRunForChainStart(), _createRunForChatModelStart(), _createRunForLLMStart(), _createRunForRetrieverStart(), _createRunForToolStart() (+55 more)

### Community 8 - "creator-studio/runtime/ui.js"
Cohesion: 0.09
Nodes (47): portableByokRouter(), dropContent, htmlTags, inline(), node(), PRESENTATION_CSS, renderChart(), renderMarkdown() (+39 more)

### Community 9 - "pattern-atlas/runtime/ui.js"
Cohesion: 0.08
Nodes (58): setActionWindowPrompt(), canUseByokCookie(), clearTabByokSetup(), deleteByokProfile(), emptyStore(), getSelectedByokProfile(), guessByokProfileName(), loadByokStore() (+50 more)

### Community 10 - "three.min.js"
Cohesion: 0.02
Nodes (104): _allocateTargets(), ao(), _applyPMREM(), as(), Ba, bind(), bindSkeletons(), _blur() (+96 more)

### Community 11 - "creator-studio/runtime/action-transport.js"
Cohesion: 0.10
Nodes (32): ActionBridgeClient, discoverRemoteActions(), loadActionModule(), openActionWindow(), registerRemoteActions(), reviewActions(), sameOriginAsset(), serveActionBridge() (+24 more)

### Community 12 - "pattern-atlas/runtime/action-transport.js"
Cohesion: 0.08
Nodes (43): ActionBridgeClient, discoverRemoteActions(), loadActionModule(), openActionWindow(), registerRemoteActions(), reviewActions(), sameOriginAsset(), serveActionBridge() (+35 more)

### Community 13 - "bt"
Cohesion: 0.05
Nodes (75): ane(), Are(), bt(), cne(), da(), De(), dne(), Dp() (+67 more)

### Community 14 - "ue"
Cohesion: 0.03
Nodes (115): addRunsToAnnotationQueue(), agentExists(), clonePublicDataset(), createAnnotationQueue(), createCommit(), _createCommitTags(), createComparativeExperiment(), createDataset() (+107 more)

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
Nodes (159): _3(), _8(), a8(), Aae(), ab(), activate(), Az(), b3() (+151 more)

### Community 21 - "h"
Cohesion: 0.02
Nodes (147): abort(), aborted(), _addChatCompletion(), _addMessage(), _addRun(), adoptRequestHeaders(), assertRequest(), authorizePlannedRequest() (+139 more)

### Community 22 - "Ce"
Cohesion: 0.04
Nodes (7): Ce, ge, qn, $s, sh, ts(), Wl

### Community 23 - "reel-dashboard.js"
Cohesion: 0.13
Nodes (25): handler(), advice, benchmark, benchmarkResults, benchmarkStatus, bindBenchmark(), byId(), dates (+17 more)

### Community 24 - "Lt"
Cohesion: 0.02
Nodes (29): Ao, bo, ci, Co, Da, v(), Ga, gn() (+21 more)

### Community 25 - "vt"
Cohesion: 0.03
Nodes (9): bl, dc, eh, Fo, No, Oo, Rs, Vs (+1 more)

### Community 26 - "creator-studio/runtime/runner.js"
Cohesion: 0.13
Nodes (36): agentPresentationContext(), canonical(), consolidateIntakePresentations(), isPresentation(), kinds, normalizePresentation(), object(), parseAgentResponse() (+28 more)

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

### Community 32 - "ref_node_assert"
Cohesion: 0.11
Nodes (24): ARCHETYPES, clamp(), PERSONA_NAMES, seededRandom(), simulateAudiencePropagation(), evaluatePersona(), clamp(), easeInOutSine() (+16 more)

### Community 33 - "server.mjs"
Cohesion: 0.09
Nodes (22): createBatchHandler(), send(), upload(), view(), filePath(), secretDigest(), active, admin (+14 more)

### Community 34 - "parse"
Cohesion: 0.05
Nodes (50): asResponse(), bie(), Bj(), Bs(), By(), catch(), createResponse(), cV() (+42 more)

### Community 35 - "WV"
Cohesion: 0.05
Nodes (48): _4(), AX(), B2(), bre(), BV(), bX(), Ck(), d4() (+40 more)

### Community 36 - "bt"
Cohesion: 0.04
Nodes (10): Aa, bt, gs, li(), Ra, rt, Tt, vi() (+2 more)

### Community 37 - "ue"
Cohesion: 0.03
Nodes (119): addRunsToAnnotationQueue(), agentExists(), clonePublicDataset(), cQ(), createAnnotationQueue(), createCommit(), _createCommitTags(), createComparativeExperiment() (+111 more)

### Community 38 - "hn"
Cohesion: 0.07
Nodes (30): aQ(), asTool(), bindTools(), CN(), _convertChatOpenAIToolToCompletionsTool(), Dae(), gae(), getFormatInstructions() (+22 more)

### Community 39 - "creator-studio/runtime/kernel.js"
Cohesion: 0.14
Nodes (22): agent_names(), classify_tool(), _contains(), find_front_man(), _get(), is_external_agent(), is_mcp_ref(), _spec_for() (+14 more)

### Community 40 - "pattern-atlas/runtime/kernel.js"
Cohesion: 0.14
Nodes (22): agent_names(), classify_tool(), _contains(), find_front_man(), _get(), is_external_agent(), is_mcp_ref(), _spec_for() (+14 more)

### Community 41 - "Pe"
Cohesion: 0.11
Nodes (37): a5(), Af(), aJ(), CD(), cJ(), $D(), dJ(), ej() (+29 more)

### Community 42 - "instagram.js"
Cohesion: 0.11
Nodes (36): connected(), handler(), handler(), exchangeFacebookCode(), FACEBOOK_INSIGHTS, FACEBOOK_PUBLISH, FACEBOOK_SCOPES, facebookGraphVersion() (+28 more)

### Community 43 - "_tryToStartAnother"
Cohesion: 0.09
Nodes (24): add(), addAll(), Ar(), bU(), concurrency(), ensureReader(), HM(), _initializeIntervalIfNeeded() (+16 more)

### Community 44 - "check"
Cohesion: 0.04
Nodes (74): _addCheck(), aee(), bA(), base64(), base64url(), Bf(), check(), cidr() (+66 more)

### Community 45 - "_tryToStartAnother"
Cohesion: 0.09
Nodes (24): add(), addAll(), Ar(), bU(), concurrency(), ensureReader(), HM(), _initializeIntervalIfNeeded() (+16 more)

### Community 46 - "check"
Cohesion: 0.04
Nodes (73): _addCheck(), aee(), bA(), base64(), base64url(), Bf(), check(), cidr() (+65 more)

### Community 47 - "i"
Cohesion: 0.03
Nodes (26): cl, dl, ei, s(), G(), H(), O(), U() (+18 more)

### Community 48 - "sn"
Cohesion: 0.05
Nodes (11): ac, an, cn, dn, fn, hn, ln, on (+3 more)

### Community 49 - "Pe"
Cohesion: 0.07
Nodes (48): a5(), Af(), aJ(), CD(), cJ(), $D(), dJ(), Ed() (+40 more)

### Community 50 - "Ae"
Cohesion: 0.04
Nodes (58): adminAPIKeyAuth(), Ae(), apiKeyAuth(), authHeaders(), aV(), buildHeaders(), buildRequest(), _buildWebSocketHeaders() (+50 more)

### Community 51 - "app.js"
Cohesion: 0.05
Nodes (50): getAccountReelsSnapshot(), activeSource, analyzeCurrent(), collectLlmExportMarkdown(), editor, editorPanel, evidence, evidenceLabel (+42 more)

### Community 52 - "en"
Cohesion: 0.05
Nodes (20): bs, Et, C(), jt(), mt(), ni, pt(), Pt (+12 more)

### Community 53 - "ff"
Cohesion: 0.08
Nodes (35): Aw(), boe(), ca(), concat(), dG(), Du(), eB(), fg() (+27 more)

### Community 54 - "TurnControl"
Cohesion: 0.15
Nodes (4): AsyncEventQueue, createTurnEventStream(), preview(), TurnControl

### Community 55 - "TurnControl"
Cohesion: 0.15
Nodes (4): AsyncEventQueue, createTurnEventStream(), preview(), TurnControl

### Community 56 - "invoke"
Cohesion: 0.04
Nodes (88): Aa(), _baseMessageContentToString(), _baseMessageToString(), batch(), _batchWithConfig(), bp(), _callWithConfig(), _combineCallOptions() (+80 more)

### Community 57 - "gt"
Cohesion: 0.09
Nodes (32): bi(), Ei(), es(), fi(), gi(), mi(), f(), h() (+24 more)

### Community 58 - "parse"
Cohesion: 0.04
Nodes (51): asResponse(), bie(), Bs(), catch(), createResponse(), cV(), eae(), eM() (+43 more)

### Community 60 - "app.js"
Cohesion: 0.09
Nodes (36): exec, input, options, reviewStoredVideo(), videoPacketDuration(), analyzeAudio(), analyzeFrames(), analyzeLevels() (+28 more)

### Community 61 - "normalizeModelName"
Cohesion: 0.15
Nodes (11): InUseLine, browserMockCompletion(), hostOf(), isMockResponse(), LlmClient, assertModelForRouter(), effectiveModel(), isPlaceholderModel() (+3 more)

### Community 62 - "Kn"
Cohesion: 0.11
Nodes (4): fs, Kn, oi(), Vl

### Community 63 - "concat"
Cohesion: 0.13
Nodes (23): Aw(), _callerHeaders(), concat(), dG(), Du(), fg(), fromRunLogPatch(), gN() (+15 more)

### Community 64 - "normalizeModelName"
Cohesion: 0.20
Nodes (8): InUseLine, browserMockCompletion(), hostOf(), isMockResponse(), LlmClient, assertModelForRouter(), isPlaceholderModel(), normalizeModelName()

### Community 65 - "dom-mini.js"
Cohesion: 0.12
Nodes (13): B(), e(), et(), g(), H(), j(), nt(), p() (+5 more)

### Community 66 - "browser.js"
Cohesion: 0.10
Nodes (15): AsyncGunzip(), AsyncUnzlib(), AsyncZlib(), DecodeUTF8(), decompressSync(), EncodeUTF8(), gunzip, gunzipSync() (+7 more)

### Community 67 - "us"
Cohesion: 0.06
Nodes (17): cs, S(), y(), hs, jn(), Jn, la, g() (+9 more)

### Community 68 - "ai"
Cohesion: 0.05
Nodes (7): ai, Jl, Jt, kl, Ql, vl(), Yl

### Community 69 - "fetch"
Cohesion: 0.02
Nodes (115): _addVersion(), applyCurrentAuthHeaders(), ate(), attach(), aV(), B4(), Bae(), bL() (+107 more)

### Community 70 - "instagram.js"
Cohesion: 0.17
Nodes (23): cleanUrl(), handler(), metrics, watchMetrics, handler(), handler(), handler(), handler() (+15 more)

### Community 74 - "ffmpeg-core.js"
Cohesion: 0.04
Nodes (36): bigintToI53Checked(), doCallback(), done(), doReadv(), doWritev(), _emscripten_asm_const_int(), exec(), exitJS() (+28 more)

### Community 75 - "Ne"
Cohesion: 0.04
Nodes (4): Ea(), ec, Ne, re

### Community 76 - "music-worker/server.mjs"
Cohesion: 0.12
Nodes (24): openRemotePage(), waitForLucida(), clipSeconds(), ffmpegArgs(), newTicket(), body(), browserConfig, browserQueue (+16 more)

### Community 78 - "constructor"
Cohesion: 0.02
Nodes (114): accept(), _addVersion(), applyCurrentAuthHeaders(), ate(), attach(), B4(), Bae(), bL() (+106 more)

### Community 81 - "upload-page.mjs"
Cohesion: 0.23
Nodes (12): api(), download(), enqueue(), files, json(), progress, refresh(), start (+4 more)

### Community 83 - "updateRun"
Cohesion: 0.04
Nodes (73): _applyReplicaWorkspace(), _attachmentsToPatch(), awaitPendingTraceBatches(), batchIngestRuns(), _canBatchFeedback(), _checkFeedbackSessionId(), _cloneCurrentOTELContext(), _convertToCreate() (+65 more)

### Community 86 - "creator-studio/runtime/byok.js"
Cohesion: 0.11
Nodes (23): canUseByokCookie(), clearTabByokSetup(), deleteByokProfile(), emptyStore(), getSelectedByokProfile(), guessByokProfileName(), loadByokStore(), loadTabByokSetup() (+15 more)

### Community 87 - "ff"
Cohesion: 0.09
Nodes (27): accept(), boe(), ca(), downloadRecording(), eB(), EX(), ff(), fork() (+19 more)

### Community 88 - "respond"
Cohesion: 0.12
Nodes (28): handler(), metrics, handler(), isPublicHttpsUrl(), readJsonBody(), respond(), getWindsorKey(), openVault() (+20 more)

### Community 91 - "ProviderError"
Cohesion: 0.14
Nodes (8): hostOf(), runAgentLangChain(), textOf(), ProviderError, hostOf(), runAgentLangChain(), textOf(), ProviderError

### Community 92 - "creator-studio/site.js"
Cohesion: 0.15
Nodes (13): askPeerConsent(), validatePeerRequest(), addReceipt(), getReceipts(), receipts, emptyReceipts, entries, ledger (+5 more)

### Community 93 - "hn"
Cohesion: 0.07
Nodes (30): aQ(), asTool(), bindTools(), CN(), _convertChatOpenAIToolToCompletionsTool(), Dae(), gae(), getFormatInstructions() (+22 more)

### Community 94 - "worker.js"
Cohesion: 0.06
Nodes (11): FFmpeg, CORE_URL, CORE_VERSION, FFMessageType, MIME_TYPE_JAVASCRIPT, MIME_TYPE_WASM, ERROR_IMPORT_FAILURE, ERROR_NOT_LOADED (+3 more)

### Community 98 - "supabase.js"
Cohesion: 0.01
Nodes (95): add(), an(), appendParams(), applyTransformOptsToQuery(), At(), _binaryDecode(), build(), catch() (+87 more)

### Community 99 - "Ae"
Cohesion: 0.04
Nodes (55): append(), bc(), buildURL(), catchall(), Cc(), clone(), defaultQuery(), describe() (+47 more)

### Community 100 - "McpClient"
Cohesion: 0.38
Nodes (4): hostOf(), McpClient, parseMaybeSse(), readJsonRpcResponse()

### Community 101 - "pattern-atlas/runtime/cruse-render.js"
Cohesion: 0.39
Nodes (11): dropContent, htmlTags, inline(), node(), PRESENTATION_CSS, renderChart(), renderMarkdown(), renderRichComponent() (+3 more)

### Community 102 - "parseObject"
Cohesion: 0.05
Nodes (15): Ah, ca, clone(), fa, fh, hh, $l, Mh (+7 more)

### Community 104 - "asyncLoad"
Cohesion: 0.16
Nodes (17): addOnInit(), addRunDependency(), asyncLoad(), createWasm(), receiveInstance(), receiveInstantiationResult(), _emscripten_get_heap_max(), emscripten_realloc_buffer() (+9 more)

### Community 105 - "ml"
Cohesion: 0.06
Nodes (6): Al, el, Ll, ml, Rl, Tl()

### Community 106 - "creator-studio/account-reels.js"
Cohesion: 0.14
Nodes (22): accounts(), activate(), callbackURL, connectionResult, connectionStatuses, directAccounts, disconnectAccount(), element() (+14 more)

### Community 107 - "batch-ui.js"
Cohesion: 0.16
Nodes (10): openJobs(), setupBatchReview(), renderLibrary(), compareReviews(), number(), opening(), setupReviewComparison(), render() (+2 more)

### Community 108 - "P"
Cohesion: 0.08
Nodes (80): _acquireLock(), _adminDeletePasskey(), _adminListPasskeys(), ai(), _approveAuthorization(), _authenticate(), Bi(), _challenge() (+72 more)

### Community 109 - "bt"
Cohesion: 0.05
Nodes (72): ane(), Are(), bt(), cne(), da(), De(), dne(), Dp() (+64 more)

### Community 110 - "ct"
Cohesion: 0.06
Nodes (8): ct(), Es, i(), qc, sc, ti, updateMatrixWorld(), yn()

### Community 111 - "reel-vault.js"
Cohesion: 0.17
Nodes (25): clearVaultProfileCache(), readAccountKeys(), readAccountPrefs(), readRecentSignins(), readVaultConfigCache(), readVaultProfileCache(), rememberSignin(), writeAccountKeys() (+17 more)

### Community 113 - "creator-studio/live-insights.js"
Cohesion: 0.13
Nodes (23): authHeader(), currentAuth(), fields, form, library, link, params, pause() (+15 more)

### Community 114 - "He"
Cohesion: 0.10
Nodes (25): BW(), cH(), fW(), g1(), H1(), He(), hW(), hz() (+17 more)

### Community 115 - "t"
Cohesion: 0.06
Nodes (43): ar(), bn(), cn(), createBucket(), createIndex(), createSignedUploadUrl(), createSignedUrl(), createSignedUrls() (+35 more)

### Community 116 - "TraceBus"
Cohesion: 0.13
Nodes (6): assertNoExternalImports(), ToolSandbox, verifyIntegrity(), TraceBus, trustedPolicy(), trustedScriptUrl()

### Community 118 - "configure.mjs"
Cohesion: 0.11
Nodes (13): atlasNetwork, atlasPath, config, currentManifest, manifestPath, network, peer, peerTool (+5 more)

### Community 120 - "motion.js"
Cohesion: 0.24
Nodes (8): chapterObserver, chapters, reduced, rippleEffect(), animate(), schedule(), tags, waterObserver

### Community 121 - "batch-service/package.json"
Cohesion: 0.20
Nodes (10): dependencies, kafkajs@2.2.4, engines, node, name, private, scripts, start (+2 more)

### Community 122 - "finish.js"
Cohesion: 0.26
Nodes (8): editedCaptions(), makePack(), stamp(), subtitleFile(), deflateSync(), strToU8(), zip, zipSync()

### Community 123 - "ToolSandbox"
Cohesion: 0.27
Nodes (5): assertNoExternalImports(), ToolSandbox, verifyIntegrity(), trustedPolicy(), trustedScriptUrl()

### Community 125 - "pattern-atlas/runtime/turn-status.js"
Cohesion: 0.83
Nodes (3): concise(), humanize(), statusTextForEvent()

### Community 126 - "ri"
Cohesion: 0.04
Nodes (51): append(), bc(), By(), catchall(), Cc(), clone(), describe(), e9() (+43 more)

### Community 128 - "deflate"
Cohesion: 0.13
Nodes (7): AsyncDeflate(), AsyncGzip(), AsyncZipDeflate(), deflate, gzip, gzipSync(), ZipDeflate()

### Community 129 - "makeRequest"
Cohesion: 0.04
Nodes (64): Ay(), b5(), bG(), c2(), calculateDefaultRetryTimeoutMillis(), cM(), e5(), eM() (+56 more)

### Community 130 - "makeRequest"
Cohesion: 0.05
Nodes (53): Ay(), b5(), bG(), c2(), calculateDefaultRetryTimeoutMillis(), cM(), e5(), er() (+45 more)

### Community 131 - "viewer-test.js"
Cohesion: 0.13
Nodes (14): editedTimeFromSource(), currentEditedTime(), doneEl, form, init(), params, questionLabel, readLocalStore() (+6 more)

### Community 132 - "inflate"
Cohesion: 0.31
Nodes (4): AsyncInflate(), AsyncUnzipInflate(), inflate, UnzipInflate()

### Community 133 - "setupEditVersions"
Cohesion: 0.17
Nodes (23): database(), loadEditDraft(), restoreLegacyDraft(), saveEditDraft(), transact(), describeOutcome(), setupEditVersions(), action() (+15 more)

### Community 134 - "ds"
Cohesion: 0.19
Nodes (7): ds(), F(), G(), k(), V(), z(), jo

### Community 135 - "creator-studio/runtime/form-actions.js"
Cohesion: 0.30
Nodes (12): boundedText(), controls(), describe(), fill(), label(), ownUrl(), pageDocument(), registerFormActions() (+4 more)

### Community 136 - "McpClient"
Cohesion: 0.38
Nodes (4): hostOf(), McpClient, parseMaybeSse(), readJsonRpcResponse()

### Community 137 - "music-worker.test.mjs"
Cohesion: 0.22
Nodes (16): brightDataEndpoint(), browserMode(), waitForTrackResults(), clipLifetimeMs, fastCatalogSearch(), fastDeezerFullSearch(), findFastPreviewUrl(), isAllowedPreviewUrl() (+8 more)

### Community 138 - "music-worker/package.json"
Cohesion: 0.20
Nodes (10): dependencies, playwright-core@1.58.2, engines, node, name, private, scripts, start (+2 more)

### Community 139 - "setupViewerTestsUI"
Cohesion: 0.24
Nodes (14): deleteLocalViewerClips(), loadLocalViewerClips(), openDb(), saveLocalViewerClips(), evaluateViewerTestResults(), pct(), readLocalTests(), setupViewerTestsUI() (+6 more)

### Community 140 - "_strftime"
Cohesion: 0.16
Nodes (15): addDays(), arraySum(), __gmtime_js(), isLeapYear(), __localtime_js(), __mktime_js(), readI53FromI64(), _strftime() (+7 more)

### Community 141 - "log"
Cohesion: 0.08
Nodes (50): _cancelPendingDisconnect(), channel(), clearHeartbeats(), connect(), connectionState(), connectWithFallback(), disconnect(), flushSendBuffer() (+42 more)

### Community 142 - "_binaryEncodeUserBroadcastPush"
Cohesion: 0.22
Nodes (10): assertFieldSize(), binaryEncode(), _binaryEncodeUserBroadcastPush(), decode(), encode(), _encodeBinaryUserBroadcastPush(), _encodeJsonUserBroadcastPush(), _encodeUserBroadcastPush() (+2 more)

### Community 143 - "reel-workflow.test.mjs"
Cohesion: 0.15
Nodes (10): origin, request, digest(), handler(), advanceReel(), HOUR, config, edit (+2 more)

### Community 144 - "viewer-tests.test.mjs"
Cohesion: 0.27
Nodes (15): clipSeconds(), handler(), musicServices, probeWorker(), readyMusicStatus(), readySearchStatus(), safeTracks(), sameOrigin() (+7 more)

### Community 145 - "studio-interactions.js"
Cohesion: 0.20
Nodes (6): cursor, finePointer, nameInput, nameLabel, reducedMotion, running

### Community 146 - "runMusicSearch"
Cohesion: 0.39
Nodes (6): cancelActiveMusicSearch(), runMusicSearch(), combineSignals(), pollMusicJob(), waitForMusicPreparation(), waitForMusicSearch()

### Community 147 - "X"
Cohesion: 0.05
Nodes (73): $1(), AD(), ag(), aH(), aM(), An(), Ao(), aS() (+65 more)

### Community 149 - "trigger"
Cohesion: 0.15
Nodes (14): cancelRefEvent(), cancelTimeout(), canPush(), destroy(), filterBindings(), isJoined(), isMember(), joinRef() (+6 more)

### Community 150 - "unzip"
Cohesion: 0.33
Nodes (3): strFromU8(), unzip, UnzipPassThrough()

### Community 151 - "published-reels.js"
Cohesion: 0.35
Nodes (10): showReport(), loadLibrary(), remember(), clearPublishedReels(), databases, listPublishedReels(), openDatabase(), savePublishedReel() (+2 more)

### Community 152 - "captions-ai.js"
Cohesion: 0.14
Nodes (13): encodeMonoWavBase64(), hasCaptionAudio(), sanitizeCaptionText(), splitIntoReelCues(), transcribeWithGoogleGemini(), validateCuesAppropriateness(), verifyCaptionsWithGemini(), captionLines() (+5 more)

### Community 153 - "constructor"
Cohesion: 0.07
Nodes (29): constructor(), decorateFetch(), fe(), from(), _getPayloadRecords(), Gn(), _handleTokenChanged(), _initializeOptions() (+21 more)

### Community 155 - "_debug"
Cohesion: 0.09
Nodes (47): _autoRefreshTokenTick(), _callRefreshToken(), ci(), _debug(), dispose(), _emitInitialSession(), exchangeCodeForSession(), _getSessionFromURL() (+39 more)

### Community 156 - "n"
Cohesion: 0.11
Nodes (25): Br(), clone(), Cr(), ei(), fi(), invoke(), kr(), mi() (+17 more)

### Community 158 - "reviews"
Cohesion: 0.50
Nodes (3): reviews, path_filters, profile

### Community 159 - "send"
Cohesion: 0.15
Nodes (16): ajax(), batchSend(), close(), closeAndRetry(), endpointURL(), _fetchWithTimeout(), hasReceived(), httpSend() (+8 more)

### Community 160 - "qr"
Cohesion: 0.22
Nodes (9): qr(), ee(), g(), h(), jr(), m(), $r(), Xr() (+1 more)

### Community 164 - "Ye"
Cohesion: 0.47
Nodes (6): onJoinPayload(), onLeavePayload(), Qe(), transformState(), Xe(), Ye()

### Community 166 - "learning-policy.js"
Cohesion: 0.15
Nodes (23): addOutcome(), addOutcomes(), commitBatchWithSnapshot(), createPolicy(), newInstagramOutcomes(), parseOutcomes(), recommend(), recommendUCB() (+15 more)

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
Cohesion: 0.13
Nodes (51): buildFallbackPostCopy(), applyCutSuggestions(), findProtectedOverlap(), retainedSegments(), selectQuietCuts(), setupEditor(), applyCameraPreview(), applyHistorySnapshot() (+43 more)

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

### Community 333 - "callRuntimeCallbacks"
Cohesion: 0.28
Nodes (9): addOnPostRun(), addOnPreRun(), callRuntimeCallbacks(), initRuntime(), postRun(), preRun(), run(), doRun() (+1 more)

### Community 334 - "editor.js"
Cohesion: 0.12
Nodes (18): motionScript(), patterns, buildMusicBrief(), extractTrendingSounds(), recommendSongs(), clampMusicOffset(), computeWaveformBars(), formatSongTimestamp() (+10 more)

### Community 355 - "batch-packs.js"
Cohesion: 0.40
Nodes (4): button, links, selection, urls

### Community 357 - "X"
Cohesion: 0.04
Nodes (78): $1(), AD(), ag(), aH(), aM(), An(), Ao(), aS() (+70 more)

### Community 359 - "review.js"
Cohesion: 0.40
Nodes (3): notes, params, video

### Community 362 - "getEnvStrings"
Cohesion: 0.40
Nodes (5): _environ_get(), _environ_sizes_get(), getEnvStrings(), getExecutableName(), stringToAscii()

## Knowledge Gaps
- **5 isolated node(s):** `RFC-6902`, `RFC-6902`, `FlateErrorCode`, `FFFSType`, `RFC-1951`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 2050 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **46 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `ns()` connect `gt` to `three.min.js`?**
  _High betweenness centrality (0.382) - this node is a cross-community bridge._
- **Are the 7 inferred relationships involving `setupEditor()` (e.g. with `applyStressTestEdit()` and `performRedo()`) actually correct?**
  _`setupEditor()` has 7 INFERRED edges - model-reasoned connections that need verification._
- **What connects `RFC-6902`, `RFC-6902`, `FlateErrorCode` to the rest of the system?**
  _5 weakly-connected nodes found - possible missing edges._
- **Should `test` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._
- **Why does `renderHistory()` connect `reel-dashboard.js` to `gt`?**
  _High betweenness centrality (0.382) - this node is a cross-community bridge._
- **Should `pattern-atlas/runtime/generated/agent-runner.bundle.js` be split into smaller, more focused modules?**
  _Cohesion score 0.004206720803091193 - nodes in this community are weakly interconnected._
- **Why does `draw()` connect `gt` to `reel-dashboard.js`?**
  _High betweenness centrality (0.382) - this node is a cross-community bridge._