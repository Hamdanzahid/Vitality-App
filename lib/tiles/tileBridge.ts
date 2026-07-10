/**
 * tileBridge injects the Vitality bridge into every sealed tile at mount.
 *
 * A tile is a sandboxed srcDoc iframe: opaque origin, no network, and no
 * localStorage (it throws). The ONLY way a tile persists is by calling
 * window.Vitality.save/load, which this shim defines by postMessaging the host
 * (useTileHost) and matching each reply by id. Tiles stay pure feature code;
 * the bridge lives and upgrades here in one place.
 */

const SHIM = `<script>
(function () {
  var pending = {}, seq = 0;
  window.addEventListener('message', function (e) {
    var m = e.data;
    if (!m || m.source !== 'vitality-host') return;
    var p = pending[m.id];
    if (!p) return;
    delete pending[m.id];
    if (m.type === 'load:result') p.resolve(m.data);
    else if (m.type === 'peek:result') p.resolve(m.data);
    else if (m.type === 'save:ok') p.resolve(true);
    else if (m.type === 'save:error') p.reject(new Error(m.reason || 'save_failed'));
    else if (m.type === 'estimate:result') p.resolve(m.data);
    else if (m.type === 'estimate:error') p.reject(new Error(m.reason || 'estimate_failed'));
  });
  function call(type, extra, timeout) {
    return new Promise(function (resolve, reject) {
      var id = 'v' + (++seq);
      pending[id] = { resolve: resolve, reject: reject };
      var msg = { source: 'vitality-tile', type: type, id: id };
      if (extra) for (var k in extra) msg[k] = extra[k];
      parent.postMessage(msg, '*');
      // backstop: never let a tile hang if a reply is somehow lost.
      setTimeout(function () {
        if (!pending[id]) return;
        delete pending[id];
        if (type === 'load' || type === 'peek') resolve([]);
        else reject(new Error('vitality_timeout'));
      }, timeout || 8000);
    });
  }
  window.Vitality = {
    save: function (data) { return call('save', { data: data }); },
    load: function () { return call('load', {}); },
    // Read-only look into ANOTHER core slot's saved data (e.g. the Overview
    // tile aggregating weight + calories + activity). The host only answers
    // for whitelisted core slots; anything else resolves [].
    peek: function (slot) { return call('peek', { slot: slot }); },
    // AI estimation: the HOST fetches /api/estimate-calories (the sealed tile has
    // no network), so the tile just awaits the structured result. Vision calls
    // are slow — give it a 120s backstop.
    estimate: function (image, mediaType) {
      return call('estimate', { image: image, mediaType: mediaType }, 120000);
    },
    report: function (stream) {
      parent.postMessage({ source: 'vitality-tile', type: 'report', stream: stream }, '*');
    }
  };
})();
</script>`

/** Prepend the bridge shim so window.Vitality exists inside the sealed tile. */
export function withBridge(html: string): string {
  if (html.includes('<head>')) return html.replace('<head>', '<head>' + SHIM)
  if (html.includes('<body>')) return html.replace('<body>', '<body>' + SHIM)
  return SHIM + html
}
