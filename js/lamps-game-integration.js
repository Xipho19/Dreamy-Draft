/**
 * Lamps 平台能力接入层：云存档 / 排行榜 / 激励视频 / 状态栏。
 *
 * 依赖：
 *   assets/game-progress-bridge.js + game-progress-platform.js
 *   assets/game-leaderboard-bridge.js + game-leaderboard-platform.js
 *   assets/game-rewarded-video-bridge.js + game-rewarded-video-platform.js
 *   assets/game-status-bar-bridge.js + game-status-bar-platform.js
 *   js/script-02.js（游戏主体，提供 state / save / render 等）
 *
 * 只通过 window.LampsPlatform / window.LampsGame 的官方入口调用，不直接发请求。
 */
(function () {
  "use strict";

  var CLOUD_VERSION = 1;
  var CLOUD_SAVE_DELAY = 3000;
  var LEADERBOARD_TYPE = "season_wins";

  var cloudTimer = null;
  var cloudInFlight = false;
  var cloudPendingJson = null;
  var cloudLastSavedJson = "";
  var cloudResumeBusy = false;
  var leaderboardSubmitKey = "";
  var officialRedrawUsed = false;

  var lbState = { loading: false, error: "", list: [], my: null, total: 0 };

  function isSandbox() {
    try {
      return !!(window.parent && window.parent !== window);
    } catch (error) {
      return false;
    }
  }

  function platform() {
    return window.LampsPlatform || null;
  }

  function lampsGame() {
    return window.LampsGame || null;
  }

  function hasProgressApi() {
    var api = platform();
    return !!(api && typeof api.saveGameProgress === "function" && typeof api.getGameProgress === "function");
  }

  function hasLeaderboardApi() {
    var api = platform();
    return !!(
      api &&
      typeof api.submitLeaderboardScore === "function" &&
      typeof api.getLeaderboard === "function" &&
      typeof api.getMyLeaderboardRecord === "function" &&
      typeof api.getLeaderboardInfo === "function"
    );
  }

  function officialRewardedAvailable() {
    var game = lampsGame();
    return !!(game && typeof game.showRewardedVideo === "function");
  }

  function canPlayRewardedHere() {
    return isSandbox();
  }

  /* ------------------------------------------------------------------ */
  /* 云存档                                                              */
  /* ------------------------------------------------------------------ */

  function buildCloudProgress() {
    var screen = state.screen;
    if (screen === "result" && state.result) {
      return {
        v: CLOUD_VERSION,
        resume: null,
        lastResult: {
          seed: String(state.seed || ""),
          club: state.club,
          wins: state.result.wins,
          losses: state.result.losses,
          rank: state.result.rank,
          playoff: String(state.result.playoff || ""),
          completedAt: Date.now(),
        },
      };
    }
    if (screen !== "draft" && screen !== "event") return null;
    return {
      v: CLOUD_VERSION,
      resume: screen,
      club: state.club,
      mode: state.mode,
      slot: state.slot,
      seed: String(state.seed || ""),
      strategy: state.strategy,
      priorities: (state.priorities || []).slice(),
      picks: (state.picks || []).map(function (pick) {
        return [pick.player.id, pick.reason || ""];
      }),
      legend: state.legend
        ? {
            id: state.legend.id,
            replacedPlayerId:
              state.legend.replacedPlayer && state.legend.replacedPlayer.id != null
                ? state.legend.replacedPlayer.id
                : null,
          }
        : null,
      eventIndex: screen === "event" ? state.eventIndex : 0,
      eventChoices:
        screen === "event"
          ? (state.eventChoices || []).map(function (choice) {
              return { eventId: choice.eventId, label: choice.label };
            })
          : [],
    };
  }

  function scheduleCloudSave() {
    if (!isSandbox() || !hasProgressApi()) return;
    var payload = buildCloudProgress();
    if (!payload) return;
    var json;
    try {
      json = JSON.stringify(payload);
    } catch (error) {
      return;
    }
    if (json === cloudLastSavedJson) return;
    cloudPendingJson = json;
    if (cloudTimer) clearTimeout(cloudTimer);
    cloudTimer = setTimeout(flushCloudSave, CLOUD_SAVE_DELAY);
  }

  function flushCloudSave() {
    cloudTimer = null;
    if (!cloudPendingJson || cloudInFlight) return;
    if (!isSandbox() || !hasProgressApi()) {
      cloudPendingJson = null;
      return;
    }
    var json = cloudPendingJson;
    cloudPendingJson = null;
    var payload;
    try {
      payload = JSON.parse(json);
    } catch (error) {
      return;
    }
    cloudInFlight = true;
    platform()
      .saveGameProgress(payload)
      .then(
        function (res) {
          cloudInFlight = false;
          if (res && res.ok === true && res.data) {
            cloudLastSavedJson = json;
          } else if (res && res.ok === false) {
            console.warn("[Lamps] 云存档保存失败", res.message);
          }
          if (cloudPendingJson && !cloudTimer) {
            cloudTimer = setTimeout(flushCloudSave, CLOUD_SAVE_DELAY);
          }
        },
        function (error) {
          cloudInFlight = false;
          console.warn("[Lamps] 云存档保存异常", error && error.message ? error.message : error);
          if (cloudPendingJson && !cloudTimer) {
            cloudTimer = setTimeout(flushCloudSave, CLOUD_SAVE_DELAY);
          }
        }
      );
  }

  function restoreCloudProgress(payload) {
    if (!payload || payload.v !== CLOUD_VERSION) return false;
    if (payload.resume !== "draft" && payload.resume !== "event") return false;
    if (typeof payload.club !== "number" || !clubs[payload.club]) return false;
    if (typeof payload.slot !== "number" || payload.slot < 1 || payload.slot > 30) return false;
    if (!Array.isArray(payload.picks) || !payload.picks.length || payload.picks.length > 450) return false;

    var byId = new Map();
    for (var i = 0; i < players.length; i++) byId.set(players[i].id, players[i]);

    var picks = [];
    for (var p = 0; p < payload.picks.length; p++) {
      var pair = payload.picks[p];
      if (!Array.isArray(pair)) return false;
      var player = byId.get(pair[0]);
      if (!player) return false;
      var n = p + 1;
      picks.push({
        overall: n,
        round: Math.floor((n - 1) / 30) + 1,
        slot: teamAt(n),
        player: player,
        reason: pair[1] || "CPU阵容适配",
      });
    }

    state.club = payload.club;
    state.mode = payload.mode === "fixed" ? "fixed" : "snake";
    state.slot = payload.slot;
    state.seed = String(payload.seed || "");
    state.strategy = strategies[payload.strategy] ? payload.strategy : "balanced";
    state.priorities = Array.isArray(payload.priorities) ? payload.priorities.slice(0, 3) : [];
    state.picks = picks;
    state.lotteryDone = true;
    state.draftPanel = "feed";
    state.result = null;
    state.legend = null;

    if (payload.legend && payload.legend.id != null) {
      var pool = typeof legendPool === "function" ? legendPool() : [];
      var winner = null;
      for (var w = 0; w < pool.length; w++) {
        if (pool[w].id === payload.legend.id) {
          winner = pool[w];
          break;
        }
      }
      if (!winner) return false;
      var replaced = null;
      if (payload.legend.replacedPlayerId != null) {
        for (var r = 0; r < players.length; r++) {
          if (players[r].id === payload.legend.replacedPlayerId) {
            replaced = players[r];
            break;
          }
        }
      }
      state.legend = Object.assign({}, winner, {
        replacedPlayer: replaced
          ? { id: replaced.id, name: replaced.name, overall: replaced.overall }
          : null,
      });
    }

    state.eventChoices = [];
    state.eventIndex = 0;
    state.challenges = [];
    state.seasonEvents = [];

    if (payload.resume === "event") {
      state.seasonEvents = createSeasonEvents();
      state.challenges = buildSeasonChallenges();
      var choices = Array.isArray(payload.eventChoices) ? payload.eventChoices : [];
      for (var c = 0; c < choices.length; c++) {
        var saved = choices[c];
        var event = null;
        for (var e = 0; e < state.seasonEvents.length; e++) {
          if (state.seasonEvents[e].id === saved.eventId) {
            event = state.seasonEvents[e];
            break;
          }
        }
        if (!event) return false;
        var option = null;
        for (var o = 0; o < event.options.length; o++) {
          if (event.options[o].label === saved.label) {
            option = event.options[o];
            break;
          }
        }
        if (!option) return false;
        state.eventChoices.push({
          eventId: event.id,
          eventTitle: event.title,
          label: option.label,
          detail: option.detail,
          effect: option.effect,
        });
      }
      var savedIndex = typeof payload.eventIndex === "number" ? payload.eventIndex : state.eventChoices.length;
      state.eventIndex = Math.max(state.eventChoices.length, savedIndex);
      if (state.eventIndex > state.seasonEvents.length) state.eventIndex = state.seasonEvents.length;
    }

    state.selected = available()[0] ? available()[0].id : 0;
    state.screen = payload.resume;
    return true;
  }

  function openCloudResume() {
    if (cloudResumeBusy) return;
    if (!isSandbox() || !hasProgressApi()) {
      show("云存档需在 Lamps 平台内使用");
      return;
    }
    cloudResumeBusy = true;
    show("正在读取云存档…");
    platform()
      .getGameProgress()
      .then(
        function (res) {
          cloudResumeBusy = false;
          if (!res || res.ok !== true) {
            show((res && res.message) || "云存档读取失败，请稍后重试");
            return;
          }
          var payload = res.data && res.data.record ? res.data.record.gamePayload : null;
          if (!payload) {
            show("暂无云存档");
            return;
          }
          if (!payload.resume) {
            show("上次赛季已结束，没有可继续的进度");
            return;
          }
          if (!restoreCloudProgress(payload)) {
            show("云存档版本不兼容，暂时无法继续");
            return;
          }
          render();
          show("已恢复云存档");
        },
        function () {
          cloudResumeBusy = false;
          show("云存档读取失败，请稍后重试");
        }
      );
  }

  /* ------------------------------------------------------------------ */
  /* 排行榜                                                              */
  /* ------------------------------------------------------------------ */

  function submitSeasonScore() {
    if (!isSandbox() || !hasLeaderboardApi()) return;
    var result = state.result;
    if (!result || typeof result.wins !== "number") return;
    var key = String(state.seed || "") + ":" + result.wins + ":" + result.losses;
    if (leaderboardSubmitKey === key) return;
    leaderboardSubmitKey = key;
    var score = Math.max(0, Math.min(82, Math.round(result.wins)));
    var club = clubs[state.club];
    platform()
      .submitLeaderboardScore(score, LEADERBOARD_TYPE, {
        playoff: String(result.playoff || ""),
        rank: Number(result.rank) || 0,
        club: club ? club.code : "",
        seed: String(state.seed || ""),
      })
      .then(
        function (res) {
          if (res && res.ok === true && res.data) {
            show("已上报胜场榜 · " + score + " 胜");
          } else if (res && res.ok === false) {
            console.warn("[Lamps] 排行榜上报失败", res.message);
          }
        },
        function (error) {
          console.warn("[Lamps] 排行榜上报异常", error && error.message ? error.message : error);
        }
      );
  }

  function openLeaderboard() {
    state.screen = "leaderboard";
    lbState.loading = true;
    lbState.error = "";
    render();
    refreshLeaderboard();
  }

  function refreshLeaderboard() {
    if (!isSandbox() || !hasLeaderboardApi()) {
      lbState.loading = false;
      lbState.error = "榜单需在 Lamps 平台内查看";
      renderLeaderboardScreen();
      return;
    }
    lbState.loading = true;
    lbState.error = "";
    renderLeaderboardScreen();
    Promise.all([
      platform().getLeaderboard(LEADERBOARD_TYPE),
      platform().getMyLeaderboardRecord(LEADERBOARD_TYPE),
      platform().getLeaderboardInfo(LEADERBOARD_TYPE),
    ]).then(
      function (results) {
        lbState.loading = false;
        var board = results[0];
        var mine = results[1];
        var info = results[2];
        if (!board || board.ok !== true) {
          lbState.error = (board && board.message) || "读取榜单失败";
          renderLeaderboardScreen();
          return;
        }
        lbState.list = board.data && Array.isArray(board.data.list) ? board.data.list : [];
        lbState.my = mine && mine.ok === true && mine.data ? mine.data.record : null;
        lbState.total = info && info.ok === true && info.data ? info.data.totalCount : 0;
        renderLeaderboardScreen();
      },
      function () {
        lbState.loading = false;
        lbState.error = "读取榜单失败";
        renderLeaderboardScreen();
      }
    );
  }

  function renderLeaderboardScreen() {
    var rows;
    if (lbState.loading) {
      rows = '<div class="lb-empty">正在读取榜单…</div>';
    } else if (lbState.error) {
      rows = '<div class="lb-empty">' + esc(lbState.error) + "</div>";
    } else if (!lbState.list.length) {
      rows = '<div class="lb-empty">还没有玩家上榜，完成一个赛季就能抢占第一。</div>';
    } else {
      rows = lbState.list
        .map(function (item) {
          var playoff = item.dataLoad && item.dataLoad.playoff ? String(item.dataLoad.playoff) : "—";
          return (
            '<div class="vault-card' +
            (item.isCurrentUser ? " mine" : "") +
            '"><b class="lb-rank">#' +
            esc(item.rank) +
            '</b><div class="lb-info"><span>' +
            esc(item.nickname || "玩家") +
            "</span><small>" +
            esc(playoff) +
            '</small></div><strong class="lb-score">' +
            esc(item.score) +
            "<i>胜</i></strong></div>"
          );
        })
        .join("");
    }
    var myLine = lbState.my
      ? "我的最佳：第 " + esc(lbState.my.rank) + " 名 · " + esc(lbState.my.score) + " 胜"
      : "我还没有上榜";
    var myRank = lbState.my ? "#" + lbState.my.rank : "—";
    var myScore = lbState.my ? lbState.my.score : "—";
    app.innerHTML =
      '<section class="screen leaderboard-screen"><div class="heading"><span>LEADERBOARD / 01</span><h2>常规赛胜场榜</h2><p>按常规赛胜场排名，最多展示前 50 名。</p></div>' +
      '<div class="board"><div><strong>' +
      esc(lbState.total || 0) +
      "</strong><span>上榜玩家</span></div><div><strong>" +
      esc(myRank) +
      "</strong><span>我的排名</span></div><div><strong>" +
      esc(myScore) +
      "</strong><span>我的胜场</span></div></div>" +
      '<div class="vault-list">' +
      rows +
      "</div>" +
      '<p class="notice">' +
      myLine +
      "</p>" +
      '<div class="home-actions"><button class="primary" id="lbRefreshButton"><span>刷新榜单</span><b>↻</b></button><button class="vault-entry" onclick="goHome()"><span>返回首页</span><b>←</b></button></div></section>';
    var refreshButton = document.getElementById("lbRefreshButton");
    if (refreshButton) {
      refreshButton.addEventListener("click", function () {
        refreshLeaderboard();
      });
    }
    if (typeof renderVaUser === "function") renderVaUser();
  }

  /* ------------------------------------------------------------------ */
  /* 激励视频：只走官方 LampsGame.showRewardedVideo                        */
  /* ------------------------------------------------------------------ */

  function playOfficialRewarded(source) {
    var game = lampsGame();
    if (!game || typeof game.showRewardedVideo !== "function") {
      return Promise.resolve({ ok: false, message: "激励视频暂不可用" });
    }
    return game.showRewardedVideo({ source: source }).then(
      function (res) {
        if (res && res.ok === true) return { ok: true };
        return {
          ok: false,
          code: res && res.code,
          message: (res && res.message) || "观看视频失败，请重试",
        };
      },
      function () {
        return { ok: false, message: "观看视频失败，请重试" };
      }
    );
  }

  window.handleRewardRedraw = function () {
    if (!officialRewardedAvailable()) {
      show("激励视频暂不可用");
      return;
    }
    if (!canPlayRewardedHere()) {
      show("请在 Lamps 平台内观看");
      return;
    }
    if (officialRedrawUsed) {
      show("任务已完成");
      return;
    }
    return runExclusiveAction("lamps:reward-redraw", setRewardPending, async function () {
      var res = await playOfficialRewarded("redraw");
      if (res.ok) {
        state.slot = secureRandomSlot();
        state.lotteryDone = true;
        officialRedrawUsed = true;
        save();
        vaTrack({
          act: "videoact",
          blk: "BMC003",
          pos: "T2",
          label: "激励视频重抽顺位完成",
          custom: { slot: state.slot, activityId: VA_ACTIVITY_ID },
        });
        show("重抽成功，你获得第 " + state.slot + " 顺位");
        return;
      }
      if (res.code === "2005") {
        show("激励视频进行中");
        return;
      }
      if (res.code === "NOT_REWARDED") {
        show("需完成观看才能获得活动次数");
        return;
      }
      if (res.code === "APP_REQUIRED") {
        show("请在 App 内完成观看");
        return;
      }
      show(res.message || "观看视频失败，请重试");
    });
  };

  window.handleLegendReward = function () {
    if (!officialRewardedAvailable()) {
      show("激励视频暂不可用");
      return;
    }
    if (!canPlayRewardedHere()) {
      show("请在 Lamps 平台内观看");
      return;
    }
    if (state.legend) {
      show("你已经获得本队传奇球员");
      return;
    }
    return runExclusiveAction("lamps:reward-legend", setLegendRewardPending, async function () {
      var res = await playOfficialRewarded("legend");
      if (res.ok) {
        var pool = legendPool();
        var replaced = legendReplacementPlayer();
        if (!pool.length || !replaced) {
          show("传奇球员抽取失败，请稍后再试");
          return;
        }
        var winner = pool[secureRandomIndex(pool.length)];
        state.legend = Object.assign({}, winner, {
          replacedPlayer: { id: replaced.id, name: replaced.name, overall: replaced.overall },
        });
        save();
        vaTrack({
          act: "videoact",
          blk: "BMC007",
          pos: "T1",
          label: "激励视频传奇抽取完成",
          custom: { activityId: VA_ACTIVITY_ID, legend: winner.name, replaced: replaced.name },
        });
        show("抽取成功：" + winner.name + " 已替换 " + replaced.name);
        return;
      }
      if (res.code === "2005") {
        show("激励视频进行中");
        return;
      }
      if (res.code === "NOT_REWARDED") {
        show("需完成观看才能获得传奇球员");
        return;
      }
      if (res.code === "APP_REQUIRED") {
        show("请在 App 内完成观看");
        return;
      }
      show(res.message || "观看视频失败，请重试");
    });
  };

  var baseRenderLotteryTaskPanel = renderLotteryTaskPanel;
  renderLotteryTaskPanel = function (actionable) {
    if (officialRewardedAvailable()) {
      if (officialRedrawUsed) {
        return '<button id="rewardRedrawButton" class="reward-banner" disabled aria-disabled="true" aria-label="激励视频任务已完成"><span class="video-icon">✓</span><b>激励视频重抽已完成</b><i></i></button>';
      }
      var pending = !!(vaState && vaState.rewardPending);
      var disabled = !actionable || pending;
      return (
        '<button id="rewardRedrawButton" class="reward-banner' +
        (pending ? " pending" : "") +
        '" onclick="handleRewardRedraw()" ' +
        (disabled ? 'disabled aria-disabled="true" ' : "") +
        'aria-busy="' +
        pending +
        '" aria-label="观看激励视频可重抽顺位"><span class="video-icon">' +
        (pending ? "…" : "▶") +
        "</span><b>观看激励视频可重抽顺位</b><i>→</i></button>"
      );
    }
    return baseRenderLotteryTaskPanel.apply(this, arguments);
  };

  var baseRenderLegendZone = renderLegendZone;
  renderLegendZone = function () {
    var html = baseRenderLegendZone.apply(this, arguments);
    if (!officialRewardedAvailable() || state.legend) return html;
    var pending = !!(vaState && vaState.legendRewardPending);
    return html.replace(/<button id="legendRewardButton"[^>]*>[\s\S]*?<\/button>/, function () {
      return (
        '<button id="legendRewardButton" class="legend-action' +
        (pending ? " pending" : "") +
        '" onclick="handleLegendReward()" ' +
        (pending ? 'disabled aria-disabled="true" ' : "") +
        'aria-busy="' +
        pending +
        '">' +
        (pending ? "正在播放激励视频…" : "观看激励视频 · 抽取本队传奇") +
        "</button>"
      );
    });
  };

  /* ------------------------------------------------------------------ */
  /* 首页入口与页面路由                                                  */
  /* ------------------------------------------------------------------ */

  function injectHomeEntries() {
    var actions = document.querySelector(".home-actions");
    if (!actions) return;
    var notice = actions.querySelector(".notice");
    if (!document.getElementById("lampsCloudButton")) {
      var cloudButton = document.createElement("button");
      cloudButton.id = "lampsCloudButton";
      cloudButton.className = "vault-entry";
      cloudButton.innerHTML = "<span>继续云存档</span><b>读取 →</b>";
      cloudButton.addEventListener("click", openCloudResume);
      actions.insertBefore(cloudButton, notice);
    }
    if (!document.getElementById("lampsLeaderboardButton")) {
      var leaderboardButton = document.createElement("button");
      leaderboardButton.id = "lampsLeaderboardButton";
      leaderboardButton.className = "vault-entry";
      leaderboardButton.innerHTML = "<span>常规赛胜场榜</span><b>TOP 50 →</b>";
      leaderboardButton.addEventListener("click", openLeaderboard);
      actions.insertBefore(leaderboardButton, notice);
    }
  }

  var baseRenderHome = renderHome;
  renderHome = function () {
    baseRenderHome.apply(this, arguments);
    injectHomeEntries();
  };

  var baseRender = render;
  render = function () {
    if (state.screen === "leaderboard") {
      renderLeaderboardScreen();
      return;
    }
    return baseRender.apply(this, arguments);
  };

  var baseSave = save;
  save = function () {
    baseSave.apply(this, arguments);
    scheduleCloudSave();
  };

  var baseFinishSim = finishSim;
  finishSim = function () {
    baseFinishSim.apply(this, arguments);
    submitSeasonScore();
  };

  var baseHandleStartTeam = handleStartTeam;
  handleStartTeam = function () {
    if (!isSandbox()) return baseHandleStartTeam.apply(this, arguments);
    if (typeof vaTrack === "function") {
      vaTrack({ act: "click", blk: "BMC002", pos: "T1", label: "开始组队" });
    }
    state.screen = "setup";
    render();
  };

  window.addEventListener("orientationchange", function () {
    var game = lampsGame();
    if (game && typeof game.applyStatusBarSafeTop === "function") {
      game.applyStatusBarSafeTop();
    }
  });

  render();
})();
