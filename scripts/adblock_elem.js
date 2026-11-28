// Chặn quảng cáo THEO PHẦN TỬ (DOM) + ẩn banner/redirect của Azota
// Nạp bằng ctx.addInitScript({ path: 'adblock_elem.js' }) -> chạy trước mọi script của trang.
(function () {
  'use strict';
  // 1) CSS ẩn các khối quảng cáo / banner / popup hay gặp
  var css = [
    '[class*="aanetwork"]', '[class*="azt_shopie_ads"]', '[class*="azt-ads"]', '[class*="ads-banner"]',
    '[id*="azota-noserver-popup"]', '[class*="ad-slot"]', '[class*="adslot"]', '[class*="banner-ads"]',
    'iframe[src*="ads"]', 'iframe[src*="googlesyndication"]', 'iframe[src*="doubleclick"]',
    'div[class*="shopee"]', 'a[href*="shopeelink"]', '[class*="azt-float-ads"]', '[class*="azt-popup-ads"]',
    '[id*="google_ads_iframe"]', '.azt-ads-wrapper', '.azt-banner-ads', '.azt-bottom-ads'
  ].join(',') + '{display:none !important;visibility:hidden !important;pointer-events:none !important;}';
  var put = function () {
    try {
      if (document.getElementById('azt-adblock-elem')) return;
      var st = document.createElement('style');
      st.id = 'azt-adblock-elem';
      st.textContent = css;
      (document.head || document.documentElement).appendChild(st);
    } catch (e) { }
  };
  put();

  // 2) Xoá phần tử quảng cáo cứng + các khung nổi hay che nút
  var SEL = 'iframe[src*="ads"],iframe[src*="googleads"],iframe[id^="google_ads"],' +
    '[class*="aanetwork"],[class*="azt_shopie_ads"],[class*="azt-ads"],[class*="ad-slot"],' +
    '[id*="azota-noserver-popup"],[class*="azt-float-ads"],[class*="advertise"],' +
    'ins.adsbygoogle,[id^="div-gpt-ad"],a[href*="shopeelink"]';
  var sweep = function () {
    try {
      var els = document.querySelectorAll(SEL);
      for (var i = 0; i < els.length; i++) {
        var e = els[i];
        if (e.parentNode) e.parentNode.removeChild(e);
      }
    } catch (e) { }
  };

  // 3) MutationObserver: quảng cáo Azota được render động sau khi tải
  var obs = null;
  var boot = function () {
    if (obs || !document.documentElement) return;
    sweep();
    obs = new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        if (muts[i].addedNodes && muts[i].addedNodes.length) { sweep(); return; }
      }
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  // quét lại vài nhịp trong 20s đầu cho chắc
  var n = 0, t = setInterval(function () { sweep(); if (++n > 20) clearInterval(t); }, 1000);

  // 4) Chặn window.open / click quảng cáo tự động mở tab
  try {
    var wo = window.open;
    window.open = function (u) {
      if (!u || /(googlesyndication|doubleclick|shopee|adservice|aanetwork|shopeelink|affiliate)/i.test(String(u))) return null;
      return wo.apply(window, arguments);
    };
  } catch (e) { }
})();
