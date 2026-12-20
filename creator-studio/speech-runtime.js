// Shared runtime selection helpers for browser speech workers.
// Pure functions: zero dependencies, safe in workers and Node unit tests.

export function wasmThreadCount({crossOriginIsolated = false, hardwareConcurrency = 2, maxThreads = 4} = {}) {
  if (!crossOriginIsolated) return 1;
  const cores = Number(hardwareConcurrency);
  if (!Number.isFinite(cores) || cores <= 1) return 1;
  return Math.max(1, Math.min(maxThreads, Math.floor(cores)));
}

export async function canUseWebGPU(nav = globalThis.navigator) {
  if (!nav?.gpu?.requestAdapter) return false;
  try {
    const adapter = await nav.gpu.requestAdapter();
    if (!adapter) return false;
    // Software (fallback) WebGPU adapters are much slower than WebAssembly.
    if (adapter.isFallbackAdapter || adapter.info?.isFallbackAdapter) return false;
    return true;
  } catch {
    return false;
  }
}
