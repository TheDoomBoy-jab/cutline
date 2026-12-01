# Graph Report - cutline-insights.WX00b4  (2026-12-02)

## Corpus Check
- 196 files · ~258,245 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 31 file(s) not represented in the graph (top: .css 12, (none) 9, .woff2 6)

## Summary
- 8000 nodes · 17881 edges · 189 communities (152 shown, 37 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 624 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `831d7899`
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
- generate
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
- poll
- TurnControl
- TurnControl
- invoke
- gt
- parse
- St
- en
- normalizeModelName
- _remapForProject
- Kn
- normalizeModelName
- dom-mini.js
- browser.js
- be
- ai
- constructor
- parseObject
- HoconParser
- instagram.js
- HoconParser
- ffmpeg-core.js
- invoke
- _streamIterator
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
- creator-studio/runtime/cruse-render.js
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
- He
- setSpanAttributes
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
- el
- Rl
- motion.js
- batch-service/package.json
- bc
- ToolSandbox
- Al
- VU
- configure.mjs
- zre
- makeRequest
- makeRequest
- transform
- McpClient
- TraceBus
- _strftime
- log
- studio-interactions.js
- X
- constructor
- ri
- _debug
- n
- reviews
- send
- call
- creator-studio/runtime/sandbox-worker.js
- learning-policy.js
- pattern-atlas/runtime/sandbox-worker.js
- history-model.js
- getSocketFromFD
- streamEvents
- kG
- setupEditor
- kG
- refreshJobs
- ExceptionInfo
- getNumTokens
- _identifyingParams
- abort
- .constructor
- assert
- updateRun
- stream
- creator-studio/runtime/generated/sly_data.gen.mjs
- intArrayFromString
- Ze
- pattern-atlas/runtime/generated/sly_data.gen.mjs
- [Symbol.for("nodejs.util.inspect.custom")]
- [Symbol.for("nodejs.util.inspect.custom")]
- Kr
- T
- concat
- jz
- pattern-atlas/runtime/turn-status.js
- creator-studio/vercel.json
- pattern-atlas/vercel.json
- callRuntimeCallbacks
- hn
- FlateErrorCode
- Ye
- creator-studio/package.json
- batch-packs.js
- X
- review.js
- getEnvStrings
- app.js
- nextPageRequestOptions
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
- `reviewStoredVideo()` --calls--> `summarizeTelemetry()`  [EXTRACTED]
  batch-service/media.mjs → creator-studio/analyzer.js
- `config()` --calls--> `handler()`  [EXTRACTED]
  tests/vault-config.test.mjs → creator-studio/api/vault.js
- `jn()` --indirect_call--> `Fn()`  [INFERRED]
  creator-studio/gentle-rain/vendor/three.min.js → creator-studio/vendor/supabase/supabase.js
- `jn()` --indirect_call--> `Gn()`  [INFERRED]
  creator-studio/gentle-rain/vendor/three.min.js → creator-studio/vendor/supabase/supabase.js

## Import Cycles
- None detected.

## Communities (189 total, 37 thin omitted)

### Community 0 - "test"
Cohesion: 0.08
Nodes (24): jobs, test, node, name, on, pull_request, push, workflow_dispatch (+16 more)

### Community 1 - "pattern-atlas/runtime/generated/agent-runner.bundle.js"
Cohesion: 0.00
Nodes (195): _2(), A_(), a9(), addHandler(), addNode(), addTags(), aH(), annotationQueues() (+187 more)

### Community 2 - "package.json"
Cohesion: 0.20
Nodes (9): name, private, scripts, configure, dev, dev:atlas, instagram:draft, test (+1 more)

### Community 3 - "creator-studio/runtime/generated/agent-runner.bundle.js"
Cohesion: 0.00
Nodes (188): _2(), A_(), a9(), Aa(), addHandler(), addNode(), addTags(), aH() (+180 more)

### Community 5 - "St"
Cohesion: 0.08
Nodes (66): _addChildRun(), _addRunToRunMap(), Br(), _createRunForChainStart(), _createRunForChatModelStart(), _createRunForLLMStart(), _createRunForRetrieverStart(), _createRunForToolStart() (+58 more)

### Community 6 - "bt"
Cohesion: 0.14
Nodes (26): ane(), bt(), cne(), dne(), Dre(), ene(), fne(), fP() (+18 more)

### Community 7 - "St"
Cohesion: 0.08
Nodes (66): _addChildRun(), _addRunToRunMap(), Br(), _createRunForChainStart(), _createRunForChatModelStart(), _createRunForLLMStart(), _createRunForRetrieverStart(), _createRunForToolStart() (+58 more)

### Community 8 - "creator-studio/runtime/ui.js"
Cohesion: 0.09
Nodes (54): canUseByokCookie(), clearTabByokSetup(), deleteByokProfile(), emptyStore(), getSelectedByokProfile(), guessByokProfileName(), loadByokStore(), loadTabByokSetup() (+46 more)

### Community 9 - "pattern-atlas/runtime/ui.js"
Cohesion: 0.08
Nodes (58): setActionWindowPrompt(), canUseByokCookie(), clearTabByokSetup(), deleteByokProfile(), emptyStore(), getSelectedByokProfile(), guessByokProfileName(), loadByokStore() (+50 more)

### Community 10 - "three.min.js"
Cohesion: 0.02
Nodes (108): _allocateTargets(), ao(), _applyPMREM(), as(), Ba, bindSkeletons(), _blur(), br() (+100 more)

### Community 11 - "creator-studio/runtime/action-transport.js"
Cohesion: 0.08
Nodes (42): ActionBridgeClient, discoverRemoteActions(), loadActionModule(), openActionWindow(), registerRemoteActions(), reviewActions(), sameOriginAsset(), serveActionBridge() (+34 more)

### Community 12 - "pattern-atlas/runtime/action-transport.js"
Cohesion: 0.08
Nodes (43): ActionBridgeClient, discoverRemoteActions(), loadActionModule(), openActionWindow(), registerRemoteActions(), reviewActions(), sameOriginAsset(), serveActionBridge() (+35 more)

### Community 13 - "bt"
Cohesion: 0.05
Nodes (80): ane(), Are(), bt(), cne(), da(), De(), Df(), dne() (+72 more)

### Community 14 - "ue"
Cohesion: 0.02
Nodes (175): addRunsToAnnotationQueue(), agentExists(), _applyReplicaWorkspace(), awaitPendingTraceBatches(), batchIngestRuns(), _canBatchFeedback(), _checkFeedbackSessionId(), _cloneCurrentOTELContext() (+167 more)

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
Cohesion: 0.03
Nodes (143): _3(), _8(), a8(), Aae(), ab(), activate(), Az(), b3() (+135 more)

### Community 19 - "Ae"
Cohesion: 0.05
Nodes (39): Ae(), Bj(), bZ(), Dz(), eZ(), fz(), g9(), ga() (+31 more)

### Community 20 - "list"
Cohesion: 0.02
Nodes (151): _3(), _8(), a8(), ab(), activate(), Az(), b3(), Bb() (+143 more)

### Community 21 - "h"
Cohesion: 0.02
Nodes (157): $7(), abort(), aborted(), _addChatCompletion(), _addMessage(), _addRun(), adminAPIKeyAuth(), adoptRequestHeaders() (+149 more)

### Community 22 - "Ce"
Cohesion: 0.02
Nodes (11): Ce, ge, hh, ia, qn, $s, se, sh (+3 more)

### Community 23 - "creator-studio/live-insights.js"
Cohesion: 0.06
Nodes (62): authHeader(), currentAuth(), fields, form, library, link, loadLibrary(), params (+54 more)

### Community 24 - "Lt"
Cohesion: 0.03
Nodes (13): hs, je, jn(), Lo, Lt, rh, update(), w() (+5 more)

### Community 25 - "vt"
Cohesion: 0.03
Nodes (8): bl, dc, eh, Ll, No, Oo, vt, zo

### Community 26 - "creator-studio/runtime/runner.js"
Cohesion: 0.12
Nodes (38): actionContext(), proposalRefs(), agentPresentationContext(), canonical(), consolidateIntakePresentations(), isPresentation(), kinds, normalizePresentation() (+30 more)

### Community 27 - "WV"
Cohesion: 0.06
Nodes (46): _4(), AX(), B2(), bre(), BV(), bX(), Ck(), d4() (+38 more)

### Community 28 - "pattern-atlas/runtime/runner.js"
Cohesion: 0.13
Nodes (36): agentPresentationContext(), canonical(), consolidateIntakePresentations(), isPresentation(), kinds, normalizePresentation(), object(), parseAgentResponse() (+28 more)

### Community 29 - "generate"
Cohesion: 0.22
Nodes (16): _combineCallOptions(), completionWithRetry(), _convertCompletionsDeltaToBaseMessageChunk(), _convertCompletionsMessageToBaseMessage(), edit(), generate(), generatePrompt(), getLsParams() (+8 more)

### Community 30 - "tn"
Cohesion: 0.04
Nodes (14): _a, Do, dt(), $e(), fl, Fo, gl, Ho (+6 more)

### Community 31 - "environment"
Cohesion: 0.06
Nodes (34): build, depends_on, environment, ports, restart, volumes, context, dockerfile (+26 more)

### Community 32 - "clone"
Cohesion: 0.11
Nodes (19): catchall(), clone(), describe(), e9(), EP(), f9(), gse(), hC() (+11 more)

### Community 33 - "server.mjs"
Cohesion: 0.07
Nodes (25): createBatchHandler(), send(), upload(), view(), filePath(), secretDigest(), active, admin (+17 more)

### Community 34 - "parse"
Cohesion: 0.04
Nodes (54): asResponse(), B2(), bie(), Bs(), catch(), createResponse(), cV(), Dr() (+46 more)

### Community 35 - "WV"
Cohesion: 0.05
Nodes (51): _4(), AX(), boe(), bre(), BV(), bX(), ca(), Ck() (+43 more)

### Community 36 - "yt"
Cohesion: 0.03
Nodes (11): Aa, bt, ct(), Es, li(), Ra, Rs, rt (+3 more)

### Community 37 - "ue"
Cohesion: 0.03
Nodes (117): addRunsToAnnotationQueue(), agentExists(), clonePublicDataset(), createAnnotationQueue(), createCommit(), _createCommitTags(), createComparativeExperiment(), createDataset() (+109 more)

### Community 38 - "be"
Cohesion: 0.07
Nodes (29): awaitPendingTraceBatches(), be(), bk(), c7(), call(), callWithOptions(), callWithRetries(), cR() (+21 more)

### Community 39 - "creator-studio/runtime/kernel.js"
Cohesion: 0.14
Nodes (22): agent_names(), classify_tool(), _contains(), find_front_man(), _get(), is_external_agent(), is_mcp_ref(), _spec_for() (+14 more)

### Community 40 - "pattern-atlas/runtime/kernel.js"
Cohesion: 0.14
Nodes (22): agent_names(), classify_tool(), _contains(), find_front_man(), _get(), is_external_agent(), is_mcp_ref(), _spec_for() (+14 more)

### Community 41 - "Pe"
Cohesion: 0.09
Nodes (41): a5(), Af(), aJ(), CD(), cJ(), $D(), dJ(), Dy() (+33 more)

### Community 42 - "Pe"
Cohesion: 0.08
Nodes (44): a5(), Af(), aJ(), CD(), cJ(), $D(), dJ(), Dy() (+36 more)

### Community 43 - "_tryToStartAnother"
Cohesion: 0.09
Nodes (24): add(), addAll(), Ar(), bU(), concurrency(), ensureReader(), HM(), _initializeIntervalIfNeeded() (+16 more)

### Community 44 - "check"
Cohesion: 0.04
Nodes (69): _addCheck(), aee(), bA(), base64(), base64url(), Bf(), check(), cidr() (+61 more)

### Community 45 - "_tryToStartAnother"
Cohesion: 0.17
Nodes (16): add(), addAll(), concurrency(), ensureReader(), _initializeIntervalIfNeeded(), _isIntervalPaused(), _next(), _onInterval() (+8 more)

### Community 46 - "check"
Cohesion: 0.04
Nodes (73): _addCheck(), aee(), bA(), base64(), base64url(), Bf(), check(), cidr() (+65 more)

### Community 47 - "i"
Cohesion: 0.04
Nodes (24): cl, ei, s(), G(), H(), O(), U(), z() (+16 more)

### Community 48 - "sn"
Cohesion: 0.04
Nodes (12): ac, an, cn, dn, fn, hn, la, ln (+4 more)

### Community 49 - ".setAttribute"
Cohesion: 0.05
Nodes (26): Ah, Ao, bo, ci, clone(), Co, Da, v() (+18 more)

### Community 50 - "ProviderError"
Cohesion: 0.14
Nodes (8): hostOf(), runAgentLangChain(), textOf(), ProviderError, hostOf(), runAgentLangChain(), textOf(), ProviderError

### Community 51 - "Ne"
Cohesion: 0.04
Nodes (4): Ea(), ec, Ne, re

### Community 52 - "Pt"
Cohesion: 0.05
Nodes (6): jt(), Jt, Mh, Pt, Bt(), Nt()

### Community 53 - "poll"
Cohesion: 0.18
Nodes (11): createAndPoll(), L3(), poll(), prepare(), r1(), submitToolOutputsAndPoll(), U3(), upload() (+3 more)

### Community 54 - "TurnControl"
Cohesion: 0.15
Nodes (4): AsyncEventQueue, createTurnEventStream(), preview(), TurnControl

### Community 55 - "TurnControl"
Cohesion: 0.15
Nodes (4): AsyncEventQueue, createTurnEventStream(), preview(), TurnControl

### Community 56 - "invoke"
Cohesion: 0.04
Nodes (94): Aa(), _baseMessageContentToString(), _baseMessageToString(), batch(), _batchWithConfig(), bp(), _callWithConfig(), _combineCallOptions() (+86 more)

### Community 57 - "gt"
Cohesion: 0.06
Nodes (43): bi(), bs, Ei(), Et, fi(), gi(), C(), mi() (+35 more)

### Community 58 - "parse"
Cohesion: 0.05
Nodes (45): asResponse(), bie(), Bs(), catch(), createResponse(), cV(), eae(), finally() (+37 more)

### Community 60 - "en"
Cohesion: 0.06
Nodes (11): r(), en, t(), l(), o(), a(), o(), Si() (+3 more)

### Community 61 - "normalizeModelName"
Cohesion: 0.15
Nodes (11): InUseLine, browserMockCompletion(), hostOf(), isMockResponse(), LlmClient, assertModelForRouter(), effectiveModel(), isPlaceholderModel() (+3 more)

### Community 62 - "_remapForProject"
Cohesion: 0.12
Nodes (18): _attachmentsToPatch(), _convertToCreate(), d2(), ete(), f2(), IX(), kX(), OX() (+10 more)

### Community 63 - "Kn"
Cohesion: 0.06
Nodes (5): fs, Kn, oi(), qc, xs

### Community 64 - "normalizeModelName"
Cohesion: 0.20
Nodes (8): InUseLine, browserMockCompletion(), hostOf(), isMockResponse(), LlmClient, assertModelForRouter(), isPlaceholderModel(), normalizeModelName()

### Community 65 - "dom-mini.js"
Cohesion: 0.15
Nodes (9): e(), et(), j(), nt(), p(), q(), v(), W() (+1 more)

### Community 66 - "browser.js"
Cohesion: 0.04
Nodes (34): AsyncDecompress(), AsyncDeflate(), AsyncGunzip(), AsyncGzip(), AsyncInflate(), AsyncUnzipInflate(), AsyncUnzlib(), AsyncZipDeflate() (+26 more)

### Community 67 - "be"
Cohesion: 0.07
Nodes (38): applyCurrentAuthHeaders(), be(), bue(), call(), callWithOptions(), callWithRetries(), concat(), cR() (+30 more)

### Community 68 - "ai"
Cohesion: 0.06
Nodes (6): ai, Jl, kl, Ql, vl(), Yl

### Community 69 - "constructor"
Cohesion: 0.03
Nodes (89): accept(), _addVersion(), applyCurrentAuthHeaders(), asTool(), aV(), B4(), bindTools(), bL() (+81 more)

### Community 70 - "parseObject"
Cohesion: 0.06
Nodes (10): fa, gs, $l, parseObject(), ta, tc, Ts, Wl (+2 more)

### Community 72 - "instagram.js"
Cohesion: 0.10
Nodes (40): handler(), handler(), handler(), handler(), handler(), handler(), digest(), handler() (+32 more)

### Community 74 - "ffmpeg-core.js"
Cohesion: 0.04
Nodes (36): bigintToI53Checked(), doCallback(), done(), doReadv(), doWritev(), _emscripten_asm_const_int(), exec(), exitJS() (+28 more)

### Community 75 - "invoke"
Cohesion: 0.24
Nodes (16): batch(), _batchWithConfig(), bp(), _callWithConfig(), _getOptionsList(), invoke(), _mergeConfig(), _patchConfigForRetry() (+8 more)

### Community 76 - "_streamIterator"
Cohesion: 0.22
Nodes (14): _combineLLMOutput(), _convertInputToPromptValue(), _filterInvocationParamsForTracing(), Fu(), _generateCached(), _generateUncached(), _getCallOptionsForTracing(), _getInvocationParamsForTracing() (+6 more)

### Community 78 - "constructor"
Cohesion: 0.03
Nodes (89): accept(), _addVersion(), aQ(), asTool(), Aw(), B4(), bindTools(), bL() (+81 more)

### Community 80 - "jc"
Cohesion: 0.06
Nodes (4): bind(), getValue(), jc, setValue()

### Community 81 - "upload-page.mjs"
Cohesion: 0.23
Nodes (12): api(), download(), enqueue(), files, json(), progress, refresh(), start (+4 more)

### Community 83 - "us"
Cohesion: 0.08
Nodes (14): cs, S(), y(), Jn, g(), i(), pi(), sc (+6 more)

### Community 88 - "respond"
Cohesion: 0.18
Nodes (14): handler(), metrics, handler(), handler(), readJsonBody(), unseal(), getWindsorKey(), openVault() (+6 more)

### Community 91 - "creator-studio/runtime/cruse-render.js"
Cohesion: 0.11
Nodes (17): dropContent, htmlTags, inline(), node(), PRESENTATION_CSS, renderChart(), renderMarkdown(), renderRichComponent() (+9 more)

### Community 92 - "ref_node_assert"
Cohesion: 0.14
Nodes (13): askPeerConsent(), validatePeerRequest(), addReceipt(), getReceipts(), receipts, emptyReceipts, entries, ledger (+5 more)

### Community 93 - "zl"
Cohesion: 0.09
Nodes (5): n(), dl, Ml(), parseShapes(), zl

### Community 94 - "worker.js"
Cohesion: 0.06
Nodes (11): FFmpeg, CORE_URL, CORE_VERSION, FFMessageType, MIME_TYPE_JAVASCRIPT, MIME_TYPE_WASM, ERROR_IMPORT_FAILURE, ERROR_NOT_LOADED (+3 more)

### Community 98 - "supabase.js"
Cohesion: 0.01
Nodes (96): add(), an(), appendParams(), applyTransformOptsToQuery(), assertFieldSize(), At(), _binaryDecode(), binaryEncode() (+88 more)

### Community 99 - "Ae"
Cohesion: 0.04
Nodes (47): Ae(), bZ(), cH(), Dp(), Dz(), e_(), eZ(), fz() (+39 more)

### Community 100 - "McpClient"
Cohesion: 0.38
Nodes (4): hostOf(), McpClient, parseMaybeSse(), readJsonRpcResponse()

### Community 101 - "pattern-atlas/runtime/cruse-render.js"
Cohesion: 0.39
Nodes (11): dropContent, htmlTags, inline(), node(), PRESENTATION_CSS, renderChart(), renderMarkdown(), renderRichComponent() (+3 more)

### Community 104 - "asyncLoad"
Cohesion: 0.16
Nodes (17): addOnInit(), addRunDependency(), asyncLoad(), createWasm(), receiveInstance(), receiveInstantiationResult(), _emscripten_get_heap_max(), emscripten_realloc_buffer() (+9 more)

### Community 106 - "He"
Cohesion: 0.07
Nodes (34): BW(), cH(), Ed(), eE(), FO(), fW(), g1(), H1() (+26 more)

### Community 107 - "setSpanAttributes"
Cohesion: 0.18
Nodes (13): createSpanForRun(), exportBatch(), extractModelName(), extractUnifiedRunTokens(), finishSpanSetup(), getUnifiedRunTokens(), i7(), o7() (+5 more)

### Community 108 - "P"
Cohesion: 0.07
Nodes (94): _acquireLock(), _adminDeletePasskey(), _adminListPasskeys(), _approveAuthorization(), _authenticate(), Bi(), _challenge(), _challengeAndVerify() (+86 more)

### Community 109 - "xe"
Cohesion: 0.17
Nodes (17): Ere(), g6(), Gre(), lne(), nne(), nx(), one(), rne() (+9 more)

### Community 110 - "ds"
Cohesion: 0.19
Nodes (7): ds(), F(), G(), k(), V(), z(), jo

### Community 111 - "Ar"
Cohesion: 0.21
Nodes (6): Ar(), bU(), HM(), p7(), $v(), wg()

### Community 112 - "ri"
Cohesion: 0.27
Nodes (4): append(), bc(), grow(), ri()

### Community 113 - "setSpanAttributes"
Cohesion: 0.18
Nodes (13): createSpanForRun(), exportBatch(), extractModelName(), extractUnifiedRunTokens(), finishSpanSetup(), getUnifiedRunTokens(), i7(), o7() (+5 more)

### Community 114 - "getClaims"
Cohesion: 0.25
Nodes (9): ai(), fetchJwk(), getClaims(), ii(), kr(), Rr(), Tr(), wr() (+1 more)

### Community 115 - "t"
Cohesion: 0.06
Nodes (46): ar(), bn(), cn(), createBucket(), createIndex(), createSignedUploadUrl(), createSignedUrl(), createSignedUrls() (+38 more)

### Community 116 - "Are"
Cohesion: 0.25
Nodes (9): Are(), da(), Ire(), kre(), Ore(), Pre(), $re(), Sre() (+1 more)

### Community 120 - "motion.js"
Cohesion: 0.33
Nodes (4): chapterObserver, chapters, reduced, tags

### Community 121 - "batch-service/package.json"
Cohesion: 0.20
Nodes (10): dependencies, kafkajs@2.2.4, engines, node, name, private, scripts, start (+2 more)

### Community 123 - "ToolSandbox"
Cohesion: 0.27
Nodes (5): assertNoExternalImports(), ToolSandbox, verifyIntegrity(), trustedPolicy(), trustedScriptUrl()

### Community 125 - "VU"
Cohesion: 0.40
Nodes (5): $7(), E7(), HU(), Ik(), VU()

### Community 126 - "configure.mjs"
Cohesion: 0.18
Nodes (10): atlasNetwork, atlasPath, config, currentManifest, manifestPath, network, peer, peerTool (+2 more)

### Community 127 - "zre"
Cohesion: 0.67
Nodes (3): Hre(), Sc(), zre()

### Community 129 - "makeRequest"
Cohesion: 0.04
Nodes (64): Ay(), b5(), bG(), c2(), calculateDefaultRetryTimeoutMillis(), cM(), e5(), eM() (+56 more)

### Community 130 - "makeRequest"
Cohesion: 0.05
Nodes (51): adminAPIKeyAuth(), apiKeyAuth(), authHeaders(), Ay(), buildHeaders(), buildRequest(), _buildWebSocketHeaders(), c2() (+43 more)

### Community 131 - "transform"
Cohesion: 0.25
Nodes (8): _baseMessageContentToString(), _baseMessageToString(), _concatOutputChunks(), _diff(), k2(), transform(), _transformStreamWithConfig(), yv()

### Community 136 - "McpClient"
Cohesion: 0.38
Nodes (4): hostOf(), McpClient, parseMaybeSse(), readJsonRpcResponse()

### Community 140 - "_strftime"
Cohesion: 0.16
Nodes (15): addDays(), arraySum(), __gmtime_js(), isLeapYear(), __localtime_js(), __mktime_js(), readI53FromI64(), _strftime() (+7 more)

### Community 141 - "log"
Cohesion: 0.07
Nodes (53): _cancelPendingDisconnect(), channel(), clearHeartbeats(), connect(), connectionState(), connectWithFallback(), disconnect(), flushSendBuffer() (+45 more)

### Community 145 - "studio-interactions.js"
Cohesion: 0.20
Nodes (6): cursor, finePointer, nameInput, nameLabel, reducedMotion, running

### Community 147 - "X"
Cohesion: 0.04
Nodes (89): $1(), AD(), ag(), aM(), An(), Ao(), aS(), ate() (+81 more)

### Community 153 - "constructor"
Cohesion: 0.07
Nodes (29): constructor(), decorateFetch(), fe(), from(), _getPayloadRecords(), Gn(), _handleTokenChanged(), _initializeOptions() (+21 more)

### Community 154 - "ri"
Cohesion: 0.04
Nodes (57): append(), bc(), By(), catchall(), Cc(), clone(), describe(), DI() (+49 more)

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

### Community 160 - "call"
Cohesion: 0.09
Nodes (25): b5(), bG(), eM(), er(), g5(), h5(), J5(), Ly() (+17 more)

### Community 166 - "learning-policy.js"
Cohesion: 0.17
Nodes (17): HOUR, addOutcome(), addOutcomes(), commitBatchWithSnapshot(), createPolicy(), newInstagramOutcomes(), parseOutcomes(), recommend() (+9 more)

### Community 168 - "history-model.js"
Cohesion: 0.18
Nodes (12): assessHistory(), csvRows(), distance(), estimate(), parseHistory(), REQUIRED, setupHistory(), compareReviews() (+4 more)

### Community 169 - "getSocketFromFD"
Cohesion: 0.18
Nodes (15): alignMemory(), getSocketAddress(), getSocketFromFD(), mmapAlloc(), ___syscall_accept4(), ___syscall_bind(), ___syscall_connect(), ___syscall_getpeername() (+7 more)

### Community 175 - "streamEvents"
Cohesion: 0.29
Nodes (7): getGraph(), getName(), _separateRunnableConfigFromCallOptions(), _separateRunnableConfigFromCallOptionsCompat(), streamEvents(), _streamEventsV1(), streamV2()

### Community 176 - "kG"
Cohesion: 0.67
Nodes (7): kG(), a(), i(), n(), o(), s(), u()

### Community 179 - "setupEditor"
Cohesion: 0.15
Nodes (29): summarizeTelemetry(), exportFilter(), retainedSegments(), selectQuietCuts(), suggestCuts(), setupEditor(), charts(), encode() (+21 more)

### Community 184 - "kG"
Cohesion: 0.67
Nodes (7): kG(), a(), i(), n(), o(), s(), u()

### Community 186 - "refreshJobs"
Cohesion: 0.70
Nodes (4): panel, refresh(), refreshJobs(), request()

### Community 192 - "getNumTokens"
Cohesion: 0.47
Nodes (6): dK(), _getEstimatedTokenCountFromPrompt(), getNumTokens(), _getNumTokensFromGenerations(), getNumTokensFromMessages(), uN()

### Community 193 - "_identifyingParams"
Cohesion: 0.47
Nodes (6): ensureStarted(), _getSerializedCacheKeyParametersForCall(), _identifyingParams(), _llmType(), _modelType(), serialize()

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
Nodes (67): _applyReplicaWorkspace(), _attachmentsToPatch(), batchIngestRuns(), _canBatchFeedback(), _checkFeedbackSessionId(), _cloneCurrentOTELContext(), _convertToCreate(), cQ() (+59 more)

### Community 207 - "stream"
Cohesion: 0.33
Nodes (4): stream(), r(), streamLog(), u1()

### Community 210 - "intArrayFromString"
Cohesion: 0.17
Nodes (9): _getnameinfo(), intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToNewUTF8(), stringToUTF8(), stringToUTF8Array(), ___syscall_getdents64() (+1 more)

### Community 215 - "Ze"
Cohesion: 0.07
Nodes (35): Bj(), By(), Cc(), fetchWithTimeout(), FT(), GI(), H4(), hY() (+27 more)

### Community 226 - "[Symbol.for("nodejs.util.inspect.custom")]"
Cohesion: 0.50
Nodes (4): [Symbol.for("nodejs.util.inspect.custom")](), toString(), yG(), r()

### Community 233 - "[Symbol.for("nodejs.util.inspect.custom")]"
Cohesion: 0.50
Nodes (4): [Symbol.for("nodejs.util.inspect.custom")](), toString(), yG(), r()

### Community 240 - "Kr"
Cohesion: 0.29
Nodes (7): De(), ine(), Kr(), Np(), PF(), vre(), wre()

### Community 251 - "concat"
Cohesion: 0.06
Nodes (39): Aw(), boe(), ca(), _callerHeaders(), concat(), dG(), Du(), eB() (+31 more)

### Community 265 - "jz"
Cohesion: 0.09
Nodes (24): aQ(), CN(), Dae(), e5(), gae(), getFormatInstructions(), hae(), hn() (+16 more)

### Community 329 - "pattern-atlas/runtime/turn-status.js"
Cohesion: 0.83
Nodes (3): concise(), humanize(), statusTextForEvent()

### Community 333 - "callRuntimeCallbacks"
Cohesion: 0.28
Nodes (9): addOnPostRun(), addOnPreRun(), callRuntimeCallbacks(), initRuntime(), postRun(), preRun(), run(), doRun() (+1 more)

### Community 337 - "hn"
Cohesion: 0.12
Nodes (18): Aae(), Dae(), Fj(), gae(), hae(), Im(), iN(), jz() (+10 more)

### Community 345 - "Ye"
Cohesion: 0.47
Nodes (6): onJoinPayload(), onLeavePayload(), Qe(), transformState(), Xe(), Ye()

### Community 355 - "batch-packs.js"
Cohesion: 0.40
Nodes (4): button, links, selection, urls

### Community 357 - "X"
Cohesion: 0.03
Nodes (100): $1(), AD(), ag(), aM(), An(), Ao(), aS(), ate() (+92 more)

### Community 359 - "review.js"
Cohesion: 0.40
Nodes (3): notes, params, video

### Community 362 - "getEnvStrings"
Cohesion: 0.40
Nodes (5): _environ_get(), _environ_sizes_get(), getEnvStrings(), getExecutableName(), stringToAscii()

### Community 371 - "app.js"
Cohesion: 0.04
Nodes (66): exec, input, options, reviewStoredVideo(), videoPacketDuration(), analyzeAudio(), analyzeFrames(), analyzeLevels() (+58 more)

### Community 373 - "nextPageRequestOptions"
Cohesion: 0.40
Nodes (6): getNextPage(), getPaginatedItems(), hasNextPage(), Hf(), nextPageRequestOptions(), Nm()

### Community 378 - "creator-studio/runtime/turn-status.js"
Cohesion: 0.60
Nodes (4): concise(), createTurnStatusController(), humanize(), statusTextForEvent()

## Knowledge Gaps
- **6 isolated node(s):** `RFC-6902`, `vault`, `RFC-6902`, `FlateErrorCode`, `FFFSType` (+1 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 1958 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **37 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `gt()` connect `gt` to `dom-mini.js`, `yt`, `three.min.js`, `ds`, `n`, `us`, `en`, `tn`?**
  _High betweenness centrality (0.400) - this node is a cross-community bridge._
- **What connects `RFC-6902`, `vault`, `RFC-6902` to the rest of the system?**
  _6 weakly-connected nodes found - possible missing edges._
- **Should `test` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._
- **Why does `et()` connect `dom-mini.js` to `browser.js`?**
  _High betweenness centrality (0.398) - this node is a cross-community bridge._
- **Should `pattern-atlas/runtime/generated/agent-runner.bundle.js` be split into smaller, more focused modules?**
  _Cohesion score 0.00426179604261796 - nodes in this community are weakly interconnected._
- **Should `creator-studio/runtime/generated/agent-runner.bundle.js` be split into smaller, more focused modules?**
  _Cohesion score 0.004266991770801585 - nodes in this community are weakly interconnected._
- **Should `St` be split into smaller, more focused modules?**
  _Cohesion score 0.07688828584350972 - nodes in this community are weakly interconnected._