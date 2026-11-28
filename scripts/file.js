// ==UserScript==
// @name         Bypass Anti-DevTools Advanced v4
// @namespace    http://tampermonkey.net/
// @version      4.0
// @description  Chặn phát hiện DevTools qua kích thước, sự kiện blur/visibility, console và ép giữ trạng thái toàn màn hình.
// @match        *://*/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    // 1. Chặn sự kiện mất tiêu điểm (Blur) và ẩn tab (Visibility)
    // Giúp trang web không biết khi nào bạn bấm sang bảng F12 hoặc click ra ngoài.
    ['blur', 'visibilitychange', 'webkitvisibilitychange', 'pagehide'].forEach(eventName => {
        window.addEventListener(eventName, function(e) {
            e.stopImmediatePropagation();
        }, true);
        document.addEventListener(eventName, function(e) {
            e.stopImmediatePropagation();
        }, true);
    });

    // Luôn đánh lừa trình duyệt rằng trang web đang hiển thị bình thường (visible)
    Object.defineProperty(document, 'hidden', { get: () => false, configurable: true });
    Object.defineProperty(document, 'visibilityState', { get: () => 'visible', configurable: true });
    Object.defineProperty(document, 'webkitHidden', { get: () => false, configurable: true });

    // 2. Vô hiệu hóa kiểm tra chênh lệch kích thước cửa sổ (outerWidth / outerHeight)
    const overrideDimensions = () => {
        try {
            Object.defineProperties(window, {
                outerWidth: { get: () => window.innerWidth, configurable: true },
                outerHeight: { get: () => window.innerHeight, configurable: true }
            });
        } catch (err) {}
    };
    overrideDimensions();
    window.addEventListener('resize', overrideDimensions);

    // 3. Chặn trang web tự động gọi lệnh thoát Fullscreen
    if (document.exitFullscreen) {
        document.exitFullscreen = function() { return Promise.resolve(); };
    }
    if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen = function() {};
    }
    if (document.mozCancelFullScreen) {
        document.mozCancelFullScreen = function() {};
    }

    // Luôn giả lập trạng thái đang ở chế độ Fullscreen nếu trang web cố check
    Object.defineProperty(document, 'fullscreenElement', {
        get: () => document.documentElement,
        configurable: true
    });
    Object.defineProperty(document, 'webkitFullscreenElement', {
        get: () => document.documentElement,
        configurable: true
    });

    // 4. Vô hiệu hóa các bẫy kiểm tra qua `console` (thường dùng hàm table, log, profile để bắt DevTools)
    const noop = function() {};
    ['log', 'debug', 'info', 'warn', 'error', 'table', 'clear', 'profile', 'profileEnd'].forEach(fn => {
        if (window.console && window.console[fn]) {
            window.console[fn] = noop;
        }
    });

    // 5. Chặn tạo hàm từ chuỗi chứa `debugger`
    const nativeFunction = window.Function;
    window.Function = function(...args) {
        const code = args[args.length - 1] || '';
        if (typeof code === 'string' && code.includes('debugger')) {
            args[args.length - 1] = '';
        }
        return nativeFunction.apply(this, args);
    };
    window.Function.prototype = nativeFunction.prototype;

})();