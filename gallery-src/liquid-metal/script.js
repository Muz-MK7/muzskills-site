document.querySelectorAll('.metal').forEach((hero) => {
  const canvas = hero.querySelector('canvas');
  const button = hero.querySelector('.metal-pause');
  const speed = 1;
  const gl = canvas.getContext('webgl', { antialias: false });
  if (!gl) return; // the CSS gradient stays visible

  const shader = (type, source) => { const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s); return s; };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }'));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `
    precision highp float;
    uniform vec2 size; uniform float time;
    void main() {
      vec2 p = (gl_FragCoord.xy * 2. - size) / min(size.x, size.y);
      for (float i = 1.; i < 5.; i++) {
        p.x += .55 / i * sin(i * 1.7 * p.y + time * .6 + i);
        p.y += .45 / i * cos(i * 1.5 * p.x + time * .5);
      }
      float b = .5 + .5 * sin(p.x * 2.2 + p.y * 2.8);
      float m = smoothstep(0., .5, b) - .6 * smoothstep(.45, .62, b) + .65 * smoothstep(.78, 1., b);
      vec3 colour = mix(vec3(.07, .08, .1), vec3(.93, .95, .97), clamp(m, 0., 1.));
      colour += .03 * vec3(-1., 0., 1.) * sin(b * 9.); // slight cool and warm tint
      gl_FragColor = vec4(colour, 1.);
    }`));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const size = gl.getUniformLocation(program, 'size');
  const time = gl.getUniformLocation(program, 'time');

  let id = 0;
  let clock = 4;
  let last = 0;
  let seen = false;
  let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const draw = () => { gl.uniform2f(size, canvas.width, canvas.height); gl.uniform1f(time, clock); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const frame = (now) => { clock += Math.min(.05, (now - last) / 1000) * speed; last = now; draw(); id = requestAnimationFrame(frame); };
  // Runs only while it is on screen and not paused.
  const sync = () => {
    cancelAnimationFrame(id);
    button.textContent = paused ? 'Play background' : 'Pause background';
    if (seen && !paused) { last = performance.now(); id = requestAnimationFrame(frame); }
  };
  button.hidden = false;
  button.addEventListener('click', () => { paused = !paused; sync(); });
  new ResizeObserver(() => {
    canvas.width = Math.min(1000, canvas.clientWidth); // soft shapes do not need full resolution
    canvas.height = Math.round((canvas.width * canvas.clientHeight) / canvas.clientWidth);
    gl.viewport(0, 0, canvas.width, canvas.height);
    draw();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; sync(); }).observe(canvas);
});
