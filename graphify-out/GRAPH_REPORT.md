# Graph Report - cutline-insights.WX00b4  (2026-12-02)

## Corpus Check
- 200 files · ~259,603 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 31 file(s) not represented in the graph (top: .css 12, (none) 9, .woff2 6)

## Summary
- 8022 nodes · 17964 edges · 197 communities (153 shown, 44 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 625 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `6ea68044`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- test
- pattern-atlas/runtime/generated/agent-runner.bundle.js
- package.json
- creator-studio/runtime/generated/agent-runner.bundle.js
- bridge-actions.js
- St
- bt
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
- clone
- server.mjs
- parse
- WV
- yt
- ue
- be
- creator-studio/runtime/kernel.js
- pattern-atlas/runtime/kernel.js
- Pe
- Pe
- _tryToStartAnother
- check
- _tryToStartAnother
- check
- i
- sn
- .setAttribute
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
- batch-review.js
- normalizeModelName
- _remapForProject
- Kn
- normalizeModelName
- dom-mini.js
- browser.js
- concat
- ai
- constructor
- parseObject
- HoconParser
- instagram.js
- HoconParser
- ffmpeg-core.js
- w5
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
- creator-studio/runtime/form-actions.js
- ref_node_assert
- zl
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
- re
- batch-ui.js
- P
- xe
- ds
- Ar
- ri
- setSpanAttributes
- getClaims
- t
- Are
- I
- deflate
- finish.js
- motion.js
- batch-service/package.json
- bc
- ToolSandbox
- creator-studio/runtime/cruse-render.js
- invocationParams
- configure.mjs
- _generateUncached
- qr
- makeRequest
- makeRequest
- l4
- inflate
- transform
- streamEvents
- generate
- McpClient
- TraceBus
- _identifyingParams
- _strftime
- log
- stream
- jo
- studio-interactions.js
- qo
- X
- configure-reel-worker.mjs
- decompress
- ZipPassThrough
- constructor
- ri
- _debug
- n
- reviews
- send
- fetch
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
- Ze
- pattern-atlas/runtime/generated/sly_data.gen.mjs
- [Symbol.for("nodejs.util.inspect.custom")]
- [Symbol.for("nodejs.util.inspect.custom")]
- T
- jz
- pattern-atlas/runtime/turn-status.js
- creator-studio/vercel.json
- pattern-atlas/vercel.json
- callRuntimeCallbacks
- oi
- FlateErrorCode
- Ye
- creator-studio/package.json
- batch-packs.js
- X
- review.js
- getEnvStrings
- app.js
- creator-studio/runtime/turn-status.js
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
- `setup()` --calls--> `configFromEnv()`  [EXTRACTED]
  tests/instagram-account-reels.test.mjs → creator-studio/api/_lib/instagram.js
- `setup()` --calls--> `seal()`  [EXTRACTED]
  tests/instagram-account-reels.test.mjs → creator-studio/api/_lib/instagram.js
- `qr()` --indirect_call--> `jr()`  [INFERRED]
  creator-studio/gentle-rain/vendor/three.min.js → creator-studio/vendor/supabase/supabase.js

## Import Cycles
- None detected.

## Communities (197 total, 44 thin omitted)

### Community 0 - "test"
Cohesion: 0.08
Nodes (24): jobs, test, node, name, on, pull_request, push, workflow_dispatch (+16 more)

### Community 1 - "pattern-atlas/runtime/generated/agent-runner.bundle.js"
Cohesion: 0.00
Nodes (180): _2(), A_(), a9(), addHandler(), addNode(), addTags(), annotationQueues(), assign() (+172 more)

### Community 2 - "package.json"
Cohesion: 0.20
Nodes (9): name, private, scripts, configure, dev, dev:atlas, instagram:draft, test (+1 more)

### Community 3 - "creator-studio/runtime/generated/agent-runner.bundle.js"
Cohesion: 0.00
Nodes (215): _2(), $7(), A_(), a9(), Aa(), addHandler(), addNode(), addTags() (+207 more)

### Community 5 - "St"
Cohesion: 0.08
Nodes (66): _addChildRun(), _addRunToRunMap(), Br(), _createRunForChainStart(), _createRunForChatModelStart(), _createRunForLLMStart(), _createRunForRetrieverStart(), _createRunForToolStart() (+58 more)

### Community 6 - "bt"
Cohesion: 0.12
Nodes (29): ane(), bt(), cne(), dne(), Dre(), ene(), fne(), fP() (+21 more)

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
Nodes (109): _allocateTargets(), ao(), _applyPMREM(), as(), Ba, bind(), bindSkeletons(), _blur() (+101 more)

### Community 11 - "creator-studio/runtime/action-transport.js"
Cohesion: 0.11
Nodes (29): ActionBridgeClient, discoverRemoteActions(), loadActionModule(), openActionWindow(), registerRemoteActions(), reviewActions(), sameOriginAsset(), serveActionBridge() (+21 more)

### Community 12 - "pattern-atlas/runtime/action-transport.js"
Cohesion: 0.08
Nodes (43): ActionBridgeClient, discoverRemoteActions(), loadActionModule(), openActionWindow(), registerRemoteActions(), reviewActions(), sameOriginAsset(), serveActionBridge() (+35 more)

### Community 13 - "bt"
Cohesion: 0.06
Nodes (65): ane(), Are(), bt(), cne(), da(), De(), dne(), Dp() (+57 more)

### Community 14 - "ue"
Cohesion: 0.03
Nodes (126): addRunsToAnnotationQueue(), agentExists(), _canBatchFeedback(), _checkFeedbackSessionId(), clonePublicDataset(), createAnnotationQueue(), createCommit(), _createCommitTags() (+118 more)

### Community 15 - "creator-studio/runtime/engine.js"
Cohesion: 0.07
Nodes (21): interactionMessage(), ctx_chain(), Engine, hostOf(), isPublishedMockRouter(), isPublisherFundedRouter(), manifestAllowsPeer(), normOrigin() (+13 more)

### Community 16 - "pattern-atlas/runtime/engine.js"
Cohesion: 0.07
Nodes (21): interactionMessage(), ctx_chain(), Engine, hostOf(), isPublishedMockRouter(), isPublisherFundedRouter(), manifestAllowsPeer(), normOrigin() (+13 more)

### Community 17 - "h"
Cohesion: 0.02
Nodes (149): abort(), aborted(), _addChatCompletion(), _addMessage(), _addRun(), adoptRequestHeaders(), assertRequest(), authorizePlannedRequest() (+141 more)

### Community 18 - "list"
Cohesion: 0.02
Nodes (168): _3(), _8(), a8(), Aae(), ab(), activate(), Az(), b3() (+160 more)

### Community 19 - "Ae"
Cohesion: 0.04
Nodes (60): adminAPIKeyAuth(), Ae(), apiKeyAuth(), authHeaders(), boe(), buildHeaders(), buildRequest(), _buildWebSocketHeaders() (+52 more)

### Community 20 - "list"
Cohesion: 0.02
Nodes (160): _3(), _8(), a8(), ab(), activate(), Az(), b3(), Bb() (+152 more)

### Community 21 - "h"
Cohesion: 0.02
Nodes (142): abort(), aborted(), _addChatCompletion(), _addMessage(), _addRun(), adoptRequestHeaders(), assertRequest(), authorizePlannedRequest() (+134 more)

### Community 22 - "Ce"
Cohesion: 0.02
Nodes (11): Ce, ge, ia, qn, p(), $s, se, sh (+3 more)

### Community 23 - "creator-studio/live-insights.js"
Cohesion: 0.05
Nodes (76): call(), element(), format(), initialize(), load(), records, refresh(), render() (+68 more)

### Community 24 - "Lt"
Cohesion: 0.03
Nodes (12): hs, je, jn(), Lo, Lt, rh, update(), w() (+4 more)

### Community 25 - "vt"
Cohesion: 0.03
Nodes (7): bl, dc, dl, eh, Ml(), Oo, vt

### Community 26 - "creator-studio/runtime/runner.js"
Cohesion: 0.12
Nodes (38): actionContext(), proposalRefs(), agentPresentationContext(), canonical(), consolidateIntakePresentations(), isPresentation(), kinds, normalizePresentation() (+30 more)

### Community 27 - "WV"
Cohesion: 0.05
Nodes (47): _4(), AX(), B2(), bre(), BV(), bX(), Ck(), d4() (+39 more)

### Community 28 - "pattern-atlas/runtime/runner.js"
Cohesion: 0.13
Nodes (36): agentPresentationContext(), canonical(), consolidateIntakePresentations(), isPresentation(), kinds, normalizePresentation(), object(), parseAgentResponse() (+28 more)

### Community 29 - "invoke"
Cohesion: 0.04
Nodes (98): _baseMessageContentToString(), _baseMessageToString(), batch(), _batchWithConfig(), bp(), call(), _callWithConfig(), callWithOptions() (+90 more)

### Community 30 - "tn"
Cohesion: 0.03
Nodes (17): _a, Do, dt(), $e(), fl, Fo, gl, Ho (+9 more)

### Community 31 - "environment"
Cohesion: 0.06
Nodes (34): build, depends_on, environment, ports, restart, volumes, context, dockerfile (+26 more)

### Community 32 - "clone"
Cohesion: 0.11
Nodes (19): catchall(), clone(), describe(), e9(), EP(), f9(), gse(), hC() (+11 more)

### Community 33 - "server.mjs"
Cohesion: 0.08
Nodes (22): createBatchHandler(), send(), upload(), view(), filePath(), secretDigest(), active, admin (+14 more)

### Community 34 - "parse"
Cohesion: 0.04
Nodes (51): asResponse(), _assembleMessage(), bie(), boe(), ca(), catch(), createResponse(), Cue() (+43 more)

### Community 35 - "WV"
Cohesion: 0.05
Nodes (48): _4(), AX(), B2(), bre(), BV(), bX(), Ck(), d4() (+40 more)

### Community 36 - "yt"
Cohesion: 0.04
Nodes (11): Aa, bt, ct(), Es, gs, li(), qc, Ra (+3 more)

### Community 37 - "ue"
Cohesion: 0.03
Nodes (119): addRunsToAnnotationQueue(), agentExists(), clonePublicDataset(), cQ(), createAnnotationQueue(), createCommit(), _createCommitTags(), createComparativeExperiment() (+111 more)

### Community 38 - "be"
Cohesion: 0.13
Nodes (21): be(), concat(), cR(), doe(), Du(), fromRunLogPatch(), gR(), It() (+13 more)

### Community 39 - "creator-studio/runtime/kernel.js"
Cohesion: 0.14
Nodes (22): agent_names(), classify_tool(), _contains(), find_front_man(), _get(), is_external_agent(), is_mcp_ref(), _spec_for() (+14 more)

### Community 40 - "pattern-atlas/runtime/kernel.js"
Cohesion: 0.14
Nodes (22): agent_names(), classify_tool(), _contains(), find_front_man(), _get(), is_external_agent(), is_mcp_ref(), _spec_for() (+14 more)

### Community 41 - "Pe"
Cohesion: 0.11
Nodes (37): a5(), Af(), aJ(), CD(), cJ(), $D(), dJ(), ej() (+29 more)

### Community 42 - "Pe"
Cohesion: 0.09
Nodes (40): a5(), Af(), aJ(), CD(), cJ(), $D(), dJ(), ej() (+32 more)

### Community 43 - "_tryToStartAnother"
Cohesion: 0.11
Nodes (18): add(), addAll(), Ar(), bU(), concurrency(), HM(), _initializeIntervalIfNeeded(), _isIntervalPaused() (+10 more)

### Community 44 - "check"
Cohesion: 0.04
Nodes (68): _addCheck(), aee(), bA(), base64(), base64url(), Bf(), check(), cidr() (+60 more)

### Community 45 - "_tryToStartAnother"
Cohesion: 0.24
Nodes (12): add(), addAll(), concurrency(), _initializeIntervalIfNeeded(), _isIntervalPaused(), _next(), _onInterval(), _onResumeInterval() (+4 more)

### Community 46 - "check"
Cohesion: 0.04
Nodes (73): _addCheck(), aee(), bA(), base64(), base64url(), Bf(), check(), cidr() (+65 more)

### Community 47 - "i"
Cohesion: 0.04
Nodes (29): r(), cl, ei, t(), s(), C(), G(), H() (+21 more)

### Community 48 - "sn"
Cohesion: 0.05
Nodes (11): ac, an, cn, dn, fn, hn, ln, on (+3 more)

### Community 49 - ".setAttribute"
Cohesion: 0.05
Nodes (23): Ah, Ao, bo, ci, clone(), Co, Da, fh (+15 more)

### Community 50 - "ProviderError"
Cohesion: 0.14
Nodes (8): hostOf(), runAgentLangChain(), textOf(), ProviderError, hostOf(), runAgentLangChain(), textOf(), ProviderError

### Community 51 - "Ne"
Cohesion: 0.06
Nodes (3): ec, Ne, vi()

### Community 52 - "Pt"
Cohesion: 0.04
Nodes (10): en, jt(), Mh, a(), o(), Pt, Si(), Ti() (+2 more)

### Community 53 - "updateRun"
Cohesion: 0.07
Nodes (49): _applyReplicaWorkspace(), awaitPendingTraceBatches(), batchIngestRuns(), _cloneCurrentOTELContext(), cQ(), _createMultipartStream(), _createNodeFetchBody(), createRun() (+41 more)

### Community 54 - "TurnControl"
Cohesion: 0.15
Nodes (4): AsyncEventQueue, createTurnEventStream(), preview(), TurnControl

### Community 55 - "TurnControl"
Cohesion: 0.15
Nodes (4): AsyncEventQueue, createTurnEventStream(), preview(), TurnControl

### Community 56 - "invoke"
Cohesion: 0.24
Nodes (17): batch(), _batchWithConfig(), bp(), _callWithConfig(), _getOptionsList(), invoke(), _mergeConfig(), _patchConfigForRetry() (+9 more)

### Community 57 - "gt"
Cohesion: 0.05
Nodes (44): bi(), bs, Ei(), Et, fi(), gi(), mi(), f() (+36 more)

### Community 58 - "parse"
Cohesion: 0.05
Nodes (47): asResponse(), bie(), Bs(), catch(), createResponse(), cV(), eae(), eM() (+39 more)

### Community 60 - "batch-review.js"
Cohesion: 0.10
Nodes (31): exec, input, options, reviewStoredVideo(), videoPacketDuration(), analyzeAudio(), analyzeFrames(), analyzeLevels() (+23 more)

### Community 61 - "normalizeModelName"
Cohesion: 0.15
Nodes (11): InUseLine, browserMockCompletion(), hostOf(), isMockResponse(), LlmClient, assertModelForRouter(), effectiveModel(), isPlaceholderModel() (+3 more)

### Community 62 - "_remapForProject"
Cohesion: 0.12
Nodes (18): _attachmentsToPatch(), _convertToCreate(), d2(), ete(), f2(), IX(), kX(), OX() (+10 more)

### Community 63 - "Kn"
Cohesion: 0.08
Nodes (6): fs, Kn, oi(), ti, updateMatrixWorld(), xs

### Community 64 - "normalizeModelName"
Cohesion: 0.20
Nodes (8): InUseLine, browserMockCompletion(), hostOf(), isMockResponse(), LlmClient, assertModelForRouter(), isPlaceholderModel(), normalizeModelName()

### Community 65 - "dom-mini.js"
Cohesion: 0.15
Nodes (9): e(), et(), j(), nt(), p(), q(), v(), W() (+1 more)

### Community 66 - "browser.js"
Cohesion: 0.08
Nodes (18): AsyncDecompress(), AsyncGunzip(), AsyncUnzlib(), AsyncZlib(), DecodeUTF8(), decompressSync(), gunzip, gunzipSync() (+10 more)

### Community 67 - "concat"
Cohesion: 0.12
Nodes (24): Aw(), concat(), dG(), Du(), eB(), fg(), fromRunLogPatch(), gN() (+16 more)

### Community 68 - "ai"
Cohesion: 0.07
Nodes (6): ai, Jl, kl, Ql, vl(), Yl

### Community 69 - "constructor"
Cohesion: 0.03
Nodes (85): accept(), _addVersion(), Aw(), B4(), bL(), c$(), c2(), _callerHeaders() (+77 more)

### Community 70 - "parseObject"
Cohesion: 0.08
Nodes (8): fa, $l, parseObject(), ta, tc, Ts, Wl, xa

### Community 72 - "instagram.js"
Cohesion: 0.10
Nodes (45): cleanUrl(), handler(), metrics, handler(), handler(), handler(), handler(), handler() (+37 more)

### Community 74 - "ffmpeg-core.js"
Cohesion: 0.04
Nodes (36): bigintToI53Checked(), doCallback(), done(), doReadv(), doWritev(), _emscripten_asm_const_int(), exec(), exitJS() (+28 more)

### Community 75 - "w5"
Cohesion: 0.08
Nodes (29): b5(), bG(), CN(), e5(), eM(), er(), g5(), h5() (+21 more)

### Community 76 - "Jt"
Cohesion: 0.11
Nodes (4): Jt, i(), sc, yn()

### Community 78 - "constructor"
Cohesion: 0.02
Nodes (122): Aa(), accept(), _addVersion(), ate(), attach(), B4(), Bae(), bL() (+114 more)

### Community 81 - "upload-page.mjs"
Cohesion: 0.23
Nodes (12): api(), download(), enqueue(), files, json(), progress, refresh(), start (+4 more)

### Community 83 - "us"
Cohesion: 0.07
Nodes (14): cs, v(), S(), y(), Jn, la, g(), pi() (+6 more)

### Community 88 - "respond"
Cohesion: 0.20
Nodes (11): handler(), metrics, handler(), isPublicHttpsUrl(), getWindsorKey(), openVault(), db(), vaultConfig() (+3 more)

### Community 91 - "creator-studio/runtime/form-actions.js"
Cohesion: 0.14
Nodes (18): boundedText(), controls(), describe(), fill(), label(), ownUrl(), pageDocument(), registerFormActions() (+10 more)

### Community 92 - "ref_node_assert"
Cohesion: 0.10
Nodes (14): askPeerConsent(), validatePeerRequest(), addReceipt(), getReceipts(), receipts, TraceBus, emptyReceipts, entries (+6 more)

### Community 94 - "worker.js"
Cohesion: 0.06
Nodes (11): FFmpeg, CORE_URL, CORE_VERSION, FFMessageType, MIME_TYPE_JAVASCRIPT, MIME_TYPE_WASM, ERROR_IMPORT_FAILURE, ERROR_NOT_LOADED (+3 more)

### Community 98 - "supabase.js"
Cohesion: 0.01
Nodes (95): add(), an(), appendParams(), applyTransformOptsToQuery(), assertFieldSize(), _binaryDecode(), binaryEncode(), _binaryEncodeUserBroadcastPush() (+87 more)

### Community 99 - "Ae"
Cohesion: 0.04
Nodes (52): Ae(), bZ(), cH(), Dp(), Dz(), e_(), Ed(), eE() (+44 more)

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
Nodes (6): Al, el, ht(), ml, Rl, Tl()

### Community 107 - "batch-ui.js"
Cohesion: 0.16
Nodes (10): openJobs(), setupBatchReview(), renderLibrary(), compareReviews(), number(), opening(), setupReviewComparison(), render() (+2 more)

### Community 108 - "P"
Cohesion: 0.07
Nodes (86): _adminDeletePasskey(), _adminListPasskeys(), _approveAuthorization(), _authenticate(), Bi(), _challenge(), _challengeAndVerify(), Cr() (+78 more)

### Community 109 - "xe"
Cohesion: 0.15
Nodes (19): Ere(), Gre(), Hre(), lne(), nne(), nx(), one(), rne() (+11 more)

### Community 110 - "ds"
Cohesion: 0.33
Nodes (6): ds(), F(), G(), k(), V(), z()

### Community 111 - "Ar"
Cohesion: 0.21
Nodes (6): Ar(), bU(), HM(), p7(), $v(), wg()

### Community 112 - "ri"
Cohesion: 0.21
Nodes (6): append(), bc(), grow(), ine(), Np(), ri()

### Community 113 - "setSpanAttributes"
Cohesion: 0.18
Nodes (13): createSpanForRun(), exportBatch(), extractModelName(), extractUnifiedRunTokens(), finishSpanSetup(), getUnifiedRunTokens(), i7(), o7() (+5 more)

### Community 114 - "getClaims"
Cohesion: 0.22
Nodes (10): ai(), fetchJwk(), getClaims(), getSession(), ii(), kr(), Rr(), Tr() (+2 more)

### Community 115 - "t"
Cohesion: 0.05
Nodes (51): ar(), At(), bn(), cn(), createBucket(), createIndex(), createSignedUploadUrl(), createSignedUrl() (+43 more)

### Community 116 - "Are"
Cohesion: 0.25
Nodes (9): Are(), da(), Ire(), kre(), Ore(), Pre(), $re(), Sre() (+1 more)

### Community 118 - "deflate"
Cohesion: 0.13
Nodes (7): AsyncDeflate(), AsyncGzip(), AsyncZipDeflate(), deflate, gzip, gzipSync(), ZipDeflate()

### Community 119 - "finish.js"
Cohesion: 0.22
Nodes (9): editedCaptions(), makePack(), stamp(), subtitleFile(), deflateSync(), EncodeUTF8(), strToU8(), zip (+1 more)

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

### Community 125 - "invocationParams"
Cohesion: 0.29
Nodes (12): _combineCallOptions(), completionWithRetry(), _convertCompletionsDeltaToBaseMessageChunk(), getLsParams(), getLsParamsWithDefaults(), _getReasoningParams(), _getResponseFormat(), invocationParams() (+4 more)

### Community 126 - "configure.mjs"
Cohesion: 0.18
Nodes (10): atlasNetwork, atlasPath, config, currentManifest, manifestPath, network, peer, peerTool (+2 more)

### Community 127 - "_generateUncached"
Cohesion: 0.24
Nodes (11): _combineLLMOutput(), _convertInputToPromptValue(), _filterInvocationParamsForTracing(), Fu(), _generateCached(), _generateUncached(), _getCallOptionsForTracing(), _getInvocationParamsForTracing() (+3 more)

### Community 128 - "qr"
Cohesion: 0.25
Nodes (8): qr(), ee(), g(), h(), m(), $r(), Xr(), zr()

### Community 129 - "makeRequest"
Cohesion: 0.05
Nodes (50): adminAPIKeyAuth(), apiKeyAuth(), authHeaders(), Ay(), buildHeaders(), buildRequest(), _buildWebSocketHeaders(), c2() (+42 more)

### Community 130 - "makeRequest"
Cohesion: 0.05
Nodes (47): Ay(), b5(), bG(), calculateDefaultRetryTimeoutMillis(), cM(), e5(), er(), fi() (+39 more)

### Community 131 - "l4"
Cohesion: 0.25
Nodes (9): DX(), l4(), LX(), mp(), ow(), R4(), T4(), _writeTraceToFallbackDir() (+1 more)

### Community 132 - "inflate"
Cohesion: 0.31
Nodes (4): AsyncInflate(), AsyncUnzipInflate(), inflate, UnzipInflate()

### Community 133 - "transform"
Cohesion: 0.25
Nodes (8): _baseMessageContentToString(), _baseMessageToString(), _concatOutputChunks(), _diff(), k2(), transform(), _transformStreamWithConfig(), yv()

### Community 134 - "streamEvents"
Cohesion: 0.22
Nodes (9): getGraph(), getName(), _separateRunnableConfigFromCallOptions(), _separateRunnableConfigFromCallOptionsCompat(), streamEvents(), _streamEventsV1(), _streamEventsV2(), c() (+1 more)

### Community 135 - "generate"
Cohesion: 0.43
Nodes (7): _convertCompletionsMessageToBaseMessage(), generate(), generatePrompt(), _getEstimatedTokenCountFromPrompt(), getNumTokens(), _getNumTokensFromGenerations(), getNumTokensFromMessages()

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
Cohesion: 0.09
Nodes (48): _cancelPendingDisconnect(), clearHeartbeats(), connect(), connectionState(), connectWithFallback(), disconnect(), flushSendBuffer(), _handleNodeJsRaceCondition() (+40 more)

### Community 142 - "stream"
Cohesion: 0.33
Nodes (4): stream(), r(), streamLog(), u1()

### Community 145 - "studio-interactions.js"
Cohesion: 0.20
Nodes (6): cursor, finePointer, nameInput, nameLabel, reducedMotion, running

### Community 147 - "X"
Cohesion: 0.03
Nodes (95): $1(), AD(), ag(), aM(), An(), Ao(), aS(), ate() (+87 more)

### Community 153 - "constructor"
Cohesion: 0.07
Nodes (29): constructor(), _getPayloadRecords(), Gn(), _handleTokenChanged(), _initializeOptions(), _initRealtimeClient(), _initSupabaseAuthClient(), inPendingSyncState() (+21 more)

### Community 154 - "ri"
Cohesion: 0.04
Nodes (51): append(), bc(), Bj(), By(), catchall(), clone(), describe(), e9() (+43 more)

### Community 155 - "_debug"
Cohesion: 0.12
Nodes (37): _acquireLock(), _autoRefreshTokenTick(), _callRefreshToken(), ci(), _debug(), dispose(), _emitInitialSession(), exchangeCodeForSession() (+29 more)

### Community 156 - "n"
Cohesion: 0.10
Nodes (26): Br(), clone(), ei(), invoke(), ji(), n(), c(), i() (+18 more)

### Community 158 - "reviews"
Cohesion: 0.50
Nodes (3): reviews, path_filters, profile

### Community 159 - "send"
Cohesion: 0.08
Nodes (29): ajax(), batchSend(), cancelRefEvent(), cancelTimeout(), canPush(), close(), closeAndRetry(), destroy() (+21 more)

### Community 160 - "fetch"
Cohesion: 0.10
Nodes (22): applyCurrentAuthHeaders(), aV(), bue(), fetch(), g5(), getProfileManagedAuthorizationHeader(), gue(), h5() (+14 more)

### Community 166 - "learning-policy.js"
Cohesion: 0.15
Nodes (18): HOUR, addOutcome(), addOutcomes(), commitBatchWithSnapshot(), createPolicy(), newInstagramOutcomes(), parseOutcomes(), recommend() (+10 more)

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
Cohesion: 0.19
Nodes (22): exportFilter(), retainedSegments(), selectQuietCuts(), suggestCuts(), setupEditor(), charts(), encode(), followCuts() (+14 more)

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
Cohesion: 0.04
Nodes (74): _applyReplicaWorkspace(), _attachmentsToPatch(), awaitPendingTraceBatches(), batchIngestRuns(), _canBatchFeedback(), _checkFeedbackSessionId(), _cloneCurrentOTELContext(), _convertToCreate() (+66 more)

### Community 210 - "intArrayFromString"
Cohesion: 0.17
Nodes (9): _getnameinfo(), intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToNewUTF8(), stringToUTF8(), stringToUTF8Array(), ___syscall_getdents64() (+1 more)

### Community 215 - "Ze"
Cohesion: 0.05
Nodes (49): $7(), Aae(), Bj(), Bs(), buildURL(), By(), cV(), defaultQuery() (+41 more)

### Community 226 - "[Symbol.for("nodejs.util.inspect.custom")]"
Cohesion: 0.50
Nodes (4): [Symbol.for("nodejs.util.inspect.custom")](), toString(), yG(), r()

### Community 233 - "[Symbol.for("nodejs.util.inspect.custom")]"
Cohesion: 0.50
Nodes (4): [Symbol.for("nodejs.util.inspect.custom")](), toString(), yG(), r()

### Community 265 - "jz"
Cohesion: 0.05
Nodes (45): aQ(), asTool(), bindTools(), Cc(), CN(), _convertChatOpenAIToolToCompletionsTool(), Dae(), fetchWithTimeout() (+37 more)

### Community 329 - "pattern-atlas/runtime/turn-status.js"
Cohesion: 0.83
Nodes (3): concise(), humanize(), statusTextForEvent()

### Community 333 - "callRuntimeCallbacks"
Cohesion: 0.28
Nodes (9): addOnPostRun(), addOnPreRun(), callRuntimeCallbacks(), initRuntime(), postRun(), preRun(), run(), doRun() (+1 more)

### Community 337 - "oi"
Cohesion: 0.05
Nodes (46): aQ(), asTool(), aV(), bindTools(), Cc(), _convertChatOpenAIToolToCompletionsTool(), Dae(), fetchWithTimeout() (+38 more)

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

### Community 371 - "app.js"
Cohesion: 0.06
Nodes (32): editor, editorPanel, evidence, evidenceLabel, formatTime(), getAgentTimelineState(), getEditorialState(), historyDetails (+24 more)

### Community 378 - "creator-studio/runtime/turn-status.js"
Cohesion: 0.83
Nodes (3): concise(), humanize(), statusTextForEvent()

## Knowledge Gaps
- **6 isolated node(s):** `vault`, `RFC-6902`, `RFC-6902`, `FlateErrorCode`, `FFFSType` (+1 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 1963 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **44 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `et()` connect `dom-mini.js` to `browser.js`?**
  _High betweenness centrality (0.372) - this node is a cross-community bridge._
- **What connects `vault`, `RFC-6902`, `RFC-6902` to the rest of the system?**
  _6 weakly-connected nodes found - possible missing edges._
- **Should `test` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._
- **Why does `gt()` connect `gt` to `dom-mini.js`, `yt`, `three.min.js`, `ds`, `i`, `us`, `Pt`, `Ne`, `n`, `tn`?**
  _High betweenness centrality (0.366) - this node is a cross-community bridge._
- **Should `pattern-atlas/runtime/generated/agent-runner.bundle.js` be split into smaller, more focused modules?**
  _Cohesion score 0.004295326758226564 - nodes in this community are weakly interconnected._
- **Should `creator-studio/runtime/generated/agent-runner.bundle.js` be split into smaller, more focused modules?**
  _Cohesion score 0.004192436100924963 - nodes in this community are weakly interconnected._
- **Should `St` be split into smaller, more focused modules?**
  _Cohesion score 0.07688828584350972 - nodes in this community are weakly interconnected._