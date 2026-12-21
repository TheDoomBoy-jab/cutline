# Voice lines for the sample Reel. Needs kokoro-onnx, soundfile and the Kokoro v1.0 model files.
from kokoro_onnx import Kokoro
import soundfile as sf,sys
k=Kokoro('kokoro-v1.0.onnx','voices-v1.0.bin')
for i,t in enumerate(["My desk was a mess.","I lost my keys every single day.","So I gave everything one place.","And now I actually want to work here."]):
    a,sr=k.create(t,voice='af_heart',speed=1.02,lang='en-us');sf.write(f'l{i+1}.wav',a,sr);print(t,len(a)/sr)
