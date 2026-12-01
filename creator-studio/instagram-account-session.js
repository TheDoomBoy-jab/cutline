export const instagramAccount = fetch('/api/instagram/status',{cache:'no-store'})
  .then(response => response.ok ? response.json() : {configured:false,connected:false})
  .catch(() => ({configured:false,connected:false}));
