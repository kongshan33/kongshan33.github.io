// A trefoil wrapped in fine strands of light. Both renderers use the same 3D geometry.
(() => {
  const art = document.querySelector(".art");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const { sin, cos, random, PI } = Math;
  const points = [];
  const tau = 2 * PI;
  for (let strand = 0; strand < 210; strand++) {
    const offsetAngle = strand * 2.39996;
    const dust = strand > 150;
    const radius = dust ? 0.75 + random() ** 3 * 1.45 : 0.64 + random() * 0.14;
    const steps = dust ? 240 : 1050;
    const size = 0.8 + random() * 0.96;
    for (let i = 0; i < steps; i++) {
      const t = ((i + random() * 0.55) * tau) / steps;
      const twist = offsetAngle + 4 * t + 0.38 * sin(6 * t);
      const r = radius * (1 + 0.18 * sin(3 * t + 1)) + (random() - 0.5) * (dust ? 0.85 : 0.025);
      const dx = cos(t) + 4 * cos(2 * t);
      const dy = -sin(t) + 4 * sin(2 * t);
      const offset = (r * cos(twist)) / Math.hypot(dx, dy);
      points.push(
        sin(t) + 2 * sin(2 * t) - dy * offset,
        cos(t) - 2 * cos(2 * t) + dx * offset,
        -1.22 * sin(3 * t) + r * sin(twist),
        dust ? -(0.45 + random() ** 5 * 2.6) : size * (0.62 + 0.48 * random()),
      );
    }
  }
  const count = points.length / 4;

  function webGLRenderer(gl) {
    const program = gl.createProgram();
    function attach(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    attach(
      gl.VERTEX_SHADER,
      `
    attribute vec4 point;
    uniform vec2 angle;
    uniform vec2 scale;
    uniform float density, phase;
    varying mediump vec4 light;
    mat2 turn(float a) {
      return mat2(cos(a), sin(a), -sin(a), cos(a));
    }
    void main(){
      vec3 p = point.xyz;
      p.xy += .085*sin(p.yx*2.+phase+vec2(0.,1.57));
      p.x *= 1.22;
      p.yz = turn(angle.y)*p.yz;
      p.xz = turn(angle.x)*p.xz;
      p.xy = turn(0.28)*p.xy;
      gl_Position = vec4(p.xy * scale, 0., 1.);
      float size = abs(point.w);
      gl_PointSize = max(1., density*size);
      vec3 ice = vec3(.24,.72,1.);
      vec3 violet = vec3(.51,.28,1.);
      vec3 pink = vec3(1.,.46,.84);
      float hue = p.x-.55*p.y;
      vec3 color = mix(ice, violet, smoothstep(-2.5,1.4,hue));
      color = mix(color, pink, smoothstep(1.,3.6,hue));
      float power = (.57+.13*p.z)*min(1., size);
      if(point.w < 0.) power *= .34;
      light = vec4(color, max(.045, power));
    }`,
    );
    attach(
      gl.FRAGMENT_SHADER,
      `
    precision mediump float;
    varying mediump vec4 light;
    void main(){
      float r = length(gl_PointCoord-.5);
      gl_FragColor = vec4(light.rgb,light.a*(1.-smoothstep(.15,.5,r)));
    }`,
    );
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);

    const position = gl.getAttribLocation(program, "point");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 4, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    const uniform = (name) => gl.getUniformLocation(program, name);
    const angle = uniform("angle");
    const phase = uniform("phase");
    const scale = uniform("scale");
    const density = uniform("density");

    return {
      resize(w, h, unit) {
        gl.viewport(0, 0, w, h);
        gl.uniform2f(scale, (unit * 2) / w, (unit * 2) / h);
        gl.uniform1f(density, unit / 51);
      },
      draw(x, y, time) {
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1f(phase, time * 2);
        gl.uniform2f(angle, x, y);
        gl.drawArrays(gl.POINTS, 0, count);
      },
    };
  }

  // Project a subset of the strands into a reusable pixel buffer without WebGL.
  function softwareRenderer(ctx) {
    let image, unit;
    const tiltX = cos(0.28),
      tiltY = sin(0.28);
    return {
      resize(w, h, scale) {
        unit = scale;
        image = ctx.createImageData(w, h);
      },
      draw(yaw, pitch, time) {
        const { width, height, data } = image;
        data.fill(0);
        const cy = cos(yaw),
          sy = sin(yaw),
          cp = cos(pitch),
          sp = sin(pitch);
        for (let i = 0; i < points.length; i += 8) {
          const x = (points[i] + 0.085 * sin(points[i + 1] * 2 + time * 2)) * 1.22;
          const y = points[i + 1] + 0.085 * cos(points[i] * 2 + time * 2);
          const z = points[i + 2];
          const ry = y * cp - z * sp;
          const rz = y * sp + z * cp;
          const rx = x * cy - rz * sy;
          const u = rx * tiltX - ry * tiltY,
            v = rx * tiltY + ry * tiltX;
          const col = Math.floor(width / 2 + unit * u),
            row = Math.floor(height / 2 - unit * v);
          if (col < 0 || col >= width || row < 0 || row >= height) continue;
          const index = (row * width + col) * 4;
          const hue = u - 0.55 * v;
          const blue = Math.max(0, Math.min(1, (1.4 - hue) / 3.9));
          const pink = Math.max(0, Math.min(1, (hue - 1) / 2.6));
          const size = points[i + 3];
          const power = (130 + 32 * (x * sy + rz * cy)) * (size < 0 ? 0.35 : size);
          data[index] += power * (0.51 - 0.27 * blue + 0.49 * pink);
          data[index + 1] += power * (0.28 + 0.44 * blue + 0.18 * pink);
          data[index + 2] += power * (1 - 0.16 * pink);
          data[index + 3] = 255;
        }
        ctx.putImageData(image, 0, 0);
      },
    };
  }
  let canvas = art.querySelector("canvas");
  let gl = canvas.getContext("webgl", { alpha: true, antialias: false });
  let renderer = gl && webGLRenderer(gl);
  function useSoftware() {
    // A canvas already bound to WebGL cannot acquire a 2D context.
    if (gl) {
      const replacement = canvas.cloneNode(false);
      canvas.replaceWith(replacement);
      canvas = replacement;
      gl = null;
    }
    renderer = softwareRenderer(canvas.getContext("2d"));
  }
  if (!renderer) useSoftware();
  let yaw = -0.23,
    pitch = -0.18,
    time = 0;
  function draw() {
    renderer.draw(yaw + 0.24 * sin(time), pitch + 0.22 * sin(time * 1.5), time);
  }
  function resize() {
    const ratio = gl
      ? Math.min(2, Math.max(devicePixelRatio, 720 / canvas.clientWidth))
      : Math.min(960 / canvas.clientWidth, 760 / canvas.clientHeight);
    const w = (canvas.width = Math.round(canvas.clientWidth * ratio));
    const h = (canvas.height = Math.round(canvas.clientHeight * ratio));
    const unit = Math.min(w / 9.4, h / 9.8);
    renderer.resize(w, h, unit);
    draw();
  }
  let paused = motion.matches,
    visible = false,
    frame,
    last,
    drag;
  function tick(now) {
    if (now - last >= 32) {
      time += Math.min(now - last, 65) * 0.00052;
      last = now;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (!paused && visible && !drag && !document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  motion.onchange = () => {
    paused = motion.matches;
    sync();
  };
  function bindInteractions() {
    canvas.onpointerdown = (e) => {
      if (!e.isPrimary || e.button) return;
      canvas.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw, pitch };
      sync();
    };
    canvas.onpointermove = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 3) paused = false;
      yaw = drag.yaw + (e.clientX - drag.x) * 0.009;
      pitch = drag.pitch + (e.clientY - drag.y) * 0.009;
      draw();
    };
    canvas.onpointerup =
      canvas.onpointercancel =
      canvas.onlostpointercapture =
        (e) => {
          if (drag?.id !== e.pointerId) return;
          drag = null;
          sync();
        };
    canvas.onkeydown = (e) => {
      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) {
          paused = !paused;
          sync();
        }
        return;
      }
      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
      e.preventDefault();
      yaw += e.key === "ArrowRight" ? 0.2 : e.key === "ArrowLeft" ? -0.2 : 0;
      pitch += e.key === "ArrowDown" ? 0.2 : e.key === "ArrowUp" ? -0.2 : 0;
      draw();
    };
  }
  bindInteractions();
  new ResizeObserver(resize).observe(art);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(art);
  document.addEventListener("visibilitychange", sync);
  canvas.addEventListener("webglcontextlost", () => {
    drag = null;
    useSoftware();
    bindInteractions();
    resize();
    sync();
  });
  resize();
  art.classList.add("live");
})();
