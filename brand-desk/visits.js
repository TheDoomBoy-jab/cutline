// Counts page visits with Vercel Web Analytics (no cookies).
// Only the page path is reported: the query and #hash are removed because
// sign-in links can carry tokens there. Automated browsers and local copies
// are not counted. Open any page with ?count-me-out to stop counting this browser.
(function () {
  try {
    if (/[?&]count-me-out(=|&|$)/.test(location.search)) localStorage.setItem('va-disable', '1');
    if (navigator.webdriver || !/\.vercel\.app$/.test(location.hostname) || localStorage.getItem('va-disable')) return;
    window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
    window.va('beforeSend', function (event) {
      return Object.assign({}, event, { url: event.url.split(/[?#]/)[0] });
    });
    var script = document.createElement('script');
    script.defer = true;
    script.src = '/_vercel/insights/script.js';
    document.head.append(script);
  } catch (error) {}
})();
