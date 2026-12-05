export function createWorkQueue(maxActive, maxWaiting=8) {
  if (!Number.isInteger(maxActive) || maxActive<1) throw Error('Invalid music concurrency.');
  let active=0;
  const waiting=[];
  async function run(task) {
    if (active>=maxActive) {
      if (waiting.length>=maxWaiting) throw Error('Too many music requests. Try again shortly.');
      await new Promise(resolve=>waiting.push(resolve));
    } else active++;
    try { return await task(); }
    finally {
      const next=waiting.shift();
      if (next) next();
      else active--;
    }
  }
  return {run,stats:()=>({active,waiting:waiting.length})};
}
