// Runs before first paint. If this tab is signed in (Supabase keeps the
// session under cutline-vault-auth, an Instagram sign-in leaves a flag) or already in the guest studio, show the
// studio straight away instead of the sign-in page while reel-vault.js checks
// the session. reel-vault.js clears data-boot once it knows the answer.
(function () {
  try {
    var query = location.search;
    if (/[?&](code|error)=/.test(query)) return;
    if (location.hash === '#guest' || /[?&]guest(=|&|$)/.test(query) ||
        sessionStorage.getItem('cutline-guest') === '1' ||
        localStorage.getItem('cutline-instagram-signed-in') === '1' ||
        localStorage.getItem('cutline-vault-auth')) {
      document.documentElement.dataset.boot = 'studio';
    }
  } catch (error) {}
})();
