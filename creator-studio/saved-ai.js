import {loadTabByokSetup} from './runtime/byok.js';
import {LlmClient} from './runtime/llm.js';

export function savedAiCompletion() {
  return async(messages,signal)=>{
    const response=await fetch('/api/vault?action=creator-ai',{signal,cache:'no-store'});
    const config=await response.json();
    if(response.ok&&config.configured){
      const {vault}=await import('./reel-vault.js');
      if(!vault)throw Error('Sign in to use Cutline AI.');
      const result=await fetch('/api/vault?action=creator-ai',{method:'POST',signal,
        headers:{'Content-Type':'application/json',Authorization:await vault.auth()},body:JSON.stringify({messages})});
      const data=await result.json();
      if(!result.ok)throw Error(data.error || 'Cutline AI is unavailable. Please retry.');
      return data.content;
    }
    const setup=loadTabByokSetup();
    if(!setup.router||!setup.model||!setup.key||setup.key==='demo')throw Error('Cutline AI is temporarily unavailable. Try again shortly.');
    const client=new LlmClient({baseUrl:setup.router,apiKey:setup.key});
    return (await client.chat({model:setup.model,messages,signal})).content;
  };
}
