# Graph Report - cutline-agentic-studio  (2026-11-29)

## Corpus Check
- 101 files · ~183,776 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: .css 3, .hocon 2, (none) 1)

## Summary
- 4960 nodes · 11759 edges · 329 communities (257 shown, 72 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 191 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- app.js
- pattern-atlas/runtime/generated/agent-runner.bundle.js
- package.json
- creator-studio/runtime/generated/agent-runner.bundle.js
- bridge-actions.js
- St
- bt
- St
- creator-studio/runtime/ui.js
- pattern-atlas/runtime/ui.js
- F
- creator-studio/runtime/action-transport.js
- pattern-atlas/runtime/action-transport.js
- bt
- updateRun
- creator-studio/runtime/engine.js
- pattern-atlas/runtime/engine.js
- h
- list
- Ae
- list
- h
- makeRequest
- Ae
- retrieve
- retrieve
- creator-studio/runtime/runner.js
- WV
- pattern-atlas/runtime/runner.js
- Ze
- mi
- decode
- be
- mi
- parse
- WV
- ue
- ue
- w5
- creator-studio/runtime/kernel.js
- pattern-atlas/runtime/kernel.js
- Pe
- Pe
- Ar
- _addCheck
- Ar
- _addCheck
- F
- concat
- check
- ProviderError
- check
- create
- create
- TurnControl
- TurnControl
- invoke
- _remapForProject
- parse
- _pushDirectory
- decode
- normalizeModelName
- _remapForProject
- _pushDirectory
- normalizeModelName
- Lt
- fromReadableStream
- clone
- readDataset
- constructor
- makeRequest
- HoconParser
- refreshOAuthToken
- HoconParser
- fromReadableStream
- invoke
- generate
- OpenRouterConnect
- constructor
- X
- transform
- generate
- OpenRouterConnect
- _checkStainlessVersion
- updateRun
- _streamIterator
- OtariConnect
- _checkStainlessVersion
- w5
- OtariConnect
- _createIterator
- _createChatCompletion
- processRunOperation
- clone
- createExample
- _getPaginated
- nN
- _createIterator
- P
- Pt
- oi
- X
- Kn
- P
- be
- bk
- He
- setSpanAttributes
- buildRequest
- Kn
- bk
- invocationParams
- poll
- setSpanAttributes
- creator-studio/runtime/cruse-render.js
- xG
- ri
- Sr
- hi
- Pt
- ToolSandbox
- pattern-atlas/runtime/cruse-render.js
- _o
- ToolSandbox
- Cc
- Ze
- _emit
- call
- He
- _getPaginated
- vb
- En
- iN
- McpClient
- TraceBus
- hi
- McpClient
- TraceBus
- buildURL
- nN
- ff
- ia
- transform
- createFeedback
- Sj
- poll
- multipartIngestRuns
- l4
- jz
- ff
- Sj
- _getPlatformEndpointPath
- l4
- getHostUrl
- ej
- _assembleMessage
- refreshOAuthToken
- T$
- readProject
- parseResult
- w1
- safeParse
- creator-studio/runtime/sandbox-worker.js
- ej
- configure
- readProject
- w1
- pattern-atlas/runtime/sandbox-worker.js
- Jm
- _processBatch
- withStructuredOutput
- setLimit
- LI
- Qn
- tp
- streamEvents
- kG
- Su
- assertRequest
- fetch
- setLimit
- tp
- oi
- vb
- kG
- Su
- s
- OL
- fetch
- call
- concat
- Sy
- getNumTokens
- _identifyingParams
- startRefreshLoop
- OL
- getNumTokens
- zj
- _identifyingParams
- nextPageRequestOptions
- stream
- Wa
- qse
- cidrv6
- f9
- pullPromptCommit
- removeNode
- stream
- creator-studio/runtime/generated/sly_data.gen.mjs
- Wa
- r2
- cidrv6
- pullPromptCommit
- removeNode
- gh
- methodRequest
- streamEvents
- pattern-atlas/runtime/generated/sly_data.gen.mjs
- e
- Dae
- _getOpenAPIBaseUrl
- kK
- ensureReader
- eQ
- zu
- z9
- [Symbol.for("nodejs.util.inspect.custom")]
- creator-studio/runtime/turn-status.js
- _getOpenAPIBaseUrl
- kK
- ensureReader
- zu
- z9
- [Symbol.for("nodejs.util.inspect.custom")]
- pattern-atlas/runtime/turn-status.js
- setHandlers
- _repoExists
- Rl
- pipe
- int
- Bae
- _write
- count
- drawMermaid
- Mu
- getToken
- multipleOf
- get
- getInstance
- isInstance
- iterPages
- QC
- _likeOrUnlikePrompt
- Nu
- setHandlers
- _repoExists
- Rl
- pipe
- int
- Bb
- _write
- count
- createChatExample
- drawMermaid
- multipleOf
- get
- getInstance
- isInstance
- iterPages
- _likeOrUnlikePrompt
- _listReposByType
- Nu
- a9
- addNode
- addTags
- Ip
- withResponse
- b9
- uR
- CP
- createAndRun
- default
- eT
- exactOptional
- flatten
- fromDottedOrder
- gG
- gS
- J0
- Jue
- kt
- length
- mD
- nee
- nullable
- output_text
- peek
- _regex
- RP
- [Symbol.asyncIterator]
- a9
- addNode
- addTags
- Ip
- b9
- CP
- createAndRun
- default
- eT
- exactOptional
- flatten
- fromDottedOrder
- gS
- J0
- Jue
- kt
- length
- mD
- nee
- nullable
- output_text
- peek
- _regex
- RP
- [Symbol.asyncIterator]
- uA
- WC
- uA
- WC

## God Nodes (most connected - your core abstractions)
1. `h()` - 116 edges
2. `h()` - 116 edges
3. `list()` - 93 edges
4. `list()` - 93 edges
5. `ue()` - 67 edges
6. `ue()` - 67 edges
7. `check()` - 60 edges
8. `check()` - 60 edges
9. `create()` - 58 edges
10. `create()` - 58 edges

## Surprising Connections (you probably didn't know these)
- `boot()` --calls--> `Engine`  [EXTRACTED]
  creator-studio/runtime/index.js → creator-studio/runtime/engine.js
- `boot()` --calls--> `Engine`  [EXTRACTED]
  pattern-atlas/runtime/index.js → pattern-atlas/runtime/engine.js
- `boot()` --calls--> `TraceBus`  [EXTRACTED]
  creator-studio/runtime/index.js → creator-studio/runtime/trace.js
- `boot()` --calls--> `TraceBus`  [EXTRACTED]
  pattern-atlas/runtime/index.js → pattern-atlas/runtime/trace.js
- `mountApp()` --calls--> `reviewActions()`  [EXTRACTED]
  creator-studio/runtime/ui.js → creator-studio/runtime/action-transport.js

## Import Cycles
- None detected.

## Communities (329 total, 72 thin omitted)

### Community 0 - "app.js"
Cohesion: 0.09
Nodes (23): analyzeAudio(), analyzeFrames(), analyzeLevels(), findingsFrom(), seek(), formatTime(), getAgentTimelineState(), loadVideo() (+15 more)

### Community 2 - "package.json"
Cohesion: 0.25
Nodes (7): name, private, scripts, dev, dev:atlas, test, type

### Community 5 - "St"
Cohesion: 0.07
Nodes (72): _addChildRun(), _addRunToRunMap(), Br(), _createRunForChainStart(), _createRunForChatModelStart(), _createRunForLLMStart(), _createRunForRetrieverStart(), _createRunForToolStart() (+64 more)

### Community 6 - "bt"
Cohesion: 0.05
Nodes (66): ane(), append(), Are(), bc(), bt(), cne(), da(), De() (+58 more)

### Community 7 - "St"
Cohesion: 0.07
Nodes (70): _addChildRun(), _addRunToRunMap(), Br(), _createRunForChainStart(), _createRunForChatModelStart(), _createRunForLLMStart(), _createRunForRetrieverStart(), _createRunForToolStart() (+62 more)

### Community 8 - "creator-studio/runtime/ui.js"
Cohesion: 0.08
Nodes (58): setActionWindowPrompt(), canUseByokCookie(), clearTabByokSetup(), deleteByokProfile(), emptyStore(), getSelectedByokProfile(), guessByokProfileName(), loadByokStore() (+50 more)

### Community 9 - "pattern-atlas/runtime/ui.js"
Cohesion: 0.08
Nodes (58): setActionWindowPrompt(), canUseByokCookie(), clearTabByokSetup(), deleteByokProfile(), emptyStore(), getSelectedByokProfile(), guessByokProfileName(), loadByokStore() (+50 more)

### Community 10 - "F"
Cohesion: 0.06
Nodes (63): AD(), ag(), aM(), An(), Ao(), aS(), bearerAuth(), BM() (+55 more)

### Community 11 - "creator-studio/runtime/action-transport.js"
Cohesion: 0.08
Nodes (43): ActionBridgeClient, discoverRemoteActions(), loadActionModule(), openActionWindow(), registerRemoteActions(), reviewActions(), sameOriginAsset(), serveActionBridge() (+35 more)

### Community 12 - "pattern-atlas/runtime/action-transport.js"
Cohesion: 0.08
Nodes (43): ActionBridgeClient, discoverRemoteActions(), loadActionModule(), openActionWindow(), registerRemoteActions(), reviewActions(), sameOriginAsset(), serveActionBridge() (+35 more)

### Community 13 - "bt"
Cohesion: 0.07
Nodes (62): ane(), Are(), bt(), cne(), da(), De(), dne(), Dre() (+54 more)

### Community 14 - "updateRun"
Cohesion: 0.05
Nodes (62): _applyReplicaWorkspace(), awaitPendingTraceBatches(), batchIngestRuns(), _canBatchFeedback(), _checkFeedbackSessionId(), _cloneCurrentOTELContext(), cQ(), createFeedback() (+54 more)

### Community 15 - "creator-studio/runtime/engine.js"
Cohesion: 0.07
Nodes (21): interactionMessage(), ctx_chain(), Engine, hostOf(), isPublishedMockRouter(), isPublisherFundedRouter(), manifestAllowsPeer(), normOrigin() (+13 more)

### Community 16 - "pattern-atlas/runtime/engine.js"
Cohesion: 0.07
Nodes (21): interactionMessage(), ctx_chain(), Engine, hostOf(), isPublishedMockRouter(), isPublisherFundedRouter(), manifestAllowsPeer(), normOrigin() (+13 more)

### Community 17 - "h"
Cohesion: 0.05
Nodes (54): aborted(), adoptRequestHeaders(), assertRequest(), authorizePlannedRequest(), beginRequestNetwork(), beginRequestPlanning(), beginRequestPreparation(), bindRequest() (+46 more)

### Community 18 - "list"
Cohesion: 0.04
Nodes (51): _3(), _8(), a8(), b3(), Bb(), c3(), c8(), d3() (+43 more)

### Community 19 - "Ae"
Cohesion: 0.04
Nodes (47): Ae(), aV(), bZ(), cH(), Dp(), Dz(), eZ(), fz() (+39 more)

### Community 20 - "list"
Cohesion: 0.04
Nodes (48): _3(), _8(), a8(), b3(), c3(), c8(), d3(), d8() (+40 more)

### Community 21 - "h"
Cohesion: 0.06
Nodes (47): aborted(), beginRequestNetwork(), beginRequestPlanning(), beginRequestPreparation(), canHandle(), continuation(), currentChatCompletionSnapshot(), done() (+39 more)

### Community 22 - "makeRequest"
Cohesion: 0.06
Nodes (44): adminAPIKeyAuth(), apiKeyAuth(), authHeaders(), Ay(), buildHeaders(), buildRequest(), _buildWebSocketHeaders(), calculateDefaultRetryTimeoutMillis() (+36 more)

### Community 23 - "Ae"
Cohesion: 0.05
Nodes (40): Ae(), bZ(), cH(), Dz(), eZ(), fz(), g9(), ga() (+32 more)

### Community 24 - "retrieve"
Cohesion: 0.09
Nodes (41): ab(), Az(), bh(), cb(), CO(), d1(), db(), dD() (+33 more)

### Community 25 - "retrieve"
Cohesion: 0.09
Nodes (41): ab(), Az(), bh(), cb(), CO(), content(), d1(), db() (+33 more)

### Community 26 - "creator-studio/runtime/runner.js"
Cohesion: 0.13
Nodes (36): agentPresentationContext(), canonical(), consolidateIntakePresentations(), isPresentation(), kinds, normalizePresentation(), object(), parseAgentResponse() (+28 more)

### Community 27 - "WV"
Cohesion: 0.06
Nodes (40): _4(), AX(), bre(), BV(), bX(), Ck(), d4(), dump() (+32 more)

### Community 28 - "pattern-atlas/runtime/runner.js"
Cohesion: 0.13
Nodes (36): agentPresentationContext(), canonical(), consolidateIntakePresentations(), isPresentation(), kinds, normalizePresentation(), object(), parseAgentResponse() (+28 more)

### Community 29 - "Ze"
Cohesion: 0.06
Nodes (40): $7(), buildURL(), Cc(), defaultQuery(), E7(), EV(), fetchWithTimeout(), FT() (+32 more)

### Community 30 - "mi"
Cohesion: 0.06
Nodes (39): Aae(), B2(), Bj(), Bs(), By(), cV(), Dr(), DV() (+31 more)

### Community 31 - "decode"
Cohesion: 0.06
Nodes (37): aQ(), asTool(), bindTools(), CN(), _convertChatOpenAIToolToCompletionsTool(), Dae(), decode(), gae() (+29 more)

### Community 32 - "be"
Cohesion: 0.06
Nodes (36): $1(), aV(), $b(), be(), bue(), cR(), doe(), F5() (+28 more)

### Community 33 - "mi"
Cohesion: 0.07
Nodes (36): B2(), Bj(), Bs(), By(), cV(), Dr(), DV(), eae() (+28 more)

### Community 34 - "parse"
Cohesion: 0.06
Nodes (32): asResponse(), _assembleMessage(), bie(), catch(), Cue(), finally(), _getCached(), _getInvalidInput() (+24 more)

### Community 35 - "WV"
Cohesion: 0.08
Nodes (33): _4(), AX(), bre(), BV(), bX(), Ck(), d4(), dump() (+25 more)

### Community 36 - "ue"
Cohesion: 0.10
Nodes (33): addRunsToAnnotationQueue(), createAnnotationQueue(), createFeedbackConfig(), createPresignedFeedbackToken(), createProject(), deleteAnnotationQueue(), deleteExample(), deleteFeedback() (+25 more)

### Community 37 - "ue"
Cohesion: 0.11
Nodes (32): createAnnotationQueue(), createFeedbackConfig(), createPresignedFeedbackToken(), createProject(), deleteAnnotationQueue(), deleteDataset(), deleteExample(), deleteExamples() (+24 more)

### Community 38 - "w5"
Cohesion: 0.08
Nodes (31): b5(), bG(), e5(), eM(), er(), u(), g5(), GK() (+23 more)

### Community 39 - "creator-studio/runtime/kernel.js"
Cohesion: 0.14
Nodes (22): agent_names(), classify_tool(), _contains(), find_front_man(), _get(), is_external_agent(), is_mcp_ref(), _spec_for() (+14 more)

### Community 40 - "pattern-atlas/runtime/kernel.js"
Cohesion: 0.14
Nodes (22): agent_names(), classify_tool(), _contains(), find_front_man(), _get(), is_external_agent(), is_mcp_ref(), _spec_for() (+14 more)

### Community 41 - "Pe"
Cohesion: 0.15
Nodes (29): Af(), aJ(), CD(), cJ(), $D(), dJ(), G8(), _i() (+21 more)

### Community 42 - "Pe"
Cohesion: 0.15
Nodes (29): Af(), aJ(), CD(), cJ(), $D(), dJ(), G8(), _i() (+21 more)

### Community 43 - "Ar"
Cohesion: 0.11
Nodes (18): add(), addAll(), Ar(), bU(), concurrency(), HM(), _initializeIntervalIfNeeded(), _isIntervalPaused() (+10 more)

### Community 44 - "_addCheck"
Cohesion: 0.08
Nodes (26): _addCheck(), base64(), base64url(), cidr(), cuid(), cuid2(), date(), datetime() (+18 more)

### Community 45 - "Ar"
Cohesion: 0.11
Nodes (18): add(), addAll(), Ar(), bU(), concurrency(), HM(), _initializeIntervalIfNeeded(), _isIntervalPaused() (+10 more)

### Community 46 - "_addCheck"
Cohesion: 0.08
Nodes (26): _addCheck(), base64(), base64url(), cidr(), cuid(), cuid2(), date(), datetime() (+18 more)

### Community 47 - "F"
Cohesion: 0.19
Nodes (25): BM(), a(), ce(), compact(), eL(), F(), fL(), Fm() (+17 more)

### Community 48 - "concat"
Cohesion: 0.11
Nodes (25): Aw(), concat(), dG(), Du(), eB(), fg(), fromRunLogPatch(), gN() (+17 more)

### Community 49 - "check"
Cohesion: 0.08
Nodes (24): check(), cidrv4(), duration(), e164(), guid(), ipv4(), ipv6(), ksuid() (+16 more)

### Community 50 - "ProviderError"
Cohesion: 0.14
Nodes (8): hostOf(), runAgentLangChain(), textOf(), ProviderError, hostOf(), runAgentLangChain(), textOf(), ProviderError

### Community 51 - "check"
Cohesion: 0.08
Nodes (24): check(), cidrv4(), duration(), e164(), guid(), ipv4(), ipv6(), ksuid() (+16 more)

### Community 52 - "create"
Cohesion: 0.09
Nodes (23): cancel(), complete(), create(), DO(), E1(), ef(), gb(), i3() (+15 more)

### Community 53 - "create"
Cohesion: 0.09
Nodes (23): cancel(), complete(), create(), DO(), E1(), ef(), gb(), i3() (+15 more)

### Community 54 - "TurnControl"
Cohesion: 0.15
Nodes (4): AsyncEventQueue, createTurnEventStream(), preview(), TurnControl

### Community 55 - "TurnControl"
Cohesion: 0.15
Nodes (4): AsyncEventQueue, createTurnEventStream(), preview(), TurnControl

### Community 56 - "invoke"
Cohesion: 0.20
Nodes (20): batch(), _batchWithConfig(), bp(), _callWithConfig(), generatePrompt(), getGraph(), getName(), _getOptionsList() (+12 more)

### Community 57 - "_remapForProject"
Cohesion: 0.11
Nodes (20): _attachmentsToPatch(), _convertToCreate(), d2(), ete(), f2(), fc(), IX(), kX() (+12 more)

### Community 58 - "parse"
Cohesion: 0.12
Nodes (18): bie(), catch(), finally(), _getCached(), _getInvalidInput(), _getOrReturnCtx(), _getType(), gie() (+10 more)

### Community 59 - "_pushDirectory"
Cohesion: 0.17
Nodes (20): createCommit(), _createCommitTags(), createPrompt(), _currentTenantIsOwner(), deleteAgent(), _deleteDirectory(), deletePrompt(), deleteSkill() (+12 more)

### Community 60 - "decode"
Cohesion: 0.11
Nodes (20): ct(), decode(), getNextPage(), getPaginatedItems(), hasNextPage(), Hf(), HK(), j7() (+12 more)

### Community 61 - "normalizeModelName"
Cohesion: 0.20
Nodes (8): InUseLine, browserMockCompletion(), hostOf(), isMockResponse(), LlmClient, assertModelForRouter(), isPlaceholderModel(), normalizeModelName()

### Community 62 - "_remapForProject"
Cohesion: 0.11
Nodes (20): _attachmentsToPatch(), _convertToCreate(), d2(), ete(), f2(), fc(), IX(), kX() (+12 more)

### Community 63 - "_pushDirectory"
Cohesion: 0.17
Nodes (20): createCommit(), _createCommitTags(), createPrompt(), _currentTenantIsOwner(), deleteAgent(), _deleteDirectory(), deletePrompt(), deleteSkill() (+12 more)

### Community 64 - "normalizeModelName"
Cohesion: 0.20
Nodes (8): InUseLine, browserMockCompletion(), hostOf(), isMockResponse(), LlmClient, assertModelForRouter(), isPlaceholderModel(), normalizeModelName()

### Community 65 - "Lt"
Cohesion: 0.13
Nodes (19): addRunsToAnnotationQueue(), getDatasetUrl(), getHostUrl(), getProjectUrl(), getRunUrl(), _getTenantId(), listSharedExamples(), listSharedRuns() (+11 more)

### Community 66 - "fromReadableStream"
Cohesion: 0.19
Nodes (19): _addRun(), _connected(), createAssistantStream(), _createChatCompletion(), _createOrRetrieveResponse(), createThreadAssistantStream(), createToolAssistantStream(), eH() (+11 more)

### Community 67 - "clone"
Cohesion: 0.11
Nodes (19): catchall(), clone(), describe(), e9(), EP(), f9(), gse(), hC() (+11 more)

### Community 68 - "readDataset"
Cohesion: 0.12
Nodes (19): clonePublicDataset(), createDataset(), createExample(), createExamples(), createLLMExample(), deleteDataset(), diffDatasetVersions(), hasDataset() (+11 more)

### Community 69 - "constructor"
Cohesion: 0.13
Nodes (18): _addVersion(), bL(), c$(), configure(), _configureSync(), constructor(), _consume(), copy() (+10 more)

### Community 70 - "makeRequest"
Cohesion: 0.15
Nodes (18): calculateDefaultRetryTimeoutMillis(), cM(), fi(), getAPIList(), gj(), makeRequest(), makeStatusError(), _makeUserAbortError() (+10 more)

### Community 72 - "refreshOAuthToken"
Cohesion: 0.15
Nodes (17): B4(), _createRepo(), currentAuthHeader(), En(), eQ(), F4(), getAuthHeader(), iQ() (+9 more)

### Community 74 - "fromReadableStream"
Cohesion: 0.23
Nodes (16): _addRun(), _connected(), createAssistantStream(), _createOrRetrieveResponse(), createThreadAssistantStream(), createToolAssistantStream(), eH(), fromReadableStream() (+8 more)

### Community 75 - "invoke"
Cohesion: 0.24
Nodes (16): batch(), _batchWithConfig(), bp(), _callWithConfig(), _getOptionsList(), invoke(), _mergeConfig(), _patchConfigForRetry() (+8 more)

### Community 76 - "generate"
Cohesion: 0.22
Nodes (16): _combineCallOptions(), completionWithRetry(), _convertCompletionsDeltaToBaseMessageChunk(), _convertCompletionsMessageToBaseMessage(), edit(), generate(), generatePrompt(), getLsParams() (+8 more)

### Community 78 - "constructor"
Cohesion: 0.13
Nodes (16): _addVersion(), bL(), c$(), constructor(), _consume(), copy(), DQ(), ES() (+8 more)

### Community 79 - "X"
Cohesion: 0.13
Nodes (16): ate(), attach(), Bae(), c4(), CF(), dh(), eO(), Fae() (+8 more)

### Community 80 - "transform"
Cohesion: 0.14
Nodes (15): _baseMessageContentToString(), _baseMessageToString(), _concatOutputChunks(), Df(), _diff(), k2(), ln(), parsePartialResult() (+7 more)

### Community 81 - "generate"
Cohesion: 0.17
Nodes (16): _combineLLMOutput(), _convertCompletionsMessageToBaseMessage(), _convertInputToPromptValue(), edit(), _filterInvocationParamsForTracing(), Fu(), generate(), _generateCached() (+8 more)

### Community 83 - "_checkStainlessVersion"
Cohesion: 0.13
Nodes (15): _2(), annotationQueues(), bQ(), _checkStainlessVersion(), createChild(), datasets(), evaluators(), FQ() (+7 more)

### Community 84 - "updateRun"
Cohesion: 0.21
Nodes (15): _cloneCurrentOTELContext(), createRun(), _filterForSampling(), _filterNewTokenEvents(), gU(), _maskRunMetadata(), _mergeRuntimeEnvAndMaskMetadata(), Mk() (+7 more)

### Community 85 - "_streamIterator"
Cohesion: 0.22
Nodes (14): _combineLLMOutput(), _convertInputToPromptValue(), _filterInvocationParamsForTracing(), Fu(), _generateCached(), _generateUncached(), _getCallOptionsForTracing(), _getInvocationParamsForTracing() (+6 more)

### Community 87 - "_checkStainlessVersion"
Cohesion: 0.13
Nodes (15): _2(), annotationQueues(), bQ(), _checkStainlessVersion(), createChild(), datasets(), evaluators(), FQ() (+7 more)

### Community 88 - "w5"
Cohesion: 0.15
Nodes (15): b5(), bG(), c2(), e5(), er(), gc(), J5(), QK() (+7 more)

### Community 90 - "_createIterator"
Cohesion: 0.30
Nodes (14): abort(), [(Bt=new WeakMap,nb=new WeakMap,ws=new WeakMap,Ka=new WeakMap,Cr=new WeakMap,qn=new WeakMap,bn=new WeakMap,pt=new WeakSet,hO=function(){this.ended||(P(this,ws,new Set,"f"),P(this,Cr,void 0,"f"),P(this,bn,{bytes:0,fragments:0,work:0},"f"))},Pl=function(r){let n=h(this,Ka,"f")[r.index];return n||(n={content_done:!1,content_parse_state:void 0,refusal_done:!1,logprobs_content_done:!1,logprobs_refusal_done:!1,done_tool_calls:new Set,current_tool_call_index:null,tool_call_parse_states:new Map,tool_call_identities:new Map},h(this,Ka,"f")[r.index]=n,n)},gO=function(r){if(this.ended)return;let n=new WeakMap,i=h(this,pt,"m",cz).call(this,r,n);this._emit("chunk",r,i);for(let o of r.choices){let s=n.get(o),a=i.choices[s?.index??o.index],u=s?.tool_calls??[],{delta:c}=o,l=Ui(h(this,Bt,"f")?.response_format),d=l||h(this,qn,"f"),f=d?lh(a):a.message,p=d?Zn(f,"refusal"):f.refusal,g=!p&&l?Zn(f,"content"):f.content;c?.content!=null&&f.role==="assistant"&&g&&(this._emit("content",c.content,g),this._emit("content.delta",{delta:c.content,snapshot:g,parsed:f.parsed})),c?.refusal!=null&&f.role==="assistant"&&p&&this._emit("refusal.delta",{delta:c.refusal,snapshot:p}),o.logprobs?.content!=null&&f.role==="assistant"&&this._emit("logprobs.content.delta",{content:o.logprobs?.content,snapshot:a.logprobs?.content??[]}),o.logprobs?.refusal!=null&&f.role==="assistant"&&this._emit("logprobs.refusal.delta",{refusal:o.logprobs?.refusal,snapshot:a.logprobs?.refusal??[]});let _=h(this,pt,"m",Pl).call(this,a);a.finish_reason&&(h(this,pt,"m",yO).call(this,a),_.current_tool_call_index!=null&&h(this,pt,"m",_O).call(this,a,_.current_tool_call_index));for(let w of u)_.current_tool_call_index!==w.index&&(h(this,pt,"m",yO).call(this,a),_.current_tool_call_index!=null&&h(this,pt,"m",_O).call(this,a,_.current_tool_call_index)),_.current_tool_call_index=w.index;for(let w of u){let y=f.tool_calls?.[w.index];if(y?.type)if(y.type==="function"){let x=_.tool_call_identities.get(w.index),k;if(x?.parseable){let z=Zn(y.function,"arguments");if(typeof z!="string")throw new S("Chat completion stream contains an unsafe structured JSON snapshot");k=z}else k=y.function.arguments;this._emit("tool_calls.function.arguments.delta",{name:y.function.name,index:w.index,arguments:k,parsed_arguments:y.function.parsed_arguments,arguments_delta:w.arguments_delta})}else y.type!=="custom"&&y}}},_O=function(r,n){let i=h(this,pt,"m",Pl).call(this,r);if(i.done_tool_calls.has(n))return;let s=(h(this,qn,"f")?lh(r):r.message).tool_calls?.[n];if(!s)throw new Error("no tool call snapshot");let a=i.tool_call_identities.get(n);if(a&&vO(s,a),!s.type)throw new Error("tool call snapshot missing `type`");if(s.type==="function"){let u=h(this,Bt,"f")?.tools?.find(f=>Li(f)&&f.function.name===s.function.name),c=null,l=mi(u)||u?.function.strict===!0,d;if(l){h(this,Cr,"f")&&h(this,pt,"m",Tl).call(this,h(this,Cr,"f"));let f=Zn(s.function,"arguments");if(typeof f!="string")throw new S("Chat completion stream contains an unsafe structured JSON snapshot");d=f}else d=s.function.arguments;mi(u)?c=u.$parseRaw(Va(d)):u?.function.strict&&(c=pi({type:"json_schema",$parseRaw:void 0},Va(d))),r.finish_reason&&i.done_tool_calls.add(n),this._emit("tool_calls.function.arguments.done",{name:s.function.name,index:n,arguments:d,parsed_arguments:c})}else s.type!=="custom"&&s},yO=function(r){let n=h(this,pt,"m",Pl).call(this,r),i=Ui(h(this,Bt,"f")?.response_format),o=i||h(this,qn,"f"),s=o?lh(r):r.message,a=o?Zn(s,"refusal"):s.refusal,u=!a&&i,c=u?Zn(s,"content"):s.content;c!=null&&(c!==""||!a&&!s.tool_calls?.length&&!s.function_call)&&!n.content_done&&(u&&h(this,Cr,"f")&&h(this,pt,"m",Tl).call(this,h(this,Cr,"f")),n.content_done=!0,this._emit("content.done",{content:c,parsed:a?null:pi(h(this,Bt,"f")?.response_format,u?Va(c):c)})),a&&!n.refusal_done&&(n.refusal_done=!0,this._emit("refusal.done",{refusal:a})),r.logprobs?.content&&!n.logprobs_content_done&&(n.logprobs_content_done=!0,this._emit("logprobs.content.done",{content:r.logprobs.content})),r.logprobs?.refusal&&!n.logprobs_refusal_done&&(n.logprobs_refusal_done=!0,this._emit("logprobs.refusal.done",{refusal:r.logprobs.refusal}))},Tl=function(r){let n={bytes:0,fragments:0,work:0},i=Ui(h(this,Bt,"f")?.response_format),o=new WeakMap,s=fz(r,"choices",ib,"choice");if(!s)throw new S("Chat completion stream contains an unsafe snapshot choice collection");for(let a=0;a<s.length;a+=1){let u=bO(s,a);if(!u)continue;let c=lh(u),l=Zn(c,"refusal"),d=Zn(c,"content"),f=new Map,p=fz(c,"tool_calls",xs,"tool-call");o.set(u,Object.freeze({message:c,content:d,refusal:l,toolCallCollection:p,toolCalls:f}));let m=h(this,Ka,"f")[u.index];i&&!l&&typeof d=="string"&&Va(d,n,h(this,bn,"f"));for(let[g,_]of m?.tool_call_identities??[]){let w=p&&bO(p,g);if(!w)throw new S("Chat completion stream contains a changed tool call identity");vO(w,_)}if(h(this,qn,"f"))for(let g=0;g<(p?.length??0);g+=1){let _=bO(p,g);if(!_)continue;let w=ob(_);if(!w){let z=Object.getOwnPropertyDescriptor(_,"type");if(z&&!("value"in z))throw new S("Chat completion stream contains an unsafe structured JSON snapshot");if(z?.value!=="function")continue;let $=Object.getOwnPropertyDescriptor(_,"function");if($&&!("value"in $))throw new S("Chat completion stream contains an unsafe structured JSON snapshot");if($&&typeof $.value=="object"&&$.value!==null){let j=Object.getOwnPropertyDescriptor($.value,"name");if(j&&!("value"in j))throw new S("Chat completion stream contains an unsafe structured JSON snapshot")}continue}if(!By(h(this,Bt,"f"),{type:w.type,function:{name:w.name}}))continue;let y=Object.getOwnPropertyDescriptor(_,"function");if(!y||!("value"in y))throw new S("Chat completion stream contains an unsafe structured JSON snapshot");let x=y.value,k=Zn(x,"arguments");if(typeof k!="string")throw new S("Chat completion stream contains an unsafe structured JSON snapshot");Va(k,n,h(this,bn,"f")),f.set(g,Object.freeze({tool:_,function:x,type:w.type,name:w.name,arguments:k}))}}return o},ch=function(){if(this.ended)throw new S("stream has ended, this shouldn't happen");let r=h(this,Cr,"f");if(!r)throw new S("request ended without sending any chunks");let n=h(this,pt,"m",Tl).call(this,r),i=h(this,ws,"f");return P(this,ws,new Set,"f"),P(this,Cr,void 0,"f"),P(this,Ka,[],"f"),lH(r,h(this,Bt,"f"),i,n)},cz=function(r,n){var i,o,s,a,u;let c=h(this,Cr,"f"),{choices:l,obfuscation:d,...f}=r;if(c)r.id&&dh(c,f);else{let g={...f,choices:[]};P(this,Cr,g,"f"),c=g}let p=h(this,Bt,"f")?.n,m=typeof p=="number"&&Number.isSafeInteger(p)&&p>0?Math.min(p,ib):ib;for(let g of r.choices){let{delta:_,finish_reason:w,index:y,logprobs:x=null,...k}=g,z=[];if(n.set(g,Object.freeze({index:y,tool_calls:z})),!Number.isSafeInteger(y)||y<0||y>=m)throw new S(`Chat completion stream contains an invalid choice index: ${y}`);let $=c.choices[y];if(!$){let Y={finish_reason:w??null,index:y,message:{},logprobs:null,...k};c.choices[y]=Y,$=Y}if((Ui(h(this,Bt,"f")?.response_format)||h(this,qn,"f"))&&Zn(lh($),"refusal"),x)if($.logprobs){let{content:Y,refusal:Ge,...Ne}=x;dh($.logprobs,Ne),Y&&((i=$.logprobs).content??(i.content=[]),$.logprobs.content.push(...Y)),Ge&&((o=$.logprobs).refusal??(o.refusal=[]),$.logprobs.refusal.push(...Ge))}else $.logprobs={...x},x.content&&($.logprobs.content=[...x.content]),x.refusal&&($.logprobs.refusal=[...x.refusal]);if(w&&($.finish_reason=w,h(this,Bt,"f")&&(h(this,nb,"f")||GI(h(this,Bt,"f"))))){if(w==="length")throw new gs;if(w==="content_filter")throw new _s}if(dh($,k),!_){Object.freeze(z);continue}h(this,ws,"f").delete(y);let{audio:j,content:A,refusal:K,function_call:M,role:N,...Z}=_,{tool_calls:Q,...ee}=Z,_e=X(Z,"tool_calls")?Q:_.tool_calls;if(dh($.message,ee),j?.expires_at!=null&&j.id==null&&j.data==null&&j.transcript==null&&A==null&&K==null&&M==null&&N==null&&_e==null&&Object.keys(ee).length===0&&h(this,ws,"f").add(y),K&&($.message.refusal=($.message.refusal||"")+K),N&&($.message.role=N),j){let Y=(s=$.message).audio??(s.audio={});j.id!=null&&(Y.id=j.id),j.data!=null&&(Y.data=(Y.data??"")+j.data),j.transcript!=null&&(Y.transcript=(Y.transcript??"")+j.transcript),j.expires_at!=null&&(Y.expires_at=j.expires_at)}if(M&&($.message.function_call?(M.name&&($.message.function_call.name=M.name),M.arguments&&((a=$.message.function_call).arguments??(a.arguments=""),$.message.function_call.arguments+=M.arguments)):$.message.function_call=M),A!=null)if(!$.message.refusal&&Ui(h(this,Bt,"f")?.response_format)){let Y=h(this,pt,"m",Pl).call(this,$),Ge=Y.content_parse_state??(Y.content_parse_state=OO()),Ne=SO(Ge,h(this,bn,"f"),A);$.message.content=(Zn($.message,"content")||"")+A,Ge.has_non_whitespace?Ne&&kO(Ge,h(this,bn,"f"))?(h(this,pt,"m",Tl).call(this,c),$.message.parsed=lz(Va($.message.content))):A.length>0&&($.message.parsed=null):$.message.parsed=null}else $.message.content=($.message.content||"")+A;if(_e){let Y=(u=$.message).tool_calls??(u.tool_calls=[]);for(let Ge of _e){let{index:Ne,id:Gr,type:kt,function:Ut,custom:Er,...ho}=Ge;if(!Number.isSafeInteger(Ne)||Ne<0||Ne>=xs)throw new S(`Chat completion stream contains an invalid tool call index: ${Ne}`);let Yt="",Ye=Y[Ne]??(Y[Ne]={}),I=Ut?.name,v=h(this,qn,"f")?h(this,pt,"m",Pl).call(this,$):void 0,q=v?.tool_call_identities.get(Ne);if(q&&(vO(Ye,q),kt!==void 0&&kt!==q.type||I!==void 0&&I!==q.name))throw new S("Chat completion stream contains a changed tool call identity");if(dh(Ye,ho),Gr&&(Ye.id=Gr),kt&&(Ye.type=kt),Er){let C=Ye.custom??(Ye.custom={name:Er.name??"",input:""});Er.name&&(C.name=Er.name),Er.input&&(C.input+=Er.input)}if(Ut){let C=Ye.function??(Ye.function={name:I??"",arguments:""});if(I&&(C.name=I),v&&!q){let je=ob(Ye),xt=je&&h(this,Bt,"f")?.tools?.find(Qe=>Li(Qe)&&Qe.function.name===je.name);if(je&&(q={...je,parseable:xt!==void 0&&By(h(this,Bt,"f"),{type:je.type,function:{name:je.name}})},v.tool_call_identities.set(Ne,q),!q.parseable)){let Qe=v.tool_call_parse_states.get(Ne);Qe&&(h(this,bn,"f").bytes-=Qe.bytes,h(this,bn,"f").fragments-=Qe.fragments,h(this,bn,"f").work-=Qe.work,v.tool_call_parse_states.delete(Ne))}}let Se=Ut.arguments;if(Se!=null)if(Yt=Se,v&&q?.parseable!==!1){let je=v.tool_call_parse_states.get(Ne);je||(je=OO(),v.tool_call_parse_states.set(Ne,je));let xt=SO(je,h(this,bn,"f"),Se),Qe=Zn(C,"arguments");if(typeof Qe!="string")throw new S("Chat completion stream contains an unsafe structured JSON snapshot");C.arguments=Qe+Se,xt&&q?.parseable===!0&&kO(je,h(this,bn,"f"))?(h(this,pt,"m",Tl).call(this,c),C.parsed_arguments=lz(Va(C.arguments))):Se.length>0&&X(C,"parsed_arguments")&&(C.parsed_arguments=void 0)}else C.arguments+=Se}z.push(Object.freeze({index:Ne,arguments_delta:Yt}))}}Object.freeze(z)}return c},Symbol.asyncIterator)](), buildBody(), _createIterator(), Dm(), events(), _k(), [(Nr=new WeakMap,Rs=new WeakMap,Gn=new WeakMap,Yd=new WeakMap,Qd=new WeakMap,vr=new WeakMap,Oo=new WeakMap,hu=new WeakMap,Cs=new WeakMap,So=new WeakMap,mu=new WeakMap,en=new WeakMap,Hh=new WeakMap,Wh=new WeakMap,Ns=new WeakMap,Ie=new WeakSet,Symbol.asyncIterator)]() (+6 more)

### Community 91 - "_createChatCompletion"
Cohesion: 0.19
Nodes (14): _addChatCompletion(), _addMessage(), _createChatCompletion(), _emit(), _emitFinal(), fh(), GV(), iH() (+6 more)

### Community 92 - "processRunOperation"
Cohesion: 0.22
Nodes (14): awaitPendingTraceBatches(), drainAutoBatchQueue(), _enqueueCompressed(), flush(), _flushCompressedBuffers(), _getBatchSizeLimit(), _getBatchSizeLimitBytes(), _moveQueueToCompressed() (+6 more)

### Community 93 - "clone"
Cohesion: 0.15
Nodes (14): catchall(), clone(), describe(), e9(), EP(), hC(), loose(), meta() (+6 more)

### Community 94 - "createExample"
Cohesion: 0.14
Nodes (14): clonePublicDataset(), createChatExample(), createDataset(), createExample(), createExamples(), createLLMExample(), fk(), hasDataset() (+6 more)

### Community 95 - "_getPaginated"
Cohesion: 0.14
Nodes (14): _getPaginated(), listAgents(), listAnnotationQueues(), listCommits(), listDatasets(), listExamples(), listFeedback(), listFeedbackConfigs() (+6 more)

### Community 96 - "nN"
Cohesion: 0.14
Nodes (14): Aa(), Bse(), _getClientOptions(), iae(), moderateContent(), nae(), nN(), oq() (+6 more)

### Community 97 - "_createIterator"
Cohesion: 0.30
Nodes (14): abort(), [(Bt=new WeakMap,nb=new WeakMap,ws=new WeakMap,Ka=new WeakMap,Cr=new WeakMap,qn=new WeakMap,bn=new WeakMap,pt=new WeakSet,hO=function(){this.ended||(P(this,ws,new Set,"f"),P(this,Cr,void 0,"f"),P(this,bn,{bytes:0,fragments:0,work:0},"f"))},Pl=function(r){let n=h(this,Ka,"f")[r.index];return n||(n={content_done:!1,content_parse_state:void 0,refusal_done:!1,logprobs_content_done:!1,logprobs_refusal_done:!1,done_tool_calls:new Set,current_tool_call_index:null,tool_call_parse_states:new Map,tool_call_identities:new Map},h(this,Ka,"f")[r.index]=n,n)},gO=function(r){if(this.ended)return;let n=new WeakMap,i=h(this,pt,"m",cz).call(this,r,n);this._emit("chunk",r,i);for(let o of r.choices){let s=n.get(o),a=i.choices[s?.index??o.index],u=s?.tool_calls??[],{delta:c}=o,l=Ui(h(this,Bt,"f")?.response_format),d=l||h(this,qn,"f"),f=d?lh(a):a.message,p=d?Zn(f,"refusal"):f.refusal,g=!p&&l?Zn(f,"content"):f.content;c?.content!=null&&f.role==="assistant"&&g&&(this._emit("content",c.content,g),this._emit("content.delta",{delta:c.content,snapshot:g,parsed:f.parsed})),c?.refusal!=null&&f.role==="assistant"&&p&&this._emit("refusal.delta",{delta:c.refusal,snapshot:p}),o.logprobs?.content!=null&&f.role==="assistant"&&this._emit("logprobs.content.delta",{content:o.logprobs?.content,snapshot:a.logprobs?.content??[]}),o.logprobs?.refusal!=null&&f.role==="assistant"&&this._emit("logprobs.refusal.delta",{refusal:o.logprobs?.refusal,snapshot:a.logprobs?.refusal??[]});let _=h(this,pt,"m",Pl).call(this,a);a.finish_reason&&(h(this,pt,"m",yO).call(this,a),_.current_tool_call_index!=null&&h(this,pt,"m",_O).call(this,a,_.current_tool_call_index));for(let w of u)_.current_tool_call_index!==w.index&&(h(this,pt,"m",yO).call(this,a),_.current_tool_call_index!=null&&h(this,pt,"m",_O).call(this,a,_.current_tool_call_index)),_.current_tool_call_index=w.index;for(let w of u){let y=f.tool_calls?.[w.index];if(y?.type)if(y.type==="function"){let x=_.tool_call_identities.get(w.index),k;if(x?.parseable){let z=Zn(y.function,"arguments");if(typeof z!="string")throw new S("Chat completion stream contains an unsafe structured JSON snapshot");k=z}else k=y.function.arguments;this._emit("tool_calls.function.arguments.delta",{name:y.function.name,index:w.index,arguments:k,parsed_arguments:y.function.parsed_arguments,arguments_delta:w.arguments_delta})}else y.type!=="custom"&&y}}},_O=function(r,n){let i=h(this,pt,"m",Pl).call(this,r);if(i.done_tool_calls.has(n))return;let s=(h(this,qn,"f")?lh(r):r.message).tool_calls?.[n];if(!s)throw new Error("no tool call snapshot");let a=i.tool_call_identities.get(n);if(a&&vO(s,a),!s.type)throw new Error("tool call snapshot missing `type`");if(s.type==="function"){let u=h(this,Bt,"f")?.tools?.find(f=>Li(f)&&f.function.name===s.function.name),c=null,l=mi(u)||u?.function.strict===!0,d;if(l){h(this,Cr,"f")&&h(this,pt,"m",Tl).call(this,h(this,Cr,"f"));let f=Zn(s.function,"arguments");if(typeof f!="string")throw new S("Chat completion stream contains an unsafe structured JSON snapshot");d=f}else d=s.function.arguments;mi(u)?c=u.$parseRaw(Va(d)):u?.function.strict&&(c=pi({type:"json_schema",$parseRaw:void 0},Va(d))),r.finish_reason&&i.done_tool_calls.add(n),this._emit("tool_calls.function.arguments.done",{name:s.function.name,index:n,arguments:d,parsed_arguments:c})}else s.type!=="custom"&&s},yO=function(r){let n=h(this,pt,"m",Pl).call(this,r),i=Ui(h(this,Bt,"f")?.response_format),o=i||h(this,qn,"f"),s=o?lh(r):r.message,a=o?Zn(s,"refusal"):s.refusal,u=!a&&i,c=u?Zn(s,"content"):s.content;c!=null&&(c!==""||!a&&!s.tool_calls?.length&&!s.function_call)&&!n.content_done&&(u&&h(this,Cr,"f")&&h(this,pt,"m",Tl).call(this,h(this,Cr,"f")),n.content_done=!0,this._emit("content.done",{content:c,parsed:a?null:pi(h(this,Bt,"f")?.response_format,u?Va(c):c)})),a&&!n.refusal_done&&(n.refusal_done=!0,this._emit("refusal.done",{refusal:a})),r.logprobs?.content&&!n.logprobs_content_done&&(n.logprobs_content_done=!0,this._emit("logprobs.content.done",{content:r.logprobs.content})),r.logprobs?.refusal&&!n.logprobs_refusal_done&&(n.logprobs_refusal_done=!0,this._emit("logprobs.refusal.done",{refusal:r.logprobs.refusal}))},Tl=function(r){let n={bytes:0,fragments:0,work:0},i=Ui(h(this,Bt,"f")?.response_format),o=new WeakMap,s=fz(r,"choices",ib,"choice");if(!s)throw new S("Chat completion stream contains an unsafe snapshot choice collection");for(let a=0;a<s.length;a+=1){let u=bO(s,a);if(!u)continue;let c=lh(u),l=Zn(c,"refusal"),d=Zn(c,"content"),f=new Map,p=fz(c,"tool_calls",xs,"tool-call");o.set(u,Object.freeze({message:c,content:d,refusal:l,toolCallCollection:p,toolCalls:f}));let m=h(this,Ka,"f")[u.index];i&&!l&&typeof d=="string"&&Va(d,n,h(this,bn,"f"));for(let[g,_]of m?.tool_call_identities??[]){let w=p&&bO(p,g);if(!w)throw new S("Chat completion stream contains a changed tool call identity");vO(w,_)}if(h(this,qn,"f"))for(let g=0;g<(p?.length??0);g+=1){let _=bO(p,g);if(!_)continue;let w=ob(_);if(!w){let z=Object.getOwnPropertyDescriptor(_,"type");if(z&&!("value"in z))throw new S("Chat completion stream contains an unsafe structured JSON snapshot");if(z?.value!=="function")continue;let $=Object.getOwnPropertyDescriptor(_,"function");if($&&!("value"in $))throw new S("Chat completion stream contains an unsafe structured JSON snapshot");if($&&typeof $.value=="object"&&$.value!==null){let j=Object.getOwnPropertyDescriptor($.value,"name");if(j&&!("value"in j))throw new S("Chat completion stream contains an unsafe structured JSON snapshot")}continue}if(!By(h(this,Bt,"f"),{type:w.type,function:{name:w.name}}))continue;let y=Object.getOwnPropertyDescriptor(_,"function");if(!y||!("value"in y))throw new S("Chat completion stream contains an unsafe structured JSON snapshot");let x=y.value,k=Zn(x,"arguments");if(typeof k!="string")throw new S("Chat completion stream contains an unsafe structured JSON snapshot");Va(k,n,h(this,bn,"f")),f.set(g,Object.freeze({tool:_,function:x,type:w.type,name:w.name,arguments:k}))}}return o},ch=function(){if(this.ended)throw new S("stream has ended, this shouldn't happen");let r=h(this,Cr,"f");if(!r)throw new S("request ended without sending any chunks");let n=h(this,pt,"m",Tl).call(this,r),i=h(this,ws,"f");return P(this,ws,new Set,"f"),P(this,Cr,void 0,"f"),P(this,Ka,[],"f"),lH(r,h(this,Bt,"f"),i,n)},cz=function(r,n){var i,o,s,a,u;let c=h(this,Cr,"f"),{choices:l,obfuscation:d,...f}=r;if(c)r.id&&dh(c,f);else{let g={...f,choices:[]};P(this,Cr,g,"f"),c=g}let p=h(this,Bt,"f")?.n,m=typeof p=="number"&&Number.isSafeInteger(p)&&p>0?Math.min(p,ib):ib;for(let g of r.choices){let{delta:_,finish_reason:w,index:y,logprobs:x=null,...k}=g,z=[];if(n.set(g,Object.freeze({index:y,tool_calls:z})),!Number.isSafeInteger(y)||y<0||y>=m)throw new S(`Chat completion stream contains an invalid choice index: ${y}`);let $=c.choices[y];if(!$){let Y={finish_reason:w??null,index:y,message:{},logprobs:null,...k};c.choices[y]=Y,$=Y}if((Ui(h(this,Bt,"f")?.response_format)||h(this,qn,"f"))&&Zn(lh($),"refusal"),x)if($.logprobs){let{content:Y,refusal:Ge,...Ne}=x;dh($.logprobs,Ne),Y&&((i=$.logprobs).content??(i.content=[]),$.logprobs.content.push(...Y)),Ge&&((o=$.logprobs).refusal??(o.refusal=[]),$.logprobs.refusal.push(...Ge))}else $.logprobs={...x},x.content&&($.logprobs.content=[...x.content]),x.refusal&&($.logprobs.refusal=[...x.refusal]);if(w&&($.finish_reason=w,h(this,Bt,"f")&&(h(this,nb,"f")||GI(h(this,Bt,"f"))))){if(w==="length")throw new gs;if(w==="content_filter")throw new _s}if(dh($,k),!_){Object.freeze(z);continue}h(this,ws,"f").delete(y);let{audio:j,content:A,refusal:K,function_call:M,role:N,...Z}=_,{tool_calls:Q,...ee}=Z,_e=X(Z,"tool_calls")?Q:_.tool_calls;if(dh($.message,ee),j?.expires_at!=null&&j.id==null&&j.data==null&&j.transcript==null&&A==null&&K==null&&M==null&&N==null&&_e==null&&Object.keys(ee).length===0&&h(this,ws,"f").add(y),K&&($.message.refusal=($.message.refusal||"")+K),N&&($.message.role=N),j){let Y=(s=$.message).audio??(s.audio={});j.id!=null&&(Y.id=j.id),j.data!=null&&(Y.data=(Y.data??"")+j.data),j.transcript!=null&&(Y.transcript=(Y.transcript??"")+j.transcript),j.expires_at!=null&&(Y.expires_at=j.expires_at)}if(M&&($.message.function_call?(M.name&&($.message.function_call.name=M.name),M.arguments&&((a=$.message.function_call).arguments??(a.arguments=""),$.message.function_call.arguments+=M.arguments)):$.message.function_call=M),A!=null)if(!$.message.refusal&&Ui(h(this,Bt,"f")?.response_format)){let Y=h(this,pt,"m",Pl).call(this,$),Ge=Y.content_parse_state??(Y.content_parse_state=OO()),Ne=SO(Ge,h(this,bn,"f"),A);$.message.content=(Zn($.message,"content")||"")+A,Ge.has_non_whitespace?Ne&&kO(Ge,h(this,bn,"f"))?(h(this,pt,"m",Tl).call(this,c),$.message.parsed=lz(Va($.message.content))):A.length>0&&($.message.parsed=null):$.message.parsed=null}else $.message.content=($.message.content||"")+A;if(_e){let Y=(u=$.message).tool_calls??(u.tool_calls=[]);for(let Ge of _e){let{index:Ne,id:Gr,type:kt,function:Ut,custom:Er,...ho}=Ge;if(!Number.isSafeInteger(Ne)||Ne<0||Ne>=xs)throw new S(`Chat completion stream contains an invalid tool call index: ${Ne}`);let Yt="",Ye=Y[Ne]??(Y[Ne]={}),I=Ut?.name,v=h(this,qn,"f")?h(this,pt,"m",Pl).call(this,$):void 0,q=v?.tool_call_identities.get(Ne);if(q&&(vO(Ye,q),kt!==void 0&&kt!==q.type||I!==void 0&&I!==q.name))throw new S("Chat completion stream contains a changed tool call identity");if(dh(Ye,ho),Gr&&(Ye.id=Gr),kt&&(Ye.type=kt),Er){let C=Ye.custom??(Ye.custom={name:Er.name??"",input:""});Er.name&&(C.name=Er.name),Er.input&&(C.input+=Er.input)}if(Ut){let C=Ye.function??(Ye.function={name:I??"",arguments:""});if(I&&(C.name=I),v&&!q){let je=ob(Ye),xt=je&&h(this,Bt,"f")?.tools?.find(Qe=>Li(Qe)&&Qe.function.name===je.name);if(je&&(q={...je,parseable:xt!==void 0&&By(h(this,Bt,"f"),{type:je.type,function:{name:je.name}})},v.tool_call_identities.set(Ne,q),!q.parseable)){let Qe=v.tool_call_parse_states.get(Ne);Qe&&(h(this,bn,"f").bytes-=Qe.bytes,h(this,bn,"f").fragments-=Qe.fragments,h(this,bn,"f").work-=Qe.work,v.tool_call_parse_states.delete(Ne))}}let Se=Ut.arguments;if(Se!=null)if(Yt=Se,v&&q?.parseable!==!1){let je=v.tool_call_parse_states.get(Ne);je||(je=OO(),v.tool_call_parse_states.set(Ne,je));let xt=SO(je,h(this,bn,"f"),Se),Qe=Zn(C,"arguments");if(typeof Qe!="string")throw new S("Chat completion stream contains an unsafe structured JSON snapshot");C.arguments=Qe+Se,xt&&q?.parseable===!0&&kO(je,h(this,bn,"f"))?(h(this,pt,"m",Tl).call(this,c),C.parsed_arguments=lz(Va(C.arguments))):Se.length>0&&X(C,"parsed_arguments")&&(C.parsed_arguments=void 0)}else C.arguments+=Se}z.push(Object.freeze({index:Ne,arguments_delta:Yt}))}}Object.freeze(z)}return c},Symbol.asyncIterator)](), buildBody(), _createIterator(), Dm(), events(), _k(), [(Nr=new WeakMap,Rs=new WeakMap,Gn=new WeakMap,Yd=new WeakMap,Qd=new WeakMap,vr=new WeakMap,Oo=new WeakMap,hu=new WeakMap,Cs=new WeakMap,So=new WeakMap,mu=new WeakMap,en=new WeakMap,Hh=new WeakMap,Wh=new WeakMap,Ns=new WeakMap,Ie=new WeakSet,Symbol.asyncIterator)]() (+6 more)

### Community 98 - "P"
Cohesion: 0.15
Nodes (14): checkAction(), ct(), emitted(), enable(), error(), finish(), invalidateToken(), iterate() (+6 more)

### Community 99 - "Pt"
Cohesion: 0.18
Nodes (14): getDefaultClientConfig(), getDefaultConfig(), hX(), I4(), KQ(), nt(), oV(), Pt() (+6 more)

### Community 100 - "oi"
Cohesion: 0.17
Nodes (13): aQ(), CN(), getFormatInstructions(), hn(), hoe(), _J(), jc(), jN() (+5 more)

### Community 101 - "X"
Cohesion: 0.17
Nodes (13): ate(), attach(), c4(), CF(), dh(), eO(), g4(), gX() (+5 more)

### Community 102 - "Kn"
Cohesion: 0.15
Nodes (13): audioSpeeches(), audioTranscriptions(), codeInterpreterSessions(), completions(), costs(), decisions(), embeddings(), fileSearchCalls() (+5 more)

### Community 103 - "P"
Cohesion: 0.17
Nodes (13): $b(), checkAction(), emitted(), enable(), error(), finalResult(), finish(), invalidateToken() (+5 more)

### Community 104 - "be"
Cohesion: 0.19
Nodes (13): be(), cR(), doe(), gR(), loe(), nR(), qT(), rR() (+5 more)

### Community 105 - "bk"
Cohesion: 0.15
Nodes (13): bk(), c7(), d7(), due(), fue(), l7(), mue(), N7() (+5 more)

### Community 106 - "He"
Cohesion: 0.17
Nodes (13): BW(), createResponse(), fW(), g1(), He(), iJ(), pW(), qO() (+5 more)

### Community 107 - "setSpanAttributes"
Cohesion: 0.18
Nodes (13): createSpanForRun(), exportBatch(), extractModelName(), extractUnifiedRunTokens(), finishSpanSetup(), getUnifiedRunTokens(), i7(), o7() (+5 more)

### Community 108 - "buildRequest"
Cohesion: 0.17
Nodes (13): adminAPIKeyAuth(), apiKeyAuth(), authHeaders(), buildHeaders(), buildRequest(), _buildWebSocketHeaders(), defaultIdempotencyKey(), e_() (+5 more)

### Community 109 - "Kn"
Cohesion: 0.15
Nodes (13): audioSpeeches(), audioTranscriptions(), codeInterpreterSessions(), completions(), costs(), decisions(), embeddings(), fileSearchCalls() (+5 more)

### Community 110 - "bk"
Cohesion: 0.15
Nodes (13): bk(), c7(), d7(), due(), fue(), l7(), mue(), N7() (+5 more)

### Community 111 - "invocationParams"
Cohesion: 0.26
Nodes (13): _combineCallOptions(), completionWithRetry(), _convertCompletionsDeltaToBaseMessageChunk(), getLsParams(), _getReasoningParams(), _getResponseFormat(), gq(), invocationParams() (+5 more)

### Community 112 - "poll"
Cohesion: 0.15
Nodes (13): createAndPoll(), L3(), oD(), poll(), prepare(), r1(), submitToolOutputs(), submitToolOutputsAndPoll() (+5 more)

### Community 113 - "setSpanAttributes"
Cohesion: 0.18
Nodes (13): createSpanForRun(), exportBatch(), extractModelName(), extractUnifiedRunTokens(), finishSpanSetup(), getUnifiedRunTokens(), i7(), o7() (+5 more)

### Community 114 - "creator-studio/runtime/cruse-render.js"
Cohesion: 0.39
Nodes (11): dropContent, htmlTags, inline(), node(), PRESENTATION_CSS, renderChart(), renderMarkdown(), renderRichComponent() (+3 more)

### Community 115 - "xG"
Cohesion: 0.18
Nodes (12): ag(), aM(), aS(), bearerAuth(), _callApiKey(), Kf(), uS(), xG() (+4 more)

### Community 116 - "ri"
Cohesion: 0.21
Nodes (6): append(), bc(), grow(), KY(), ri(), zY()

### Community 117 - "Sr"
Cohesion: 0.20
Nodes (12): cQ(), _getDatasetExamplesMultiPartSupport(), _getPlatformEndpointPath(), i2(), pullAgent(), _pullDirectory(), pullSkill(), push() (+4 more)

### Community 118 - "hi"
Cohesion: 0.17
Nodes (12): currentEvent(), currentMessageSnapshot(), currentRun(), currentRunStepSnapshot(), H1(), hi(), hW(), L3() (+4 more)

### Community 119 - "Pt"
Cohesion: 0.23
Nodes (12): EX(), getDefaultConfig(), I4(), KQ(), nt(), oV(), Pt(), qQ() (+4 more)

### Community 120 - "ToolSandbox"
Cohesion: 0.27
Nodes (5): assertNoExternalImports(), ToolSandbox, verifyIntegrity(), trustedPolicy(), trustedScriptUrl()

### Community 121 - "pattern-atlas/runtime/cruse-render.js"
Cohesion: 0.39
Nodes (11): dropContent, htmlTags, inline(), node(), PRESENTATION_CSS, renderChart(), renderMarkdown(), renderRichComponent() (+3 more)

### Community 122 - "_o"
Cohesion: 0.18
Nodes (11): Ay(), fromSSEResponse(), u(), GK(), lD(), Lv(), Na(), _o() (+3 more)

### Community 123 - "ToolSandbox"
Cohesion: 0.27
Nodes (5): assertNoExternalImports(), ToolSandbox, verifyIntegrity(), trustedPolicy(), trustedScriptUrl()

### Community 124 - "Cc"
Cohesion: 0.22
Nodes (11): Cc(), fetchWithTimeout(), FT(), H4(), _makeAbort(), $N(), Nc(), uQ() (+3 more)

### Community 125 - "Ze"
Cohesion: 0.25
Nodes (11): hY(), Jse(), NY(), q2(), Qy(), vy(), WY(), X2() (+3 more)

### Community 126 - "_emit"
Cohesion: 0.22
Nodes (11): _addChatCompletion(), _addMessage(), _emit(), _emitFinal(), GV(), iz(), KA(), _run() (+3 more)

### Community 127 - "call"
Cohesion: 0.22
Nodes (11): call(), callWithOptions(), callWithRetries(), gL(), Koe(), oS(), tM(), TR() (+3 more)

### Community 128 - "He"
Cohesion: 0.20
Nodes (11): createResponse(), fW(), g1(), He(), iJ(), pW(), RD(), rg() (+3 more)

### Community 129 - "_getPaginated"
Cohesion: 0.18
Nodes (11): _getPaginated(), listAnnotationQueues(), listCommits(), listDatasets(), listExamples(), listFeedback(), listFeedbackConfigs(), listPresignedFeedbackTokens() (+3 more)

### Community 130 - "vb"
Cohesion: 0.27
Nodes (10): content(), eg(), J1(), K1(), Kb(), Rf(), vb(), f() (+2 more)

### Community 131 - "En"
Cohesion: 0.22
Nodes (10): _createRepo(), currentAuthHeader(), En(), getDefaultClientConfig(), iQ(), JX(), k4(), nQ() (+2 more)

### Community 132 - "iN"
Cohesion: 0.24
Nodes (10): gae(), hae(), Im(), iN(), KZ(), pae(), pl(), QA() (+2 more)

### Community 133 - "McpClient"
Cohesion: 0.38
Nodes (4): hostOf(), McpClient, parseMaybeSse(), readJsonRpcResponse()

### Community 135 - "hi"
Cohesion: 0.20
Nodes (10): BW(), currentEvent(), currentMessageSnapshot(), currentRun(), currentRunStepSnapshot(), H1(), hi(), hW() (+2 more)

### Community 136 - "McpClient"
Cohesion: 0.38
Nodes (4): hostOf(), McpClient, parseMaybeSse(), readJsonRpcResponse()

### Community 138 - "buildURL"
Cohesion: 0.22
Nodes (9): $7(), buildURL(), defaultQuery(), E7(), HU(), Ik(), stringifyQuery(), VU() (+1 more)

### Community 139 - "nN"
Cohesion: 0.22
Nodes (9): Aa(), _getClientOptions(), iae(), moderateContent(), nae(), nN(), oq(), rae() (+1 more)

### Community 140 - "ff"
Cohesion: 0.31
Nodes (9): accept(), downloadRecording(), ff(), fork(), hangup(), Lk(), refer(), reject() (+1 more)

### Community 141 - "ia"
Cohesion: 0.22
Nodes (9): Aw(), _callerHeaders(), fromRunLogPatch(), headers(), ia(), o2(), oa(), r2() (+1 more)

### Community 142 - "transform"
Cohesion: 0.25
Nodes (8): _baseMessageContentToString(), _baseMessageToString(), _concatOutputChunks(), _diff(), k2(), transform(), _transformStreamWithConfig(), yv()

### Community 143 - "createFeedback"
Cohesion: 0.25
Nodes (9): _canBatchFeedback(), _checkFeedbackSessionId(), createFeedback(), e2(), _ensureServerInfo(), _getServerInfo(), _logEvaluationFeedback(), _selectEvalResults() (+1 more)

### Community 144 - "Sj"
Cohesion: 0.22
Nodes (8): CI(), Dy(), _G(), q5(), Sj(), withOptions(), Z5(), zm()

### Community 145 - "poll"
Cohesion: 0.22
Nodes (9): createAndPoll(), oD(), poll(), r1(), submitToolOutputs(), submitToolOutputsAndPoll(), upload(), uploadAndPoll() (+1 more)

### Community 146 - "multipartIngestRuns"
Cohesion: 0.28
Nodes (9): _createMultipartStream(), _createNodeFetchBody(), multipartIngestRuns(), _sendMultipartRequest(), _serializeBody(), _serializeFeedbackPart(), _serializeQueuedOperation(), _serializeRunParts() (+1 more)

### Community 147 - "l4"
Cohesion: 0.25
Nodes (9): DX(), l4(), LX(), mp(), ow(), R4(), T4(), _writeTraceToFallbackDir() (+1 more)

### Community 148 - "jz"
Cohesion: 0.22
Nodes (9): Aae(), Dp(), Fj(), jz(), KZ(), vae(), vc(), wae() (+1 more)

### Community 149 - "ff"
Cohesion: 0.31
Nodes (9): accept(), downloadRecording(), EX(), ff(), fork(), hangup(), refer(), reject() (+1 more)

### Community 150 - "Sj"
Cohesion: 0.22
Nodes (8): CI(), Dy(), _G(), q5(), Sj(), withOptions(), Z5(), zm()

### Community 151 - "_getPlatformEndpointPath"
Cohesion: 0.25
Nodes (9): deleteExamples(), _getDatasetExamplesMultiPartSupport(), _getPlatformEndpointPath(), i2(), pullAgent(), _pullDirectory(), pullSkill(), updateExamplesMultipart() (+1 more)

### Community 152 - "l4"
Cohesion: 0.25
Nodes (9): DX(), l4(), LX(), mp(), ow(), R4(), T4(), _writeTraceToFallbackDir() (+1 more)

### Community 153 - "getHostUrl"
Cohesion: 0.28
Nodes (9): getDatasetUrl(), getHostUrl(), getProjectUrl(), getRunUrl(), _getTenantId(), listSharedExamples(), readDatasetSharedSchema(), _resolveAddress() (+1 more)

### Community 154 - "ej"
Cohesion: 0.25
Nodes (8): a5(), ej(), Qb(), qI(), TI(), u5(), YN(), zD()

### Community 155 - "_assembleMessage"
Cohesion: 0.25
Nodes (8): _assembleMessage(), Cue(), iue(), nue(), output(), rue(), then(), Tue()

### Community 156 - "refreshOAuthToken"
Cohesion: 0.29
Nodes (8): B4(), c2(), F4(), gc(), getAuthHeader(), refreshOAuthToken(), rQ(), tQ()

### Community 157 - "T$"
Cohesion: 0.32
Nodes (8): boe(), ca(), see(), "~standard"(), T$(), d(), o(), u()

### Community 158 - "readProject"
Cohesion: 0.29
Nodes (8): createComparativeExperiment(), deleteProject(), _getCursorPaginatedList(), getRunStats(), listGroupRuns(), listRuns(), listThreads(), readProject()

### Community 159 - "parseResult"
Cohesion: 0.25
Nodes (8): Df(), ln(), parsePartialResult(), parseResult(), parseResultWithPrompt(), _validateResult(), xF(), xp()

### Community 160 - "w1"
Cohesion: 0.29
Nodes (8): Ed(), eE(), FO(), KW(), qW(), UO(), w1(), ZW()

### Community 161 - "safeParse"
Cohesion: 0.25
Nodes (8): gD(), isNullable(), isOptional(), _parseAsync(), _parseSync(), safeParse(), safeParseAsync(), validate()

### Community 163 - "ej"
Cohesion: 0.25
Nodes (8): a5(), ej(), Qb(), qI(), TI(), u5(), YN(), zD()

### Community 164 - "configure"
Cohesion: 0.25
Nodes (8): configure(), _configureSync(), getStaleEntries(), PX(), refreshStaleEntries(), set(), startRefreshLoop(), stop()

### Community 165 - "readProject"
Cohesion: 0.29
Nodes (8): createComparativeExperiment(), deleteProject(), _getCursorPaginatedList(), getRunStats(), listGroupRuns(), listRuns(), listThreads(), readProject()

### Community 166 - "w1"
Cohesion: 0.29
Nodes (8): Ed(), eE(), FO(), KW(), qW(), UO(), w1(), ZW()

### Community 168 - "Jm"
Cohesion: 0.33
Nodes (7): AD(), Ao(), jj(), Jm(), K5(), La(), Sl()

### Community 169 - "_processBatch"
Cohesion: 0.33
Nodes (7): _applyReplicaWorkspace(), batchIngestRuns(), _postBatchIngestRuns(), _postFeedback(), _postFeedbacks(), _processBatch(), _sendBatchToOTELTranslator()

### Community 170 - "withStructuredOutput"
Cohesion: 0.33
Nodes (7): asTool(), bindTools(), _convertChatOpenAIToolToCompletionsTool(), Goe(), withConfig(), withStructuredOutput(), zc()

### Community 171 - "setLimit"
Cohesion: 0.29
Nodes (7): Bf(), Gt(), gte(), jF(), kL(), lte(), setLimit()

### Community 172 - "LI"
Cohesion: 0.29
Nodes (7): bue(), gue(), hue(), Km(), LI(), UI(), yue()

### Community 173 - "Qn"
Cohesion: 0.38
Nodes (7): dG(), fg(), mM(), mS(), pg(), pS(), Qn()

### Community 174 - "tp"
Cohesion: 0.29
Nodes (7): G7(), query(), queryItems(), queryV2(), queryV2Items(), s4(), tp()

### Community 175 - "streamEvents"
Cohesion: 0.29
Nodes (7): getGraph(), getName(), _separateRunnableConfigFromCallOptions(), _separateRunnableConfigFromCallOptionsCompat(), streamEvents(), _streamEventsV1(), streamV2()

### Community 176 - "kG"
Cohesion: 0.67
Nodes (7): kG(), a(), i(), n(), o(), s(), u()

### Community 177 - "Su"
Cohesion: 0.33
Nodes (6): listEvents(), pause(), resume(), Su(), tu(), wD()

### Community 178 - "assertRequest"
Cohesion: 0.29
Nodes (7): adoptRequestHeaders(), assertRequest(), authorizePlannedRequest(), bindRequest(), DI(), requestSnapshot(), snapshotAPIURL()

### Community 179 - "fetch"
Cohesion: 0.43
Nodes (7): applyCurrentAuthHeaders(), fetch(), getProfileManagedAuthorizationHeader(), hasExplicitAuthHeader(), isProfileManagedAuthorizationHeader(), Pn(), Wb()

### Community 180 - "setLimit"
Cohesion: 0.29
Nodes (7): Bf(), Gt(), gte(), jF(), kL(), lte(), setLimit()

### Community 181 - "tp"
Cohesion: 0.29
Nodes (7): G7(), query(), queryItems(), queryV2(), queryV2Items(), s4(), tp()

### Community 182 - "oi"
Cohesion: 0.29
Nodes (7): _J(), jc(), oi(), tae(), tK(), ut(), vne()

### Community 183 - "vb"
Cohesion: 0.43
Nodes (7): J1(), K1(), Kb(), vb(), f(), p(), Zb()

### Community 184 - "kG"
Cohesion: 0.67
Nodes (7): kG(), a(), i(), n(), o(), s(), u()

### Community 185 - "Su"
Cohesion: 0.33
Nodes (6): listEvents(), pause(), resume(), Su(), tu(), wD()

### Community 186 - "s"
Cohesion: 0.33
Nodes (5): $1(), gW(), responsePromise(), s(), tapOutputIterable()

### Community 187 - "OL"
Cohesion: 0.33
Nodes (6): A_(), DS(), jG(), OL(), TS(), xL()

### Community 188 - "fetch"
Cohesion: 0.53
Nodes (6): applyCurrentAuthHeaders(), fetch(), getProfileManagedAuthorizationHeader(), hasExplicitAuthHeader(), isProfileManagedAuthorizationHeader(), Pn()

### Community 189 - "call"
Cohesion: 0.40
Nodes (6): call(), callWithOptions(), callWithRetries(), gL(), Koe(), vt()

### Community 190 - "concat"
Cohesion: 0.67
Nodes (6): concat(), Du(), It(), Mr(), vS(), xS()

### Community 191 - "Sy"
Cohesion: 0.40
Nodes (6): DI(), IY(), Sy(), i(), o(), Z2()

### Community 192 - "getNumTokens"
Cohesion: 0.47
Nodes (6): dK(), _getEstimatedTokenCountFromPrompt(), getNumTokens(), _getNumTokensFromGenerations(), getNumTokensFromMessages(), uN()

### Community 193 - "_identifyingParams"
Cohesion: 0.47
Nodes (6): ensureStarted(), _getSerializedCacheKeyParametersForCall(), _identifyingParams(), _llmType(), _modelType(), serialize()

### Community 194 - "startRefreshLoop"
Cohesion: 0.33
Nodes (6): getStaleEntries(), PX(), refreshStaleEntries(), set(), startRefreshLoop(), stop()

### Community 195 - "OL"
Cohesion: 0.33
Nodes (6): A_(), DS(), jG(), OL(), TS(), xL()

### Community 196 - "getNumTokens"
Cohesion: 0.47
Nodes (6): dK(), _getEstimatedTokenCountFromPrompt(), getNumTokens(), _getNumTokensFromGenerations(), getNumTokensFromMessages(), uN()

### Community 197 - "zj"
Cohesion: 0.40
Nodes (6): eM(), Ly(), qj(), sS(), yae(), zj()

### Community 198 - "_identifyingParams"
Cohesion: 0.47
Nodes (6): ensureStarted(), _getSerializedCacheKeyParametersForCall(), _identifyingParams(), _llmType(), _modelType(), serialize()

### Community 199 - "nextPageRequestOptions"
Cohesion: 0.40
Nodes (6): getNextPage(), getPaginatedItems(), hasNextPage(), Hf(), nextPageRequestOptions(), Nm()

### Community 200 - "stream"
Cohesion: 0.33
Nodes (4): stream(), r(), streamLog(), u1()

### Community 201 - "Wa"
Cohesion: 0.50
Nodes (5): activate(), deactivate(), RO(), uy(), Wa()

### Community 202 - "qse"
Cohesion: 0.40
Nodes (5): Bse(), qse(), use(), Wse(), Zse()

### Community 203 - "cidrv6"
Cohesion: 0.40
Nodes (5): cidrv6(), fromHeader(), Fx(), LQ(), p2()

### Community 204 - "f9"
Cohesion: 0.40
Nodes (5): f9(), gse(), hse(), _se(), vse()

### Community 205 - "pullPromptCommit"
Cohesion: 0.40
Nodes (5): _fetchPromptFromApi(), _getPromptCacheKey(), mQ(), _pullPrompt(), pullPromptCommit()

### Community 206 - "removeNode"
Cohesion: 0.40
Nodes (5): firstNode(), lastNode(), removeNode(), trimFirstNode(), trimLastNode()

### Community 207 - "stream"
Cohesion: 0.40
Nodes (3): stream(), streamLog(), u1()

### Community 209 - "Wa"
Cohesion: 0.50
Nodes (5): activate(), deactivate(), RO(), uy(), Wa()

### Community 210 - "r2"
Cohesion: 0.40
Nodes (5): _callerHeaders(), headers(), o2(), r2(), t2()

### Community 211 - "cidrv6"
Cohesion: 0.40
Nodes (5): cidrv6(), fromHeader(), Fx(), LQ(), p2()

### Community 212 - "pullPromptCommit"
Cohesion: 0.40
Nodes (5): _fetchPromptFromApi(), _getPromptCacheKey(), mQ(), _pullPrompt(), pullPromptCommit()

### Community 213 - "removeNode"
Cohesion: 0.40
Nodes (5): firstNode(), lastNode(), removeNode(), trimFirstNode(), trimLastNode()

### Community 214 - "gh"
Cohesion: 0.40
Nodes (5): gD(), gh(), _parseAsync(), safeParseAsync(), validate()

### Community 215 - "methodRequest"
Cohesion: 0.40
Nodes (5): methodRequest(), patch(), post(), put(), request()

### Community 216 - "streamEvents"
Cohesion: 0.40
Nodes (5): _separateRunnableConfigFromCallOptions(), _separateRunnableConfigFromCallOptionsCompat(), streamEvents(), _streamEventsV1(), streamV2()

### Community 218 - "e"
Cohesion: 0.50
Nodes (4): An(), cG(), QM(), e()

### Community 219 - "Dae"
Cohesion: 0.50
Nodes (4): Dae(), Lae(), Mae(), uK()

### Community 220 - "_getOpenAPIBaseUrl"
Cohesion: 0.50
Nodes (4): DL(), _getOpenAPIBaseUrl(), _newOpenAPIClient(), openAPIClient()

### Community 221 - "kK"
Cohesion: 0.50
Nodes (4): Ea(), kK(), wue(), xue()

### Community 222 - "ensureReader"
Cohesion: 0.50
Nodes (4): ensureReader(), return(), [Symbol.asyncDispose](), throw()

### Community 223 - "eQ"
Cohesion: 0.50
Nodes (4): eQ(), q4(), QX(), Rx()

### Community 224 - "zu"
Cohesion: 0.50
Nodes (4): fromStandardAudioBlock(), fromStandardFileBlock(), mv(), zu()

### Community 225 - "z9"
Cohesion: 0.50
Nodes (4): iC(), MC(), YR(), z9()

### Community 226 - "[Symbol.for("nodejs.util.inspect.custom")]"
Cohesion: 0.50
Nodes (4): [Symbol.for("nodejs.util.inspect.custom")](), toString(), yG(), r()

### Community 227 - "creator-studio/runtime/turn-status.js"
Cohesion: 0.83
Nodes (3): concise(), humanize(), statusTextForEvent()

### Community 228 - "_getOpenAPIBaseUrl"
Cohesion: 0.50
Nodes (4): DL(), _getOpenAPIBaseUrl(), _newOpenAPIClient(), openAPIClient()

### Community 229 - "kK"
Cohesion: 0.50
Nodes (4): Ea(), kK(), wue(), xue()

### Community 230 - "ensureReader"
Cohesion: 0.50
Nodes (4): ensureReader(), return(), [Symbol.asyncDispose](), throw()

### Community 231 - "zu"
Cohesion: 0.50
Nodes (4): fromStandardAudioBlock(), fromStandardFileBlock(), mv(), zu()

### Community 232 - "z9"
Cohesion: 0.50
Nodes (4): iC(), MC(), YR(), z9()

### Community 233 - "[Symbol.for("nodejs.util.inspect.custom")]"
Cohesion: 0.50
Nodes (4): [Symbol.for("nodejs.util.inspect.custom")](), toString(), yG(), r()

### Community 234 - "pattern-atlas/runtime/turn-status.js"
Cohesion: 0.83
Nodes (3): concise(), humanize(), statusTextForEvent()

### Community 235 - "setHandlers"
Cohesion: 0.67
Nodes (3): addHandler(), setHandler(), setHandlers()

### Community 236 - "_repoExists"
Cohesion: 0.67
Nodes (3): agentExists(), _repoExists(), skillExists()

### Community 237 - "Rl"
Cohesion: 0.67
Nodes (3): aH(), Rl(), uH()

### Community 238 - "pipe"
Cohesion: 0.67
Nodes (3): assign(), pick(), pipe()

### Community 239 - "int"
Cohesion: 0.67
Nodes (3): bA(), int(), safe()

### Community 240 - "Bae"
Cohesion: 0.67
Nodes (3): Bae(), Fae(), Uae()

### Community 241 - "_write"
Cohesion: 0.67
Nodes (3): close(), _write(), writeParts()

### Community 242 - "count"
Cohesion: 0.67
Nodes (3): count(), q8(), RW()

### Community 243 - "drawMermaid"
Cohesion: 0.67
Nodes (3): drawMermaid(), drawMermaidPng(), reid()

### Community 244 - "Mu"
Cohesion: 0.67
Nodes (3): ES(), Mu(), SM()

### Community 245 - "getToken"
Cohesion: 0.67
Nodes (3): F5(), getToken(), remainingTimeout()

### Community 246 - "multipleOf"
Cohesion: 0.67
Nodes (3): fa(), multipleOf(), step()

### Community 247 - "get"
Cohesion: 0.67
Nodes (3): get(), _getResponse(), readDatasetOpenaiFinetuning()

### Community 248 - "getInstance"
Cohesion: 0.67
Nodes (3): getInstance(), getRunnableConfig(), runWithConfig()

### Community 249 - "isInstance"
Cohesion: 0.67
Nodes (3): hS(), isInstance(), [Symbol.hasInstance]()

### Community 250 - "iterPages"
Cohesion: 0.67
Nodes (3): iterPages(), [(Ty=new WeakMap,Symbol.asyncIterator)](), [(Uv=new WeakMap,Symbol.asyncIterator)]()

### Community 251 - "QC"
Cohesion: 0.67
Nodes (3): k9(), QC(), xse()

### Community 252 - "_likeOrUnlikePrompt"
Cohesion: 0.67
Nodes (3): _likeOrUnlikePrompt(), likePrompt(), unlikePrompt()

### Community 253 - "Nu"
Cohesion: 0.67
Nodes (3): Nu(), rotateSecret(), test()

### Community 254 - "setHandlers"
Cohesion: 0.67
Nodes (3): addHandler(), setHandler(), setHandlers()

### Community 255 - "_repoExists"
Cohesion: 0.67
Nodes (3): agentExists(), _repoExists(), skillExists()

### Community 256 - "Rl"
Cohesion: 0.67
Nodes (3): aH(), Rl(), uH()

### Community 257 - "pipe"
Cohesion: 0.67
Nodes (3): assign(), pick(), pipe()

### Community 258 - "int"
Cohesion: 0.67
Nodes (3): bA(), int(), safe()

### Community 259 - "Bb"
Cohesion: 0.67
Nodes (3): Bb(), listItems(), z1()

### Community 260 - "_write"
Cohesion: 0.67
Nodes (3): close(), _write(), writeParts()

### Community 261 - "count"
Cohesion: 0.67
Nodes (3): count(), q8(), RW()

### Community 262 - "createChatExample"
Cohesion: 0.67
Nodes (3): createChatExample(), fk(), pk()

### Community 263 - "drawMermaid"
Cohesion: 0.67
Nodes (3): drawMermaid(), drawMermaidPng(), reid()

### Community 264 - "multipleOf"
Cohesion: 0.67
Nodes (3): fa(), multipleOf(), step()

### Community 265 - "get"
Cohesion: 0.67
Nodes (3): get(), _getResponse(), readDatasetOpenaiFinetuning()

### Community 266 - "getInstance"
Cohesion: 0.67
Nodes (3): getInstance(), getRunnableConfig(), runWithConfig()

### Community 267 - "isInstance"
Cohesion: 0.67
Nodes (3): hS(), isInstance(), [Symbol.hasInstance]()

### Community 268 - "iterPages"
Cohesion: 0.67
Nodes (3): iterPages(), [(Ty=new WeakMap,Symbol.asyncIterator)](), [(Uv=new WeakMap,Symbol.asyncIterator)]()

### Community 269 - "_likeOrUnlikePrompt"
Cohesion: 0.67
Nodes (3): _likeOrUnlikePrompt(), likePrompt(), unlikePrompt()

### Community 270 - "_listReposByType"
Cohesion: 0.67
Nodes (3): listAgents(), _listReposByType(), listSkills()

### Community 271 - "Nu"
Cohesion: 0.67
Nodes (3): Nu(), rotateSecret(), test()

## Knowledge Gaps
- **2 isolated node(s):** `RFC-6902`, `RFC-6902`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 933 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **72 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cloneData()` connect `creator-studio/runtime/action-transport.js` to `creator-studio/runtime/engine.js`?**
  _High betweenness centrality (0.011) - this node is a cross-community bridge._
- **What connects `RFC-6902`, `RFC-6902` to the rest of the system?**
  _2 weakly-connected nodes found - possible missing edges._
- **Should `app.js` be split into smaller, more focused modules?**
  _Cohesion score 0.0915915915915916 - nodes in this community are weakly interconnected._
- **Why does `RemoteRegistry` connect `creator-studio/runtime/engine.js` to `creator-studio/runtime/action-transport.js`?**
  _High betweenness centrality (0.011) - this node is a cross-community bridge._
- **Should `pattern-atlas/runtime/generated/agent-runner.bundle.js` be split into smaller, more focused modules?**
  _Cohesion score 0.005115089514066497 - nodes in this community are weakly interconnected._
- **Why does `cloneData()` connect `pattern-atlas/runtime/action-transport.js` to `pattern-atlas/runtime/engine.js`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **Should `creator-studio/runtime/generated/agent-runner.bundle.js` be split into smaller, more focused modules?**
  _Cohesion score 0.005128205128205128 - nodes in this community are weakly interconnected._