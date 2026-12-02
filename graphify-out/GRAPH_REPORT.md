# Graph Report - cutline-insights.WX00b4  (2026-12-02)

## Corpus Check
- 204 files · ~260,407 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 31 file(s) not represented in the graph (top: .css 12, (none) 9, .woff2 6)

## Summary
- 8034 nodes · 17984 edges · 204 communities (164 shown, 40 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 625 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `75c1c2bc`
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
- Ze
- server.mjs
- parse
- WV
- yt
- ue
- concat
- creator-studio/runtime/kernel.js
- pattern-atlas/runtime/kernel.js
- Pe
- l4
- Ar
- check
- _tryToStartAnother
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
- concat
- ai
- fetch
- be
- HoconParser
- instagram.js
- HoconParser
- ffmpeg-core.js
- be
- yt
- OpenRouterConnect
- constructor
- At
- jc
- upload-page.mjs
- OpenRouterConnect
- .parse
- xc
- F
- creator-studio/runtime/byok.js
- Lc
- respond
- OtariConnect
- yc
- TraceBus
- creator-studio/site.js
- w5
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
- clone
- generate
- _streamIterator
- setSpanAttributes
- deflate
- t
- _streamIterator
- I
- iN
- transform
- motion.js
- batch-service/package.json
- finish.js
- ToolSandbox
- xe
- ec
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
- creator-studio/runtime/form-actions.js
- X
- ri
- setSpanAttributes
- Ar
- _initializeOptions
- inflate
- _debug
- n
- instagram-account-session.js
- reviews
- send
- He
- Are
- creator-studio/runtime/sandbox-worker.js
- VU
- VU
- g
- learning-policy.js
- pattern-atlas/runtime/sandbox-worker.js
- history-model.js
- getSocketFromFD
- decompress
- ZipPassThrough
- At
- zre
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
- `config()` --calls--> `handler()`  [EXTRACTED]
  tests/vault-config.test.mjs → creator-studio/api/vault.js
- `gt()` --indirect_call--> `j()`  [INFERRED]
  creator-studio/gentle-rain/vendor/three.min.js → creator-studio/vendor/framer-motion-14.14.0/dom-mini.js
- `fixture()` --calls--> `seal()`  [EXTRACTED]
  tests/reel-workflow.test.mjs → creator-studio/api/_lib/instagram.js
- `fixture()` --calls--> `advanceReel()`  [EXTRACTED]
  tests/reel-workflow.test.mjs → creator-studio/api/_lib/reel-workflow.js
- `xi()` --indirect_call--> `zi()`  [INFERRED]
  creator-studio/gentle-rain/vendor/three.min.js → creator-studio/vendor/supabase/supabase.js

## Import Cycles
- None detected.

## Communities (204 total, 40 thin omitted)

### Community 0 - "test"
Cohesion: 0.08
Nodes (24): jobs, test, node, name, on, pull_request, push, workflow_dispatch (+16 more)

### Community 1 - "pattern-atlas/runtime/generated/agent-runner.bundle.js"
Cohesion: 0.00
Nodes (170): _2(), A_(), a9(), Aa(), addHandler(), addNode(), addTags(), annotationQueues() (+162 more)

### Community 2 - "package.json"
Cohesion: 0.20
Nodes (9): name, private, scripts, configure, dev, dev:atlas, instagram:draft, test (+1 more)

### Community 3 - "creator-studio/runtime/generated/agent-runner.bundle.js"
Cohesion: 0.00
Nodes (197): _2(), A_(), a9(), Aa(), addHandler(), addNode(), addTags(), annotationQueues() (+189 more)

### Community 5 - "St"
Cohesion: 0.08
Nodes (64): _addChildRun(), _addRunToRunMap(), Br(), _createRunForChainStart(), _createRunForChatModelStart(), _createRunForLLMStart(), _createRunForRetrieverStart(), _createRunForToolStart() (+56 more)

### Community 6 - "en"
Cohesion: 0.04
Nodes (26): Ao, bo, ci, clone(), Co, Da, Ga, gn() (+18 more)

### Community 7 - "St"
Cohesion: 0.07
Nodes (70): _addChildRun(), _addRunToRunMap(), Br(), _createRunForChainStart(), _createRunForChatModelStart(), _createRunForLLMStart(), _createRunForRetrieverStart(), _createRunForToolStart() (+62 more)

### Community 8 - "creator-studio/runtime/ui.js"
Cohesion: 0.09
Nodes (47): portableByokRouter(), dropContent, htmlTags, inline(), node(), PRESENTATION_CSS, renderChart(), renderMarkdown() (+39 more)

### Community 9 - "pattern-atlas/runtime/ui.js"
Cohesion: 0.08
Nodes (58): setActionWindowPrompt(), canUseByokCookie(), clearTabByokSetup(), deleteByokProfile(), emptyStore(), getSelectedByokProfile(), guessByokProfileName(), loadByokStore() (+50 more)

### Community 10 - "three.min.js"
Cohesion: 0.02
Nodes (100): _allocateTargets(), ao(), _applyPMREM(), as(), Ba, bind(), bindSkeletons(), _blur() (+92 more)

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
Nodes (122): addRunsToAnnotationQueue(), agentExists(), clonePublicDataset(), cQ(), createAnnotationQueue(), createChatExample(), createCommit(), _createCommitTags() (+114 more)

### Community 15 - "creator-studio/runtime/engine.js"
Cohesion: 0.07
Nodes (21): interactionMessage(), ctx_chain(), Engine, hostOf(), isPublishedMockRouter(), isPublisherFundedRouter(), manifestAllowsPeer(), normOrigin() (+13 more)

### Community 16 - "pattern-atlas/runtime/engine.js"
Cohesion: 0.07
Nodes (21): interactionMessage(), ctx_chain(), Engine, hostOf(), isPublishedMockRouter(), isPublisherFundedRouter(), manifestAllowsPeer(), normOrigin() (+13 more)

### Community 17 - "h"
Cohesion: 0.02
Nodes (151): abort(), aborted(), _addChatCompletion(), _addMessage(), _addRun(), adoptRequestHeaders(), assertRequest(), authorizePlannedRequest() (+143 more)

### Community 18 - "list"
Cohesion: 0.03
Nodes (144): _3(), _8(), a8(), Aae(), ab(), activate(), Az(), b3() (+136 more)

### Community 19 - "Ae"
Cohesion: 0.05
Nodes (44): Ae(), boe(), bZ(), ca(), Dz(), eZ(), fz(), g9() (+36 more)

### Community 20 - "list"
Cohesion: 0.02
Nodes (164): _3(), _8(), a8(), ab(), activate(), Az(), b3(), Bb() (+156 more)

### Community 21 - "h"
Cohesion: 0.02
Nodes (144): abort(), aborted(), _addChatCompletion(), _addMessage(), _addRun(), adoptRequestHeaders(), assertRequest(), authorizePlannedRequest() (+136 more)

### Community 22 - "Ce"
Cohesion: 0.03
Nodes (11): Ce, r(), ia, parseSkeletons(), qn, $s, se, sh (+3 more)

### Community 23 - "creator-studio/live-insights.js"
Cohesion: 0.05
Nodes (73): accounts(), activate(), element(), format(), records, refresh(), render(), schedule() (+65 more)

### Community 24 - "Lt"
Cohesion: 0.02
Nodes (13): Ea(), hs, je, jn(), Lo, Lt, Ne, re (+5 more)

### Community 25 - "vt"
Cohesion: 0.02
Nodes (11): bl, dc, eh, fl, gl, No, Oo, Rs (+3 more)

### Community 26 - "creator-studio/runtime/runner.js"
Cohesion: 0.13
Nodes (36): agentPresentationContext(), canonical(), consolidateIntakePresentations(), isPresentation(), kinds, normalizePresentation(), object(), parseAgentResponse() (+28 more)

### Community 27 - "WV"
Cohesion: 0.06
Nodes (46): _4(), AX(), B2(), bre(), BV(), bX(), Ck(), d4() (+38 more)

### Community 28 - "pattern-atlas/runtime/runner.js"
Cohesion: 0.13
Nodes (36): agentPresentationContext(), canonical(), consolidateIntakePresentations(), isPresentation(), kinds, normalizePresentation(), object(), parseAgentResponse() (+28 more)

### Community 29 - "invoke"
Cohesion: 0.24
Nodes (16): batch(), _batchWithConfig(), bp(), _callWithConfig(), _getOptionsList(), invoke(), _mergeConfig(), _patchConfigForRetry() (+8 more)

### Community 30 - "tn"
Cohesion: 0.04
Nodes (14): _a, ca, Do, dt(), $e(), fh, Fo, Ho (+6 more)

### Community 31 - "environment"
Cohesion: 0.06
Nodes (34): build, depends_on, environment, ports, restart, volumes, context, dockerfile (+26 more)

### Community 32 - "Ze"
Cohesion: 0.04
Nodes (73): aQ(), asTool(), bindTools(), Bj(), Bs(), By(), Cc(), CN() (+65 more)

### Community 33 - "server.mjs"
Cohesion: 0.07
Nodes (25): createBatchHandler(), send(), upload(), view(), filePath(), secretDigest(), active, admin (+17 more)

### Community 34 - "parse"
Cohesion: 0.06
Nodes (35): asResponse(), bie(), catch(), createResponse(), Df(), finally(), _getCached(), _getInvalidInput() (+27 more)

### Community 35 - "WV"
Cohesion: 0.05
Nodes (47): _4(), AX(), B2(), bre(), BV(), bX(), Ck(), d4() (+39 more)

### Community 36 - "yt"
Cohesion: 0.04
Nodes (11): Aa, bt, ct(), Es, gs, li(), qc, Ra (+3 more)

### Community 37 - "ue"
Cohesion: 0.03
Nodes (119): addRunsToAnnotationQueue(), agentExists(), clonePublicDataset(), cQ(), createAnnotationQueue(), createCommit(), _createCommitTags(), createComparativeExperiment() (+111 more)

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
Cohesion: 0.11
Nodes (37): a5(), Af(), aJ(), CD(), cJ(), $D(), dJ(), ej() (+29 more)

### Community 42 - "l4"
Cohesion: 0.22
Nodes (10): DX(), l4(), LX(), mp(), ow(), R4(), T4(), _writeTraceToFallbackDir() (+2 more)

### Community 43 - "Ar"
Cohesion: 0.11
Nodes (18): add(), addAll(), Ar(), bU(), concurrency(), HM(), _initializeIntervalIfNeeded(), _isIntervalPaused() (+10 more)

### Community 44 - "check"
Cohesion: 0.04
Nodes (74): _addCheck(), aee(), bA(), base64(), base64url(), Bf(), check(), cidr() (+66 more)

### Community 45 - "_tryToStartAnother"
Cohesion: 0.24
Nodes (12): add(), addAll(), concurrency(), _initializeIntervalIfNeeded(), _isIntervalPaused(), _next(), _onInterval(), _onResumeInterval() (+4 more)

### Community 46 - "check"
Cohesion: 0.04
Nodes (73): _addCheck(), aee(), bA(), base64(), base64url(), Bf(), check(), cidr() (+65 more)

### Community 47 - "i"
Cohesion: 0.03
Nodes (29): cl, dl, ei, t(), s(), G(), H(), O() (+21 more)

### Community 48 - "sn"
Cohesion: 0.03
Nodes (21): ac, an, cn, v(), dn, S(), y(), fn (+13 more)

### Community 49 - "Pe"
Cohesion: 0.11
Nodes (37): a5(), Af(), aJ(), CD(), cJ(), $D(), dJ(), ej() (+29 more)

### Community 50 - "ProviderError"
Cohesion: 0.14
Nodes (8): hostOf(), runAgentLangChain(), textOf(), ProviderError, hostOf(), runAgentLangChain(), textOf(), ProviderError

### Community 51 - "app.js"
Cohesion: 0.07
Nodes (29): editor, editorPanel, evidence, evidenceLabel, formatTime(), getAgentTimelineState(), getEditorialState(), historyDetails (+21 more)

### Community 52 - "en"
Cohesion: 0.04
Nodes (10): en, jt(), Jt, Mh, Pt, Si(), Ti(), Dt() (+2 more)

### Community 53 - "updateRun"
Cohesion: 0.06
Nodes (54): _applyReplicaWorkspace(), awaitPendingTraceBatches(), batchIngestRuns(), _canBatchFeedback(), _checkFeedbackSessionId(), _cloneCurrentOTELContext(), createFeedback(), _createMultipartStream() (+46 more)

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
Nodes (44): bi(), bs, Ei(), Et, fi(), gi(), C(), mi() (+36 more)

### Community 58 - "parse"
Cohesion: 0.05
Nodes (39): asResponse(), bie(), catch(), createResponse(), Df(), finally(), gD(), _getCached() (+31 more)

### Community 60 - "app.js"
Cohesion: 0.10
Nodes (33): exec, input, options, reviewStoredVideo(), videoPacketDuration(), analyzeAudio(), analyzeFrames(), analyzeLevels() (+25 more)

### Community 61 - "normalizeModelName"
Cohesion: 0.15
Nodes (11): InUseLine, browserMockCompletion(), hostOf(), isMockResponse(), LlmClient, assertModelForRouter(), effectiveModel(), isPlaceholderModel() (+3 more)

### Community 62 - "Kn"
Cohesion: 0.13
Nodes (3): fs, Kn, oi()

### Community 63 - "parseObject"
Cohesion: 0.05
Nodes (16): Ah, bc, constructor(), d(), u(), fa, ge, $l (+8 more)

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
Cohesion: 0.09
Nodes (29): Aw(), _callerHeaders(), concat(), dG(), Du(), eB(), fg(), fromRunLogPatch() (+21 more)

### Community 68 - "ai"
Cohesion: 0.07
Nodes (6): ai, Jl, kl, Ql, vl(), Yl

### Community 69 - "fetch"
Cohesion: 0.03
Nodes (92): accept(), _addVersion(), applyCurrentAuthHeaders(), asTool(), B4(), bindTools(), bL(), bue() (+84 more)

### Community 70 - "be"
Cohesion: 0.08
Nodes (28): $1(), aV(), $b(), be(), call(), callWithOptions(), callWithRetries(), cR() (+20 more)

### Community 72 - "instagram.js"
Cohesion: 0.10
Nodes (44): cleanUrl(), handler(), metrics, handler(), handler(), handler(), handler(), handler() (+36 more)

### Community 74 - "ffmpeg-core.js"
Cohesion: 0.04
Nodes (36): bigintToI53Checked(), doCallback(), done(), doReadv(), doWritev(), _emscripten_asm_const_int(), exec(), exitJS() (+28 more)

### Community 75 - "be"
Cohesion: 0.07
Nodes (32): $1(), $b(), be(), bk(), c7(), call(), callWithOptions(), callWithRetries() (+24 more)

### Community 78 - "constructor"
Cohesion: 0.04
Nodes (72): accept(), _addVersion(), applyCurrentAuthHeaders(), B4(), bL(), c$(), CI(), configure() (+64 more)

### Community 79 - "At"
Cohesion: 0.07
Nodes (3): At, hh, xs

### Community 81 - "upload-page.mjs"
Cohesion: 0.23
Nodes (12): api(), download(), enqueue(), files, json(), progress, refresh(), start (+4 more)

### Community 83 - ".parse"
Cohesion: 0.12
Nodes (8): Jn, i(), pi(), sc, ti, updateMatrixWorld(), Xn(), yn()

### Community 86 - "creator-studio/runtime/byok.js"
Cohesion: 0.11
Nodes (23): canUseByokCookie(), clearTabByokSetup(), deleteByokProfile(), emptyStore(), getSelectedByokProfile(), guessByokProfileName(), loadByokStore(), loadTabByokSetup() (+15 more)

### Community 88 - "respond"
Cohesion: 0.13
Nodes (20): handler(), metrics, handler(), handler(), isPublicHttpsUrl(), readJsonBody(), getWindsorKey(), openVault() (+12 more)

### Community 91 - "TraceBus"
Cohesion: 0.13
Nodes (6): assertNoExternalImports(), ToolSandbox, verifyIntegrity(), TraceBus, trustedPolicy(), trustedScriptUrl()

### Community 92 - "creator-studio/site.js"
Cohesion: 0.11
Nodes (14): createOutcomeRecord(), askPeerConsent(), validatePeerRequest(), addReceipt(), getReceipts(), receipts, emptyReceipts, entries (+6 more)

### Community 93 - "w5"
Cohesion: 0.10
Nodes (24): b5(), bG(), e5(), eM(), er(), g5(), h5(), J5() (+16 more)

### Community 94 - "worker.js"
Cohesion: 0.06
Nodes (11): FFmpeg, CORE_URL, CORE_VERSION, FFMessageType, MIME_TYPE_JAVASCRIPT, MIME_TYPE_WASM, ERROR_IMPORT_FAILURE, ERROR_NOT_LOADED (+3 more)

### Community 98 - "supabase.js"
Cohesion: 0.01
Nodes (115): add(), an(), appendParams(), applyTransformOptsToQuery(), assertFieldSize(), _binaryDecode(), binaryEncode(), _binaryEncodeUserBroadcastPush() (+107 more)

### Community 99 - "Ae"
Cohesion: 0.04
Nodes (57): Ae(), boe(), bZ(), ca(), cH(), Dz(), e_(), Ed() (+49 more)

### Community 100 - "McpClient"
Cohesion: 0.38
Nodes (4): hostOf(), McpClient, parseMaybeSse(), readJsonRpcResponse()

### Community 101 - "pattern-atlas/runtime/cruse-render.js"
Cohesion: 0.39
Nodes (11): dropContent, htmlTags, inline(), node(), PRESENTATION_CSS, renderChart(), renderMarkdown(), renderRichComponent() (+3 more)

### Community 102 - "yo"
Cohesion: 0.05
Nodes (12): n(), ds(), F(), G(), k(), V(), z(), jo (+4 more)

### Community 104 - "asyncLoad"
Cohesion: 0.16
Nodes (17): addOnInit(), addRunDependency(), asyncLoad(), createWasm(), receiveInstance(), receiveInstantiationResult(), _emscripten_get_heap_max(), emscripten_realloc_buffer() (+9 more)

### Community 105 - "ml"
Cohesion: 0.07
Nodes (5): Al, el, ml, Rl, Tl()

### Community 106 - "_remapForProject"
Cohesion: 0.11
Nodes (20): _attachmentsToPatch(), _convertToCreate(), d2(), ete(), f2(), fc(), IX(), kX() (+12 more)

### Community 107 - "batch-ui.js"
Cohesion: 0.21
Nodes (9): setupBatchReview(), renderLibrary(), compareReviews(), number(), opening(), setupReviewComparison(), render(), openReelLibrary() (+1 more)

### Community 108 - "P"
Cohesion: 0.07
Nodes (93): _acquireLock(), _adminDeletePasskey(), _adminListPasskeys(), ai(), _approveAuthorization(), _authenticate(), _challenge(), _challengeAndVerify() (+85 more)

### Community 109 - "bt"
Cohesion: 0.12
Nodes (29): ane(), bt(), cne(), dne(), Dre(), ene(), fne(), fP() (+21 more)

### Community 110 - "clone"
Cohesion: 0.11
Nodes (19): catchall(), clone(), describe(), e9(), EP(), f9(), gse(), hC() (+11 more)

### Community 111 - "generate"
Cohesion: 0.22
Nodes (16): _combineCallOptions(), completionWithRetry(), _convertCompletionsDeltaToBaseMessageChunk(), _convertCompletionsMessageToBaseMessage(), edit(), generate(), generatePrompt(), getLsParams() (+8 more)

### Community 112 - "_streamIterator"
Cohesion: 0.22
Nodes (14): _combineLLMOutput(), _convertInputToPromptValue(), _filterInvocationParamsForTracing(), Fu(), _generateCached(), _generateUncached(), _getCallOptionsForTracing(), _getInvocationParamsForTracing() (+6 more)

### Community 113 - "setSpanAttributes"
Cohesion: 0.18
Nodes (13): createSpanForRun(), exportBatch(), extractModelName(), extractUnifiedRunTokens(), finishSpanSetup(), getUnifiedRunTokens(), i7(), o7() (+5 more)

### Community 114 - "deflate"
Cohesion: 0.13
Nodes (7): AsyncDeflate(), AsyncGzip(), AsyncZipDeflate(), deflate, gzip, gzipSync(), ZipDeflate()

### Community 115 - "t"
Cohesion: 0.06
Nodes (48): bn(), cn(), createBucket(), createIndex(), createSignedUploadUrl(), createSignedUrl(), createSignedUrls(), D() (+40 more)

### Community 116 - "_streamIterator"
Cohesion: 0.24
Nodes (11): _combineLLMOutput(), _convertInputToPromptValue(), _filterInvocationParamsForTracing(), Fu(), _generateCached(), _generateUncached(), _getCallOptionsForTracing(), _getInvocationParamsForTracing() (+3 more)

### Community 118 - "iN"
Cohesion: 0.11
Nodes (20): Aae(), Dae(), Dp(), Fj(), gae(), hae(), Im(), iN() (+12 more)

### Community 119 - "transform"
Cohesion: 0.25
Nodes (8): _baseMessageContentToString(), _baseMessageToString(), _concatOutputChunks(), _diff(), k2(), transform(), _transformStreamWithConfig(), yv()

### Community 120 - "motion.js"
Cohesion: 0.33
Nodes (4): chapterObserver, chapters, reduced, tags

### Community 121 - "batch-service/package.json"
Cohesion: 0.20
Nodes (10): dependencies, kafkajs@2.2.4, engines, node, name, private, scripts, start (+2 more)

### Community 122 - "finish.js"
Cohesion: 0.22
Nodes (9): editedCaptions(), makePack(), stamp(), subtitleFile(), deflateSync(), EncodeUTF8(), strToU8(), zip (+1 more)

### Community 123 - "ToolSandbox"
Cohesion: 0.27
Nodes (5): assertNoExternalImports(), ToolSandbox, verifyIntegrity(), trustedPolicy(), trustedScriptUrl()

### Community 124 - "xe"
Cohesion: 0.18
Nodes (16): Ere(), Gre(), lne(), nne(), nx(), one(), rne(), sne() (+8 more)

### Community 126 - "ri"
Cohesion: 0.03
Nodes (67): append(), bc(), Bj(), Bs(), By(), catchall(), clone(), cV() (+59 more)

### Community 127 - "configure.mjs"
Cohesion: 0.18
Nodes (10): atlasNetwork, atlasPath, config, currentManifest, manifestPath, network, peer, peerTool (+2 more)

### Community 128 - "invocationParams"
Cohesion: 0.29
Nodes (12): _combineCallOptions(), completionWithRetry(), _convertCompletionsDeltaToBaseMessageChunk(), getLsParams(), getLsParamsWithDefaults(), _getReasoningParams(), _getResponseFormat(), invocationParams() (+4 more)

### Community 129 - "makeRequest"
Cohesion: 0.05
Nodes (52): adminAPIKeyAuth(), apiKeyAuth(), authHeaders(), Ay(), buildHeaders(), buildRequest(), _buildWebSocketHeaders(), c2() (+44 more)

### Community 130 - "makeRequest"
Cohesion: 0.06
Nodes (45): adminAPIKeyAuth(), apiKeyAuth(), authHeaders(), Ay(), buildHeaders(), _buildWebSocketHeaders(), calculateDefaultRetryTimeoutMillis(), cM() (+37 more)

### Community 131 - "generate"
Cohesion: 0.43
Nodes (7): _convertCompletionsMessageToBaseMessage(), generate(), generatePrompt(), _getEstimatedTokenCountFromPrompt(), getNumTokens(), _getNumTokensFromGenerations(), getNumTokensFromMessages()

### Community 132 - "transform"
Cohesion: 0.25
Nodes (8): _baseMessageContentToString(), _baseMessageToString(), _concatOutputChunks(), _diff(), k2(), transform(), _transformStreamWithConfig(), yv()

### Community 133 - "streamEvents"
Cohesion: 0.22
Nodes (9): getGraph(), getName(), _separateRunnableConfigFromCallOptions(), _separateRunnableConfigFromCallOptionsCompat(), streamEvents(), _streamEventsV1(), _streamEventsV2(), c() (+1 more)

### Community 134 - "streamEvents"
Cohesion: 0.22
Nodes (9): getGraph(), getName(), _separateRunnableConfigFromCallOptions(), _separateRunnableConfigFromCallOptionsCompat(), streamEvents(), _streamEventsV1(), _streamEventsV2(), c() (+1 more)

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
Cohesion: 0.05
Nodes (71): _cancelPendingDisconnect(), canPush(), channel(), clearHeartbeats(), connect(), connectionState(), connectWithFallback(), constructor() (+63 more)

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

### Community 146 - "creator-studio/runtime/form-actions.js"
Cohesion: 0.30
Nodes (12): boundedText(), controls(), describe(), fill(), label(), ownUrl(), pageDocument(), registerFormActions() (+4 more)

### Community 147 - "X"
Cohesion: 0.04
Nodes (87): AD(), ag(), aH(), aM(), An(), Ao(), aS(), ate() (+79 more)

### Community 148 - "ri"
Cohesion: 0.18
Nodes (8): append(), bc(), grow(), ine(), KY(), Np(), ri(), zY()

### Community 149 - "setSpanAttributes"
Cohesion: 0.18
Nodes (13): createSpanForRun(), exportBatch(), extractModelName(), extractUnifiedRunTokens(), finishSpanSetup(), getUnifiedRunTokens(), i7(), o7() (+5 more)

### Community 150 - "Ar"
Cohesion: 0.21
Nodes (6): Ar(), bU(), HM(), p7(), $v(), wg()

### Community 153 - "_initializeOptions"
Cohesion: 0.40
Nodes (5): _initializeOptions(), onHeartbeat(), vt(), _wrapHeartbeatCallback(), yt()

### Community 154 - "inflate"
Cohesion: 0.31
Nodes (4): AsyncInflate(), AsyncUnzipInflate(), inflate, UnzipInflate()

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

### Community 160 - "He"
Cohesion: 0.09
Nodes (28): BW(), Ed(), eE(), FO(), fW(), g1(), H1(), He() (+20 more)

### Community 161 - "Are"
Cohesion: 0.25
Nodes (9): Are(), da(), Ire(), kre(), Ore(), Pre(), $re(), Sre() (+1 more)

### Community 163 - "VU"
Cohesion: 0.40
Nodes (5): $7(), E7(), HU(), Ik(), VU()

### Community 164 - "VU"
Cohesion: 0.40
Nodes (5): $7(), E7(), HU(), Ik(), VU()

### Community 165 - "g"
Cohesion: 0.67
Nodes (4): ee(), g(), h(), m()

### Community 166 - "learning-policy.js"
Cohesion: 0.16
Nodes (18): HOUR, addOutcome(), addOutcomes(), commitBatchWithSnapshot(), createPolicy(), newInstagramOutcomes(), parseOutcomes(), recommend() (+10 more)

### Community 168 - "history-model.js"
Cohesion: 0.35
Nodes (7): assessHistory(), csvRows(), distance(), estimate(), parseHistory(), REQUIRED, setupHistory()

### Community 169 - "getSocketFromFD"
Cohesion: 0.18
Nodes (15): alignMemory(), getSocketAddress(), getSocketFromFD(), mmapAlloc(), ___syscall_accept4(), ___syscall_bind(), ___syscall_connect(), ___syscall_getpeername() (+7 more)

### Community 172 - "At"
Cohesion: 1.00
Nodes (3): At(), jt(), Mt()

### Community 173 - "zre"
Cohesion: 0.67
Nodes (3): Hre(), Sc(), zre()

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

### Community 265 - "oi"
Cohesion: 0.04
Nodes (60): aQ(), b5(), bG(), Cc(), CN(), Dae(), e5(), eM() (+52 more)

### Community 329 - "pattern-atlas/runtime/turn-status.js"
Cohesion: 0.83
Nodes (3): concise(), humanize(), statusTextForEvent()

### Community 333 - "callRuntimeCallbacks"
Cohesion: 0.28
Nodes (9): addOnPostRun(), addOnPreRun(), callRuntimeCallbacks(), initRuntime(), postRun(), preRun(), run(), doRun() (+1 more)

### Community 355 - "batch-packs.js"
Cohesion: 0.40
Nodes (4): button, links, selection, urls

### Community 357 - "X"
Cohesion: 0.03
Nodes (107): AD(), ag(), aH(), aM(), An(), Ao(), aS(), ate() (+99 more)

### Community 359 - "review.js"
Cohesion: 0.40
Nodes (3): notes, params, video

### Community 362 - "getEnvStrings"
Cohesion: 0.40
Nodes (5): _environ_get(), _environ_sizes_get(), getEnvStrings(), getExecutableName(), stringToAscii()

## Knowledge Gaps
- **5 isolated node(s):** `RFC-6902`, `RFC-6902`, `FlateErrorCode`, `FFFSType`, `RFC-1951`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 1969 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **40 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `et()` connect `dom-mini.js` to `browser.js`?**
  _High betweenness centrality (0.352) - this node is a cross-community bridge._
- **What connects `RFC-6902`, `RFC-6902`, `FlateErrorCode` to the rest of the system?**
  _5 weakly-connected nodes found - possible missing edges._
- **Should `test` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._
- **Why does `gt()` connect `gt` to `dom-mini.js`, `yt`, `yo`, `three.min.js`, `i`, `sn`, `.parse`, `en`, `n`, `tn`?**
  _High betweenness centrality (0.352) - this node is a cross-community bridge._
- **Should `pattern-atlas/runtime/generated/agent-runner.bundle.js` be split into smaller, more focused modules?**
  _Cohesion score 0.0043317147968310755 - nodes in this community are weakly interconnected._
- **Should `creator-studio/runtime/generated/agent-runner.bundle.js` be split into smaller, more focused modules?**
  _Cohesion score 0.004241560337934151 - nodes in this community are weakly interconnected._
- **Should `St` be split into smaller, more focused modules?**
  _Cohesion score 0.08076923076923077 - nodes in this community are weakly interconnected._