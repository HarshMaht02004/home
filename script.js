(function () {
  "use strict";

  /* ============================================================
     1. SCROLL-DRIVEN ZOOM HERO
     The hero runs through four phases:
       1. FAST zoom in toward the monitor (scroll-driven, finishes
          very early in the scroll runway)
       2. a cloudy overlay fades in + the line appears immediately
          once the zoom lands (scroll-driven)
       3. "START YOUR FINANCIAL WITH FISCAL FORUM" flashes in,
          one word at a time
       4. TIME-based handoff: 0.5s after the flash line has fully
          finished popping in, the whole visual (image + overlay +
          text) fades out and the products section below is
          revealed — independent of further scrolling
     ============================================================ */

  const heroSection = document.getElementById("heroZoom");
  const heroVisual   = document.getElementById("heroVisual");
  const heroFrame    = document.getElementById("heroFrame");
  const cloudFlash   = document.getElementById("cloudFlash");
  const scrollCue    = document.getElementById("scrollCue");
  const frameBorder  = document.querySelector(".hero-frame-border");
  const productsSection = document.getElementById("products");

  // Phase boundaries, as fractions of the total scroll runway.
  const ZOOM_END        = 0.10; // fast zoom-in finishes very early
  const FLASH_FADE_IN    = 0.115; // cloudy overlay + line appear right after zoom lands (tight, fast gap)
  const FLASH_HOLD_END  = 0.58; // (kept for reference; fade-out is now time-based, see below)
  const FADE_OUT_END    = 0.88; // (kept for reference; fade-out is now time-based, see below)

  // How long the word-pop sequence itself takes to finish, so we know
  // when the last word has fully landed (last delay + its own pop time).
  const WORD_STAGGER_MS   = 90;  // matches the nth-child animation-delay steps in CSS
  const WORD_COUNT        = 7;   // "START YOUR FINANCIAL JOURNEY WITH FISCAL FORUM"
  const WORD_POP_MS       = 400; // matches .4s wordPop animation duration in CSS
  const FLASH_DONE_MS     = (WORD_COUNT - 1) * WORD_STAGGER_MS + WORD_POP_MS;
  // Extra pause after the line has fully flashed before the hero hands
  // off to the products section below (i.e. how long the finished line
  // stays on screen, fully visible, before fading out).
  const POST_FLASH_DELAY_MS = 1500;

  let targetScale = 3; // recomputed on load/resize
  let ticking = false;
  let flashPlayed = false;
  let handoffTimer = null;   // pending "reveal content below" timeout
  let handoffDone = false;   // true once the below-content handoff has fired
  let sequenceComplete = false; // true once the full sequence has played through once —
                                 // after this, scrolling back up just shows the plain
                                 // original image with no replay of the animation
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function computeTargetScale() {
    // Measure the frame at its natural (unscaled) size so the
    // math is independent of whatever transform is currently applied.
    const prevTransform = heroFrame.style.transform;
    heroFrame.style.transform = "none";
    const rect = heroFrame.getBoundingClientRect();
    heroFrame.style.transform = prevTransform;

    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // Scale needed to make the whole frame cover the viewport...
    const coverScale = Math.max(vw / rect.width, vh / rect.height);

    // ...multiplied so the zoom drives past the frame edges and
    // into just the monitor-screen region of the illustration
    // (the screen occupies roughly 38% of the frame's width).
    targetScale = coverScale * 2.6;
  }

  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
  function lerpProgress(v, start, end) { return clamp((v - start) / (end - start), 0, 1); }

  // Restarting the word-pop animation (rather than just adding the
  // class once) means it replays cleanly if the user scrolls back
  // up past the flash and forward into it again.
  function playFlash() {
    cloudFlash.classList.remove("is-playing");
    void cloudFlash.offsetWidth; // force reflow so the animation restarts
    cloudFlash.classList.add("is-playing");

    // Once the word-by-word flash has fully landed, wait a beat, then
    // hand off to the content below — this is timed off the flash
    // itself rather than further scroll distance.
    if (handoffTimer) clearTimeout(handoffTimer);
    handoffTimer = setTimeout(() => {
      revealBelowContent();
    }, FLASH_DONE_MS + POST_FLASH_DELAY_MS);
  }

  // Fades the whole hero visual out and immediately reveals the
  // products section underneath — and auto-scrolls the page there,
  // so the user isn't required to keep scrolling manually to see it.
  function revealBelowContent() {
    if (handoffDone) return;
    handoffDone = true;
    sequenceComplete = true; // sequence is done for good — no more replays
    heroVisual.style.opacity = "0";
    revealEls.forEach((el) => el.classList.add("is-visible"));
    if (productsSection) {
      productsSection.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "start"
      });
    }
  }

  // Once the sequence has fully played, scrolling back up into the hero
  // shows only the plain, original (unscaled, uncovered) image — frozen,
  // with no zoom/cloud/flash replay.
  function showStaticOriginal() {
    heroFrame.style.transform = "scale(1)";
    if (frameBorder) frameBorder.style.opacity = "1";
    cloudFlash.classList.remove("is-playing");
    cloudFlash.style.opacity = "0";
    heroVisual.style.opacity = "1";
    if (scrollCue) scrollCue.style.opacity = "0";
  }

  // If the user scrolls back up out of the flash zone before (or after)
  // the handoff has fired, cancel/undo it so the sequence can replay.
  function cancelHandoff() {
    if (handoffTimer) {
      clearTimeout(handoffTimer);
      handoffTimer = null;
    }
    if (handoffDone) {
      handoffDone = false;
      heroVisual.style.opacity = "1";
    }
  }

  function updateHeroZoom() {
    ticking = false;
    if (prefersReducedMotion) return;

    // Once the whole zoom → cloud → flash → handoff sequence has played
    // through, never replay it again — just show the plain original image.
    if (sequenceComplete) {
      showStaticOriginal();
      return;
    }

    const rect = heroSection.getBoundingClientRect();
    const runway = heroSection.offsetHeight - window.innerHeight;
    if (runway <= 0) return;

    // progress: 0 at top of section, 1 once fully scrolled through
    let progress = (0 - rect.top) / runway;
    progress = clamp(progress, 0, 1);

    // --- phase 1: fast zoom in, then hold ---
    let scale;
    if (progress <= ZOOM_END) {
      const p = progress / ZOOM_END;
      const eased = 1 - Math.pow(1 - p, 3); // steep ease-out — quick punch-in
      scale = 1 + eased * (targetScale - 1);
    } else {
      scale = targetScale;
    }
    heroFrame.style.transform = `scale(${scale})`;

    // frame border only makes sense before the zoom lands
    if (frameBorder) {
      const t = progress <= ZOOM_END ? progress / ZOOM_END : 1;
      frameBorder.style.opacity = String(1 - t);
    }

    // --- phase 2: cloudy overlay fades in right as the zoom lands ---
    const cloudOpacity = lerpProgress(progress, ZOOM_END, FLASH_FADE_IN);
    cloudFlash.style.opacity = String(cloudOpacity);

    // --- phase 3: word-by-word flash, triggered once per entry ---
    const inFlashZone = progress >= FLASH_FADE_IN;
    if (inFlashZone && !flashPlayed) {
      flashPlayed = true;
      playFlash();
    } else if (progress < FLASH_FADE_IN && flashPlayed) {
      flashPlayed = false; // reset so it replays if re-entered later
      cloudFlash.classList.remove("is-playing");
      cancelHandoff();     // undo/skip the timed handoff too
    }

    // --- phase 4: handled by revealBelowContent(), fired 0.5s after the
    // flash line finishes (see playFlash/handoffTimer above) rather than
    // by further scroll distance. heroVisual.style.opacity is set there.

    // scroll cue only makes sense right at the very start
    if (scrollCue) {
      scrollCue.style.opacity = String(1 - clamp(progress / 0.08, 0, 1));
    }
  }

  function onScroll() {
    if (!ticking) {
      window.requestAnimationFrame(updateHeroZoom);
      ticking = true;
    }
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => {
    computeTargetScale();
    updateHeroZoom();
  });

  computeTargetScale();
  updateHeroZoom();

  /* ============================================================
     2. CLEAN HANDOFF — staggered fade-up reveal
     Once the hero visual has faded out and the products section

     scrolls into view, its heading and cards ease in one after
     another instead of just snapping into place. This is what
     makes the transition from the zoom read as deliberate rather
     than an abrupt cut between two unrelated sections.
     ============================================================ */

  const revealEls = document.querySelectorAll(".reveal");

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.18, rootMargin: "0px 0px -40px 0px" }
    );
    revealEls.forEach((el) => io.observe(el));
  }

  /* ============================================================
     3. PRODUCT ROW — self-moving (bounce) + drag/scroll interaction
     The row drifts sideways on its own, slowly, then reverses
     direction once it reaches either end — no duplicated cards,
     just the original set moving back and forth. Any user
     interaction — hover, drag, touch, wheel — pauses the
     auto-motion immediately so it never fights the person's own
     scrolling; it resumes on its own a moment after they let go.
     ============================================================ */

  const row  = document.getElementById("productsRow");
  const fill = document.getElementById("scrollFill");

  function maxScroll() {
    return Math.max(0, row.scrollWidth - row.clientWidth);
  }

  function updateFill() {
    const max = maxScroll();
    const pct = max > 0 ? (row.scrollLeft / max) * 100 : 0;
    fill.style.width = clamp(pct, 4, 100) + "%";
  }

  row.addEventListener("scroll", updateFill, { passive: true });
  window.addEventListener("resize", updateFill);
  updateFill();

  // --- self-moving auto-scroll (bounces between the two ends) ---
  const AUTO_SCROLL_SPEED = 34; // px per second — slow, ambient, readable
  const RESUME_DELAY_MS   = 1400; // pause length after the person lets go

  let isDown = false, startX = 0, startScroll = 0;
  let isHovering = false;
  let resumeTimer = null;
  let lastTs = null;
  let direction = 1; // 1 = moving right, -1 = moving left

  function pauseAutoScroll() {
    if (resumeTimer) {
      clearTimeout(resumeTimer);
      resumeTimer = null;
    }
  }

  function scheduleResume() {
    pauseAutoScroll();
    resumeTimer = setTimeout(() => {
      resumeTimer = null;
    }, RESUME_DELAY_MS);
  }

  function autoScrollStep(ts) {
    if (lastTs === null) lastTs = ts;
    const dt = ts - lastTs;
    lastTs = ts;

    const shouldMove = !prefersReducedMotion && !isDown && !isHovering && !resumeTimer;
    const max = maxScroll();
    if (shouldMove && max > 0) {
      row.scrollLeft += direction * (AUTO_SCROLL_SPEED * dt) / 1000;
      // Reverse direction cleanly at either end so it bounces
      // back and forth over the same, single set of cards.
      if (row.scrollLeft >= max) {
        row.scrollLeft = max;
        direction = -1;
      } else if (row.scrollLeft <= 0) {
        row.scrollLeft = 0;
        direction = 1;
      }
    }
    requestAnimationFrame(autoScrollStep);
  }
  requestAnimationFrame(autoScrollStep);

  // Hover pauses the motion so the person can actually read a card.
  row.addEventListener("mouseenter", () => { isHovering = true; });
  row.addEventListener("mouseleave", () => {
    isHovering = false;
    scheduleResume();
  });

  // Mouse-drag to scroll horizontally (desktop convenience)
  row.addEventListener("mousedown", (e) => {
    isDown = true;
    row.classList.add("dragging");
    startX = e.pageX;
    startScroll = row.scrollLeft;
    pauseAutoScroll();
  });
  window.addEventListener("mouseup", () => {
    if (!isDown) return;
    isDown = false;
    row.classList.remove("dragging");
    scheduleResume();
  });
  window.addEventListener("mousemove", (e) => {
    if (!isDown) return;
    e.preventDefault();
    const dx = e.pageX - startX;
    row.scrollLeft = startScroll - dx;
  });

  // Touch drag (mobile) pauses the same way
  row.addEventListener("touchstart", () => { isHovering = true; pauseAutoScroll(); }, { passive: true });
  row.addEventListener("touchend", () => { isHovering = false; scheduleResume(); }, { passive: true });

  // Let vertical wheel input scroll the row horizontally too,
  // which feels natural for a "side row" of cards. Wheel input also
  // pauses the auto-motion briefly so it doesn't fight the person.
  row.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      const max = maxScroll();
      const atStart = row.scrollLeft <= 0 && e.deltaY < 0;
      const atEnd = row.scrollLeft >= max && e.deltaY > 0;
      if (!atStart && !atEnd) {
        e.preventDefault();
        row.scrollLeft += e.deltaY;
        scheduleResume();
      }
    }
  }, { passive: false });

})();
