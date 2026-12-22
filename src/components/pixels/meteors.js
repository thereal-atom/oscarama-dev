const canvas = document.getElementById("meteors");
const motion = matchMedia("(prefers-reduced-motion: no-preference)");
const viewer = document.getElementById("viewer");
const between = (min, max) => min + Math.random() * (max - min);
let timer, frame;

// Pick clear stretches of sky once per pass. Keep the canvas anchored to the page
// so a trail can't drift across the text as the reader scrolls.
function skyRegions() {
  const regions = [];
  const width = document.body.clientWidth;
  const top = window.scrollY;
  const end = Math.min(top + window.innerHeight, document.body.clientHeight) - 8;
  const city = document.querySelector(".city");
  if (city && top < 40) {
    const left = document.querySelector("nav").getBoundingClientRect().right + 6;
    const right = document.querySelector(".social").getBoundingClientRect().left - 6;
    if (right - left > 32) regions.push({ left, right, start: 0, end: 86 });
  }

  const gutter = document.querySelector("main").getBoundingClientRect().left - 18;
  const start = Math.max(top, city?.clientHeight ?? 0);
  if (gutter > 120 && end - start > 130) {
    regions.push(
      { left: 8, right: gutter, start, end },
      { left: width - gutter, right: width - 8, start, end }
    );
  }
  return regions;
}

function meteor({ left, right, start, end }, delay) {
  const slope = between(0.4, 0.55);
  const length = Math.min(right - left, (end - start) / slope, between(155, 245));
  // Convert page coordinates to the two-pixel drawing grid.
  return {
    x: between(left + length, right) / 2,
    y: between(start, end - length * slope) / 2,
    slope,
    length: length / 2,
    delay,
    duration: between(800, 1250),
    warm: Math.random() < 0.65,
  };
}

function draw(ctx, { x, y, slope, length, warm }, t) {
  // Fade the head before the tail.
  const light = Math.min(1, t * 6, (1 - t) * 4);
  const distance = length * t;
  const tail = Math.min(46, length * 0.45);
  ctx.fillStyle = warm ? "#f49b70" : "#adafcf";
  for (let i = 1; i < Math.min(distance, tail); i++) {
    const dx = distance - i;
    const px = Math.round(x - dx);
    const py = Math.round(y + dx * slope);
    ctx.globalAlpha = light * 0.68 * (1 - i / tail) ** 1.6;
    ctx.fillRect(px, py, 1, 1);
    if (i % 7 === 0) ctx.fillRect(px + 1, py + 2, 1, 1);
  }
  const px = Math.round(x - distance);
  const py = Math.round(y + distance * slope);
  ctx.globalAlpha = light * Math.min(1, (1 - t) * 6);
  ctx.fillStyle = warm ? "#fff0cf" : "#e0e4ff";
  ctx.fillRect(px, py, 1, 1);
  ctx.globalAlpha *= 0.35;
  ctx.fillRect(px - 1, py, 3, 1);
  ctx.fillRect(px, py - 1, 1, 3);
}

function finish() {
  canvas.hidden = true;
  timer = setTimeout(pass, between(14000, 30000));
}

function pass() {
  const regions = skyRegions();
  if (!regions.length) return finish();

  const shower = Math.random() < 0.08;
  const count = shower ? (regions.length === 1 ? 6 : 12) : 1;
  const first = Math.floor(Math.random() * regions.length);
  const stars = [];
  let delay = 0;
  for (let i = 0; i < count; i++) {
    stars.push(meteor(regions[(first + i) % regions.length], delay));
    delay += between(150, 310);
  }

  // A single streak only needs a small patch of the page, even on a large screen.
  const left = Math.floor(Math.min(...stars.map((s) => s.x - s.length))) - 2;
  const top = Math.max(0, Math.floor(Math.min(...stars.map((s) => s.y))) - 2);
  canvas.width = Math.ceil(Math.max(...stars.map((s) => s.x))) + 2 - left;
  canvas.height = Math.ceil(Math.max(...stars.map((s) => s.y + s.length * s.slope))) + 3 - top;
  canvas.style.left = left * 2 + "px";
  canvas.style.top = top * 2 + "px";
  canvas.style.width = canvas.width * 2 + "px";
  canvas.style.height = canvas.height * 2 + "px";
  canvas.hidden = false;
  const ctx = canvas.getContext("2d");
  ctx.translate(-left, -top);
  const start = performance.now();
  function animate(now) {
    ctx.clearRect(left, top, canvas.width, canvas.height);
    let active = false;
    for (const star of stars) {
      const t = (now - start - star.delay) / star.duration;
      if (t >= 1) continue;
      active = true;
      if (t > 0) draw(ctx, star, t);
    }
    if (active) frame = requestAnimationFrame(animate);
    else finish();
  }
  frame = requestAnimationFrame(animate);
}

export function scheduleMeteors() {
  clearTimeout(timer);
  cancelAnimationFrame(frame);
  canvas.hidden = true;
  if (
    document.hidden ||
    !motion.matches ||
    viewer?.open ||
    document.documentElement.hasAttribute("data-still")
  )
    return;
  timer = setTimeout(pass, between(5000, 11000));
}

motion.addEventListener("change", scheduleMeteors);
document.addEventListener("visibilitychange", scheduleMeteors);
window.addEventListener("resize", scheduleMeteors);
viewer?.addEventListener("toggle", scheduleMeteors);
