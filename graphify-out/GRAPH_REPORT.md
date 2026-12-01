# Graph Report - cutline-insights.WX00b4  (2026-12-02)

## Corpus Check
- 202 files · ~260,239 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 31 file(s) not represented in the graph (top: .css 12, (none) 9, .woff2 6)

## Summary
- 8032 nodes · 17982 edges · 197 communities (152 shown, 45 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 625 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d8eb4a22`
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
- concat
- creator-studio/runtime/kernel.js
- pattern-atlas/runtime/kernel.js
- Pe
- X
- _tryToStartAnother
- check
- _tryToStartAnother
- check
- i
- sn
- mi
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
- He
- parseObject
- normalizeModelName
- dom-mini.js
- browser.js
- concat
- ai
- fetch
- w5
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
- TraceBus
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
- zip
- motion.js
- batch-service/package.json
- bc
- ToolSandbox
- creator-studio/runtime/cruse-render.js
- _remapForProject
- clone
- xe
- Ar
- makeRequest
- makeRequest
- ge
- inflate
- ri
- l4
- Are
- McpClient
- TraceBus
- gzip
- _strftime
- log
- zlib
- unzip
- AsyncDecompress
- studio-interactions.js
- qo
- X
- configure-reel-worker.mjs
- decompress
- ZipPassThrough
- constructor
- Ze
- _debug
- n
- instagram-account-session.js
- reviews
- send
- constructor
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
- FlateErrorCode
- Ye
- creator-studio/package.json
- batch-packs.js
- X
- review.js
- getEnvStrings
- app.js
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
- `xi()` --indirect_call--> `zi()`  [INFERRED]
  creator-studio/gentle-rain/vendor/three.min.js → creator-studio/vendor/supabase/supabase.js
- `setupBatchReview()` --indirect_call--> `videoFileAllowed()`  [INFERRED]
  creator-studio/batch-ui.js → creator-studio/batch-queue.js
- `yi()` --indirect_call--> `Bi()`  [INFERRED]
  creator-studio/gentle-rain/vendor/three.min.js → creator-studio/vendor/supabase/supabase.js

## Import Cycles
- None detected.

## Communities (197 total, 45 thin omitted)

### Community 0 - "test"
Cohesion: 0.08
Nodes (24): jobs, test, node, name, on, pull_request, push, workflow_dispatch (+16 more)

### Community 1 - "pattern-atlas/runtime/generated/agent-runner.bundle.js"
Cohesion: 0.00
Nodes (187): _2(), A_(), a9(), addHandler(), addNode(), addTags(), annotationQueues(), _assembleMessage() (+179 more)

### Community 2 - "package.json"
Cohesion: 0.20
Nodes (9): name, private, scripts, configure, dev, dev:atlas, instagram:draft, test (+1 more)

### Community 3 - "creator-studio/runtime/generated/agent-runner.bundle.js"
Cohesion: 0.00
Nodes (191): _2(), A_(), a9(), Aa(), addHandler(), addNode(), addTags(), annotationQueues() (+183 more)

### Community 5 - "St"
Cohesion: 0.08
Nodes (66): _addChildRun(), _addRunToRunMap(), Br(), _createRunForChainStart(), _createRunForChatModelStart(), _createRunForLLMStart(), _createRunForRetrieverStart(), _createRunForToolStart() (+58 more)

### Community 6 - "bt"
Cohesion: 0.14
Nodes (16): ane(), bt(), cne(), Dre(), Fre(), gP(), jre(), kp() (+8 more)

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
Nodes (109): _allocateTargets(), ao(), _applyPMREM(), as(), Ba, bindSkeletons(), _blur(), br() (+101 more)

### Community 11 - "creator-studio/runtime/action-transport.js"
Cohesion: 0.08
Nodes (42): ActionBridgeClient, discoverRemoteActions(), loadActionModule(), openActionWindow(), registerRemoteActions(), reviewActions(), sameOriginAsset(), serveActionBridge() (+34 more)

### Community 12 - "pattern-atlas/runtime/action-transport.js"
Cohesion: 0.08
Nodes (43): ActionBridgeClient, discoverRemoteActions(), loadActionModule(), openActionWindow(), registerRemoteActions(), reviewActions(), sameOriginAsset(), serveActionBridge() (+35 more)

### Community 13 - "bt"
Cohesion: 0.12
Nodes (29): ane(), bt(), cne(), dne(), Dre(), ene(), fne(), fP() (+21 more)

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
Cohesion: 0.03
Nodes (131): abort(), aborted(), _addChatCompletion(), _addMessage(), _addRun(), adoptRequestHeaders(), assertRequest(), authorizePlannedRequest() (+123 more)

### Community 18 - "list"
Cohesion: 0.03
Nodes (141): _3(), _8(), a8(), ab(), activate(), Az(), b3(), Bb() (+133 more)

### Community 19 - "Ae"
Cohesion: 0.05
Nodes (41): Ae(), boe(), bZ(), ca(), Dz(), eZ(), fz(), g9() (+33 more)

### Community 20 - "list"
Cohesion: 0.03
Nodes (141): _3(), _8(), a8(), ab(), activate(), Az(), b3(), Bb() (+133 more)

### Community 21 - "h"
Cohesion: 0.02
Nodes (143): abort(), aborted(), _addChatCompletion(), _addMessage(), _addRun(), adoptRequestHeaders(), assertRequest(), authorizePlannedRequest() (+135 more)

### Community 22 - "Ce"
Cohesion: 0.02
Nodes (13): Ce, r(), Da, ge, hh, ia, qn, p() (+5 more)

### Community 23 - "creator-studio/live-insights.js"
Cohesion: 0.05
Nodes (75): accounts(), activate(), element(), format(), records, refresh(), render(), schedule() (+67 more)

### Community 24 - "Lt"
Cohesion: 0.02
Nodes (29): Ao, clone(), Co, v(), en, y(), Ga, ht() (+21 more)

### Community 25 - "vt"
Cohesion: 0.02
Nodes (12): bl, bo, dc, eh, Fo, Ll, No, Oo (+4 more)

### Community 26 - "creator-studio/runtime/runner.js"
Cohesion: 0.11
Nodes (40): actionContext(), proposalRefs(), agentPresentationContext(), canonical(), consolidateIntakePresentations(), isPresentation(), kinds, normalizePresentation() (+32 more)

### Community 27 - "WV"
Cohesion: 0.08
Nodes (34): _4(), AX(), bre(), BV(), bX(), Ck(), d4(), dump() (+26 more)

### Community 28 - "pattern-atlas/runtime/runner.js"
Cohesion: 0.13
Nodes (36): agentPresentationContext(), canonical(), consolidateIntakePresentations(), isPresentation(), kinds, normalizePresentation(), object(), parseAgentResponse() (+28 more)

### Community 29 - "invoke"
Cohesion: 0.05
Nodes (73): _baseMessageContentToString(), _baseMessageToString(), batch(), _batchWithConfig(), bp(), _callWithConfig(), _combineCallOptions(), _combineLLMOutput() (+65 more)

### Community 30 - "tn"
Cohesion: 0.04
Nodes (13): _a, Do, dt(), $e(), fl, gl, Ho, Ke() (+5 more)

### Community 31 - "environment"
Cohesion: 0.06
Nodes (34): build, depends_on, environment, ports, restart, volumes, context, dockerfile (+26 more)

### Community 32 - "clone"
Cohesion: 0.11
Nodes (19): catchall(), clone(), describe(), e9(), EP(), f9(), gse(), hC() (+11 more)

### Community 33 - "server.mjs"
Cohesion: 0.09
Nodes (22): createBatchHandler(), send(), upload(), view(), filePath(), secretDigest(), active, admin (+14 more)

### Community 34 - "parse"
Cohesion: 0.05
Nodes (49): Aae(), asResponse(), bie(), Bj(), Bs(), catch(), createResponse(), cV() (+41 more)

### Community 35 - "WV"
Cohesion: 0.05
Nodes (48): _4(), AX(), B2(), bre(), BV(), bX(), Ck(), d4() (+40 more)

### Community 36 - "yt"
Cohesion: 0.04
Nodes (10): Aa, bt, gs, li(), Ra, rt, Tt, vi() (+2 more)

### Community 37 - "ue"
Cohesion: 0.03
Nodes (122): addRunsToAnnotationQueue(), agentExists(), clonePublicDataset(), cQ(), createAnnotationQueue(), createCommit(), _createCommitTags(), createComparativeExperiment() (+114 more)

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

### Community 42 - "X"
Cohesion: 0.03
Nodes (102): a5(), Af(), aJ(), ate(), attach(), Bae(), Bse(), BW() (+94 more)

### Community 43 - "_tryToStartAnother"
Cohesion: 0.24
Nodes (12): add(), addAll(), concurrency(), _initializeIntervalIfNeeded(), _isIntervalPaused(), _next(), _onInterval(), _onResumeInterval() (+4 more)

### Community 44 - "check"
Cohesion: 0.04
Nodes (74): _addCheck(), aee(), bA(), base64(), base64url(), Bf(), check(), cidr() (+66 more)

### Community 45 - "_tryToStartAnother"
Cohesion: 0.17
Nodes (16): add(), addAll(), concurrency(), ensureReader(), _initializeIntervalIfNeeded(), _isIntervalPaused(), _next(), _onInterval() (+8 more)

### Community 46 - "check"
Cohesion: 0.04
Nodes (69): _addCheck(), aee(), bA(), base64(), base64url(), Bf(), check(), cidr() (+61 more)

### Community 47 - "i"
Cohesion: 0.03
Nodes (31): cl, dl, t(), gn(), s(), C(), G(), H() (+23 more)

### Community 48 - "sn"
Cohesion: 0.05
Nodes (12): ac, an, cn, dn, fn, hn, ln, on (+4 more)

### Community 49 - "mi"
Cohesion: 0.07
Nodes (36): B2(), Bj(), Bs(), By(), cV(), Dr(), DV(), eae() (+28 more)

### Community 50 - "ProviderError"
Cohesion: 0.14
Nodes (8): hostOf(), runAgentLangChain(), textOf(), ProviderError, hostOf(), runAgentLangChain(), textOf(), ProviderError

### Community 52 - "Pt"
Cohesion: 0.07
Nodes (5): jt(), Mh, Pt, Bt(), Nt()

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
Cohesion: 0.05
Nodes (45): bi(), bs, ei, Ei(), Et, fi(), gi(), mi() (+37 more)

### Community 58 - "parse"
Cohesion: 0.04
Nodes (47): asResponse(), _assembleMessage(), bie(), catch(), createResponse(), Cue(), Df(), finally() (+39 more)

### Community 60 - "batch-review.js"
Cohesion: 0.10
Nodes (30): exec, input, options, reviewStoredVideo(), videoPacketDuration(), analyzeAudio(), analyzeFrames(), analyzeLevels() (+22 more)

### Community 61 - "normalizeModelName"
Cohesion: 0.20
Nodes (8): InUseLine, browserMockCompletion(), hostOf(), isMockResponse(), LlmClient, assertModelForRouter(), isPlaceholderModel(), normalizeModelName()

### Community 62 - "He"
Cohesion: 0.07
Nodes (35): BW(), cH(), currentEvent(), currentMessageSnapshot(), currentRun(), currentRunStepSnapshot(), fW(), g1() (+27 more)

### Community 63 - "parseObject"
Cohesion: 0.04
Nodes (14): Ah, fa, fh, fs, Kn, $l, oi(), parseObject() (+6 more)

### Community 64 - "normalizeModelName"
Cohesion: 0.20
Nodes (8): InUseLine, browserMockCompletion(), hostOf(), isMockResponse(), LlmClient, assertModelForRouter(), isPlaceholderModel(), normalizeModelName()

### Community 65 - "dom-mini.js"
Cohesion: 0.15
Nodes (9): e(), et(), j(), nt(), p(), q(), v(), W() (+1 more)

### Community 66 - "browser.js"
Cohesion: 0.15
Nodes (11): AsyncGunzip(), AsyncUnzlib(), DecodeUTF8(), decompressSync(), gunzip, gunzipSync(), inflateSync(), unzipSync() (+3 more)

### Community 67 - "concat"
Cohesion: 0.08
Nodes (34): Aw(), boe(), ca(), concat(), dG(), Du(), eB(), fg() (+26 more)

### Community 68 - "ai"
Cohesion: 0.09
Nodes (6): Jl, kl, Ql, updateMatrixWorld(), vl(), Yl

### Community 69 - "fetch"
Cohesion: 0.05
Nodes (53): accept(), applyCurrentAuthHeaders(), B4(), _createRepo(), currentAuthHeader(), downloadRecording(), DX(), En() (+45 more)

### Community 70 - "w5"
Cohesion: 0.10
Nodes (24): b5(), bG(), e5(), eM(), er(), g5(), h5(), J5() (+16 more)

### Community 72 - "instagram.js"
Cohesion: 0.10
Nodes (44): cleanUrl(), handler(), metrics, handler(), handler(), handler(), handler(), handler() (+36 more)

### Community 74 - "ffmpeg-core.js"
Cohesion: 0.04
Nodes (36): bigintToI53Checked(), doCallback(), done(), doReadv(), doWritev(), _emscripten_asm_const_int(), exec(), exitJS() (+28 more)

### Community 75 - "w5"
Cohesion: 0.09
Nodes (26): b5(), bG(), e5(), eM(), er(), g5(), h5(), J5() (+18 more)

### Community 76 - "Jt"
Cohesion: 0.07
Nodes (5): ai, Jt, i(), sc, yn()

### Community 78 - "constructor"
Cohesion: 0.03
Nodes (103): accept(), _addVersion(), aQ(), asTool(), B4(), bindTools(), bL(), c$() (+95 more)

### Community 80 - "jc"
Cohesion: 0.04
Nodes (7): bind(), ct(), Es, getValue(), jc, qc, setValue()

### Community 81 - "upload-page.mjs"
Cohesion: 0.23
Nodes (12): api(), download(), enqueue(), files, json(), progress, refresh(), start (+4 more)

### Community 83 - "us"
Cohesion: 0.06
Nodes (15): ci, cs, S(), hs, Jn, la, pi(), _s() (+7 more)

### Community 88 - "respond"
Cohesion: 0.13
Nodes (18): handler(), metrics, handler(), discoveryFields, handler(), metrics, normalizeReels(), utc() (+10 more)

### Community 91 - "TraceBus"
Cohesion: 0.13
Nodes (6): assertNoExternalImports(), ToolSandbox, verifyIntegrity(), TraceBus, trustedPolicy(), trustedScriptUrl()

### Community 92 - "ref_node_assert"
Cohesion: 0.07
Nodes (25): atlasNetwork, atlasPath, config, currentManifest, manifestPath, network, peer, peerTool (+17 more)

### Community 94 - "worker.js"
Cohesion: 0.06
Nodes (11): FFmpeg, CORE_URL, CORE_VERSION, FFMessageType, MIME_TYPE_JAVASCRIPT, MIME_TYPE_WASM, ERROR_IMPORT_FAILURE, ERROR_NOT_LOADED (+3 more)

### Community 98 - "supabase.js"
Cohesion: 0.01
Nodes (96): add(), an(), appendParams(), applyTransformOptsToQuery(), assertFieldSize(), At(), _binaryDecode(), binaryEncode() (+88 more)

### Community 99 - "Ae"
Cohesion: 0.03
Nodes (67): adminAPIKeyAuth(), Ae(), apiKeyAuth(), authHeaders(), aV(), bue(), buildHeaders(), buildRequest() (+59 more)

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
Cohesion: 0.08
Nodes (5): Al, el, ml, Rl, Tl()

### Community 106 - "re"
Cohesion: 0.06
Nodes (4): Ea(), ec, re, ta

### Community 107 - "batch-ui.js"
Cohesion: 0.16
Nodes (10): openJobs(), setupBatchReview(), renderLibrary(), compareReviews(), number(), opening(), setupReviewComparison(), render() (+2 more)

### Community 108 - "P"
Cohesion: 0.07
Nodes (94): _acquireLock(), _adminDeletePasskey(), _adminListPasskeys(), _approveAuthorization(), _authenticate(), Bi(), _challenge(), _challengeAndVerify() (+86 more)

### Community 109 - "xe"
Cohesion: 0.15
Nodes (19): Ere(), Gre(), Hre(), lne(), nne(), nx(), one(), rne() (+11 more)

### Community 110 - "ds"
Cohesion: 0.13
Nodes (9): ds(), F(), G(), k(), V(), z(), jo, wo (+1 more)

### Community 111 - "Ar"
Cohesion: 0.21
Nodes (6): Ar(), bU(), HM(), p7(), $v(), wg()

### Community 112 - "ri"
Cohesion: 0.18
Nodes (8): append(), bc(), grow(), ine(), KY(), Np(), ri(), zY()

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

### Community 118 - "deflate"
Cohesion: 0.22
Nodes (4): AsyncDeflate(), AsyncZipDeflate(), deflate, ZipDeflate()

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
Cohesion: 0.11
Nodes (20): _attachmentsToPatch(), _convertToCreate(), d2(), ete(), f2(), fc(), IX(), kX() (+12 more)

### Community 126 - "clone"
Cohesion: 0.11
Nodes (19): catchall(), clone(), describe(), e9(), EP(), f9(), gse(), hC() (+11 more)

### Community 127 - "xe"
Cohesion: 0.15
Nodes (19): Ere(), Gre(), Hre(), lne(), nne(), nx(), one(), rne() (+11 more)

### Community 128 - "Ar"
Cohesion: 0.21
Nodes (6): Ar(), bU(), HM(), p7(), $v(), wg()

### Community 129 - "makeRequest"
Cohesion: 0.05
Nodes (46): Ay(), be(), c2(), calculateDefaultRetryTimeoutMillis(), cM(), cR(), doe(), fi() (+38 more)

### Community 130 - "makeRequest"
Cohesion: 0.05
Nodes (53): adminAPIKeyAuth(), apiKeyAuth(), authHeaders(), Ay(), buildHeaders(), buildRequest(), _buildWebSocketHeaders(), c2() (+45 more)

### Community 131 - "ge"
Cohesion: 0.23
Nodes (13): dne(), ene(), fne(), fP(), g6(), ge(), gne(), hne() (+5 more)

### Community 132 - "inflate"
Cohesion: 0.31
Nodes (4): AsyncInflate(), AsyncUnzipInflate(), inflate, UnzipInflate()

### Community 133 - "ri"
Cohesion: 0.21
Nodes (6): append(), bc(), grow(), ine(), Np(), ri()

### Community 134 - "l4"
Cohesion: 0.22
Nodes (10): DX(), l4(), LX(), mp(), ow(), R4(), T4(), _writeTraceToFallbackDir() (+2 more)

### Community 135 - "Are"
Cohesion: 0.25
Nodes (9): Are(), da(), Ire(), kre(), Ore(), Pre(), $re(), Sre() (+1 more)

### Community 136 - "McpClient"
Cohesion: 0.38
Nodes (4): hostOf(), McpClient, parseMaybeSse(), readJsonRpcResponse()

### Community 139 - "gzip"
Cohesion: 0.33
Nodes (3): AsyncGzip(), gzip, gzipSync()

### Community 140 - "_strftime"
Cohesion: 0.16
Nodes (15): addDays(), arraySum(), __gmtime_js(), isLeapYear(), __localtime_js(), __mktime_js(), readI53FromI64(), _strftime() (+7 more)

### Community 141 - "log"
Cohesion: 0.07
Nodes (53): _cancelPendingDisconnect(), channel(), clearHeartbeats(), connect(), connectionState(), connectWithFallback(), disconnect(), flushSendBuffer() (+45 more)

### Community 142 - "zlib"
Cohesion: 0.33
Nodes (3): AsyncZlib(), zlib, zlibSync()

### Community 143 - "unzip"
Cohesion: 0.33
Nodes (3): strFromU8(), unzip, UnzipPassThrough()

### Community 145 - "studio-interactions.js"
Cohesion: 0.20
Nodes (6): cursor, finePointer, nameInput, nameLabel, reducedMotion, running

### Community 147 - "X"
Cohesion: 0.04
Nodes (87): $1(), AD(), ag(), aH(), aM(), An(), Ao(), aS() (+79 more)

### Community 153 - "constructor"
Cohesion: 0.07
Nodes (29): constructor(), decorateFetch(), fe(), from(), _getPayloadRecords(), Gn(), _handleTokenChanged(), _initializeOptions() (+21 more)

### Community 154 - "Ze"
Cohesion: 0.05
Nodes (44): $7(), buildURL(), Cc(), defaultQuery(), DI(), E7(), EV(), fetchWithTimeout() (+36 more)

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

### Community 160 - "constructor"
Cohesion: 0.03
Nodes (88): _addVersion(), asTool(), ate(), attach(), aV(), Bae(), bindTools(), bL() (+80 more)

### Community 166 - "learning-policy.js"
Cohesion: 0.16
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
Nodes (52): _applyReplicaWorkspace(), batchIngestRuns(), _canBatchFeedback(), _checkFeedbackSessionId(), _cloneCurrentOTELContext(), createFeedback(), _createMultipartStream(), _createNodeFetchBody() (+44 more)

### Community 210 - "intArrayFromString"
Cohesion: 0.17
Nodes (9): _getnameinfo(), intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToNewUTF8(), stringToUTF8(), stringToUTF8Array(), ___syscall_getdents64() (+1 more)

### Community 215 - "Ze"
Cohesion: 0.06
Nodes (40): $7(), buildURL(), By(), Cc(), defaultQuery(), E7(), fetchWithTimeout(), FT() (+32 more)

### Community 226 - "[Symbol.for("nodejs.util.inspect.custom")]"
Cohesion: 0.50
Nodes (4): [Symbol.for("nodejs.util.inspect.custom")](), toString(), yG(), r()

### Community 233 - "[Symbol.for("nodejs.util.inspect.custom")]"
Cohesion: 0.50
Nodes (4): [Symbol.for("nodejs.util.inspect.custom")](), toString(), yG(), r()

### Community 265 - "jz"
Cohesion: 0.07
Nodes (29): Aae(), aQ(), CN(), Dae(), Dp(), Fj(), gae(), getFormatInstructions() (+21 more)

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
Cohesion: 0.04
Nodes (84): $1(), AD(), ag(), aH(), aM(), An(), Ao(), applyCurrentAuthHeaders() (+76 more)

### Community 359 - "review.js"
Cohesion: 0.40
Nodes (3): notes, params, video

### Community 362 - "getEnvStrings"
Cohesion: 0.40
Nodes (5): _environ_get(), _environ_sizes_get(), getEnvStrings(), getExecutableName(), stringToAscii()

### Community 371 - "app.js"
Cohesion: 0.07
Nodes (32): analyzeCurrent(), editor, editorPanel, evidence, evidenceLabel, formatTime(), getAgentTimelineState(), getEditorialState() (+24 more)

## Knowledge Gaps
- **5 isolated node(s):** `RFC-6902`, `RFC-6902`, `FlateErrorCode`, `FFFSType`, `RFC-1951`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 1970 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **45 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `et()` connect `dom-mini.js` to `unzip`?**
  _High betweenness centrality (0.387) - this node is a cross-community bridge._
- **What connects `RFC-6902`, `RFC-6902`, `FlateErrorCode` to the rest of the system?**
  _5 weakly-connected nodes found - possible missing edges._
- **Should `test` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._
- **Why does `gt()` connect `gt` to `dom-mini.js`, `yt`, `three.min.js`, `ds`, `i`, `us`, `Lt`, `n`, `tn`?**
  _High betweenness centrality (0.383) - this node is a cross-community bridge._
- **Should `pattern-atlas/runtime/generated/agent-runner.bundle.js` be split into smaller, more focused modules?**
  _Cohesion score 0.004281782036904883 - nodes in this community are weakly interconnected._
- **Why does `unzip` connect `unzip` to `browser.js`?**
  _High betweenness centrality (0.193) - this node is a cross-community bridge._
- **Should `creator-studio/runtime/generated/agent-runner.bundle.js` be split into smaller, more focused modules?**
  _Cohesion score 0.004285120778681227 - nodes in this community are weakly interconnected._