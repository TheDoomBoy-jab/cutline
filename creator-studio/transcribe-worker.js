self.onmessage = async ({data}) => {
  try {
    const {pipeline,env} = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/transformers.min.js');
    env.allowLocalModels = false;
    env.backends.onnx.wasm.numThreads = 1;
    const transcribe = await pipeline('automatic-speech-recognition','Xenova/whisper-tiny.en',{device:'wasm',dtype:'q8'});
    const result = await transcribe(data.samples,{return_timestamps:true, chunk_length_s:30,stride_length_s:5});
    self.postMessage({cues:result.chunks.map(chunk=>({start:chunk.timestamp[0],end:chunk.timestamp[1]??data.duration,text:chunk.text.trim()})).filter(c=>c.text&&c.end>c.start)});
  } catch { self.postMessage({error:'Could not generate captions. Check your connection for the model download, or add captions by hand.'}); }
};
