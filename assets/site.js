const menu = document.querySelector("#menu"),
  nav = document.querySelector("nav");
function setOpen(open) {
  menu.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("open", open);
}
menu.onclick = () => setOpen(!nav.classList.contains("open"));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    setOpen(false);
    menu.focus();
  }
});
document.addEventListener("click", (event) => {
  if (!menu.contains(event.target)) setOpen(false);
});
document.addEventListener("focusin", (e) => {
  if (!e.target.closest("header")) setOpen(false);
});

const demo = document.querySelector("#demo");
if (demo) {
  const label = demo.querySelector("span"),
    status = document.querySelector("#caption");
  let audio,
    timers = [];
  function stop(message = "") {
    timers.forEach(clearTimeout);
    timers = [];
    audio?.close();
    audio = null;
    label.textContent = "Hear the cues";
    status.textContent = message;
    document
      .querySelectorAll(".sound span")
      .forEach((el) => el.getAnimations().forEach((effect) => effect.cancel()));
  }
  demo.onclick = async () => {
    if (audio) {
      stop();
      return;
    }
    try {
      const ctx = (audio = new AudioContext());
      label.textContent = "Stop demo";
      await ctx.resume();
      if (ctx !== audio) return;
      const sides = document.querySelectorAll(".sound span");
      function illuminate(time, pan) {
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        sides.forEach((el, index) => {
          if (pan && pan !== (index ? 1 : -1)) return;
          el.animate(
            [
              { opacity: 0, transform: "scaleY(.94)" },
              { opacity: 0.85, transform: "scaleY(1.18)", offset: 0.26 },
              { opacity: 0, transform: "scaleY(1)" },
            ],
            { delay: Math.max(0, (time - ctx.currentTime) * 1000), duration: pan ? 290 : 490 },
          );
        });
      }
      // Match llumi's framing model and two-note confirmation chime.
      function tone(time, hz, pan, length = 0.12) {
        const osc = ctx.createOscillator(),
          gain = ctx.createGain(),
          stereo = ctx.createStereoPanner();
        const t = start + time;
        osc.frequency.value = hz;
        stereo.pan.value = pan;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.105, t + 0.015);
        gain.gain.linearRampToValueAtTime(0, t + length);
        osc.connect(gain).connect(stereo).connect(ctx.destination);
        illuminate(t, pan);
        osc.start(t);
        osc.stop(t + length);
      }
      const start = ctx.currentTime + 0.12;
      for (const [time, pan, message] of [
        [0, -1, "Move left · tone in the left ear"],
        [2, 1, "Move right · tone in the right ear"],
      ]) {
        timers.push(setTimeout(() => (status.textContent = message), time * 1000));
        for (const offset of [0, 0.62, 1.05, 1.34]) tone(time + offset, 440, pan);
      }
      tone(4, 880, 0);
      tone(4.11, 1318.5, 0, 0.2);
      timers.push(
        setTimeout(() => (status.textContent = "In frame · rising chime"), 4000),
        setTimeout(() => stop("Left, right, then a chime when you’re in frame."), 5600),
      );
    } catch {
      stop("Audio unavailable. Left and right tones guide you. A chime confirms framing.");
    }
  };
  window.addEventListener("pagehide", () => stop());
}

// Stage only off-screen cards. Let touch, keyboard and wheel scrolling stay native.
const motion = matchMedia("(prefers-reduced-motion: no-preference)");
if ("IntersectionObserver" in window && motion.matches) {
  const cards = document.querySelectorAll(".grid .card");
  const threshold = 0.18;
  const reveal = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.intersectionRatio < threshold) continue;
        entry.target.classList.replace("waiting", "enter");
        reveal.unobserve(entry.target);
      }
    },
    { threshold },
  );

  for (const card of cards) {
    if (card.getBoundingClientRect().top < innerHeight) continue;
    card.classList.add("waiting");
    reveal.observe(card);
  }
  motion.addEventListener(
    "change",
    () => {
      reveal.disconnect();
      cards.forEach((card) => card.classList.remove("waiting", "enter"));
    },
    { once: true },
  );
}
