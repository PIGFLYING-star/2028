/* 轻量访问统计：每个页面加载上报一次，不写 Cookie。 */
(function () {
  'use strict';

  var script = document.currentScript;
  var site = script && script.getAttribute('data-zh-site');
  if (!site) return;

  var endpoint = 'https://zhenhui.pages.dev/api/visit';
  var payload = JSON.stringify({
    site: site,
    path: window.location.pathname || '/',
    referrer: document.referrer || ''
  });
  var sent = false;

  function send() {
    if (sent) return;
    sent = true;

    try {
      if (navigator.sendBeacon) {
        var blob = new Blob([payload], { type: 'text/plain;charset=UTF-8' });
        if (navigator.sendBeacon(endpoint, blob)) return;
      }
    } catch (error) {}

    try {
      fetch(endpoint, {
        method: 'POST',
        mode: 'cors',
        credentials: 'omit',
        keepalive: true,
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: payload
      }).catch(function () {});
    } catch (error) {}
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', send, { once: true });
  } else {
    setTimeout(send, 0);
  }
})();
