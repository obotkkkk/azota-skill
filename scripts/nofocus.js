// Chặn trang tự kéo focus / tự chuyển tab về Azota; giữ trang luôn "visible"
(function () {
  'use strict';
  try { window.focus = function () { }; } catch (e) { }
  try {
    const noop = function () { };
    const proto = HTMLElement.prototype;
    const orig = proto.focus;
    proto.focus = function () { try { return orig.call(this); } catch (e) { } };
  } catch (e) { }
  try { Object.defineProperty(document, 'hasFocus', { value: () => true, configurable: true }); } catch (e) { }
  try { Object.defineProperty(document, 'hidden', { get: () => false, configurable: true }); } catch (e) { }
  try { Object.defineProperty(document, 'visibilityState', { get: () => 'visible', configurable: true }); } catch (e) { }
  try { Object.defineProperty(document, 'webkitHidden', { get: () => false, configurable: true }); } catch (e) { }
  ['blur', 'visibilitychange', 'webkitvisibilitychange', 'pagehide', 'freeze', 'mozvisibilitychange'].forEach((ev) => {
    const stop = (e) => { try { e.stopImmediatePropagation(); e.stopPropagation(); } catch (x) { } };
    window.addEventListener(ev, stop, true);
    document.addEventListener(ev, stop, true);
  });
})();
