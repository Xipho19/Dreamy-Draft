/* __LAMPS_SHIP_HIDE__ v6 */
(function () {
  if (window.__LAMPS_SHIP_HIDE_APPLIED__) return;
  window.__LAMPS_SHIP_HIDE_APPLIED__ = true;
  window.__LAMPS_HIDE_RANK__ = true;

  var TEXT_HIDE =
    /请在虎扑\s*App|打开虎扑|下载虎扑|前往虎扑|虎扑发帖|一键发帖|晒成绩|去发帖|排行榜|查看排行|世界排行|好友排行|总排行|仅支持在虎扑|仅在虎扑App|HUPU APP EXCLUSIVE|打开 App 开始|其他\s*JRs?|看看其他玩家|查看其他玩家|看其他玩家|查看其他人|聊天室|传奇榜|战力榜|总分榜|经理榜|荣誉榜|赛季榜|天梯榜|天梯赛|同步虎扑|虎扑头像|虎扑昵称|在线对战|联机对战|匹配对战|海报保存失败|图片上传失败|JR\s*BATTLE|总价榜|价格榜|人气榜/;
  var TEXT_KEEP = /开始游戏|开始挑战|开始组队|开始抽取|开始|进入|通关|每日|单人|继续|确定|重来|再来|选关|开启生涯|立即开拍/;
  /* 结算页会唤起分享 / 发帖 / 排行的短按钮。不匹配剧情选项（公开分享、家人分享）。 */
  var TEXT_SHARE_POST_RANK =
    /分享结果|分享成绩|分享战绩|分享战报|分享我的|分享图片|分享海报|分享活动|分享生涯|分享游戏|分享邀请|分享给|分享到|分享发帖|分享这段|赛后分享|战绩分享|对局分享|前去分享|一键分享|复制分享|继续分享|生成海报|生成战绩海报|生成单卡海报|保存海报|保存结果海报|保存生涯海报|保存战绩海报|一键生成|一键截图|一键带图|带图发帖|带图晒|前往发帖|截图发帖|发帖|晒战|晒晒|晒收益|晒卡|晒出|晒我的|晒下|排行|查看其他玩家成绩/;
  var TEXT_SHARE_SKIP = /公开分享|家人分享|暂不分享|不分享|暂时不晒|不晒|改枪码/;

  function isArtHotspot(el) {
    var cls = "";
    try { cls = String(el.className || ""); } catch (_) {}
    return /hotspot/i.test(cls);
  }

  function maskArtHotspot(el) {
    el.dataset.lampsShipHide = "1";
    el.style.setProperty("display", "block", "important");
    el.style.setProperty("opacity", "1", "important");
    el.style.setProperty("visibility", "visible", "important");
    el.style.setProperty("pointer-events", "none", "important");
    el.style.setProperty("color", "transparent", "important");
    el.style.setProperty("box-shadow", "none", "important");
    el.style.setProperty("border", "0", "important");
    el.style.setProperty("background-color", "#05080d", "important");
    el.setAttribute("aria-hidden", "true");
    try { el.disabled = true; } catch (_) {}
    var img = el.parentElement && el.parentElement.querySelector ? el.parentElement.querySelector("img") : null;
    function paint() {
      if (!img || !img.naturalWidth) return;
      try {
        var rect = el.getBoundingClientRect();
        var imgRect = img.getBoundingClientRect();
        if (rect.width < 2 || rect.height < 2 || imgRect.width < 2) return;
        var scaleX = img.naturalWidth / imgRect.width;
        var scaleY = img.naturalHeight / imgRect.height;
        var sx = (rect.left - imgRect.left) * scaleX;
        var sy = (rect.top - imgRect.top) * scaleY;
        var sw = rect.width * scaleX;
        var sh = rect.height * scaleY;
        var canvas = document.createElement("canvas");
        var ctx = canvas.getContext("2d");
        var fromAbove = sy > img.naturalHeight * 0.55;
        if (fromAbove) {
          var sampleH = Math.max(8, Math.round(sh * 0.35));
          var sampleY = Math.max(0, sy - sampleH - 6);
          canvas.width = Math.max(1, Math.round(sw));
          canvas.height = sampleH;
          ctx.drawImage(img, Math.max(0, sx), sampleY, sw, sampleH, 0, 0, canvas.width, canvas.height);
        } else {
          var sampleW = Math.max(8, Math.round(sw * 0.18));
          var sampleX = Math.max(0, sx - sampleW - 8);
          canvas.width = sampleW;
          canvas.height = Math.max(1, Math.round(sh));
          ctx.drawImage(img, sampleX, Math.max(0, sy), sampleW, sh, 0, 0, canvas.width, canvas.height);
        }
        el.style.setProperty("background-image", "url(" + canvas.toDataURL("image/png") + ")", "important");
        el.style.setProperty("background-size", "100% 100%", "important");
        el.style.setProperty("background-repeat", "no-repeat", "important");
      } catch (_) {}
    }
    if (img && img.complete && img.naturalWidth) paint();
    else if (img) img.addEventListener("load", paint, { once: true });
  }

  function hideEl(el) {
    if (!el || el.nodeType !== 1) return;
    if (el.dataset && el.dataset.lampsShipHide === "1") return;
    var t = ((el.innerText || el.value || el.getAttribute("aria-label") || el.getAttribute("title") || "") + "").replace(/\s+/g, "");
    if (t && TEXT_KEEP.test(t) && t.length < 20 && !/虎扑|App|分享|发帖|聊天室|排行|晒/.test(t)) return;
    if (isArtHotspot(el)) {
      maskArtHotspot(el);
      return;
    }
    el.dataset.lampsShipHide = "1";
    el.style.setProperty("display", "none", "important");
    el.style.setProperty("visibility", "hidden", "important");
    el.style.setProperty("pointer-events", "none", "important");
    el.setAttribute("aria-hidden", "true");
    try { el.hidden = true; } catch (_) {}
  }

  function isGameplaySheet(el) {
    if (!el || el.nodeType !== 1) return false;
    var id = el.id || "";
    if (
      id === "lineupHistoryMask" ||
      id === "trendMask" ||
      id === "marketNoticeMask" ||
      id === "ruleMask"
    ) {
      return true;
    }
    var cls = "";
    try { cls = String(el.className || ""); } catch (_) {}
    return /(^|\s)(history-modal|history-mask|trend-modal|trend-mask|market-notice-mask|market-notice-card|rule-mask|rule-modal)(\s|$)/.test(cls);
  }

    function isPlayResultSheet(el) {
    if (!el || el.nodeType !== 1 || el === document.body || el === document.documentElement) return false;
    var id = el.id || "";
    var cls = "";
    try { cls = String(el.className || ""); } catch (_) {}
    var blob = cls + " " + id;
    if (/app-gate|gate-modal|share-modal|share-sheet|share-mask|hupu-app|wakeup|wake-app/i.test(blob)) return false;
    var role = "";
    try { role = el.getAttribute("role") || ""; } catch (_) {}
    if (!/overlay|modal|dialog|mask|result/i.test(blob) && role !== "dialog" && role !== "alertdialog") return false;
    if (!el.querySelectorAll) return false;
    var nodes = el.querySelectorAll("button, a, [role='button'], .btn");
    var play = /再来|再战|重来|重试|再试|再玩|再测|重新开始|重新挑战|重新进行|下一局|下一关|下一轮|继续游戏|继续挑战|继续比赛|继续征程|继续对局|复活|再开|不服|续命|稳住|返回关卡|返回选关|返回首页|返回大厅|返回调整|暂时返回|修改方案|开始守卫|开始灾前|进入死斗|单机练习|快速匹配|创建房间|玩法说明|读取上次|我的存档|复制结果|完成|前往|重新开局|返回游戏/;
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      var text = "";
      try { text = ((node.innerText || node.textContent || node.getAttribute("aria-label") || "") + ""); } catch (_) {}
      text = text.replace(/\s+/g, "");
      if (!text || text.length > 24) continue;
      if (/分享|发帖|排行|海报|虎扑|晒/.test(text)) continue;
      if (play.test(text)) return true;
    }
    return false;
  }

function hideGateAncestors(el) {
    var playGuard = el;
    for (var playDepth = 0; playGuard && playDepth < 8; playDepth++) {
      if (isPlayResultSheet(playGuard)) return;
      playGuard = playGuard.parentElement;
    }
    var cur = el;
    for (var depth = 0; cur && depth < 6; depth++) {
      if (isGameplaySheet(cur)) {
        cur = cur.parentElement;
        continue;
      }
      var cls = (cur.className && String(cur.className)) || "";
      var id = cur.id || "";
      var role = cur.getAttribute && cur.getAttribute("role");
      if (
        /gate|modal|overlay|dialog|mask|wakeup|wake/i.test(cls + " " + id) ||
        role === "dialog" ||
        role === "alertdialog"
      ) {
        hideEl(cur);
      }
      cur = cur.parentElement;
    }
  }

  function visibleLabel(el) {
    var aria = "";
    try { aria = el.getAttribute("aria-label") || ""; } catch (_) {}
    var direct = "";
    var kids = el.childNodes || [];
    for (var i = 0; i < kids.length; i++) {
      if (kids[i].nodeType === 3) direct += kids[i].nodeValue || "";
    }
    direct = direct.replace(/\s+/g, " ").trim();
    aria = String(aria).replace(/\s+/g, " ").trim();
    if (direct) return direct;
    if (aria) return aria;
    var tag = (el.tagName || "").toUpperCase();
    var role = "";
    try { role = el.getAttribute("role") || ""; } catch (_) {}
    var interactive = tag === "BUTTON" || tag === "A" || role === "button" || (el.hasAttribute && el.hasAttribute("onclick"));
    if (!interactive) return "";
    return ((el.innerText || el.textContent || el.value || "") + "").replace(/\s+/g, " ").trim();
  }

  function isInteractive(el) {
    var tag = (el.tagName || "").toUpperCase();
    var role = "";
    try { role = el.getAttribute("role") || ""; } catch (_) {}
    if (tag === "BUTTON" || tag === "A" || role === "button") return true;
    if (el.classList && el.classList.contains("btn")) return true;
    if (el.hasAttribute && (el.hasAttribute("onclick") || el.getAttribute("data-act") || el.getAttribute("data-action"))) return true;
    return false;
  }

  function shouldHideShare(text) {
    var t = String(text || "").replace(/\s+/g, "");
    if (!t || t.length > 48) return false;
    if (TEXT_SHARE_SKIP.test(t)) return false;
    if (/分享/.test(t)) return true;
    if (TEXT_SHARE_POST_RANK.test(t)) return true;
    var bare = t.replace(/[^\u4e00-\u9fffA-Za-z]/g, "");
    return bare === "分享" || bare === "发帖" || bare === "排行";
  }

  function actionHit(el) {
    var action = "";
    var id = "";
    var cls = "";
    try { action = el.getAttribute("data-action") || ""; } catch (_) {}
    try { id = el.id || ""; } catch (_) {}
    try { cls = String(el.className || ""); } catch (_) {}
    if (/^share($|-)/i.test(action)) return true;
    if (action === "open-leaderboard" || action === "open-home-chat" || action === "open-chat") return true;
    try { if (el.getAttribute("data-open") === "rank") return true; } catch (_) {}
    if (/chatBtn|chat-btn|chat-room|h5-chat|communityBubble/i.test(id)) return true;
    if (/chat-entry|parallel-chat__entry|community-bubble|home-share-hotspot|home-chat-hotspot|home-rank-hotspot/.test(cls)) return true;
    if (/(^|\s)home-rank(\s|$)/.test(cls)) return true;
    return false;
  }

  function scrubText(value) {
    var s = String(value || "");
    if (!s || s.length > 500) return s;
    if (!/虎扑|JRs|JR币|HUPU|海报保存失败|图片上传失败|html2canvas|OSS upload|invalid downloadUrl/i.test(s)) return s;
    return s
      .replace(/仅在?虎扑\s*App内可用/g, "")
      .replace(/请在虎扑\s*App[^。\n]{0,40}/g, "")
      .replace(/虎扑/g, "")
      .replace(/(^|[^\w])HUPU(?=$|[^\w])/gi, "$1")
      .replace(/JRs/g, "玩家")
      .replace(/JR币/g, "金币")
      .replace(/海报保存失败/g, "请截图保存")
      .replace(/图片上传失败/g, "请截图保存")
      .replace(/html2canvas is not defined/g, "请截图保存")
      .replace(/OSS upload returned an invalid downloadUrl/g, "请截图保存");
  }

  function scrubTree(root) {
    var scope = root && root.nodeType === 1 ? root : document.body || document.documentElement;
    if (!scope || !document.createTreeWalker) return;
    var walker;
    try { walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, null); } catch (_) { return; }
    var node;
    while ((node = walker.nextNode())) {
      var parent = node.parentElement;
      if (!parent) continue;
      var tag = parent.tagName;
      if (tag === "SCRIPT" || tag === "STYLE" || tag === "TEXTAREA") continue;
      var next = scrubText(node.nodeValue);
      if (next !== node.nodeValue) node.nodeValue = next;
    }
    var labeled = scope.querySelectorAll ? scope.querySelectorAll("img, [aria-label], [title], [placeholder]") : [];
    for (var i = 0; i < labeled.length; i++) {
      var el = labeled[i];
      ["alt", "aria-label", "title", "placeholder"].forEach(function (attr) {
        if (!el.getAttribute) return;
        var cur = el.getAttribute(attr);
        if (!cur) return;
        var nxt = scrubText(cur);
        if (nxt !== cur) el.setAttribute(attr, nxt);
      });
      if (el.tagName === "IMG") {
        var blob = (el.getAttribute("src") || "") + " " + (el.getAttribute("alt") || "");
        if (/hupu[-_]?logo|logo[-_]?hupu|\/hupu[-_]|虎扑/i.test(blob)) hideEl(el);
      }
    }
  }

  function showShotTip() {
    try {
      var tip = document.getElementById("lampsShotTip");
      if (!tip) {
        tip = document.createElement("div");
        tip.id = "lampsShotTip";
        tip.style.cssText = "position:fixed;left:50%;bottom:18%;transform:translateX(-50%);z-index:2147483646;background:#111;color:#fff;padding:10px 14px;border-radius:8px;font:14px/1.4 sans-serif;";
        (document.body || document.documentElement).appendChild(tip);
      }
      tip.textContent = "请截图保存";
      tip.style.display = "block";
      setTimeout(function () { tip.style.display = "none"; }, 1600);
    } catch (_) {}
  }

  function blockDangerClick(e) {
    var t = e.target;
    var el = t && t.closest ? t.closest("a, button, [role='button'], .btn, [onclick]") : null;
    var href = "";
    if (el) {
      try { href = el.getAttribute("href") || ""; } catch (_) {}
    }
    if (/^[a-z][a-z0-9+.-]*:/i.test(href) && !/^https?:/i.test(href)) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (!el) return;
    var text = ((el.innerText || el.getAttribute("aria-label") || el.value || "") + "").replace(/\s+/g, "");
    if (!text || text.length > 32) return;
    if (TEXT_SHARE_SKIP.test(text)) return;
    if (TEXT_KEEP.test(text) && !/虎扑|分享|发帖|排行|晒|海报|聊天/.test(text)) return;
    var hit = TEXT_HIDE.test(text) || shouldHideShare(text) || /保存生涯海报|保存战绩海报|查看其他玩家成绩|在线对战|联机对战|匹配对战|天梯赛/.test(text);
    if (!hit) return;
    e.preventDefault();
    e.stopPropagation();
    if (/海报/.test(text)) showShotTip();
  }

  function scan(root) {
    scrubTree(root || document);
    var nodes = (root || document).querySelectorAll(
      "button, a, [role='button'], .btn, [onclick], .tab, .nav-item, li, div, span, p, h1, h2, h3, section"
    );
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (actionHit(el)) {
        hideEl(el);
        hideGateAncestors(el);
        continue;
      }
      var text = visibleLabel(el);
      var aria = "";
      var title = "";
      try { aria = el.getAttribute("aria-label") || ""; } catch (_) {}
      try { title = el.getAttribute("title") || ""; } catch (_) {}
      var extra = "";
      if (isInteractive(el)) {
        extra = ((el.innerText || "") + "").replace(/\s+/g, " ").trim();
        if (extra.length > 48) extra = "";
      }
      var blob = [text, extra, aria, title].filter(Boolean).join(" ");
      if (!blob || blob.length > 80) continue;
      if (TEXT_HIDE.test(blob) || (isInteractive(el) && shouldHideShare(blob))) {
        hideEl(el);
        hideGateAncestors(el);
      }
    }
    [
      "#appGate",
      "#appDownloadModal",
      "#hupuAppGate",
      "#hupuOpenAppBtn",
      ".hupu-app-gate",
      ".app-gate",
      ".app-gate-overlay",
      ".gate-modal",
      "[data-rank]",
      "[data-leaderboard]",
      "#rankPanel",
      "#leaderboard",
      "#startAppNotice",
      "#battleAppNotice",
      "#open-hupu-app",
      "#openAppBtn",
      "[data-act='hupupost']",
      "[data-act='share']",
      "[data-act='post']",
      "[data-action='share']",
      "[data-action='share-save']",
      "[data-action='post']",
      "[data-share]",
      "[data-post]",
      "#shareModal",
      ".share-modal",
      ".share-sheet",
      ".share-mask",
      ".battle-home-entry",
      ".home-view-jrs-button",
      ".home-ladder-button",
    ].forEach(function (sel) {
      try {
        document.querySelectorAll(sel).forEach(function (node) {
          if (isPlayResultSheet(node)) return;
          hideEl(node);
        });
      } catch (_) {}
    });
    try {
      if (typeof window.hideHupuGate === "function") window.hideHupuGate();
      if (typeof window.syncHupuGate === "function") {
        /* no-op prefer force hide */
      }
      var g = document.getElementById("hupuAppGate");
      if (g) {
        g.hidden = true;
        hideEl(g);
      }
    } catch (_) {}
  }

  var scanTimer = null;
  function scheduleScan() {
    if (scanTimer) return;
    scanTimer = setTimeout(function () {
      scanTimer = null;
      scan(document);
    }, 200);
  }

  function boot() {
    if (typeof window.html2canvas !== "function") {
      window.html2canvas = function (el) {
        try {
          if (el && el.tagName === "CANVAS") return Promise.resolve(el);
        } catch (_) {}
        return Promise.resolve(document.createElement("canvas"));
      };
    }
    try {
      if (!window.__LAMPS_OPEN_GUARDED__) {
        window.__LAMPS_OPEN_GUARDED__ = true;
        var origOpen = window.open;
        if (typeof origOpen === "function") {
          window.open = function (url) {
            var target = String(url || "");
            if (/^[a-z][a-z0-9+.-]*:/i.test(target) && !/^https?:/i.test(target)) return null;
            return origOpen.apply(window, arguments);
          };
        }
      }
    } catch (_) {}
    if (!window.__LAMPS_CLICK_GUARD__) {
      window.__LAMPS_CLICK_GUARD__ = true;
      document.addEventListener("click", blockDangerClick, true);
    }
    scan(document);
    try {
      new MutationObserver(function () {
        scheduleScan();
      }).observe(document.documentElement, { childList: true, subtree: true });
    } catch (_) {}
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  setTimeout(boot, 400);
  setTimeout(boot, 800);
  setTimeout(boot, 2500);
  setTimeout(boot, 6000);
})();


/* bridge clobber guard */
(function () {
  try {
    var b = window.__HOORAH_LAMPS_BRIDGE__;
    if (!b) return;
    Object.defineProperty(window, "__HOORAH_LAMPS_BRIDGE__", {
      configurable: true,
      enumerable: true,
      get: function () { return b; },
      set: function (v) {
        if (v && typeof v.track === "function" && typeof v.showRewardedVideo === "function") b = v;
      },
    });
  } catch (_) {}
})();
