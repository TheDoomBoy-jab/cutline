# Graph Report - cutline-insights.WX00b4  (2026-12-02)

## Corpus Check
- 202 files · ~260,272 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 31 file(s) not represented in the graph (top: .css 12, (none) 9, .woff2 6)

## Summary
- 8032 nodes · 17986 edges · 191 communities (150 shown, 41 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 625 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `9c27b281`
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
- creator-studio/live-insights.js
- Lt
- vt
- creator-studio/runtime/runner.js
- WV
- pattern-atlas/runtime/runner.js
- invoke
- tn
- environment
- ri
- server.mjs
- parse
- WV
- yt
- ue
- concat
- creator-studio/runtime/kernel.js
- pattern-atlas/runtime/kernel.js
- Pe
- X
- Ar
- check
- _tryToStartAnother
- check
- i
- sn
- Pe
- ProviderError
- Ne
- Pt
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
- concat
- ai
- fetch
- call
- HoconParser
- instagram.js
- HoconParser
- ffmpeg-core.js
- ct
- Jt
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
- _remapForProject
- batch-ui.js
- P
- bt
- ds
- generate
- _streamIterator
- setSpanAttributes
- getClaims
- t
- _streamIterator
- I
- iN
- transform
- motion.js
- batch-service/package.json
- ge
- ToolSandbox
- creator-studio/runtime/cruse-render.js
- _remapForProject
- ri
- configure.mjs
- invocationParams
- makeRequest
- makeRequest
- generate
- transform
- streamEvents
- streamEvents
- getNumTokens
- McpClient
- TraceBus
- _identifyingParams
- _strftime
- log
- stream
- _identifyingParams
- stream
- studio-interactions.js
- X
- configure-reel-worker.mjs
- constructor
- _debug
- n
- instagram-account-session.js
- reviews
- send
- X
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
- .constructor
- assert
- updateRun
- creator-studio/runtime/generated/sly_data.gen.mjs
- intArrayFromString
- pattern-atlas/runtime/generated/sly_data.gen.mjs
- [Symbol.for("nodejs.util.inspect.custom")]
- [Symbol.for("nodejs.util.inspect.custom")]
- T
- oi
- pattern-atlas/runtime/turn-status.js
- creator-studio/vercel.json
- pattern-atlas/vercel.json
- callRuntimeCallbacks
- FlateErrorCode
- Ye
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
8. `ue()` - 67 edges
9. `ue()` - 67 edges
10. `J()` - 66 edges

## Surprising Connections (you probably didn't know these)
- `gt()` --indirect_call--> `j()`  [INFERRED]
  creator-studio/gentle-rain/vendor/three.min.js → creator-studio/vendor/framer-motion-14.14.0/dom-mini.js
- `config()` --calls--> `handler()`  [EXTRACTED]
  tests/vault-config.test.mjs → creator-studio/api/vault.js
- `qr()` --indirect_call--> `jr()`  [INFERRED]
  creator-studio/gentle-rain/vendor/three.min.js → creator-studio/vendor/supabase/supabase.js
- `qr()` --indirect_call--> `Xr()`  [INFERRED]
  creator-studio/gentle-rain/vendor/three.min.js → creator-studio/vendor/supabase/supabase.js
- `xi()` --indirect_call--> `zi()`  [INFERRED]
  creator-studio/gentle-rain/vendor/three.min.js → creator-studio/vendor/supabase/supabase.js

## Import Cycles
- None detected.

## Communities (191 total, 41 thin omitted)

### Community 0 - "test"
Cohesion: 0.08
Nodes (24): jobs, test, node, name, on, pull_request, push, workflow_dispatch (+16 more)

### Community 1 - "pattern-atlas/runtime/generated/agent-runner.bundle.js"
Cohesion: 0.00
Nodes (190): _2(), $7(), A_(), a9(), Aa(), addHandler(), addNode(), addTags() (+182 more)

### Community 2 - "package.json"
Cohesion: 0.20
Nodes (9): name, private, scripts, configure, dev, dev:atlas, instagram:draft, test (+1 more)

### Community 3 - "creator-studio/runtime/generated/agent-runner.bundle.js"
Cohesion: 0.00
Nodes (190): _2(), $7(), A_(), a9(), addHandler(), addNode(), addTags(), annotationQueues() (+182 more)

### Community 5 - "St"
Cohesion: 0.07
Nodes (73): _addChildRun(), _addRunToRunMap(), Br(), _createRunForChainStart(), _createRunForChatModelStart(), _createRunForLLMStart(), _createRunForRetrieverStart(), _createRunForToolStart() (+65 more)

### Community 6 - "en"
Cohesion: 0.04
Nodes (28): Ao, bo, ci, clone(), Co, Da, en, Ga (+20 more)

### Community 7 - "St"
Cohesion: 0.08
Nodes (66): _addChildRun(), _addRunToRunMap(), Br(), _createRunForChainStart(), _createRunForChatModelStart(), _createRunForLLMStart(), _createRunForRetrieverStart(), _createRunForToolStart() (+58 more)

### Community 8 - "creator-studio/runtime/ui.js"
Cohesion: 0.08
Nodes (58): setActionWindowPrompt(), canUseByokCookie(), clearTabByokSetup(), deleteByokProfile(), emptyStore(), getSelectedByokProfile(), guessByokProfileName(), loadByokStore() (+50 more)

### Community 9 - "pattern-atlas/runtime/ui.js"
Cohesion: 0.08
Nodes (58): setActionWindowPrompt(), canUseByokCookie(), clearTabByokSetup(), deleteByokProfile(), emptyStore(), getSelectedByokProfile(), guessByokProfileName(), loadByokStore() (+50 more)

### Community 10 - "three.min.js"
Cohesion: 0.02
Nodes (108): _allocateTargets(), ao(), _applyPMREM(), as(), Ba, bind(), bindSkeletons(), _blur() (+100 more)

### Community 11 - "creator-studio/runtime/action-transport.js"
Cohesion: 0.08
Nodes (42): ActionBridgeClient, discoverRemoteActions(), loadActionModule(), openActionWindow(), registerRemoteActions(), reviewActions(), sameOriginAsset(), serveActionBridge() (+34 more)

### Community 12 - "pattern-atlas/runtime/action-transport.js"
Cohesion: 0.08
Nodes (43): ActionBridgeClient, discoverRemoteActions(), loadActionModule(), openActionWindow(), registerRemoteActions(), reviewActions(), sameOriginAsset(), serveActionBridge() (+35 more)

### Community 13 - "bt"
Cohesion: 0.06
Nodes (70): ane(), Are(), bt(), cne(), da(), De(), dne(), Dp() (+62 more)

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
Nodes (157): abort(), aborted(), _addChatCompletion(), _addMessage(), _addRun(), adminAPIKeyAuth(), adoptRequestHeaders(), apiKeyAuth() (+149 more)

### Community 18 - "list"
Cohesion: 0.02
Nodes (155): _3(), _8(), a8(), ab(), Az(), b3(), Bb(), bh() (+147 more)

### Community 19 - "Ae"
Cohesion: 0.05
Nodes (43): Ae(), aV(), bZ(), Dz(), eZ(), fz(), g9(), ga() (+35 more)

### Community 20 - "list"
Cohesion: 0.03
Nodes (142): _3(), _8(), a8(), Aae(), ab(), activate(), Az(), b3() (+134 more)

### Community 21 - "h"
Cohesion: 0.03
Nodes (132): abort(), aborted(), _addChatCompletion(), _addMessage(), _addRun(), adoptRequestHeaders(), assertRequest(), authorizePlannedRequest() (+124 more)

### Community 22 - "Ce"
Cohesion: 0.03
Nodes (11): Ce, r(), hh, ia, qn, $s, se, sh (+3 more)

### Community 23 - "creator-studio/live-insights.js"
Cohesion: 0.05
Nodes (75): accounts(), activate(), element(), format(), records, refresh(), render(), schedule() (+67 more)

### Community 24 - "Lt"
Cohesion: 0.02
Nodes (15): Ea(), ec, hs, je, jn(), Lo, Lt, rh (+7 more)

### Community 25 - "vt"
Cohesion: 0.03
Nodes (7): bl, dc, eh, Oo, Rs, Vs, vt

### Community 26 - "creator-studio/runtime/runner.js"
Cohesion: 0.11
Nodes (40): actionContext(), proposalRefs(), agentPresentationContext(), canonical(), consolidateIntakePresentations(), isPresentation(), kinds, normalizePresentation() (+32 more)

### Community 27 - "WV"
Cohesion: 0.05
Nodes (49): _4(), AX(), B2(), bre(), BV(), bX(), Ck(), d4() (+41 more)

### Community 28 - "pattern-atlas/runtime/runner.js"
Cohesion: 0.13
Nodes (36): agentPresentationContext(), canonical(), consolidateIntakePresentations(), isPresentation(), kinds, normalizePresentation(), object(), parseAgentResponse() (+28 more)

### Community 29 - "invoke"
Cohesion: 0.24
Nodes (16): batch(), _batchWithConfig(), bp(), _callWithConfig(), _getOptionsList(), invoke(), _mergeConfig(), _patchConfigForRetry() (+8 more)

### Community 30 - "tn"
Cohesion: 0.03
Nodes (16): _a, Do, dt(), $e(), fl, Fo, gl, Ho (+8 more)

### Community 31 - "environment"
Cohesion: 0.06
Nodes (34): build, depends_on, environment, ports, restart, volumes, context, dockerfile (+26 more)

### Community 32 - "ri"
Cohesion: 0.05
Nodes (46): append(), bc(), Bj(), By(), catchall(), clone(), describe(), e9() (+38 more)

### Community 33 - "server.mjs"
Cohesion: 0.08
Nodes (22): createBatchHandler(), send(), upload(), view(), filePath(), secretDigest(), active, admin (+14 more)

### Community 34 - "parse"
Cohesion: 0.05
Nodes (42): asResponse(), bie(), Bs(), catch(), cV(), eae(), finally(), gD() (+34 more)

### Community 35 - "WV"
Cohesion: 0.05
Nodes (47): _4(), AX(), B2(), bre(), BV(), bX(), Ck(), d4() (+39 more)

### Community 36 - "yt"
Cohesion: 0.04
Nodes (9): Aa, bt, gs, li(), Ra, rt, Tt, ys (+1 more)

### Community 37 - "ue"
Cohesion: 0.03
Nodes (115): addRunsToAnnotationQueue(), agentExists(), clonePublicDataset(), createAnnotationQueue(), createCommit(), _createCommitTags(), createComparativeExperiment(), createDataset() (+107 more)

### Community 38 - "concat"
Cohesion: 0.09
Nodes (28): Aw(), _callerHeaders(), concat(), dG(), Du(), eB(), fg(), fromRunLogPatch() (+20 more)

### Community 39 - "creator-studio/runtime/kernel.js"
Cohesion: 0.14
Nodes (22): agent_names(), classify_tool(), _contains(), find_front_man(), _get(), is_external_agent(), is_mcp_ref(), _spec_for() (+14 more)

### Community 40 - "pattern-atlas/runtime/kernel.js"
Cohesion: 0.14
Nodes (22): agent_names(), classify_tool(), _contains(), find_front_man(), _get(), is_external_agent(), is_mcp_ref(), _spec_for() (+14 more)

### Community 41 - "Pe"
Cohesion: 0.09
Nodes (40): a5(), Af(), aJ(), CD(), cJ(), $D(), dJ(), ej() (+32 more)

### Community 42 - "X"
Cohesion: 0.04
Nodes (73): ate(), attach(), Bae(), Bse(), bue(), BW(), c4(), CF() (+65 more)

### Community 43 - "Ar"
Cohesion: 0.11
Nodes (18): add(), addAll(), Ar(), bU(), concurrency(), HM(), _initializeIntervalIfNeeded(), _isIntervalPaused() (+10 more)

### Community 44 - "check"
Cohesion: 0.04
Nodes (68): _addCheck(), aee(), bA(), base64(), base64url(), Bf(), check(), cidr() (+60 more)

### Community 45 - "_tryToStartAnother"
Cohesion: 0.09
Nodes (24): add(), addAll(), Ar(), bU(), concurrency(), ensureReader(), HM(), _initializeIntervalIfNeeded() (+16 more)

### Community 46 - "check"
Cohesion: 0.04
Nodes (74): _addCheck(), aee(), bA(), base64(), base64url(), Bf(), check(), cidr() (+66 more)

### Community 47 - "i"
Cohesion: 0.04
Nodes (26): cl, t(), s(), G(), H(), O(), U(), z() (+18 more)

### Community 48 - "sn"
Cohesion: 0.05
Nodes (11): ac, an, cn, dn, fn, hn, ln, on (+3 more)

### Community 49 - "Pe"
Cohesion: 0.08
Nodes (44): a5(), Af(), aJ(), CD(), cJ(), $D(), dJ(), Dy() (+36 more)

### Community 50 - "ProviderError"
Cohesion: 0.14
Nodes (8): hostOf(), runAgentLangChain(), textOf(), ProviderError, hostOf(), runAgentLangChain(), textOf(), ProviderError

### Community 52 - "Pt"
Cohesion: 0.07
Nodes (5): jt(), Mh, Pt, Bt(), Nt()

### Community 53 - "updateRun"
Cohesion: 0.06
Nodes (58): _applyReplicaWorkspace(), awaitPendingTraceBatches(), batchIngestRuns(), _canBatchFeedback(), _checkFeedbackSessionId(), _cloneCurrentOTELContext(), cQ(), createFeedback() (+50 more)

### Community 54 - "TurnControl"
Cohesion: 0.15
Nodes (4): AsyncEventQueue, createTurnEventStream(), preview(), TurnControl

### Community 55 - "TurnControl"
Cohesion: 0.15
Nodes (4): AsyncEventQueue, createTurnEventStream(), preview(), TurnControl

### Community 56 - "invoke"
Cohesion: 0.24
Nodes (16): batch(), _batchWithConfig(), bp(), _callWithConfig(), _getOptionsList(), invoke(), _mergeConfig(), _patchConfigForRetry() (+8 more)

### Community 57 - "gt"
Cohesion: 0.05
Nodes (46): bi(), bs, ei, Ei(), Et, fi(), gi(), C() (+38 more)

### Community 58 - "parse"
Cohesion: 0.03
Nodes (67): Aae(), asResponse(), bie(), Bj(), boe(), Bs(), ca(), catch() (+59 more)

### Community 60 - "app.js"
Cohesion: 0.05
Nodes (63): exec, input, options, reviewStoredVideo(), videoPacketDuration(), analyzeAudio(), analyzeFrames(), analyzeLevels() (+55 more)

### Community 61 - "normalizeModelName"
Cohesion: 0.20
Nodes (8): InUseLine, browserMockCompletion(), hostOf(), isMockResponse(), LlmClient, assertModelForRouter(), isPlaceholderModel(), normalizeModelName()

### Community 62 - "Kn"
Cohesion: 0.07
Nodes (4): fs, Kn, oi(), qc

### Community 63 - "parseObject"
Cohesion: 0.06
Nodes (11): Ah, fa, fh, $l, parseObject(), tc, Ts, Wl (+3 more)

### Community 64 - "normalizeModelName"
Cohesion: 0.20
Nodes (8): InUseLine, browserMockCompletion(), hostOf(), isMockResponse(), LlmClient, assertModelForRouter(), isPlaceholderModel(), normalizeModelName()

### Community 65 - "dom-mini.js"
Cohesion: 0.15
Nodes (9): e(), et(), j(), nt(), p(), q(), v(), W() (+1 more)

### Community 66 - "browser.js"
Cohesion: 0.04
Nodes (34): AsyncDecompress(), AsyncDeflate(), AsyncGunzip(), AsyncGzip(), AsyncInflate(), AsyncUnzipInflate(), AsyncUnzlib(), AsyncZipDeflate() (+26 more)

### Community 67 - "concat"
Cohesion: 0.06
Nodes (43): accept(), Aw(), boe(), ca(), concat(), dG(), downloadRecording(), Du() (+35 more)

### Community 68 - "ai"
Cohesion: 0.06
Nodes (8): n(), Jl, kl, parseShapes(), Ql, vl(), Yl, zl

### Community 69 - "fetch"
Cohesion: 0.04
Nodes (65): accept(), _addVersion(), B4(), bL(), c$(), CI(), configure(), _configureSync() (+57 more)

### Community 70 - "call"
Cohesion: 0.04
Nodes (61): applyCurrentAuthHeaders(), b5(), bG(), bk(), bue(), c7(), call(), callWithOptions() (+53 more)

### Community 72 - "instagram.js"
Cohesion: 0.10
Nodes (45): cleanUrl(), handler(), metrics, handler(), handler(), handler(), handler(), handler() (+37 more)

### Community 74 - "ffmpeg-core.js"
Cohesion: 0.04
Nodes (36): bigintToI53Checked(), doCallback(), done(), doReadv(), doWritev(), _emscripten_asm_const_int(), exec(), exitJS() (+28 more)

### Community 75 - "ct"
Cohesion: 0.10
Nodes (5): ct(), Es, i(), sc, yn()

### Community 76 - "Jt"
Cohesion: 0.06
Nodes (3): ai, Jt, re

### Community 78 - "constructor"
Cohesion: 0.03
Nodes (79): _addVersion(), aQ(), asTool(), B4(), bindTools(), bL(), c$(), c2() (+71 more)

### Community 81 - "upload-page.mjs"
Cohesion: 0.23
Nodes (12): api(), download(), enqueue(), files, json(), progress, refresh(), start (+4 more)

### Community 83 - "us"
Cohesion: 0.07
Nodes (15): cs, v(), S(), y(), Jn, la, g(), pi() (+7 more)

### Community 88 - "respond"
Cohesion: 0.13
Nodes (18): handler(), metrics, handler(), readJsonBody(), getWindsorKey(), openVault(), db(), vaultConfig() (+10 more)

### Community 91 - "TraceBus"
Cohesion: 0.13
Nodes (6): assertNoExternalImports(), ToolSandbox, verifyIntegrity(), TraceBus, trustedPolicy(), trustedScriptUrl()

### Community 92 - "creator-studio/site.js"
Cohesion: 0.15
Nodes (13): askPeerConsent(), validatePeerRequest(), addReceipt(), getReceipts(), receipts, emptyReceipts, entries, ledger (+5 more)

### Community 94 - "worker.js"
Cohesion: 0.06
Nodes (11): FFmpeg, CORE_URL, CORE_VERSION, FFMessageType, MIME_TYPE_JAVASCRIPT, MIME_TYPE_WASM, ERROR_IMPORT_FAILURE, ERROR_NOT_LOADED (+3 more)

### Community 98 - "supabase.js"
Cohesion: 0.01
Nodes (96): add(), an(), appendParams(), applyTransformOptsToQuery(), assertFieldSize(), At(), _binaryDecode(), binaryEncode() (+88 more)

### Community 99 - "Ae"
Cohesion: 0.05
Nodes (44): Ae(), aV(), bZ(), cH(), Dz(), eZ(), fz(), g9() (+36 more)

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
Cohesion: 0.04
Nodes (8): Al, dl, el, Ll, ml, Ml(), Rl, Tl()

### Community 106 - "_remapForProject"
Cohesion: 0.11
Nodes (20): _attachmentsToPatch(), _convertToCreate(), d2(), ete(), f2(), fc(), IX(), kX() (+12 more)

### Community 107 - "batch-ui.js"
Cohesion: 0.16
Nodes (10): openJobs(), setupBatchReview(), renderLibrary(), compareReviews(), number(), opening(), setupReviewComparison(), render() (+2 more)

### Community 108 - "P"
Cohesion: 0.07
Nodes (94): _acquireLock(), _adminDeletePasskey(), _adminListPasskeys(), _approveAuthorization(), _authenticate(), Bi(), _challenge(), _challengeAndVerify() (+86 more)

### Community 109 - "bt"
Cohesion: 0.05
Nodes (71): ane(), Are(), bt(), cne(), da(), De(), Df(), dne() (+63 more)

### Community 110 - "ds"
Cohesion: 0.19
Nodes (7): ds(), F(), G(), k(), V(), z(), jo

### Community 111 - "generate"
Cohesion: 0.22
Nodes (16): _combineCallOptions(), completionWithRetry(), _convertCompletionsDeltaToBaseMessageChunk(), _convertCompletionsMessageToBaseMessage(), edit(), generate(), generatePrompt(), getLsParams() (+8 more)

### Community 112 - "_streamIterator"
Cohesion: 0.22
Nodes (14): _combineLLMOutput(), _convertInputToPromptValue(), _filterInvocationParamsForTracing(), Fu(), _generateCached(), _generateUncached(), _getCallOptionsForTracing(), _getInvocationParamsForTracing() (+6 more)

### Community 113 - "setSpanAttributes"
Cohesion: 0.18
Nodes (13): createSpanForRun(), exportBatch(), extractModelName(), extractUnifiedRunTokens(), finishSpanSetup(), getUnifiedRunTokens(), i7(), o7() (+5 more)

### Community 114 - "getClaims"
Cohesion: 0.25
Nodes (9): ai(), fetchJwk(), getClaims(), ii(), kr(), Rr(), Tr(), wr() (+1 more)

### Community 115 - "t"
Cohesion: 0.06
Nodes (46): ar(), bn(), cn(), createBucket(), createIndex(), createSignedUploadUrl(), createSignedUrl(), createSignedUrls() (+38 more)

### Community 116 - "_streamIterator"
Cohesion: 0.22
Nodes (14): _combineLLMOutput(), _convertInputToPromptValue(), _filterInvocationParamsForTracing(), Fu(), _generateCached(), _generateUncached(), _getCallOptionsForTracing(), _getInvocationParamsForTracing() (+6 more)

### Community 118 - "iN"
Cohesion: 0.15
Nodes (15): Dae(), gae(), hae(), Im(), iN(), KZ(), Lae(), Mae() (+7 more)

### Community 119 - "transform"
Cohesion: 0.18
Nodes (12): _baseMessageContentToString(), _baseMessageToString(), _concatOutputChunks(), _diff(), k2(), parsePartialResult(), parseResult(), parseResultWithPrompt() (+4 more)

### Community 120 - "motion.js"
Cohesion: 0.33
Nodes (4): chapterObserver, chapters, reduced, tags

### Community 121 - "batch-service/package.json"
Cohesion: 0.20
Nodes (10): dependencies, kafkajs@2.2.4, engines, node, name, private, scripts, start (+2 more)

### Community 123 - "ToolSandbox"
Cohesion: 0.27
Nodes (5): assertNoExternalImports(), ToolSandbox, verifyIntegrity(), trustedPolicy(), trustedScriptUrl()

### Community 124 - "creator-studio/runtime/cruse-render.js"
Cohesion: 0.39
Nodes (11): dropContent, htmlTags, inline(), node(), PRESENTATION_CSS, renderChart(), renderMarkdown(), renderRichComponent() (+3 more)

### Community 125 - "_remapForProject"
Cohesion: 0.12
Nodes (18): _attachmentsToPatch(), _convertToCreate(), d2(), ete(), f2(), IX(), kX(), OX() (+10 more)

### Community 126 - "ri"
Cohesion: 0.05
Nodes (40): append(), bc(), By(), catchall(), clone(), describe(), e9(), EP() (+32 more)

### Community 127 - "configure.mjs"
Cohesion: 0.18
Nodes (10): atlasNetwork, atlasPath, config, currentManifest, manifestPath, network, peer, peerTool (+2 more)

### Community 128 - "invocationParams"
Cohesion: 0.33
Nodes (11): _combineCallOptions(), completionWithRetry(), _convertCompletionsDeltaToBaseMessageChunk(), getLsParams(), _getReasoningParams(), _getResponseFormat(), invocationParams(), _streamChatModelEvents() (+3 more)

### Community 129 - "makeRequest"
Cohesion: 0.03
Nodes (90): adminAPIKeyAuth(), apiKeyAuth(), authHeaders(), Ay(), b5(), bG(), buildHeaders(), buildRequest() (+82 more)

### Community 130 - "makeRequest"
Cohesion: 0.06
Nodes (44): Ay(), c2(), calculateDefaultRetryTimeoutMillis(), cM(), CN(), e5(), fi(), fromSSEResponse() (+36 more)

### Community 131 - "generate"
Cohesion: 0.24
Nodes (11): _convertCompletionsMessageToBaseMessage(), dK(), edit(), generate(), generatePrompt(), _getEstimatedTokenCountFromPrompt(), getNumTokens(), _getNumTokensFromGenerations() (+3 more)

### Community 132 - "transform"
Cohesion: 0.25
Nodes (8): _baseMessageContentToString(), _baseMessageToString(), _concatOutputChunks(), _diff(), k2(), transform(), _transformStreamWithConfig(), yv()

### Community 133 - "streamEvents"
Cohesion: 0.29
Nodes (7): getGraph(), getName(), _separateRunnableConfigFromCallOptions(), _separateRunnableConfigFromCallOptionsCompat(), streamEvents(), _streamEventsV1(), streamV2()

### Community 134 - "streamEvents"
Cohesion: 0.29
Nodes (7): getGraph(), getName(), _separateRunnableConfigFromCallOptions(), _separateRunnableConfigFromCallOptionsCompat(), streamEvents(), _streamEventsV1(), streamV2()

### Community 135 - "getNumTokens"
Cohesion: 0.47
Nodes (6): dK(), _getEstimatedTokenCountFromPrompt(), getNumTokens(), _getNumTokensFromGenerations(), getNumTokensFromMessages(), uN()

### Community 136 - "McpClient"
Cohesion: 0.38
Nodes (4): hostOf(), McpClient, parseMaybeSse(), readJsonRpcResponse()

### Community 139 - "_identifyingParams"
Cohesion: 0.47
Nodes (6): ensureStarted(), _getSerializedCacheKeyParametersForCall(), _identifyingParams(), _llmType(), _modelType(), serialize()

### Community 140 - "_strftime"
Cohesion: 0.16
Nodes (15): addDays(), arraySum(), __gmtime_js(), isLeapYear(), __localtime_js(), __mktime_js(), readI53FromI64(), _strftime() (+7 more)

### Community 141 - "log"
Cohesion: 0.07
Nodes (53): _cancelPendingDisconnect(), channel(), clearHeartbeats(), connect(), connectionState(), connectWithFallback(), disconnect(), flushSendBuffer() (+45 more)

### Community 142 - "stream"
Cohesion: 0.33
Nodes (4): stream(), r(), streamLog(), u1()

### Community 143 - "_identifyingParams"
Cohesion: 0.47
Nodes (6): ensureStarted(), _getSerializedCacheKeyParametersForCall(), _identifyingParams(), _llmType(), _modelType(), serialize()

### Community 144 - "stream"
Cohesion: 0.33
Nodes (4): stream(), r(), streamLog(), u1()

### Community 145 - "studio-interactions.js"
Cohesion: 0.20
Nodes (6): cursor, finePointer, nameInput, nameLabel, reducedMotion, running

### Community 147 - "X"
Cohesion: 0.04
Nodes (79): $1(), AD(), ag(), aH(), aM(), An(), Ao(), aS() (+71 more)

### Community 153 - "constructor"
Cohesion: 0.07
Nodes (29): constructor(), decorateFetch(), fe(), from(), _getPayloadRecords(), Gn(), _handleTokenChanged(), _initializeOptions() (+21 more)

### Community 155 - "_debug"
Cohesion: 0.10
Nodes (36): _autoRefreshTokenTick(), _callRefreshToken(), ci(), _debug(), dispose(), ee(), _emitInitialSession(), g() (+28 more)

### Community 156 - "n"
Cohesion: 0.11
Nodes (24): Br(), clone(), Cr(), ei(), invoke(), ji(), n(), c() (+16 more)

### Community 158 - "reviews"
Cohesion: 0.50
Nodes (3): reviews, path_filters, profile

### Community 159 - "send"
Cohesion: 0.08
Nodes (30): ajax(), batchSend(), cancelRefEvent(), cancelTimeout(), canPush(), close(), closeAndRetry(), destroy() (+22 more)

### Community 160 - "X"
Cohesion: 0.04
Nodes (51): Aa(), activate(), ate(), attach(), Bae(), Bse(), c4(), CF() (+43 more)

### Community 166 - "learning-policy.js"
Cohesion: 0.17
Nodes (17): HOUR, addOutcome(), addOutcomes(), commitBatchWithSnapshot(), createPolicy(), newInstagramOutcomes(), parseOutcomes(), recommend() (+9 more)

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
Cohesion: 0.14
Nodes (29): exportFilter(), retainedSegments(), selectQuietCuts(), suggestCuts(), setupEditor(), charts(), encode(), followCuts() (+21 more)

### Community 184 - "kG"
Cohesion: 0.67
Nodes (7): kG(), a(), i(), n(), o(), s(), u()

### Community 186 - "refreshJobs"
Cohesion: 0.70
Nodes (4): panel, refresh(), refreshJobs(), request()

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
Cohesion: 0.06
Nodes (58): _applyReplicaWorkspace(), batchIngestRuns(), _canBatchFeedback(), _checkFeedbackSessionId(), _cloneCurrentOTELContext(), cQ(), createFeedback(), _createMultipartStream() (+50 more)

### Community 210 - "intArrayFromString"
Cohesion: 0.17
Nodes (9): _getnameinfo(), intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToNewUTF8(), stringToUTF8(), stringToUTF8Array(), ___syscall_getdents64() (+1 more)

### Community 226 - "[Symbol.for("nodejs.util.inspect.custom")]"
Cohesion: 0.50
Nodes (4): [Symbol.for("nodejs.util.inspect.custom")](), toString(), yG(), r()

### Community 233 - "[Symbol.for("nodejs.util.inspect.custom")]"
Cohesion: 0.50
Nodes (4): [Symbol.for("nodejs.util.inspect.custom")](), toString(), yG(), r()

### Community 265 - "oi"
Cohesion: 0.06
Nodes (40): aQ(), asTool(), bindTools(), Cc(), _convertChatOpenAIToolToCompletionsTool(), Dae(), fetchWithTimeout(), FT() (+32 more)

### Community 329 - "pattern-atlas/runtime/turn-status.js"
Cohesion: 0.83
Nodes (3): concise(), humanize(), statusTextForEvent()

### Community 333 - "callRuntimeCallbacks"
Cohesion: 0.28
Nodes (9): addOnPostRun(), addOnPreRun(), callRuntimeCallbacks(), initRuntime(), postRun(), preRun(), run(), doRun() (+1 more)

### Community 345 - "Ye"
Cohesion: 0.47
Nodes (6): onJoinPayload(), onLeavePayload(), Qe(), transformState(), Xe(), Ye()

### Community 355 - "batch-packs.js"
Cohesion: 0.40
Nodes (4): button, links, selection, urls

### Community 357 - "X"
Cohesion: 0.03
Nodes (97): $1(), AD(), ag(), aH(), aM(), An(), Ao(), applyCurrentAuthHeaders() (+89 more)

### Community 359 - "review.js"
Cohesion: 0.40
Nodes (3): notes, params, video

### Community 362 - "getEnvStrings"
Cohesion: 0.40
Nodes (5): _environ_get(), _environ_sizes_get(), getEnvStrings(), getExecutableName(), stringToAscii()

## Knowledge Gaps
- **5 isolated node(s):** `RFC-6902`, `RFC-6902`, `FlateErrorCode`, `FFFSType`, `RFC-1951`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 1970 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **41 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `et()` connect `dom-mini.js` to `browser.js`?**
  _High betweenness centrality (0.362) - this node is a cross-community bridge._
- **What connects `RFC-6902`, `RFC-6902`, `FlateErrorCode` to the rest of the system?**
  _5 weakly-connected nodes found - possible missing edges._
- **Should `test` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._
- **Why does `gt()` connect `gt` to `dom-mini.js`, `yt`, `en`, `three.min.js`, `ds`, `i`, `us`, `n`, `tn`?**
  _High betweenness centrality (0.352) - this node is a cross-community bridge._
- **Should `pattern-atlas/runtime/generated/agent-runner.bundle.js` be split into smaller, more focused modules?**
  _Cohesion score 0.004267315567689477 - nodes in this community are weakly interconnected._
- **Should `creator-studio/runtime/generated/agent-runner.bundle.js` be split into smaller, more focused modules?**
  _Cohesion score 0.004276100291823 - nodes in this community are weakly interconnected._
- **Should `St` be split into smaller, more focused modules?**
  _Cohesion score 0.06627175120325805 - nodes in this community are weakly interconnected._