// Each thumbnail uses the same crop as its photograph. The full image is never pixelated.
const strip = document.querySelector(".strip");
const shots = [...strip.querySelectorAll(".shot")];
const viewer = document.getElementById("viewer");
const original = viewer.querySelector(".glass img");
const currentNumber = viewer.querySelector(".photo-index b");
function renderThumbnail(button) {
  const photo = button.querySelector("img");
  const canvas = button.querySelector("canvas");
  if (!photo.naturalWidth || !button.clientWidth) return;
  const cellSize = 1.55;
  const width = Math.round(button.clientWidth / cellSize);
  const height = Math.round(button.clientHeight / cellSize);
  if (canvas.width === width && canvas.height === height) return;
  canvas.width = width;
  canvas.height = height;
  const scale = Math.max(width / photo.naturalWidth, height / photo.naturalHeight);
  const dWidth = scale * photo.naturalWidth,
    dHeight = scale * photo.naturalHeight;
  const x = ((width - dWidth) * parseFloat(button.style.getPropertyValue("--x"))) / 100;
  const y = ((height - dHeight) * parseFloat(button.style.getPropertyValue("--y"))) / 100;
  const ctx = canvas.getContext("2d", { alpha: false });
  ctx.imageSmoothingQuality = "high";
  // Scale on the canvas without reading pixels back from a cross-origin image.
  ctx.drawImage(photo, x, y, dWidth, dHeight);
}
for (const button of shots) {
  const img = button.querySelector("img");
  if (img.complete) renderThumbnail(button);
  else img.addEventListener("load", () => renderThumbnail(button), { once: true });
}
const tilesObserver = new ResizeObserver(() => shots.forEach(renderThumbnail));
tilesObserver.observe(strip);

let current = 0;
let opener = null;
const photoNumber = (n) => String(n + 1).padStart(2, "0");
function selectPhoto(index) {
  current = (index + shots.length) % shots.length;
  const img = shots[current].querySelector("img");
  original.alt = img.alt;
  original.src = img.dataset.large || img.src;
  currentNumber.textContent = photoNumber(current);
  viewer
    .querySelector(".photo-index")
    .setAttribute("aria-label", "Photo " + (current + 1) + " of " + shots.length + ". " + img.alt);
}
shots.forEach((shot, i) =>
  shot.addEventListener("click", () => {
    opener = shot;
    selectPhoto(i);
    if (!viewer.open) viewer.showModal();
  })
);
viewer.querySelector("#close").addEventListener("click", () => viewer.close());
viewer.querySelector("#prev").addEventListener("click", () => selectPhoto(current - 1));
viewer.querySelector("#next").addEventListener("click", () => selectPhoto(current + 1));
viewer.addEventListener("keydown", (event) => {
  if (event.altKey || event.metaKey || event.ctrlKey) return;
  const index = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: shots.length - 1 }[
    event.key
  ];
  if (index !== undefined) {
    event.preventDefault();
    selectPhoto(index);
  }
});
viewer.addEventListener("close", () => {
  if (opener?.offsetWidth) opener.focus({ preventScroll: true });
  opener = null;
});
viewer.addEventListener("click", (event) => {
  if (event.target !== viewer) return;
  viewer.close();
});
let point;
const glass = viewer.querySelector(".glass");
glass.addEventListener(
  "touchstart",
  (e) => {
    point = e.touches.length === 1 ? e.touches[0] : null;
  },
  { passive: true }
);
glass.addEventListener(
  "touchend",
  (e) => {
    if (!point) return;
    const dx = e.changedTouches[0].clientX - point.clientX;
    const dy = e.changedTouches[0].clientY - point.clientY;
    if (Math.abs(dx) > 42 && Math.abs(dx) > 1.5 * Math.abs(dy))
      selectPhoto(current + (dx < 0 ? 1 : -1));
    point = null;
  },
  { passive: true }
);
glass.addEventListener("touchcancel", () => {
  point = null;
});
