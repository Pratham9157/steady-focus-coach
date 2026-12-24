// Privacy guard: Steady only ever talks to this PC.
// Libraries sometimes try to send usage statistics home (MediaPipe does). Those requests are
// dropped here, quietly, before they start. The server's Content-Security-Policy blocks them too.
(() => {
  const here = location.origin;
  const local = u => { try { return new URL(u, location.href).origin === here || /^(blob|data):/.test(u); } catch { return false; } };
  const realFetch = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    return local(url) ? realFetch(input, init) : Promise.resolve(new Response(null, { status: 204 }));
  };
  const open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    if (!local(String(url))) { this.send = () => {}; return; }
    return open.call(this, method, url, ...rest);
  };
  if (navigator.sendBeacon) { const beacon = navigator.sendBeacon.bind(navigator); navigator.sendBeacon = (u, d) => local(u) ? beacon(u, d) : true; }
})();
