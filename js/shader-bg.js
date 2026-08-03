// Animated "Neuro Noise" WebGL background.
// Adapted from Paper Shaders: https://shaders.paper.design/neuro-noise
// Licensed under Apache-2.0: https://github.com/paper-design/shaders
(function(){
  var canvas = document.getElementById('shaderBg');
  if (!canvas) { console.warn('shader-bg: #shaderBg canvas not found in the page'); return; }

  var gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
  if (!gl) { console.warn('shader-bg: WebGL is not available in this browser/device — background will stay hidden'); return; }

  var VERT_SRC =
    'attribute vec2 a_pos;' +
    'void main(){ gl_Position = vec4(a_pos, 0.0, 1.0); }';

  var FRAG_SRC = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH',
    'precision highp float;',
    '#else',
    'precision mediump float;',
    '#endif',
    'uniform vec3 u_colors[8];',
    'uniform vec4 u_scene;',
    'uniform vec4 u_shape;',
    'uniform vec4 u_surface;',
    'uniform vec4 u_finish;',
    'uniform vec4 u_transform;',
    'uniform vec4 u_space;',
    'uniform vec4 u_cursor;',
    '#define u_resolution u_scene.xy',
    '#define u_time u_scene.z',
    '#define u_colorCount u_scene.w',
    '#define u_scale u_shape.x',
    '#define u_intensity u_shape.y',
    '#define u_paramA u_shape.z',
    '#define u_warp u_shape.w',
    '#define u_detail u_surface.x',
    '#define u_contrast u_surface.y',
    '#define u_brightness u_surface.z',
    '#define u_saturation u_surface.w',
    '#define u_hue u_finish.x',
    '#define u_vignette u_finish.y',
    '#define u_blur u_finish.z',
    '#define u_grain u_finish.w',
    '#ifdef GL_FRAGMENT_PRECISION_HIGH',
    '#define u_seed u_transform.x',
    '#else',
    '#define u_seed mod(u_transform.x, 31.0)',
    '#endif',
    '#define u_rotate u_transform.y',
    '#define u_drift u_transform.z',
    '#define u_oklab u_transform.w',
    '#define u_offset u_space.xy',
    '#define u_mouse u_space.zw',
    '#define u_cursorPresence u_cursor.x',
    '#define u_cursorEffect u_cursor.y',
    '#define u_cursorStrength u_cursor.z',
    '#define u_cursorRadius u_cursor.w',
    'float hash21(vec2 p) {',
    '#ifndef GL_FRAGMENT_PRECISION_HIGH',
    '  p = mod(p, 31.0);',
    '#endif',
    '  p = fract(p * vec2(234.34, 435.345));',
    '  p += dot(p, p + 34.23);',
    '  return fract(p.x * p.y);',
    '}',
    'float grainHash(vec2 p) {',
    '  vec3 p3 = fract(vec3(p.xyx) * 0.1031);',
    '  p3 += dot(p3, p3.yzx + 33.33);',
    '  return fract((p3.x + p3.y) * p3.z);',
    '}',
    'vec2 hash22(vec2 p) {',
    '#ifndef GL_FRAGMENT_PRECISION_HIGH',
    '  p = mod(p, 31.0);',
    '#endif',
    '  float n = sin(dot(p, vec2(41.0, 289.0)));',
    '  return fract(vec2(15731.743, 7892.321) * n);',
    '}',
    'float noise(vec2 p) {',
    '  vec2 i = floor(p);',
    '  vec2 f = fract(p);',
    '  vec2 u = f * f * (3.0 - 2.0 * f);',
    '  return mix(',
    '    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),',
    '    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),',
    '    u.y);',
    '}',
    'float fbm(vec2 p) {',
    '  float v = 0.0;',
    '  float a = 0.5;',
    '  for (int i = 0; i < 5; i++) {',
    '    v += a * noise(p);',
    '    p = p * 2.03 + vec2(17.0, 9.2);',
    '    a *= 0.5;',
    '  }',
    '  return v;',
    '}',
    'vec3 srgbToLinear(vec3 c) {',
    '  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));',
    '}',
    'vec3 linearToSrgb(vec3 c) {',
    '  return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));',
    '}',
    'vec3 linToOklab(vec3 c) {',
    '  float l = 0.4122214708 * c.r + 0.5363325363 * c.g + 0.0514459929 * c.b;',
    '  float m = 0.2119034982 * c.r + 0.6806995451 * c.g + 0.1073969566 * c.b;',
    '  float s = 0.0883024619 * c.r + 0.2817188376 * c.g + 0.6299787005 * c.b;',
    '  l = pow(max(l, 0.0), 1.0 / 3.0);',
    '  m = pow(max(m, 0.0), 1.0 / 3.0);',
    '  s = pow(max(s, 0.0), 1.0 / 3.0);',
    '  return vec3(',
    '    0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,',
    '    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,',
    '    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s);',
    '}',
    'vec3 oklabToLin(vec3 c) {',
    '  float l = c.x + 0.3963377774 * c.y + 0.2158037573 * c.z;',
    '  float m = c.x - 0.1055613458 * c.y - 0.0638541728 * c.z;',
    '  float s = c.x - 0.0894841775 * c.y - 1.2914855480 * c.z;',
    '  l = l * l * l; m = m * m * m; s = s * s * s;',
    '  return vec3(',
    '    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,',
    '    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,',
    '    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s);',
    '}',
    'vec3 mixColour(vec3 a, vec3 b, float t) {',
    '  if (u_oklab > 0.5) {',
    '    vec3 la = linToOklab(srgbToLinear(a));',
    '    vec3 lb = linToOklab(srgbToLinear(b));',
    '    return clamp(linearToSrgb(oklabToLin(mix(la, lb, t))), 0.0, 1.0);',
    '  }',
    '  return mix(a, b, t);',
    '}',
    'vec3 palette(float x) {',
    '  float n = max(u_colorCount - 1.0, 1.0);',
    '  float f = clamp(x, 0.0, 1.0) * n;',
    '  vec3 col = u_colors[0];',
    '  for (int i = 0; i < 7; i++) {',
    '    if (float(i) < n)',
    '      col = mixColour(col, u_colors[i + 1], smoothstep(0.0, 1.0, clamp(f - float(i), 0.0, 1.0)));',
    '  }',
    '  return col;',
    '}',
    'vec3 hueRotate(vec3 col, float a) {',
    '  const mat3 toYIQ = mat3(0.299, 0.596, 0.211, 0.587, -0.274, -0.523, 0.114, -0.322, 0.312);',
    '  const mat3 toRGB = mat3(1.0, 1.0, 1.0, 0.956, -0.272, -1.106, 0.621, -0.647, 1.703);',
    '  vec3 yiq = toYIQ * col;',
    '  float ca = cos(a), sa = sin(a);',
    '  yiq = vec3(yiq.x, yiq.y * ca - yiq.z * sa, yiq.y * sa + yiq.z * ca);',
    '  return toRGB * yiq;',
    '}',
    'vec3 shade(vec2 uv, vec2 p, float t) {',
    '  vec2 q = p * (1.6 + u_intensity * 2.4);',
    '  float field = 0.0;',
    '  float weight = 0.55;',
    '  for (int i = 0; i < 6; i++) {',
    '    float fi = float(i);',
    '    q += vec2(',
    '      sin(q.y * (1.7 + fi * 0.09) + t * (0.35 + fi * 0.04) + u_seed),',
    '      cos(q.x * (1.5 + fi * 0.11) - t * (0.28 + fi * 0.03))',
    '    ) * (0.22 + u_intensity * 0.14);',
    '    float filaments = abs(sin(q.x + q.y + fi * 0.72));',
    '    field += weight / (0.08 + filaments);',
    '    weight *= 0.62;',
    '    q = q.yx * vec2(-1.08, 1.04);',
    '  }',
    '  float glow = 1.0 - exp(-field * (0.018 + u_paramA * 0.04));',
    '  return palette(clamp(glow, 0.0, 1.0));',
    '}',
    'void main() {',
    '  vec2 uv = gl_FragCoord.xy / u_resolution.xy;',
    '  vec2 screenUv = uv;',
    '  vec2 p = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / min(u_resolution.x, u_resolution.y);',
    '  float cursorMask = 0.0;',
    '  if (u_cursorPresence > 0.001) {',
    '    vec2 cursor = (0.5 * u_mouse * u_resolution.xy) / min(u_resolution.x, u_resolution.y);',
    '    vec2 cursorDelta = p - cursor;',
    '    if (u_cursorEffect < 0.5) {',
    '      p += cursor * u_cursorPresence * u_cursorStrength * 0.55;',
    '    } else {',
    '      float cursorDistance = length(cursorDelta);',
    '      vec2 cursorDirection = cursorDelta / max(cursorDistance, 0.0001);',
    '      cursorMask = u_cursorPresence * (1.0 - smoothstep(0.0, u_cursorRadius, cursorDistance));',
    '      if (u_cursorEffect < 1.5) {',
    '        p -= cursorDirection * cursorMask * u_cursorStrength * 0.24;',
    '      } else if (u_cursorEffect < 2.5) {',
    '        float cursorAngle = cursorMask * u_cursorStrength * 2.2;',
    '        float cc = cos(cursorAngle), cs = sin(cursorAngle);',
    '        p = cursor + mat2(cc, -cs, cs, cc) * cursorDelta;',
    '      } else if (u_cursorEffect < 3.5) {',
    '        float ripple = sin(cursorDistance / max(u_cursorRadius, 0.001) * 18.0 - u_time * 5.0);',
    '        p -= cursorDirection * ripple * cursorMask * u_cursorStrength * 0.07;',
    '      }',
    '    }',
    '  }',
    '  uv = p * min(u_resolution.x, u_resolution.y) / u_resolution.xy + 0.5;',
    '  p *= u_scale;',
    '  if (abs(u_rotate) > 0.0001) {',
    '    float cr = cos(u_rotate), sr = sin(u_rotate);',
    '    p = mat2(cr, -sr, sr, cr) * p;',
    '  }',
    '  p += u_offset;',
    '  if (u_drift > 0.0001)',
    '    p += u_drift * vec2(sin(u_time * 0.31), cos(u_time * 0.23));',
    '  if (u_warp > 0.0) {',
    '    p += u_warp * (vec2(fbm(p * u_detail + u_seed), fbm(p * u_detail + vec2(5.2, 1.3))) - 0.5);',
    '  }',
    '  vec3 col;',
    '  if (u_blur > 0.0) {',
    '    float e = u_blur;',
    '    float pe = e * u_scale;',
    '    vec2 uvE = vec2(e) * min(u_resolution.x, u_resolution.y) / u_resolution.xy;',
    '    col  = shade(uv, p, u_time) * 0.36;',
    '    col += shade(uv + vec2(uvE.x, 0.0), p + vec2(pe, 0.0), u_time) * 0.16;',
    '    col += shade(uv - vec2(uvE.x, 0.0), p - vec2(pe, 0.0), u_time) * 0.16;',
    '    col += shade(uv + vec2(0.0, uvE.y), p + vec2(0.0, pe), u_time) * 0.16;',
    '    col += shade(uv - vec2(0.0, uvE.y), p - vec2(0.0, pe), u_time) * 0.16;',
    '  } else {',
    '    col = shade(uv, p, u_time);',
    '  }',
    '  if (abs(u_contrast - 1.0) > 0.0001)',
    '    col = (col - 0.5) * u_contrast + 0.5;',
    '  if (abs(u_saturation - 1.0) > 0.0001) {',
    '    float luma = dot(col, vec3(0.299, 0.587, 0.114));',
    '    col = mix(vec3(luma), col, u_saturation);',
    '  }',
    '  if (abs(u_hue) > 0.0001)',
    '    col = hueRotate(col, u_hue);',
    '  if (abs(u_brightness) > 0.0001)',
    '    col += u_brightness;',
    '  if (u_vignette > 0.0001) {',
    '    float vd = length(screenUv - 0.5) * 1.41421356;',
    '    col *= 1.0 - u_vignette * smoothstep(0.35, 1.0, vd);',
    '  }',
    '  if (u_cursorPresence > 0.001 && u_cursorEffect > 3.5)',
    '    col += (vec3(0.18) + col * 0.12) * cursorMask * u_cursorStrength;',
    '  if (u_grain > 0.0001)',
    '    col += (grainHash(gl_FragCoord.xy + vec2(u_seed * 17.0, u_seed * 31.0)) - 0.5) * u_grain;',
    '  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);',
    '}'
  ].join('\n');

  function compile(type, src){
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.error('shader-bg compile error:', gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  var vs = compile(gl.VERTEX_SHADER, VERT_SRC);
  var fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
  if (!vs || !fs) return;

  var program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('shader-bg link error:', gl.getProgramInfoLog(program));
    return;
  }
  gl.useProgram(program);

  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  var posLoc = gl.getAttribLocation(program, 'a_pos');
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  var uColors = gl.getUniformLocation(program, 'u_colors');
  var uScene = gl.getUniformLocation(program, 'u_scene');
  var uShape = gl.getUniformLocation(program, 'u_shape');
  var uSurface = gl.getUniformLocation(program, 'u_surface');
  var uFinish = gl.getUniformLocation(program, 'u_finish');
  var uTransform = gl.getUniformLocation(program, 'u_transform');
  var uSpace = gl.getUniformLocation(program, 'u_space');
  var uCursor = gl.getUniformLocation(program, 'u_cursor');

  // Site palette: bg -> violet -> cyan -> near-white (low to high), Apache-2.0 Paper Shaders recipe recoloured to match this site.
  var colors = new Float32Array([
    0.0275, 0.0314, 0.0471, 0,
    0.3882, 0.4000, 0.9451, 0,
    0.2196, 0.7412, 0.9725, 0,
    0.9176, 0.9490, 1.0000, 0,
    0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0
  ]);
  // u_colors is vec3[8]; pack tightly without the padding above.
  var packedColors = new Float32Array(24);
  for (var i = 0; i < 4; i++) {
    packedColors[i*3] = colors[i*4];
    packedColors[i*3+1] = colors[i*4+1];
    packedColors[i*3+2] = colors[i*4+2];
  }

  var pointer = {x: 0, y: 0, present: 0};
  window.addEventListener('pointermove', function(e){
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
    pointer.present = 1;
  }, {passive: true});
  window.addEventListener('pointerleave', function(){ pointer.present = 0; });

  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  function resize(){
    var w = Math.floor(window.innerWidth * dpr);
    var h = Math.floor(window.innerHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  }
  window.addEventListener('resize', resize);
  resize();

  var startTime = performance.now();
  var raf = null;
  var running = true;

  function frame(now){
    if (!running) return;
    var t = (now - startTime) / 1000 * 0.86;

    gl.uniform3fv(uColors, packedColors);
    gl.uniform4f(uScene, canvas.width, canvas.height, t, 4.0);
    gl.uniform4f(uShape, 1.26, 0.35, 0.28, 0.00);
    gl.uniform4f(uSurface, 1.82, 1.00, -0.03, 1.48);
    gl.uniform4f(uFinish, 0.09, 0.00, 0.001, 0.10);
    gl.uniform4f(uTransform, 1.0, 0.00, 0.20, 0.0);
    gl.uniform4f(uSpace, 0.00, 0.00, pointer.x, pointer.y);
    gl.uniform4f(uCursor, pointer.present, 3.0, 0.45, 0.46);

    gl.drawArrays(gl.TRIANGLES, 0, 3);
    raf = requestAnimationFrame(frame);
  }

  document.addEventListener('visibilitychange', function(){
    if (document.hidden) {
      running = false;
      if (raf) cancelAnimationFrame(raf);
    } else if (!running) {
      running = true;
      startTime = performance.now() - startTime; // won't be exact but avoids a time jump feeling abrupt
      startTime = performance.now();
      raf = requestAnimationFrame(frame);
    }
  });

  raf = requestAnimationFrame(frame);
})();
