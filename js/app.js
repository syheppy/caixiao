/**
 * 遇见财校 · 湛江财贸学校国风校园H5交互脚本
 * 功能：8页多转场路由、手动触发引导页、分层逐字动效、鼠标+触摸水平拖动轮播、
 *       一日畅游时段联动、四大专业群切换、大图鉴赏弹窗、优先MP3/舒缓生成式古风音乐
 */
(function () {
  "use strict";

  const TOTAL_PAGES = 8;
  let currentPage = 1;
  let isTransitioning = false;
  let introDelayTimer = null;
  let introRafId = null;

  const musicBtn = document.getElementById("musicBtn");
  const bgmAudio = document.getElementById("bgmAudio");
  const railDots = Array.from(document.querySelectorAll(".rail-dot"));

  /* =========================================================
     1. 8页多转场路由引擎（无硬切，支持5种转场动画）
     ========================================================= */
  function getPageEl(num) {
    return document.getElementById("page-" + num);
  }

  function updateRail(num) {
    railDots.forEach((dot) => {
      dot.classList.toggle("is-active", Number(dot.dataset.goto) === num);
    });
  }

  function runTypewriters(pageEl) {
    const nodes = pageEl.querySelectorAll("[data-typewriter]");
    nodes.forEach((el) => {
      const fullText = el.getAttribute("data-typewriter") || "";
      el.textContent = "";
      const frag = document.createDocumentFragment();
      Array.from(fullText).forEach((ch, idx) => {
        const span = document.createElement("span");
        span.className = "tw-char";
        span.style.setProperty("--ci", String(idx));
        span.textContent = ch === " " ? "\u00A0" : ch;
        frag.appendChild(span);
      });
      el.appendChild(frag);
    });
  }

  function resetPageAnimations(pageEl) {
    const items = pageEl.querySelectorAll(".anim-item");
    items.forEach((el) => {
      el.style.animation = "none";
    });
    void pageEl.offsetWidth;
    items.forEach((el) => {
      el.style.animation = "";
    });
  }

  function gotoPage(targetNum, transitionType = "fade") {
    const target = Math.max(1, Math.min(TOTAL_PAGES, Number(targetNum)));
    if (target === currentPage || isTransitioning) return;

    if (introDelayTimer) {
      clearTimeout(introDelayTimer);
      introDelayTimer = null;
    }
    if (introRafId) {
      cancelAnimationFrame(introRafId);
      introRafId = null;
    }

    const fromEl = getPageEl(currentPage);
    const toEl = getPageEl(target);
    if (!fromEl || !toEl) return;

    isTransitioning = true;
    const validTypes = ["fade", "slide-left", "slide-up", "shutter", "zoom-fade"];
    const tType = validTypes.includes(transitionType) ? transitionType : "fade";
    const prefersReduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const inClass = "trans-" + tType + "-in";
    const outClass = "trans-" + tType + "-out";

    resetPageAnimations(toEl);
    fromEl.classList.remove("is-active");
    fromEl.classList.add("is-leaving");
    toEl.classList.add("is-active");

    if (!prefersReduce) {
      fromEl.classList.add(outClass);
      toEl.classList.add(inClass);
    }

    currentPage = target;
    updateRail(currentPage);
    runTypewriters(toEl);
    fireworkEngine.attachTo(toEl);

    if (currentPage === 1) {
      startIntroSequence();
    }

    const duration = prefersReduce ? 60 : 640;
    setTimeout(() => {
      fromEl.classList.remove("is-leaving", outClass);
      toEl.classList.remove(inClass);
      isTransitioning = false;
    }, duration);
  }

  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-goto]");
    if (!btn) return;
    gotoPage(Number(btn.dataset.goto), btn.dataset.transition || "fade");
  });

  /* =========================================================
     2. 第 1 页：引导页进度条（待进度条入场后丝滑加载 0% → 100%，不自动跳走）
     ========================================================= */
  function startIntroSequence() {
    const bar = document.getElementById("introProgressBar");
    const numEl = document.getElementById("introProgressNum");
    const enterWrap = document.getElementById("introEnterWrap");
    const enterBtn = document.getElementById("introEnterBtn");
    if (!bar || !numEl) return;

    if (introDelayTimer) clearTimeout(introDelayTimer);
    if (introRafId) cancelAnimationFrame(introRafId);
    if (enterWrap) enterWrap.classList.remove("is-visible");
    if (enterBtn) enterBtn.classList.remove("is-ready");

    bar.style.transform = "scaleX(0)";
    numEl.textContent = "0%";

    // 等待进度条淡入后开始丝滑推进，走完 100% 再浮现开启按钮
    introDelayTimer = setTimeout(() => {
      const duration = 1750;
      const startTime = performance.now();

      function tick(now) {
        if (currentPage !== 1) return;
        const raw = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - raw, 3);
        const pct = Math.round(eased * 100);
        bar.style.transform = "scaleX(" + eased.toFixed(4) + ")";
        numEl.textContent = pct + "%";

        if (raw < 1) {
          introRafId = requestAnimationFrame(tick);
        } else {
          introRafId = null;
          if (enterWrap) enterWrap.classList.add("is-visible");
          if (enterBtn) enterBtn.classList.add("is-ready");
        }
      }

      introRafId = requestAnimationFrame(tick);
    }, 420);
  }

  /* =========================================================
     3. 水平拖动轮播增强（同时支持移动端触摸滑动 & 桌面鼠标拖拽）
     ========================================================= */
  function setupDraggableScroller(scroller, options = {}) {
    if (!scroller) return;
    let isDown = false;
    let startX = 0;
    let startScrollLeft = 0;
    let movedDistance = 0;

    scroller.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      isDown = true;
      movedDistance = 0;
      startX = e.pageX;
      startScrollLeft = scroller.scrollLeft;
      scroller.classList.add("is-dragging");
    });

    window.addEventListener("mousemove", (e) => {
      if (!isDown) return;
      const dx = e.pageX - startX;
      movedDistance = Math.max(movedDistance, Math.abs(dx));
      scroller.scrollLeft = startScrollLeft - dx * 1.15;
    });

    window.addEventListener("mouseup", () => {
      if (!isDown) return;
      isDown = false;
      scroller.classList.remove("is-dragging");
      if (movedDistance > 8) {
        scroller.dataset.justDragged = "1";
        setTimeout(() => {
          scroller.dataset.justDragged = "0";
        }, 120);
      }
    });

    scroller.addEventListener("keydown", (e) => {
      const step = scroller.clientWidth * 0.78;
      if (e.key === "ArrowRight") scroller.scrollBy({ left: step, behavior: "smooth" });
      if (e.key === "ArrowLeft") scroller.scrollBy({ left: -step, behavior: "smooth" });
    });

    const slides = Array.from(scroller.children);
    const supportsViewTimeline =
      window.CSS && CSS.supports("(animation-timeline: view()) and (animation-range: entry)");
    const allowMotion = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;

    if (options.enableSlideFocus && !supportsViewTimeline && allowMotion && slides.length) {
      const anims = new Map();
      slides.forEach((slide) => {
        const anim = slide.animate(
          { transform: ["scale(0.92)", "scale(1)", "scale(0.92)"], opacity: [0.8, 1, 0.8] },
          { duration: 1000, fill: "both" }
        );
        anim.pause();
        anims.set(slide, anim);
      });

      const syncFallback = () => {
        const sRect = scroller.getBoundingClientRect();
        if (sRect.width === 0) return;
        slides.forEach((slide) => {
          const r = slide.getBoundingClientRect();
          const progress = (r.left + r.width / 2 - sRect.left) / sRect.width;
          const clamped = Math.max(0, Math.min(1, progress));
          const anim = anims.get(slide);
          if (anim) anim.currentTime = clamped * 1000;
        });
      };
      scroller.addEventListener("scroll", syncFallback, { passive: true });
      requestAnimationFrame(syncFallback);
    }

    if (options.dotsContainer) {
      const dotsWrap = options.dotsContainer;
      dotsWrap.innerHTML = "";
      const dots = slides.map((_, idx) => {
        const dot = document.createElement("span");
        dot.className = "carousel-dot" + (idx === 0 ? " is-active" : "");
        dotsWrap.appendChild(dot);
        return dot;
      });

      const syncDots = () => {
        const center = scroller.scrollLeft + scroller.clientWidth / 2;
        let closestIdx = 0;
        let minDist = Infinity;
        slides.forEach((s, i) => {
          const sc = s.offsetLeft + s.offsetWidth / 2;
          const d = Math.abs(sc - center);
          if (d < minDist) {
            minDist = d;
            closestIdx = i;
          }
        });
        dots.forEach((d, i) => d.classList.toggle("is-active", i === closestIdx));
        if (options.onIndexChange) options.onIndexChange(closestIdx);
      };

      scroller.addEventListener("scroll", syncDots, { passive: true });
    } else if (options.onIndexChange) {
      const syncIdx = () => {
        const w = scroller.clientWidth || 1;
        const idx = Math.round(scroller.scrollLeft / (w + 16));
        options.onIndexChange(Math.max(0, Math.min(slides.length - 1, idx)));
      };
      scroller.addEventListener("scroll", syncIdx, { passive: true });
    }
  }

  setupDraggableScroller(document.getElementById("overviewCarousel"), {
    enableSlideFocus: true,
    dotsContainer: document.querySelector('.carousel-dots[data-for="overviewCarousel"]'),
  });
  setupDraggableScroller(document.getElementById("historyCarousel"), { enableSlideFocus: false });

  /* 第 7 页下排：单张滑动幻灯片（支持手指滑屏、鼠标拖拽、箭头与指示点切换） */
  (function initModernSlider() {
    const root = document.getElementById("modernSlider");
    const track = document.getElementById("modernSliderTrack");
    const prevBtn = document.getElementById("modernPrev");
    const nextBtn = document.getElementById("modernNext");
    const dotsWrap = document.getElementById("modernSliderDots");
    if (!root || !track) return;

    const viewport = root.querySelector(".slider-viewport");
    const items = Array.from(track.children);
    const total = items.length;
    let index = 0;

    // 渲染指示点
    const dots = items.map((_, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "slider-dot" + (i === 0 ? " is-active" : "");
      b.setAttribute("aria-label", "第" + (i + 1) + "张幻灯片");
      b.addEventListener("click", () => goTo(i));
      dotsWrap.appendChild(b);
      return b;
    });

    function goTo(targetIdx) {
      index = (targetIdx + total) % total;
      track.style.transform = "translateX(-" + index * 100 + "%)";
      dots.forEach((d, i) => d.classList.toggle("is-active", i === index));
    }

    if (prevBtn) prevBtn.addEventListener("click", (e) => { e.stopPropagation(); goTo(index - 1); });
    if (nextBtn) nextBtn.addEventListener("click", (e) => { e.stopPropagation(); goTo(index + 1); });

    // 统一 Pointer 拖拽/触摸滑动（一次滑一张，跟手阻尼平滑回弹）
    let dragging = false;
    let startX = 0;
    let deltaX = 0;

    function onStart(clientX) {
      dragging = true;
      startX = clientX;
      deltaX = 0;
      viewport.classList.add("is-dragging");
    }

    function onMove(clientX) {
      if (!dragging) return;
      deltaX = clientX - startX;
      const w = viewport.clientWidth || 1;
      let pct = (deltaX / w) * 100;

      // 首张右拉 / 末张左拉：轻微边缘阻尼回弹，不露空白
      if (index === 0 && pct > 0) {
        pct = Math.min(18, pct * 0.25);
      } else if (index === total - 1 && pct < 0) {
        pct = Math.max(-18, pct * 0.25);
      } else {
        // 单次拖动严格限制在相邻 1 张范围内，不会一路拖到最后一张
        pct = Math.max(-96, Math.min(96, pct));
      }

      track.style.transform = "translateX(" + (-index * 100 + pct) + "%)";
    }

    function onEnd() {
      if (!dragging) return;
      dragging = false;
      viewport.classList.remove("is-dragging");
      if (Math.abs(deltaX) > 8) {
        viewport.dataset.justDragged = "1";
        setTimeout(() => { viewport.dataset.justDragged = "0"; }, 120);
      }
      const threshold = Math.min(55, (viewport.clientWidth || 300) * 0.16);
      if (deltaX < -threshold && index < total - 1) {
        goTo(index + 1);
      } else if (deltaX > threshold && index > 0) {
        goTo(index - 1);
      } else {
        goTo(index);
      }
    }

    viewport.addEventListener("touchstart", (e) => onStart(e.touches[0].clientX), { passive: true });
    viewport.addEventListener("touchmove", (e) => onMove(e.touches[0].clientX), { passive: true });
    viewport.addEventListener("touchend", onEnd);

    viewport.addEventListener("mousedown", (e) => {
      if (e.button !== 0 || e.target.closest(".slider-nav")) return;
      onStart(e.clientX);
    });
    window.addEventListener("mousemove", (e) => { if (dragging) onMove(e.clientX); });
    window.addEventListener("mouseup", () => { if (dragging) onEnd(); });

    root.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") goTo(index + 1);
      if (e.key === "ArrowLeft") goTo(index - 1);
    });
  })();

  /* =========================================================
     4. 第 5 页：德能特色（四大专业群纯净切换）
     ========================================================= */
  const majorsData = [
    {
      img: "images/major_finance.jpg",
      title: "会计事务与金融实训",
      desc: "建有模拟银行与智能财税实训室，将真账实操引入课堂，融合“入学敬职礼、敬业工匠礼、毕业成人礼”德能育人文化，与多所高校开展“三二分段”中高职贯通培养。",
    },
    {
      img: "images/major_sandtable.jpg",
      title: "电子商务与沙盘商贸",
      desc: "依托ERP商战沙盘与直播电商实训中心，深度对接珠三角优质企业共建实践基地，以赛促学，屡获省市职业技能竞赛佳绩。",
    },
    {
      img: "images/major_it.jpg",
      title: "计算机应用与数字媒体",
      desc: "配备90间网络多媒体智慧教室与2700余台微机，聚焦前端动画设计、网络技术与数字创意工坊，培育高素质技能青年。",
    },
    {
      img: "images/major_aviation.jpg",
      title: "民航运输与文旅礼仪",
      desc: "融合民航运输服务、传统茶艺礼韵与中西餐烹饪实训，以礼修身、以技立业，展现财校学子自信优雅的职业风采。",
    },
  ];

  const majorTabs = Array.from(document.querySelectorAll(".major-tab"));
  const majorPhotoWrap = document.getElementById("majorPhotoWrap");
  const majorImg = document.getElementById("majorImg");
  const majorTitle = document.getElementById("majorTitle");
  const majorDesc = document.getElementById("majorDesc");
  let activeMajorIdx = 0;

  function selectMajor(idx) {
    const item = majorsData[idx];
    if (!item || idx === activeMajorIdx) return;
    activeMajorIdx = idx;

    majorTabs.forEach((tab, i) => {
      const sel = i === idx;
      tab.classList.toggle("is-selected", sel);
      tab.setAttribute("aria-selected", String(sel));
    });

    majorPhotoWrap.classList.add("is-switching");
    setTimeout(() => {
      majorImg.src = item.img;
      majorImg.alt = item.title;
      majorTitle.textContent = item.title;
      majorDesc.textContent = item.desc;
      majorPhotoWrap.classList.remove("is-switching");
    }, 170);
  }

  majorTabs.forEach((tab) => {
    tab.addEventListener("click", () => selectMajor(Number(tab.dataset.major)));
  });

  if (majorPhotoWrap) {
    majorPhotoWrap.addEventListener("click", () => {
      const item = majorsData[activeMajorIdx];
      openLightbox(item.img, item.title, item.desc);
    });
  }

  /* =========================================================
     5. 第 6 页：一日畅游（水平拖动场景与时段轴双向联动）
     ========================================================= */
  const dayPage = document.getElementById("page-6");
  const dayScroller = document.getElementById("dayScroller");
  const timeNodes = Array.from(document.querySelectorAll(".time-node"));
  const dayPeriods = ["morning", "noon", "afternoon", "evening"];

  function updateDayActive(idx) {
    timeNodes.forEach((node, i) => {
      const act = i === idx;
      node.classList.toggle("is-active", act);
      node.setAttribute("aria-selected", String(act));
    });
    if (dayPage && dayPeriods[idx]) {
      dayPage.dataset.period = dayPeriods[idx];
    }
  }

  setupDraggableScroller(dayScroller, { onIndexChange: updateDayActive });

  timeNodes.forEach((node) => {
    node.addEventListener("click", () => {
      const idx = Number(node.dataset.dayIdx);
      const cards = dayScroller.querySelectorAll(".day-scene");
      if (cards[idx]) {
        dayScroller.scrollTo({ left: cards[idx].offsetLeft, behavior: "smooth" });
        updateDayActive(idx);
      }
    });
  });

  /* =========================================================
     6. 图片点击放大鉴赏弹窗
     ========================================================= */
  const photoDialog = document.getElementById("photoDialog");
  const dialogClose = document.getElementById("dialogClose");
  const dialogImg = document.getElementById("dialogImg");
  const dialogTitle = document.getElementById("dialogTitle");
  const dialogDesc = document.getElementById("dialogDesc");

  function openLightbox(src, title, desc) {
    if (!photoDialog || !src) return;
    dialogImg.src = src;
    dialogImg.alt = title || "校园实景大图";
    dialogTitle.textContent = title || "湛江财贸学校";
    dialogDesc.textContent = desc || "";
    if (typeof photoDialog.showModal === "function") {
      photoDialog.showModal();
    } else {
      photoDialog.setAttribute("open", "");
    }
  }

  function closeLightbox() {
    if (!photoDialog) return;
    if (typeof photoDialog.close === "function") {
      photoDialog.close();
    } else {
      photoDialog.removeAttribute("open");
    }
  }

  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-lightbox-src]");
    if (!trigger) return;
    const parentScroller = trigger.closest(".h-carousel, .day-scroller, .slider-viewport");
    if (parentScroller && parentScroller.dataset.justDragged === "1") return;
    openLightbox(
      trigger.dataset.lightboxSrc,
      trigger.dataset.lightboxTitle,
      trigger.dataset.lightboxDesc
    );
  });

  if (dialogClose) dialogClose.addEventListener("click", closeLightbox);
  if (photoDialog) {
    photoDialog.addEventListener("click", (e) => {
      if (e.target === photoDialog) closeLightbox();
    });
  }

  /* =========================================================
     7. 背景音乐引擎：优先播放自定义 audio/bgm.mp3；
        无本地MP3时自动切换为低通滤波、多乐段缓拍舒缓古风氛围乐（不刺耳、不机械重复）
     ========================================================= */
  const ambientGuofengBgm = (function () {
    let ctx = null;
    let master = null;
    let lpf = null;
    let delayNode = null;
    let fbGain = null;
    let timer = null;
    let playing = false;
    let phraseIdx = 0;

    // 柔和 D 宫五声（低中音域，温润不刺耳）
    const scale = [146.83, 164.81, 185.0, 220.0, 246.94, 293.66, 329.63, 369.99, 440.0, 493.88];
    const phrases = [
      [[5, 1.4], [6, 0.9], [7, 1.3], [8, 2.2], [7, 1.1], [5, 2.4]],
      [[8, 1.2], [9, 1.0], [8, 1.1], [7, 1.5], [6, 1.3], [5, 2.6]],
      [[3, 1.4], [5, 1.1], [6, 1.5], [7, 1.8], [6, 1.2], [3, 2.5]],
      [[7, 1.1], [8, 1.3], [9, 1.6], [7, 1.2], [6, 1.1], [5, 2.8]],
    ];

    let onRunningCallback = null;

    function ensureAudio() {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      if (!ctx) {
        ctx = new AudioCtx();
        master = ctx.createGain();
        master.gain.value = 0.45;

        // 温润低通滤波（削去电子尖锐高频，模拟竹木暖音色）
        lpf = ctx.createBiquadFilter();
        lpf.type = "lowpass";
        lpf.frequency.value = 1150;
        lpf.Q.value = 0.7;

        // 轻柔空谷回响
        delayNode = ctx.createDelay(1.0);
        delayNode.delayTime.value = 0.42;
        fbGain = ctx.createGain();
        fbGain.gain.value = 0.28;

        lpf.connect(master);
        lpf.connect(delayNode);
        delayNode.connect(fbGain);
        fbGain.connect(delayNode);
        delayNode.connect(master);
        master.connect(ctx.destination);

        ctx.addEventListener("statechange", () => {
          if (ctx && ctx.state === "running" && onRunningCallback) {
            onRunningCallback();
          }
        });
      }
      return true;
    }

    function playWarmNote(freq, now, dur, vol) {
      if (!ctx || !lpf) return;
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      sub.type = "triangle";
      sub.frequency.setValueAtTime(freq * 0.5, now);

      const subGain = ctx.createGain();
      subGain.gain.value = 0.16;

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + dur + 1.4);

      osc.connect(gain);
      sub.connect(subGain);
      subGain.connect(gain);
      gain.connect(lpf);

      osc.start(now);
      sub.start(now);
      osc.stop(now + dur + 1.5);
      sub.stop(now + dur + 1.5);
    }

    function schedulePhrase() {
      if (!playing || !ctx) return;
      const phrase = phrases[phraseIdx % phrases.length];
      phraseIdx = (phraseIdx + 1 + (Math.random() > 0.65 ? 1 : 0)) % phrases.length;

      let offset = 0.08;
      // 轻柔铺底和弦长音
      const bassFreq = scale[phrase[0][0] >= 5 ? 0 : 3];
      playWarmNote(bassFreq, ctx.currentTime + offset, 4.8, 0.12);

      phrase.forEach(([noteIdx, beat], i) => {
        const jitter = (Math.random() - 0.5) * 0.06;
        const t = ctx.currentTime + offset + jitter;
        const freq = scale[noteIdx];
        playWarmNote(freq, t, beat * 0.95, i === 0 ? 0.18 : 0.14);
        offset += beat * 0.92;
      });

      // 乐段之间留出 1.8 秒静谧留白，舒缓不吵闹
      timer = setTimeout(schedulePhrase, (offset + 1.8) * 1000);
    }

    return {
      setOnRunning(cb) {
        onRunningCallback = cb;
      },
      unlockSync() {
        if (!ensureAudio()) return;
        if (ctx.state === "suspended") {
          ctx.resume().catch(() => {});
        }
      },
      beginIfRunning() {
        if (!ctx || ctx.state !== "running") return false;
        if (!playing) {
          playing = true;
          schedulePhrase();
        }
        return true;
      },
      async start() {
        if (!ensureAudio()) return false;
        if (ctx.state === "suspended") {
          try {
            await Promise.race([
              ctx.resume(),
              new Promise((resolve) => setTimeout(resolve, 260)),
            ]);
          } catch (e) {
            return false;
          }
        }
        return this.beginIfRunning();
      },
      stop() {
        playing = false;
        if (timer) clearTimeout(timer);
        timer = null;
        if (ctx && ctx.state === "running") {
          ctx.suspend().catch(() => {});
        }
      },
    };
  })();

  let isMusicPlaying = false;
  let usingMp3 = false;
  let userMutedMusic = false;
  let mp3Unavailable = false;
  let autoPlayBound = false;

  // 一旦 AudioContext 真正进入 running 状态（如首次点击唤醒），立即同步启动旋律与转盘动效
  ambientGuofengBgm.setOnRunning(() => {
    if (userMutedMusic || usingMp3 || isMusicPlaying) return;
    if (ambientGuofengBgm.beginIfRunning()) {
      setMusicUi(true);
    }
  });

  if (bgmAudio) {
    bgmAudio.addEventListener("error", () => {
      mp3Unavailable = true;
    });
  }

  function setMusicUi(on) {
    isMusicPlaying = on;
    musicBtn.classList.toggle("is-playing", on);
    musicBtn.setAttribute("aria-label", on ? "关闭背景音乐" : "开启背景音乐");
  }

  async function startBackgroundMusic() {
    if (isMusicPlaying) return true;

    // 必须在任何 await 之前同步解锁 AudioContext，避免用户手势令牌失效
    ambientGuofengBgm.unlockSync();

    // 优先尝试播放本地 audio/bgm.mp3，若不存在或加载失败则无缝启用柔和古风氛围乐
    if (bgmAudio && !mp3Unavailable) {
      try {
        await bgmAudio.play();
        ambientGuofengBgm.stop();
        usingMp3 = true;
        setMusicUi(true);
        return true;
      } catch (err) {
        if (bgmAudio.error || bgmAudio.networkState === 3) {
          mp3Unavailable = true;
        }
      }
    }

    usingMp3 = false;
    const started = await ambientGuofengBgm.start();
    setMusicUi(started);
    return started;
  }

  function stopBackgroundMusic() {
    if (usingMp3 && bgmAudio) {
      bgmAudio.pause();
    } else {
      ambientGuofengBgm.stop();
    }
    setMusicUi(false);
  }

  function bindAutoPlayUnlock() {
    if (autoPlayBound) return;
    autoPlayBound = true;

    const unlock = async (e) => {
      if (userMutedMusic || isMusicPlaying) {
        cleanup();
        return;
      }
      if (e && e.target && e.target.closest && e.target.closest("#musicBtn")) {
        cleanup();
        return;
      }
      const ok = await startBackgroundMusic();
      if (ok) cleanup();
    };

    function cleanup() {
      document.removeEventListener("click", unlock, true);
      document.removeEventListener("touchend", unlock, true);
      document.removeEventListener("pointerup", unlock, true);
      document.removeEventListener("keydown", unlock, true);
      document.removeEventListener("WeixinJSBridgeReady", unlock);
    }

    document.addEventListener("click", unlock, true);
    document.addEventListener("touchend", unlock, true);
    document.addEventListener("pointerup", unlock, true);
    document.addEventListener("keydown", unlock, true);
    document.addEventListener("WeixinJSBridgeReady", unlock);
  }

  // 进入页面立即尝试自动播放；若被浏览器静音策略拦截，则在首次轻触屏幕或点击“轻触开启画卷”时无感自动唤醒
  async function initAutoPlayMusic() {
    if (userMutedMusic) return;
    const ok = await startBackgroundMusic();
    if (!ok) {
      bindAutoPlayUnlock();
    }
  }

  musicBtn.addEventListener("click", async () => {
    if (isMusicPlaying) {
      userMutedMusic = true;
      stopBackgroundMusic();
      return;
    }
    userMutedMusic = false;
    await startBackgroundMusic();
  });

  // 切出后台标签页时自动暂停，切回且未手动静音时自动恢复
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (isMusicPlaying) stopBackgroundMusic();
    } else if (!userMutedMusic) {
      startBackgroundMusic();
    }
  });

  initAutoPlayMusic();

  /* =========================================================
     8. 轻量节能国风烟花引擎（单朵错落绽放 · 间歇休眠零卡顿）
     ========================================================= */
  const fireworkEngine = (function () {
    let canvas = null;
    let ctx = null;
    let rafId = null;
    let scheduleTimer = null;
    let mode = "soft";
    let particles = [];
    let rocket = null;
    let w = 0;
    let h = 0;

    // 鲜明国风朱红、赤金、翠玉配色
    const palettes = [
      ["#D93E30", "#F09D26", "#F7C852"],
      ["#E28C1A", "#D94436", "#549E52"],
      ["#C9362C", "#F2A93B", "#E86D52"],
    ];

    function resize() {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      w = Math.round(rect.width || 396);
      h = Math.round(rect.height || 740);
      // 1x 分辨率即可呈现清透星火，降低 75% GPU 填充负担，滑动零卡顿
      canvas.width = w;
      canvas.height = h;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }

    function burst(x, y, scale = 1) {
      const colors = palettes[Math.floor(Math.random() * palettes.length)];
      const outerCount = 24;
      for (let i = 0; i < outerCount; i++) {
        const angle = (Math.PI * 2 * i) / outerCount + (Math.random() - 0.5) * 0.14;
        const speed = (2.6 + Math.random() * 2.4) * scale;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: colors[i % colors.length],
          alpha: 0.96,
          size: (1.5 + Math.random() * 0.9) * scale,
          decay: 0.017 + Math.random() * 0.008,
        });
      }
      // 内圈金色花蕊
      for (let j = 0; j < 8; j++) {
        const angle = (Math.PI * 2 * j) / 8 + 0.2;
        const speed = (1.1 + Math.random() * 0.9) * scale;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: "#F3B63A",
          alpha: 0.95,
          size: 1.4 * scale,
          decay: 0.022,
        });
      }
      startLoop();
    }

    function launchOne() {
      if (!ctx || !canvas || document.hidden) return;
      // 场上已有未消散烟花时不叠加，始终保持清爽克制
      if (rocket || particles.length > 0) return;
      const zones = mode === "festive"
        ? [
            { xMin: 0.14, xMax: 0.34, yMin: 0.1, yMax: 0.22 },
            { xMin: 0.66, xMax: 0.86, yMin: 0.1, yMax: 0.22 },
            { xMin: 0.2, xMax: 0.44, yMin: 0.72, yMax: 0.82 },
          ]
        : [
            { xMin: 0.16, xMax: 0.34, yMin: 0.09, yMax: 0.19 },
            { xMin: 0.68, xMax: 0.86, yMin: 0.09, yMax: 0.19 },
          ];
      const z = zones[Math.floor(Math.random() * zones.length)];
      const tx = w * (z.xMin + Math.random() * (z.xMax - z.xMin));
      const ty = h * (z.yMin + Math.random() * (z.yMax - z.yMin));
      rocket = {
        x: tx + (Math.random() - 0.5) * 26,
        y: ty + 95,
        tx,
        ty,
        progress: 0,
      };
      startLoop();
    }

    function scheduleNext(delayMs) {
      if (scheduleTimer) clearTimeout(scheduleTimer);
      scheduleTimer = setTimeout(() => {
        launchOne();
        scheduleNext(mode === "festive" ? 4200 : 5600);
      }, delayMs);
    }

    function startLoop() {
      if (!rafId) {
        rafId = requestAnimationFrame(loop);
      }
    }

    function loop() {
      if (!ctx || !canvas) {
        rafId = null;
        return;
      }
      ctx.clearRect(0, 0, w, h);

      // 单发礼花升空引线
      if (rocket) {
        rocket.progress += 0.055;
        const t = Math.min(1, rocket.progress);
        const cx = rocket.x + (rocket.tx - rocket.x) * t;
        const cy = rocket.y + (rocket.ty - rocket.y) * (1 - (1 - t) * (1 - t));
        const px = rocket.x + (rocket.tx - rocket.x) * Math.max(0, t - 0.18);
        const py = rocket.y + (rocket.ty - rocket.y) * (1 - Math.pow(1 - Math.max(0, t - 0.18), 2));

        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(cx, cy);
        ctx.strokeStyle = "rgba(224, 146, 36, 0.72)";
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, 2, 0, Math.PI * 2);
        ctx.fillStyle = "#D94436";
        ctx.fill();

        if (t >= 1) {
          const bx = rocket.tx;
          const by = rocket.ty;
          rocket = null;
          burst(bx, by, mode === "festive" ? 1.05 : 0.92);
        }
      }

      // 轻量单段光尾绽放粒子（零数组分配，60fps 极速渲染）
      ctx.lineCap = "round";
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.945;
        p.vy = p.vy * 0.945 + 0.04;
        p.alpha -= p.decay;

        if (p.alpha <= 0.02) {
          particles.splice(i, 1);
          continue;
        }

        ctx.globalAlpha = p.alpha * 0.62;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size * 0.9;
        ctx.beginPath();
        ctx.moveTo(p.x - p.vx * 3.6, p.y - p.vy * 3.6);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();

        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 烟花散尽后立即休眠停止 rAF（静止期间 0% CPU 占用）
      if (rocket || particles.length > 0) {
        rafId = requestAnimationFrame(loop);
      } else {
        rafId = null;
      }
    }

    function stopAll() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (scheduleTimer) {
        clearTimeout(scheduleTimer);
        scheduleTimer = null;
      }
      if (ctx && canvas) {
        ctx.clearRect(0, 0, w, h);
      }
      particles = [];
      rocket = null;
    }

    return {
      attachTo(pageEl) {
        stopAll();
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

        const nextCanvas = pageEl ? pageEl.querySelector(".fw-canvas") : null;
        if (!nextCanvas) {
          canvas = null;
          ctx = null;
          return;
        }
        canvas = nextCanvas;
        ctx = canvas.getContext("2d");
        mode = canvas.dataset.fw || "soft";
        resize();

        // 等待转场动画结束后再温和绽放首朵，之后每 4.2~5.6 秒绽放一朵
        scheduleTimer = setTimeout(() => {
          if (canvas !== nextCanvas) return;
          burst(w * 0.8, h * 0.14, mode === "festive" ? 1.0 : 0.88);
          scheduleNext(mode === "festive" ? 4200 : 5600);
        }, 760);
      },
    };
  })();

  /* =========================================================
     9. 初始化启动（支持 ?page=1~8 参数直达指定页面）
     ========================================================= */
  const urlPage = Number(new URLSearchParams(window.location.search).get("page"));
  if (urlPage >= 2 && urlPage <= TOTAL_PAGES) {
    getPageEl(1).classList.remove("is-active");
    const targetEl = getPageEl(urlPage);
    targetEl.classList.add("is-active");
    currentPage = urlPage;
    updateRail(currentPage);
    runTypewriters(targetEl);
    fireworkEngine.attachTo(targetEl);
  } else {
    const p1 = getPageEl(1);
    updateRail(1);
    runTypewriters(p1);
    startIntroSequence();
    fireworkEngine.attachTo(p1);
  }
})();
