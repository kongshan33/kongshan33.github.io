// Project a drifting field of color onto a sphere. The grain stays in screen space.
(() => {
  const orb = document.querySelector(".art");
  const sphere = orb.querySelector(".sphere");
  const canvas = sphere.querySelector("canvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  if (!ctx) return;

  // Smooth color stops arranged from the upper rim to the lower rim.
  const colors = [
    "8ee1ec b7f0f9 c7f1f8 afeaf5 427e60 356334 829a4e",
    "67c1ce 85c7ae b8e9bd c6eda6 b9e5cc b1dcd9 d3f5ff",
    "3d989f 488952 579740 9fce81 c6f0ef d8faff d9faff",
    "39949b 428853 48914a 8dc6b6 b2e6fb c5f0ff a2dffe",
    "499aaf 72baac 90cbd2 78ceff 4ab5ff 429cdc 297e95",
    "19749d 419fea 7ec5ff 45b4ff 1689df 14668a 13514d",
    "195e88 2288d6 5ab0fc 2a9bec 0b67ad 093d46 173d29",
  ].map((row) => row.split(" ").map((hex) => parseInt(hex, 16)));

  // Cache a smooth material once, so each frame only needs one lookup per pixel.
  const material = new Uint32Array(512 * 512);
  const smooth = (t) => 0.35 * t + 0.65 * t * t * (3 - 2 * t);
  const mix = (a, b, t) => a + (b - a) * t;
  for (let j = 0; j < 512; j++) {
    const y = (j * 6) / 512,
      row = Math.floor(y),
      fy = smooth(y - row);
    for (let i = 0; i < 512; i++) {
      const x = (i * 6) / 512,
        col = Math.floor(x),
        fx = smooth(x - col);
      let color = 0;
      for (let channel = 0; channel <= 16; channel += 8) {
        const a = colors[row],
          b = colors[row + 1];
        const top = mix((a[col] >> channel) & 255, (a[col + 1] >> channel) & 255, fx);
        const bottom = mix((b[col] >> channel) & 255, (b[col + 1] >> channel) & 255, fx);
        color |= Math.round(mix(top, bottom, fy)) << (16 - channel);
      }
      material[j * 512 + i] = color | 0xff000000;
    }
  }

  // The low-frequency field is sampled separately from the fine grain.
  const size = canvas.width;
  const frame = ctx.createImageData(size, size);
  const pixels = new Uint32Array(frame.data.buffer);
  const coords = new Float32Array(pixels.length * 4);
  for (let i = 0; i < pixels.length; i++) {
    const x = (2 * ((i % size) + 0.5)) / size - 1;
    const y = (2 * (Math.floor(i / size) + 0.5)) / size - 1;
    const depth = Math.pow(Math.max(0, 1 - x * x - y * y), 0.55);
    coords[4 * i] = x;
    coords[4 * i + 1] = y;
    coords[4 * i + 2] = 0.48 / (depth + 1);
    coords[4 * i + 3] = Math.sin(x * 7 + y * 5) * 0.32 + Math.sin(y * 9 - x * 6) * 0.22;
  }

  const index = (v) => Math.min(511, Math.max(0, Math.floor(512 * v)));
  function draw(t) {
    for (let i = 0; i < pixels.length; i++) {
      const x = coords[i * 4],
        y = coords[i * 4 + 1],
        ripple = coords[i * 4 + 3];
      const scale =
        coords[i * 4 + 2] +
        0.022 * Math.sin(4 * x + 5 * y + ripple + t * 2.63) +
        0.012 * Math.sin(10 * x - 7 * y + ripple * 2 - t * 3.4);
      const u =
        0.505 +
        x * scale +
        0.036 * y * y +
        0.069 * Math.sin(1.9 * y + 1.04 * t + 0.45 * ripple) +
        0.038 * Math.sin(3 * x - 2 * y - 1.95 * t);
      const v =
        0.495 +
        y * scale +
        0.061 * y * y * y +
        0.074 * Math.sin(1.65 * x - 1.74 * t + 0.36 * ripple) +
        0.036 * Math.sin(3 * y - x + t * 2.25);
      pixels[i] = material[index(v) * 512 + index(u)];
    }
    ctx.putImageData(frame, 0, 0);
  }

  let visible = false,
    previous = 0,
    elapsed = 0.36,
    request;
  function animate(now) {
    request = requestAnimationFrame(animate);
    if (now - previous < 1000 / 30 - 1) return;
    if (previous) elapsed += Math.min(80, now - previous) / 1000;
    previous = now;
    draw(elapsed);
  }
  function sync() {
    cancelAnimationFrame(request);
    previous = 0;
    if (visible && !document.hidden && !reduced.matches) request = requestAnimationFrame(animate);
  }
  draw(elapsed);
  sphere.classList.add("ready");
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(orb);
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", sync);
})();
