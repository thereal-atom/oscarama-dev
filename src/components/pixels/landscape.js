import { scheduleMeteors } from "./meteors.js";

// The canvas itself retains the rendered pixels. A resize, late font or server
// island may change the star field without changing either landscape.
const painted = new WeakMap();
function unchanged(canvas, inputs) {
  const previous = painted.get(canvas);
  if (previous && inputs.every((value, i) => value === previous[i])) return true;
  painted.set(canvas, inputs);
  return false;
}

// One continuous pixel grid for the skyline, the bridge and the reflections.
// The type stays on the DOM layer. Measure its right edge to give tall buildings clearance.
function landscape(canvas) {
  const london = canvas.classList.contains("city");
  const cssW = canvas.clientWidth,
    cssH = canvas.clientHeight;
  if (!cssW || !cssH) return;
  const header = london ? document.querySelector("header").getBoundingClientRect() : null;
  const root = getComputedStyle(document.documentElement);
  const accent = root.getPropertyValue("--pixel-orange").trim().toLowerCase();
  if (unchanged(canvas, [cssW, cssH, accent, header?.left, header?.width])) return;
  const mobile = cssW <= 600,
    pixel = mobile ? 1.5 : cssW < 870 ? 1.75 : 2;
  const w = Math.max(1, Math.round(cssW / pixel)),
    h = Math.round(cssH / pixel);
  const horizon = h - (london ? 22 : 29);
  const ctx = canvas.getContext("2d", { alpha: false });
  canvas.width = w;
  canvas.height = h;

  let seed = london ? 39182 : 1752;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const choice = (a) => a[Math.floor(rand() * a.length)];
  const floor = Math.floor,
    round = Math.round,
    max = Math.max,
    min = Math.min,
    abs = Math.abs;
  const warm = "#ff7752",
    golden = "#ffc496",
    ember = "#b43222",
    peach = "#df6045",
    haze = "#923624";
  const sky = "#101010",
    night = "#111117",
    far = "#37394c",
    dark = "#1d1e29",
    cool = "#525568",
    ridge = "#84889e",
    white = "#fff0cf",
    amber = warm,
    rust = ember,
    orange = accent,
    red = accent;
  function rect(x, y, dx, dy, color, alpha = 1) {
    ctx.globalAlpha = max(0, min(1, alpha));
    ctx.fillStyle = color;
    ctx.fillRect(round(x), round(y), round(dx), round(dy));
    ctx.globalAlpha = 1;
  }
  function dot(x, y, c, a = 1) {
    rect(x, y, 1, 1, c, a);
  }
  function line(x0, y0, x1, y1, c, a = 1) {
    let n = max(abs(y1 - y0), abs(x1 - x0), 1);
    for (let i = 0; i <= n; i++) dot(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c, a);
  }
  function glow(x, y, rx, ry, c, p = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    let g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, c);
    g.addColorStop(1, c + "00");
    ctx.globalAlpha = p;
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  function crescent(x, y, r) {
    glow(x, y, r * 3, r * 3, golden, 0.09);
    for (let i = -r; i <= r; i++)
      for (let j = -r; j <= r; j++)
        if (i * i + j * j <= r * r && (i - 2) ** 2 + (j + 1) ** 2 > r * r)
          dot(x + i, y + j, golden, 0.95);
  }
  function light(x, y, color, p = 0.3) {
    glow(x + 0.5, y + 0.5, 2.8, 2.8, color, p);
    dot(x, y, color);
  }
  function air() {
    rect(0, 0, w, h, sky);
    const g = ctx.createLinearGradient(0, 0, 0, horizon);
    g.addColorStop(0, sky);
    g.addColorStop(0.34, "#121216");
    g.addColorStop(0.72, "#20202c");
    g.addColorStop(1, "#46343a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, horizon);
    glow(w * 0.5, horizon * 0.4, w * 0.54, horizon * 0.95, sky, 0.46);
    for (let i = 0; i < w * 0.21; i++) {
      let x = floor(rand() * w),
        y = floor(rand() * horizon * 0.86);
      let b = rand();
      if (london) {
        const gutter = max(24 / pixel, (w - 720 / pixel) / 2);
        if (
          y < 70 / pixel &&
          ((x > gutter - 5 && x < gutter + 128 / pixel) ||
            (x > w - gutter - 128 / pixel && x < w - gutter + 6))
        )
          continue;
        if (
          x >= gutter - 5 &&
          x < gutter + 265 / pixel &&
          y > horizon - (mobile ? 81 : 39) &&
          y < horizon - (mobile ? 46 : 12)
        )
          continue;
      } else b *= min(1, y / 30);
      dot(x, y, "#b0b1cb", b * 0.57 + 0.08);
      if (b > 0.974) {
        rect(x - 1, y, 3, 1, "#beccd8", 0.19);
        rect(x, y - 1, 1, 3, "#beccd8", 0.19);
        dot(x, y, white, 0.94);
      }
    }
  }
  function water() {
    const buffer = ctx.getImageData(0, 0, w, horizon).data;
    for (let y = 0; y < h - horizon; y++) {
      let depth = y / (h - horizon),
        dy = horizon - floor(y * 2.1) - 1;
      let opacity = Math.pow(1 - depth, 1.68);
      for (let x = 0; x < w; ) {
        let s = floor(1 + rand() * (2 + depth * 8)),
          xx = max(0, min(w - 1, x + round((rand() - 0.5) * (1 + 14 * depth))));
        let k = (w * dy + xx) * 4;
        if (rand() < 0.87)
          rect(
            x,
            horizon + y,
            s,
            1,
            "rgb(" + buffer[k] + "," + buffer[k + 1] + "," + buffer[k + 2] + ")",
            opacity * (0.24 + 0.6 * rand())
          );
        x += s;
      }
    }
  }
  function shimmer(x, y, color, depth = 12, k = 1) {
    for (let i = 0; i < depth; i++) {
      if (rand() < 0.34) continue;
      let len = 1 + rand() * 3;
      rect(
        x - len / 2 + (rand() - 0.5) * (3 + i / 1.9),
        y + i,
        len,
        1,
        color,
        k * (1 - i / depth) * (0.32 + rand() * 0.65)
      );
    }
  }
  function londonNight() {
    const col = header;
    const margin = round(col.left / pixel);
    const labelEnd = margin + round((mobile ? 249 : 262) / pixel);
    const origin = mobile ? round(w * 0.5) - 29 : round(margin + (col.width * 0.45) / pixel);
    const end = origin + 198;
    const inTitle = (x) => x > margin - 9 && x < labelEnd + 6;
    // The whole Thames is one layer. Darken the bit under Oscar's name.
    glow(origin + 74, horizon - 8, 151, 52, haze, 0.32);
    glow(origin + 126, horizon - 18, 98, 60, "#434362", 0.29);
    glow(margin + 47, horizon - 22, 110, 56, sky, 0.77);
    glow(margin * 0.55, horizon - 4, 68, 29, haze, 0.17);
    const moonX = mobile ? round(w * 0.855) : origin + 84;
    crescent(moonX, mobile ? horizon - 71 : horizon - 50, mobile ? 4 : 5);
    for (let x = -3; x < w; ) {
      const d = 3 + floor(rand() * 6),
        height = round(
          inTitle(x) ? (mobile ? 9 : 4) + rand() * (mobile ? 10 : 3) : 8 + rand() * 14
        );
      const y = horizon - height;
      rect(x, y, d, height, choice(["#252431", "#272531", "#2f2d3d", "#363343"]));
      if (rand() < 0.56) rect(x + 2, y - 2, 1, 2, "#26242f");
      for (let px = x + 1; px < x + d - 1; px += 2)
        for (let j = y + 1; j < horizon - 2; j += 3)
          if (rand() < 0.38) dot(px, j, choice([peach, cool, ridge]), 0.35);
      x += d;
    }
    for (let x = -8; x < w; ) {
      let width = 5 + floor(rand() * 9),
        height = round(inTitle(x) ? (mobile ? 7 : 3) + rand() * 4 : 6 + rand() * 9);
      let y = horizon - height;
      rect(x, y, width, height, choice(["#171720", "#1f1e29", "#17161f"]));
      rect(x + 1, y - 1, width - 3, 1, "#292939");
      if (rand() > 0.4) rect(x + 2, y - 3, 2, 3, "#181720");
      for (let i = x + 1; i < x + width - 1; i += 3)
        for (let j = y + 2; j < horizon - 2; j += 3)
          if (rand() > 0.32)
            rect(i, j, rand() > 0.85 ? 2 : 1, 1, choice([peach, amber, ridge, cool, cool]), 0.68);
      x += width;
    }
    // A low silhouette of St Paul's to the west.
    if (margin > 84 || mobile) {
      const cx = mobile ? round(w * 0.17) : margin - 65,
        cy = horizon - (mobile ? 18 : 21);
      rect(cx - 7, cy + 2, 15, 17, dark);
      for (let x = -7; x <= 7; x++) {
        let j = round(Math.sqrt(49 - x * x) * 1.17);
        rect(cx + x, cy - j, 1, j + 2, "#383645");
        dot(cx + x, cy - j, "#77717b");
        if (x % 3 === 0) line(cx + x, cy - j, cx + x, cy, "#56515a");
        if (x % 2 === 0) rect(cx + x, cy + 3, 1, 4, choice([warm, ember, peach]), 0.66);
      }
      rect(cx - 8, cy, 17, 1, "#77717b");
      rect(cx - 9, cy + 7, 19, 2, "#423b45");
      rect(cx - 1, cy - 12, 3, 4, "#66545a");
      line(cx, cy - 16, cx, cy - 9, "#9a7562");
      dot(cx, cy - 10, amber);
    }
    if (end + 52 < w) {
      for (let i = 0; i < 3; i++) {
        const x = end + 29 + i * 16,
          y = horizon - [22, 31, 24][i];
        rect(x, y, 14, horizon - y - 3, "#20222e");
        rect(x + 1, y, 2, horizon - y - 3, "#2b2c3a");
        for (let j = 0; j < 11; j += 2)
          for (let k = y + 1; k < horizon - 4; k += 3)
            rect(x + 2 + j, k, 1, 1, choice([ridge, warm, amber, far]), rand() ** 2 * 0.82);
        if (i === 1) {
          line(x + 7, y - 6, x + 7, y, cool);
          dot(x + 7, y - 6, red);
        }
      }
    }
    for (let i = 0; i < w; i++) {
      if (rand() < 0.3) dot(i, horizon - 2, choice([peach, amber, ridge]), 0.6);
    }
    // Embankment on the left. A continuous bridge gives the letters a ground line.
    const start = mobile ? -12 : margin - 39,
      finish = origin + 13;
    const deck = horizon - 6;
    for (let i = 0; i < finish - start; i++) {
      const x = i + start;
      const key = (i % 25) / 12.5 - 1;
      const under = round(Math.sqrt(max(0, 1 - key * key)) * 4);
      rect(x, deck, 1, 6 - under, "#0b0b10");
      dot(x, deck, choice(["#4b4141", "#483d44", "#615154"]));
      dot(x, deck + 1, "#201c25");
      if (i % 25 === 0) {
        line(x, deck - 3, x, deck, "#6b5b54");
        light(x, deck - 3, amber, 0.18);
      }
    }
    ctx.save();
    ctx.translate(origin, horizon - 54);
    seed = 8451;
    // Westminster on the right, with the clock, Eye and City drawn in the same coordinates.
    landmarks();
    ctx.restore();
    // A double-decker crossing the bridge.
    // Map the bus's route to the actual canvas grid at this width.
    const span = canvas.nextElementSibling;
    const px = cssW / w,
      py = cssH / h;
    const road = finish - start;
    const period = Math.max(18, (road * px) / 12);
    const rest = (mobile ? origin * 0.53 : origin - 44) - start;
    Object.assign(span.style, {
      left: Math.round(start * px) + "px",
      top: Math.round((deck - 5) * py) + "px",
      width: Math.round(road * px) + "px",
      height: Math.round(6 * py) + "px",
    });
    for (const [key, value] of Object.entries({
      span: Math.round(road * px) + "px",
      length: Math.round(11 * px) + "px",
      park: Math.round(rest * px) + "px",
      count: road + 11,
      period: period + "s",
      phase: (-(rest + 11) * period) / (road + 11) + "s",
    }))
      span.style.setProperty("--" + key, value);
    water();
    for (let x = start; x < finish; x += 25) shimmer(x, horizon, warm, 7 + rand() * 8, 0.5);
    for (const x of [14, 20, 24, 32, 41, 49, 52, 59, 67, 73, 90, 108, 126, 144, 162, 180, 197])
      shimmer(origin + x, horizon, choice([amber, accent, "#a4775c"]), 9 + rand() * 13, 0.86);
    for (let x of [104, 112, 134, 153, 184]) shimmer(origin + x, horizon, ridge, 10, 0.65);
    for (let x = 6; x < w; x += rand() * 16 + 6)
      if (x < start || x > end) shimmer(x, horizon, peach, 6 + rand() * 9, 0.55);
    if (w > 475) {
      const edges = ctx.createLinearGradient(0, 0, w, 0);
      edges.addColorStop(0, "#0f0f104f");
      edges.addColorStop(0.25, "#10101000");
      edges.addColorStop(0.75, "#10101000");
      edges.addColorStop(1, "#0f0f104f");
      ctx.fillStyle = edges;
      ctx.fillRect(0, 0, w, h);
    }
  }
  function landmarks() {
    // Rooftops and distant blocks
    for (let x = 7; x < 206; ) {
      let height = Math.floor((3 + rand() * 18) * Math.sin((x / 212) * Math.PI) ** 0.58),
        y = horizon - height;
      let width = 2 + Math.floor(rand() * 5);
      rect(x, y, width, height, choice([far, "#2b2d39", "#292932", "#22242c"]));
      rect(x + 1, y - 1, 1, 1, cool, 0.6);
      for (let k = 1; k < height - 2; k += 2)
        for (let j = 0; j < width; j += 2)
          if (rand() < 0.4) dot(x + j, y + k, choice([ridge, cool, peach]), 0.63);
      x += width;
    }
    // the Shard and the City
    for (let i = 0; i < 33; i++) {
      let y = i + 14,
        dx = Math.floor(i / 5.3);
      rect(157 - dx, y, 1 + dx, 1, "#333848");
      rect(158, y, dx * 0.6, 1, "#22242c");
      dot(157 - dx, y, i % 5 === 0 ? "#a68a71" : "#777483");
      if (i > 8 && i % 2 === 1)
        rect(158 - dx, y, dx, 1, choice(["#4e5363", "#646574", peach]), 0.78);
    }
    line(157, 13, 157, 40, "#686a80");
    dot(158, 16, red);
    for (const [x, y, a] of [
      [138, 32, 7],
      [146, 27, 6],
      [161, 31, 6],
      [168, 28, 8],
      [189, 37, 4],
      [61, 36, 6],
      [72, 32, 4],
      [78, 37, 4],
      [91, 30, 5],
    ]) {
      rect(x, y, a, 52 - y, "#2b2c38");
      rect(x, y, 1, 52 - y, "#646274");
      rect(x, y, a, 1, cool);
      for (let j = y + 2; j < 47; j += 2)
        for (let i = x + 2; i < x + a; i += 2)
          dot(i, j, choice(["#858696", cool, cool, "#3e3e53", amber]), 0.7);
      if (a > 5) {
        line(x + 1, y - 1, x + 1, y - 3, cool);
        dot(x + 1, y - 3, red);
      }
    }
    for (let i = 0; i < 19; i++) {
      let width = 1 + Math.round(3 * Math.sin((i / 18) * 2.2));
      rect(183 - width, 27 + i, width * 2, 1, "#2c3341");
      for (let n = -width; n < width; n++)
        if ((i + n) % 4 === 0) dot(183 + n, 27 + i, choice([cool, ridge, "#b28465"]));
      dot(183 - width, 27 + i, ridge);
    }
    // London Eye, individual gondolas and radial cables
    const wheel = (r, t) => [119 + Math.cos(t) * r, 32 + Math.sin(t) * r];
    for (let n = 0; n < 32; n++) {
      let t = (n * Math.PI) / 16,
        [x, y] = wheel(20, t);
      line(119, 32, x, y, "#aaa1a3", 0.255);
      line(x, y, ...wheel(20, t + Math.PI / 16), "#a7948e");
      line(...wheel(18, t), ...wheel(18, t + Math.PI / 16), "#685c67", 0.68);
    }
    for (let n = 0; n < 32; n++) {
      let [x, y] = wheel(21, (n * Math.PI) / 16);
      rect(x - 1, y, 2, 1, n % 2 ? accent : warm);
      dot(x, y - 1, n % 4 ? "#93756a" : white);
    }
    for (const dx of [-1, 1]) {
      line(119, 32, 119 + dx * 8, 49, golden);
      line(119 + dx, 32, 119 + dx * 10, 49, "#706878");
    }
    rect(118, 31, 3, 3, warm);
    dot(119, 32, white);
    // Westminster, amber windows and gothic pinnacles
    for (let x = 10; x < 74; x++) {
      let y = 42 + Math.max(0, Math.floor((22 - x) * 0.4));
      line(x, y, x, 53, dark);
      dot(x, y, ember);
      if (x % 2 === 0) {
        line(x, y + 2, x, 51, choice([rust, ember, "#593633"]));
        dot(x, 48, amber, 0.7);
      }
    }
    for (let x of [14, 20, 24, 28, 32, 36, 40, 45, 57, 63, 68, 73]) {
      let j = x === 24 ? 30 : x === 68 ? 35 : x === 14 ? 40 : 38;
      let dx = x === 24 || x === 68 ? 2 : 1;
      rect(x - dx, j, dx * 2 + 1, 52 - j, "#423630");
      line(x - dx, j - 2, x - dx, 52, peach);
      line(x + dx, j - 2, x + dx, 52, cool);
      line(x, j - 4, x, j, warm);
      for (let k = j + 2; k <= 50; k += 3) rect(x, k, 1, 2, choice([amber, ember, golden]));
    }
    // Clock tower, with hands set to London time
    const cx = 51;
    rect(cx - 4, 29, 9, 24, "#503c34");
    for (let x = -4; x <= 4; x++)
      line(cx + x, 30, cx + x, 52, choice(["#533929", "#9a693f", peach, "#755039"]));
    for (let x = -3; x <= 3; x += 2) line(cx + x, 31, cx + x, 51, "#92654c");
    for (let y of [29, 31, 38, 40, 46, 48]) rect(cx - 5, y, 11, 1, y % 2 ? "#573828" : golden);
    rect(cx - 5, 18, 11, 11, peach);
    rect(cx - 4, 19, 9, 9, "#392d27");
    for (let x = -3; x <= 3; x++)
      for (let y = -3; y <= 3; y++) if (x * x + y * y <= 11) dot(cx + x, 23 + y, white);
    const local = new Date()
      .toLocaleTimeString("en-GB", {
        timeZone: "Europe/London",
        hour: "2-digit",
        minute: "2-digit",
      })
      .split(":")
      .map(Number);
    for (let [a, r] of [
      [local[0] / 12 + local[1] / 720, 1.6],
      [local[1] / 60, 2.8],
    ])
      line(cx, 23, cx + Math.sin(a * 6.283) * r, 23 - Math.cos(a * 6.283) * r, "#655547");
    for (let y = 8; y < 18; y++) {
      let r = Math.floor((y - 7) / 2);
      rect(cx - r, y, r * 2 + 1, 1, "#37383f");
      dot(cx - r, y, "#918275");
      dot(cx + r, y, cool);
    }
    for (let x of [-5, -2, 2, 5]) line(cx + x, Math.abs(x) === 5 ? 15 : 13, cx + x, 18, "#c0a38d");
    line(cx, 4, cx, 12, "#a8a28d");
    dot(cx, 4, white);
    rect(cx - 5, 17, 11, 1, warm);
    rect(cx - 6, 19, 13, 1, "#745744");
    glow(51, 23, 9, 9, amber, 0.14);
    // River embankment
    for (let x = 4; x < 209; x++) {
      let y = 48 + Math.floor(rand() * 4);
      if (x > 73 || x < 14) rect(x, y, 1, 54 - y, dark);
      if (rand() < 0.44) rect(x, 52, 1, 1, choice([amber, rust, ridge]), 0.84);
      dot(x, 53, night);
    }
    for (let i = 0; i < 7; i++) {
      let x = 72 + i * 18;
      for (let n = 0; n < 18; n++)
        rect(x + n, 46, 1, 8 - 5 * Math.sqrt(1 - ((n - 9) / 9) ** 2), night);
      line(x, 43, x, 47, "#777080");
      light(x, 43, golden);
    }
    rect(72, 46, 127, 1, peach);
    rect(72, 47, 127, 1, "#49424a");
  }
  function highlands() {
    const mid = round(w / 2),
      camp = mid + round(min(w * 0.177, 63)),
      level = horizon;
    glow(mid, level - 12, w * 0.61, level * 0.74, "#424161", 0.76);
    glow(mid + 13, level - 14, 157, 44, haze, 0.44);
    crescent(mid + 36, level - 61, 4);
    function range(pts, rock, shadow, snow, scale, rough = 2.35) {
      let next = 1,
        noise = 0;
      for (let x = 0; x < w; x++) {
        if (x >= pts[next][0]) next++;
        let [x0, y0] = pts[next - 1],
          [x1, y1] = pts[next],
          m = (y1 - y0) / (x1 - x0);
        noise = noise * 0.61 + (rand() - 0.5) * rough;
        const top = round(level - (y0 + (x - x0) * m) + noise);
        for (let y = top; y < level; y++) {
          const ridgeWave =
            Math.sin(x * 0.27 + y * 0.23) +
            Math.sin(x * 0.57 + y * 0.43) * 0.43 +
            (rand() - 0.5) * 0.8;
          const lit = ridgeWave - 0.72 * m > -0.05;
          let c = lit ? rock : shadow;
          if (
            y - top < (lit ? 4 : 1) * scale + ridgeWave * scale * 3 &&
            y < level - 22 + noise * 2 + Math.sin(x * 0.6) * 3
          )
            c = lit ? snow : rock;
          dot(x, y, c);
        }
      }
    }
    function extend(points) {
      let pts = points.map(([x, y]) => [x + mid, y]);
      while (pts[0][0] >= 0)
        pts.unshift([pts[0][0] - floor(8 + rand() * 24), round(rand() * 31 + 12)]);
      while (pts.at(-1)[0] < w)
        pts.push([pts.at(-1)[0] + floor(8 + rand() * 24), round(rand() * 35 + 12)]);
      return pts;
    }
    range(
      extend([
        [-145, 25],
        [-112, 51],
        [-82, 36],
        [-59, 55],
        [-33, 30],
        [-10, 41],
        [3, 34],
        [22, 26],
        [45, 37],
        [65, 30],
        [90, 48],
        [124, 34],
        [154, 42],
      ]),
      "#393747",
      "#302f40",
      "#6c626f",
      0.71
    );
    range(
      extend([
        [-145, 30],
        [-131, 25],
        [-112, 32],
        [-98, 23],
        [-78, 36],
        [-61, 28],
        [-39, 55],
        [-33, 57],
        [-26, 46],
        [-21, 48],
        [7, 18],
        [21, 23],
        [38, 14],
        [60, 37],
        [94, 17],
        [121, 35],
        [155, 22],
      ]),
      "#393b4e",
      "#252533",
      "#aaa5ac",
      1.2
    );
    function pine(x, y, s, c) {
      line(x, y - s, x, y, c);
      for (let n = 3; n < s; n++) {
        let size = round((n % 3 === 0 ? 0.22 : 0.14) * n);
        rect(x - size, y - s + n, 2 * size + 1, 1, c);
      }
    }
    for (let x = 0; x < w; x++) {
      let y = floor(level - 2 - min(abs(x - mid) * 0.136, 23) + Math.sin(x * 0.07) * 2);
      rect(x, y, 1, level - y, dark);
      if (rand() < 0.44) pine(x, y + 1, rand() * 6 + 3, dark);
    }
    for (let x = 0; x < w; x++) {
      let y = round(level - 1 - min(14, abs(x - mid) * 0.054) + Math.sin(x * 0.042) * 2);
      rect(x, y, 1, level - y, "#101014");
      if ((x < mid - 38 || x > camp + 17) && rand() < 0.28)
        pine(x, y + 1, rand() * 16 + 3, "#101014");
    }
    for (let x = 0; x < w; x += 3 + floor(rand() * 11)) {
      let size = 14 + floor(rand() * 22);
      if (x < mid - 52 || x > camp + 24) pine(x, level - 3, size, "#0c0c10");
    }
    rect(camp - 24, level - 2, 41, 2, "#25212a");
    for (let j = 0; j < 10; j++) {
      rect(camp - j, level - 11 + j, j + 1, 1, accent);
      rect(camp + 1, level - 11 + j, 7 + j, 1, ember);
      rect(camp + 1, level - 11 + j, j, 1, amber);
      if (j > 3) rect(camp + 1, level - 11 + j, j - 3, 1, golden);
      dot(camp + 1 + j, level - 11 + j, "#6c432c");
    }
    line(camp, level - 10, camp, level - 2, rust);
    const cinders = canvas.previousElementSibling;
    Object.assign(cinders.style, {
      left: Math.round(((camp - 17) * cssW) / w) + "px",
      bottom: Math.round(((h - level + 1) * cssH) / h) + "px",
      width: Math.round((6 * cssW) / w) + "px",
      height: Math.round((7 * cssH) / h) + "px",
    });
    light(camp - 15, level - 3, golden);
    dot(camp - 14, level - 4, orange);
    glow(camp - 14, level - 3, 7, 5, accent, 0.35);
    water();
    shimmer(camp - 14, level, accent, 12, 0.95);
    for (let x of [-4, 1, 3, 7]) shimmer(camp + x, level, amber, 22, 0.84);
  }
  air();
  if (london) londonNight();
  else highlands();
  // The first and last rows meet the same charcoal as the page.
  const edge = ctx.createLinearGradient(0, 0, 0, h);
  if (!london) {
    edge.addColorStop(0, sky);
    edge.addColorStop(0.26, sky + "00");
  }
  edge.addColorStop((horizon + 3) / h, sky + "00");
  edge.addColorStop((h - 2) / h, sky);
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, w, h);
}
// Keep the space around the words quiet at every line length.
function constellations() {
  const canvas = document.getElementById("stars"),
    root = document.querySelector("[data-page]:not([hidden])");
  const W = canvas.clientWidth,
    H = canvas.clientHeight,
    content = document.querySelector("main").getBoundingClientRect();
  if (!root || !W || !H) return;
  const gutter = Math.max(0, Math.floor(content.left - 12));
  const top = (root.querySelector(".city")?.clientHeight || 14) - 14;
  const end = H - (root.querySelector(".hills")?.clientHeight || 0) + 12;
  const offset = canvas.getBoundingClientRect().top;
  const topOf = (selector) => {
    const element = root.querySelector(selector);
    return element ? Math.round(element.getBoundingClientRect().top - offset) : null;
  };
  const things = topOf(".things"),
    shelf = topOf(".photoshelf");
  if (unchanged(canvas, [W, H, gutter, top, end, things, shelf])) return;
  const ctx = canvas.getContext("2d");
  canvas.width = W;
  canvas.height = H;
  let seed = 719;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function spot(x, y, sz, c, alpha = 1) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = c;
    ctx.fillRect(Math.floor(x), Math.floor(y), sz, sz);
    ctx.globalAlpha = 1;
  }
  function sparkle(x, y, cc, ac) {
    for (let s of [-2, 2]) {
      spot(x + s, y, 2, cc, 0.63);
      spot(x, y + s, 2, cc, 0.63);
    }
    spot(x, y, 2, ac);
  }
  for (let side of [false, true]) {
    let gs = gutter;
    let area = gs * (end - top);
    const xat = (a) => (side ? W - a - 2 : a);
    const yAt = () => Math.round(top + rnd() * (end - top));
    for (let n = 0; n < area / 2750; n++) {
      const x = xat(Math.floor(rnd() * gs)),
        y = yAt(),
        f = rnd(),
        s = f > 0.62 ? 2 : 1;
      spot(x, y, s, rnd() < 0.13 ? "#d6956c" : "#adafcf", 0.1 + rnd() * 0.34);
    }
    for (let i = 0; i < Math.floor(area / 76000); i++) {
      const x = xat(5 + Math.floor(rnd() * (gs - 12))),
        y = yAt();
      if (rnd() > 0.4) sparkle(x, y, "#6b6982", "#cecad3");
      else sparkle(x, y, "#a54e35", "#ffb373");
      spot(x + 9 * (side ? -1 : 1), y + 10, 1, "#9193bb", 0.47);
    }
  }
  // A fading meteor and a small star pattern between the vignettes
  if (gutter > 133 && root.dataset.page === "home") {
    const x = Math.round(gutter * 0.45),
      y = things + 20;
    for (let i = 3; i < 46; i++) {
      const j = Math.round(i * 0.49);
      spot(x + 2 * i, y - 2 * j, i < 22 ? 2 : 1, "#f49b70", 0.62 * (1 - i / 46));
      if (rnd() < 0.5)
        spot(x + 2 * i, y - 2 * j + 4 + Math.round(rnd() * 4), 1, "#fe5527", 0.6 * (1 - i / 46));
    }
    sparkle(x, y, "#fc7a4b", "#fffacb");
    spot(x + 3, y - 2, 3, "#e7ad7b", 0.73);
    // The gallery loads separately and is absent when no photos are featured.
    if (shelf === null) return;
    const ox = Math.round(W - gutter * 0.57),
      oy = shelf + 27;
    const stars = [
      [-47, -24],
      [-24, -17],
      [-14, -2],
      [10, 4],
      [14, 22],
      [45, 20],
      [48, 3],
      [10, 4],
    ];
    for (let n = 1; n < stars.length; n++) {
      const [x, y] = stars[n - 1],
        [dx, dy] = [stars[n][0] - x, stars[n][1] - y];
      const size = Math.hypot(dx, dy);
      for (let i = 2; i < size - 2; i++)
        spot(ox + x + (dx * i) / size, oy + y + (dy * i) / size, 1, "#8185b7", 0.34);
    }
    stars
      .slice(0, -1)
      .forEach(([x, y], j) =>
        j === 1 || j === 5
          ? sparkle(ox + x, oy + y, "#636983", "#f5eed7")
          : spot(ox + x, oy + y, 2, "#a0a4bb", 0.9)
      );
  }
}
const city = document.querySelector(".city");
const hills = document.querySelector(".hills");
let nearHills = false;
let frame;
function paint() {
  frame = null;
  // The camera sprite arrives later with the PhotoStrip server island.
  document
    .querySelectorAll(".satellite, .busway, .cinders")
    .forEach((element) => motion.observe(element));
  constellations();
  if (city) landscape(city);
  if (nearHills) landscape(hills);
}
function schedulePaint() {
  if (frame == null) frame = requestAnimationFrame(paint);
}
if (hills) {
  new IntersectionObserver(
    ([entry]) => {
      nearHills = entry.isIntersecting;
      if (nearHills) schedulePaint();
    },
    { rootMargin: "500px" }
  ).observe(hills);
}
const motion = new IntersectionObserver((entries) => {
  for (const entry of entries) entry.target.toggleAttribute("data-visible", entry.isIntersecting);
});
new ResizeObserver(schedulePaint).observe(document.body);
window.addEventListener("resize", schedulePaint);
schedulePaint();
const motionButton = document.querySelector(".motion");
const pauseIcon = '<path d="M3 3h3v10H3zm7 0h3v10h-3z"/>';
const playIcon = '<path d="M4 2h2v1h2v2h2v1h2v1h2v2h-2v1h-2v1H8v2H6v1H4z"/>';

function setPause(paused) {
  document.documentElement.toggleAttribute("data-still", paused);
  scheduleMeteors();
  const label = paused ? "resume motion" : "pause motion";
  motionButton.setAttribute("aria-label", label);
  motionButton.querySelector("span").textContent = label;
  motionButton.querySelector("svg").innerHTML = paused ? playIcon : pauseIcon;
}
motionButton.addEventListener("click", () =>
  setPause(!document.documentElement.hasAttribute("data-still"))
);
setPause(false);
