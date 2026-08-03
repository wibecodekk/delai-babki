// Fluid cursor trail: scattering particle dots that follow the pointer, colored to the site palette.
(function(){
  if (window.matchMedia('(pointer: coarse)').matches) return; // skip on touch devices (no hover/mouse there)

  var canvas = document.createElement('canvas');
  canvas.id = 'cursorTrail';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);

  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var COLORS = ['#6366f1', '#38bdf8', '#0ea5e9'];
  var PARTICLE_COUNT = 3;
  var PARTICLE_SIZE = 4;
  var VELOCITY = 4;
  var GRAVITY = 0.2;
  var FADE_SPEED = 0.02;

  var particles = [];

  function resize(){
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resize);
  resize();

  function spawn(x, y){
    for (var i = 0; i < PARTICLE_COUNT; i++) {
      particles.push({
        x: x, y: y,
        vx: (Math.random() - 0.5) * VELOCITY,
        vy: (Math.random() - 0.5) * VELOCITY,
        life: 1,
        size: PARTICLE_SIZE,
        color: COLORS[(Math.random() * COLORS.length) | 0]
      });
    }
  }

  window.addEventListener('pointermove', function(e){
    spawn(e.clientX, e.clientY);
  }, {passive: true});

  var raf = null;
  function animate(){
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    var next = [];
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += GRAVITY;
      p.life -= FADE_SPEED;
      if (p.life > 0) {
        next.push(p);
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    particles = next;
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(animate);
  }

  document.addEventListener('visibilitychange', function(){
    if (document.hidden) {
      if (raf) cancelAnimationFrame(raf);
      raf = null;
    } else if (!raf) {
      raf = requestAnimationFrame(animate);
    }
  });

  raf = requestAnimationFrame(animate);
})();
