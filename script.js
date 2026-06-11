import { Renderer, Camera, Geometry, Program, Mesh } from 'https://esm.sh/ogl@1.0.11';

class WebGLParticles {
  constructor(container, options = {}) {
    this.container = container;
    this.options = Object.assign({
      particleCount: 200,
      particleSpread: 10,
      speed: 0.1,
      particleColors: ['#ffffff'],
      moveParticlesOnHover: false,
      particleHoverFactor: 1,
      alphaParticles: false,
      particleBaseSize: 100,
      sizeRandomness: 1,
      cameraDistance: 20,
      disableRotation: false,
      pixelRatio: 1
    }, options);

    this.mouse = { x: 0, y: 0 };
    this.init();
  }

  init() {
    const container = this.container;
    const {
      particleCount,
      particleSpread,
      speed,
      particleColors,
      moveParticlesOnHover,
      particleHoverFactor,
      alphaParticles,
      particleBaseSize,
      sizeRandomness,
      cameraDistance,
      disableRotation,
      pixelRatio
    } = this.options;

    const renderer = new Renderer({
      dpr: pixelRatio,
      depth: false,
      alpha: true
    });
    const gl = renderer.gl;
    container.appendChild(gl.canvas);
    gl.clearColor(0, 0, 0, 0);

    gl.canvas.style.position = 'absolute';
    gl.canvas.style.top = '0';
    gl.canvas.style.left = '0';
    gl.canvas.style.width = '100%';
    gl.canvas.style.height = '100%';
    gl.canvas.style.pointerEvents = 'none';
    gl.canvas.style.zIndex = '1';

    const camera = new Camera(gl, { fov: 15 });
    camera.position.set(0, 0, cameraDistance);

    const resize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      renderer.setSize(width, height);
      camera.perspective({ aspect: gl.canvas.width / gl.canvas.height });
    };
    window.addEventListener('resize', resize, false);
    resize();

    const handleMouseMove = e => {
      const rect = container.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      this.mouse = { x, y };
    };

    if (moveParticlesOnHover) {
      container.addEventListener('mousemove', handleMouseMove);
    }

    const hexToRgb = hex => {
      hex = hex.replace(/^#/, '');
      if (hex.length === 3) {
        hex = hex.split('').map(c => c + c).join('');
      }
      const int = parseInt(hex, 16);
      const r = ((int >> 16) & 255) / 255;
      const g = ((int >> 8) & 255) / 255;
      const b = (int & 255) / 255;
      return [r, g, b];
    };

    const count = particleCount;
    const positions = new Float32Array(count * 3);
    const randoms = new Float32Array(count * 4);
    const colors = new Float32Array(count * 3);
    const defaultColors = ['#ffffff', '#ffffff', '#ffffff'];
    const palette = particleColors && particleColors.length > 0 ? particleColors : defaultColors;

    for (let i = 0; i < count; i++) {
      let x, y, z, len;
      do {
        x = Math.random() * 2 - 1;
        y = Math.random() * 2 - 1;
        z = Math.random() * 2 - 1;
        len = x * x + y * y + z * z;
      } while (len > 1 || len === 0);
      const r = Math.cbrt(Math.random());
      positions.set([x * r, y * r, z * r], i * 3);
      randoms.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
      const col = hexToRgb(palette[Math.floor(Math.random() * palette.length)]);
      colors.set(col, i * 3);
    }

    const geometry = new Geometry(gl, {
      position: { size: 3, data: positions },
      random: { size: 4, data: randoms },
      color: { size: 3, data: colors }
    });

    const vertex = `
      attribute vec3 position;
      attribute vec4 random;
      attribute vec3 color;
      
      uniform mat4 modelMatrix;
      uniform mat4 viewMatrix;
      uniform mat4 projectionMatrix;
      uniform float uTime;
      uniform float uSpread;
      uniform float uBaseSize;
      uniform float uSizeRandomness;
      
      varying vec4 vRandom;
      varying vec3 vColor;
      
      void main() {
        vRandom = random;
        vColor = color;
        
        vec3 pos = position * uSpread;
        pos.z *= 10.0;
        
        vec4 mPos = modelMatrix * vec4(pos, 1.0);
        float t = uTime;
        mPos.x += sin(t * random.z + 6.28 * random.w) * mix(0.1, 1.5, random.x);
        mPos.y += sin(t * random.y + 6.28 * random.x) * mix(0.1, 1.5, random.w);
        mPos.z += sin(t * random.w + 6.28 * random.y) * mix(0.1, 1.5, random.z);
        
        vec4 mvPos = viewMatrix * mPos;

        if (uSizeRandomness == 0.0) {
          gl_PointSize = uBaseSize;
        } else {
          gl_PointSize = (uBaseSize * (1.0 + uSizeRandomness * (random.x - 0.5))) / length(mvPos.xyz);
        }

        gl_Position = projectionMatrix * mvPos;
      }
    `;

    const fragment = `
      precision highp float;
      
      uniform float uTime;
      uniform float uAlphaParticles;
      varying vec4 vRandom;
      varying vec3 vColor;
      
      void main() {
        vec2 uv = gl_PointCoord.xy;
        float d = length(uv - vec2(0.5));
        
        if(uAlphaParticles < 0.5) {
          if(d > 0.5) {
            discard;
          }
          gl_FragColor = vec4(vColor + 0.2 * sin(uv.yxx + uTime + vRandom.y * 6.28), 1.0);
        } else {
          float circle = smoothstep(0.5, 0.4, d) * 0.8;
          gl_FragColor = vec4(vColor + 0.2 * sin(uv.yxx + uTime + vRandom.y * 6.28), circle);
        }
      }
    `;

    const program = new Program(gl, {
      vertex,
      fragment,
      uniforms: {
        uTime: { value: 0 },
        uSpread: { value: particleSpread },
        uBaseSize: { value: particleBaseSize * pixelRatio },
        uSizeRandomness: { value: sizeRandomness },
        uAlphaParticles: { value: alphaParticles ? 1 : 0 }
      },
      transparent: true,
      depthTest: false
    });

    const particles = new Mesh(gl, { mode: gl.POINTS, geometry, program });

    let animationFrameId;
    let lastTime = performance.now();
    let elapsed = 0;

    const update = t => {
      animationFrameId = requestAnimationFrame(update);
      const delta = t - lastTime;
      lastTime = t;
      elapsed += delta * speed;

      program.uniforms.uTime.value = elapsed * 0.001;

      if (moveParticlesOnHover) {
        particles.position.x = -this.mouse.x * particleHoverFactor;
        particles.position.y = -this.mouse.y * particleHoverFactor;
      } else {
        particles.position.x = 0;
        particles.position.y = 0;
      }

      if (!disableRotation) {
        particles.rotation.x = Math.sin(elapsed * 0.0002) * 0.1;
        particles.rotation.y = Math.cos(elapsed * 0.0005) * 0.15;
        particles.rotation.z += 0.01 * speed;
      }

      renderer.render({ scene: particles, camera });
    };

    animationFrameId = requestAnimationFrame(update);

    this.cleanup = () => {
      window.removeEventListener('resize', resize);
      if (moveParticlesOnHover) {
        container.removeEventListener('mousemove', handleMouseMove);
      }
      cancelAnimationFrame(animationFrameId);
      if (container.contains(gl.canvas)) {
        container.removeChild(gl.canvas);
      }
    };
  }
}

document.addEventListener('DOMContentLoaded', () => {

  // Initialize Hero WebGL Particles
  const heroSection = document.getElementById('home');
  if (heroSection) {
    new WebGLParticles(heroSection, {
      particleColors: ["#ffffff"],
      particleCount: 200,
      particleSpread: 10,
      speed: 0.1,
      particleBaseSize: 100,
      moveParticlesOnHover: true,
      alphaParticles: false,
      disableRotation: false,
      pixelRatio: 1
    });
  }

  // 1. PAGE TRANSITION CURTAIN WIPE
  const curtain = document.getElementById('page-curtain');
  const navLinks = document.querySelectorAll('a[href^="#"]');

  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      const targetId = link.getAttribute('href');
      const targetEl = document.querySelector(targetId);

      if (targetEl) {
        e.preventDefault();

        curtain.style.transition = 'transform 0.6s cubic-bezier(0.76, 0, 0.24, 1)';
        curtain.style.transform  = 'translateY(0)';

        setTimeout(() => {
          targetEl.scrollIntoView({ behavior: 'auto' });
          updateNavbarActiveState(targetId.substring(1));

          setTimeout(() => {
            curtain.style.transform = 'translateY(100%)';
            setTimeout(() => {
              curtain.style.transition = 'none';
              curtain.style.transform  = 'translateY(-100%)';
            }, 600);
          }, 100);
        }, 500);
      }
    });
  });

  const updateNavbarActiveState = (sectionId) => {
    document.querySelectorAll('.nav-links a').forEach(a => {
      a.classList.remove('active');
      if (a.getAttribute('data-section') === sectionId) a.classList.add('active');
    });
  };

  // 2. NAVBAR SCROLL CLASS & SCROLLSPY
  const canvas = document.getElementById('particleCanvas');
  if (canvas) {
    canvas.style.transition = 'opacity 0.6s ease';
    canvas.style.opacity    = '0'; // Hide on hero section by default
  }

  const navbar   = document.getElementById('navbar');
  const sections = document.querySelectorAll('section');

  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 50);

    let current = 'home';
    sections.forEach(sec => {
      if (window.scrollY >= sec.offsetTop - 200) current = sec.getAttribute('id');
    });
    updateNavbarActiveState(current);

    // Fade in particles only when scrolling away from home (hero) section
    if (canvas) {
      const heroHeight = document.getElementById('home')?.offsetHeight || window.innerHeight;
      if (window.scrollY < heroHeight - 150) {
        canvas.style.opacity = '0';
      } else {
        canvas.style.opacity = '1';
      }
    }
  });

  // 3. SCROLL REVEAL (IntersectionObserver)
  const revealElements = document.querySelectorAll('.reveal, .reveal-left, .reveal-right');
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) entry.target.classList.add('visible');
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });
  revealElements.forEach(el => revealObserver.observe(el));

  // 4. FULL-PAGE FLOATING GLITTERING GOLD STARS SYSTEM (all four edges)
  if (canvas) {
    const ctx = canvas.getContext('2d');
    let particlesArray = [];

    const resizeCanvas = () => {
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resizeCanvas();
    window.addEventListener('resize', () => { resizeCanvas(); initParticles(); });

    class GoldStar {
      constructor(isInitial) {
        this.reset(isInitial);
      }

      reset(isInitial) {
        const W = canvas.width;
        const H = canvas.height;

        // Mix of tiny twinkling specks (70%) and larger glittering stars (30%)
        this.size = Math.random() < 0.70
          ? Math.random() * 1.8 + 1.0      // small stars: 1.0 – 2.8 px
          : Math.random() * 5 + 3.0;       // large stars: 3.0 – 8.0 px

        this.innerSize = this.size * 0.22;

        // Slow celestial drift speed and angle
        const speed = Math.random() * 0.35 + 0.12;
        const angle = Math.random() * Math.PI * 2;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;

        if (isInitial) {
          // Scatter stars across the entire viewport initially
          this.x = Math.random() * W;
          this.y = Math.random() * H;
        } else {
          // Spawn on a random edge when entering the viewport
          const edge = Math.floor(Math.random() * 4);
          const pad = this.size * 3;
          switch (edge) {
            case 0: // bottom
              this.x = Math.random() * W;
              this.y = H + pad;
              break;
            case 1: // top
              this.x = Math.random() * W;
              this.y = -pad;
              break;
            case 2: // left
              this.x = -pad;
              this.y = Math.random() * H;
              break;
            default: // right
              this.x = W + pad;
              this.y = Math.random() * H;
              break;
          }
        }

        // Base opacity and twinkling speeds
        this.baseOpacity = this.size > 3.0
          ? Math.random() * 0.45 + 0.35   // large stars: 0.35 – 0.8
          : Math.random() * 0.65 + 0.35;  // small stars: 0.35 – 1.0

        this.twinklePhase = Math.random() * Math.PI * 2;
        this.twinkleSpeed = Math.random() * 0.05 + 0.02;

        // Rotation properties
        this.rotation = Math.random() * Math.PI * 2;
        this.rotationSpeed = (Math.random() - 0.5) * 0.012;

        // Super-shine/flare event properties (make some stars flare up sometimes)
        this.isShining = false;
        this.shineProgress = 0;
        this.shineDuration = 0;
      }

      update() {
        this.x += this.vx;
        this.y += this.vy;
        this.twinklePhase += this.twinkleSpeed;
        this.rotation += this.rotationSpeed;

        // Manage periodic extra shining / flaring events
        if (this.isShining) {
          this.shineProgress++;
          if (this.shineProgress >= this.shineDuration) {
            this.isShining = false;
          }
        } else {
          // 0.06% chance per frame to trigger a beautiful flare event
          if (Math.random() < 0.0006) {
            this.isShining = true;
            this.shineProgress = 0;
            this.shineDuration = Math.random() * 80 + 50; // duration in frames (approx 1.5–2s)
          }
        }

        // Screen wrap-around boundaries
        const W = canvas.width;
        const H = canvas.height;
        const pad = this.size * 3;

        // Wrap horizontally
        if (this.vx > 0 && this.x > W + pad) {
          this.x = -pad;
          this.y = Math.random() * H;
        } else if (this.vx < 0 && this.x < -pad) {
          this.x = W + pad;
          this.y = Math.random() * H;
        }

        // Wrap vertically
        if (this.vy > 0 && this.y > H + pad) {
          this.y = -pad;
          this.x = Math.random() * W;
        } else if (this.vy < 0 && this.y < -pad) {
          this.y = H + pad;
          this.x = Math.random() * W;
        }
      }

      draw() {
        ctx.save();

        const twinkleFactor = 0.35 + 0.65 * Math.sin(this.twinklePhase);
        let currentOpacity = Math.max(0, Math.min(1.0, this.baseOpacity * twinkleFactor));
        let drawSize = this.size;
        let drawInnerSize = this.innerSize;

        // Enhance size, opacity and glows if the star is currently flaring
        let flareAlphaMultiplier = 1.0;
        if (this.isShining) {
          const t = this.shineProgress / this.shineDuration;
          const shineScale = 1.0 + 1.8 * Math.sin(t * Math.PI); // swell up to 2.8x size
          drawSize = this.size * shineScale;
          drawInnerSize = this.innerSize * (1.0 + 0.5 * Math.sin(t * Math.PI)); // keep ray spikes slender
          currentOpacity = Math.max(currentOpacity, Math.sin(t * Math.PI));
          flareAlphaMultiplier = 1.0 + 1.2 * Math.sin(t * Math.PI);
        }

        ctx.globalAlpha = currentOpacity;

        if (this.size > 3.0 || this.isShining) {
          // --- Large/Shining Star ---
          ctx.translate(this.x, this.y);

          // Draw vertical and horizontal lens flare rays (unrotated relative to star body)
          ctx.beginPath();
          ctx.moveTo(-drawSize * 3.0, 0);
          ctx.lineTo(drawSize * 3.0, 0);
          ctx.moveTo(0, -drawSize * 3.0);
          ctx.lineTo(0, drawSize * 3.0);
          ctx.strokeStyle = `rgba(255, 240, 180, ${currentOpacity * 0.45 * flareAlphaMultiplier})`;
          ctx.lineWidth = this.isShining ? 1.0 : 0.65;
          ctx.stroke();

          // Apply rotation only for the 4-pointed star shape
          ctx.save();
          ctx.rotate(this.rotation);

          ctx.beginPath();
          ctx.moveTo(0, -drawSize);
          ctx.lineTo(drawInnerSize, -drawInnerSize);
          ctx.lineTo(drawSize, 0);
          ctx.lineTo(drawInnerSize, drawInnerSize);
          ctx.lineTo(0, drawSize);
          ctx.lineTo(-drawInnerSize, drawInnerSize);
          ctx.lineTo(-drawSize, 0);
          ctx.lineTo(-drawInnerSize, -drawInnerSize);
          ctx.closePath();

          const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, drawSize);
          grad.addColorStop(0, '#FFFFFF'); // white hot core
          grad.addColorStop(0.25, '#FFDF7A'); // golden glow
          grad.addColorStop(0.75, '#E6B830'); // amber gold
          grad.addColorStop(1, 'rgba(163, 123, 27, 0)');
          
          ctx.fillStyle = grad;
          ctx.shadowBlur = this.isShining ? 24 : 12;
          ctx.shadowColor = '#FFDF7A';
          ctx.fill();

          ctx.restore();

        } else {
          // --- Small Twinkling Star ---
          ctx.translate(this.x, this.y);
          ctx.rotate(this.rotation);

          ctx.beginPath();
          ctx.moveTo(0, -drawSize);
          ctx.lineTo(drawInnerSize, -drawInnerSize);
          ctx.lineTo(drawSize, 0);
          ctx.lineTo(drawInnerSize, drawInnerSize);
          ctx.lineTo(0, drawSize);
          ctx.lineTo(-drawInnerSize, drawInnerSize);
          ctx.lineTo(-drawSize, 0);
          ctx.lineTo(-drawInnerSize, -drawInnerSize);
          ctx.closePath();

          ctx.fillStyle = '#FFDF7A';
          ctx.shadowBlur = 6;
          ctx.shadowColor = '#E6B830';
          ctx.fill();
        }

        ctx.restore();
      }
    }

    const initParticles = () => {
      particlesArray = [];
      const density = 600; // Generate exactly 600 glittering stars
      for (let i = 0; i < density; i++) {
        particlesArray.push(new GoldStar(true));
      }
    };
    initParticles();

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particlesArray.forEach(p => { p.update(); p.draw(); });
      requestAnimationFrame(render);
    };
    render();
  }

  // 5. STATISTICS COUNTER ANIMATIONS
  const statsSection = document.getElementById('statsContainer');
  const countTo = (elementId, target, suffix, duration = 2000) => {
    const el = document.getElementById(elementId);
    if (!el) return;
    let startTimestamp = null;
    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress     = Math.min((timestamp - startTimestamp) / duration, 1);
      const easeProgress = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.floor(easeProgress * target) + suffix;
      if (progress < 1) window.requestAnimationFrame(step);
    };
    window.requestAnimationFrame(step);
  };

  if (statsSection) {
    let triggered = false;
    const statsObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting && !triggered) {
          triggered = true;
          countTo('cntClients', 500, '+');
          countTo('cntServices', 9, '');
          countTo('yearCount', 10, '+');
          statsObserver.unobserve(statsSection);
        }
      });
    }, { threshold: 0.3 });
    statsObserver.observe(statsSection);
  }

  // 6. ENQUIRY FORM SUBMISSION MICRO-INTERACTION
  const enquiryForm = document.getElementById('enquiryForm');
  const submitBtn   = document.getElementById('submitBtn');

  if (enquiryForm && submitBtn) {
    enquiryForm.addEventListener('submit', (e) => {
      e.preventDefault();
      submitBtn.disabled    = true;
      submitBtn.textContent = 'TRANSMITTING...';
      submitBtn.style.background = 'linear-gradient(135deg, #5b4614 0%, #A37B1B 100%)';
      submitBtn.style.color      = 'var(--gold-light)';

      setTimeout(() => {
        submitBtn.textContent      = '✓ ENQUIRY SENT';
        submitBtn.style.background = 'linear-gradient(135deg, #163a12 0%, #2e7d32 100%)';
        submitBtn.style.color      = '#ffffff';
        submitBtn.style.boxShadow  = '0 8px 25px rgba(46, 125, 50, 0.4)';
        enquiryForm.reset();

        setTimeout(() => {
          submitBtn.disabled    = false;
          submitBtn.textContent = 'SEND ENQUIRY';
          submitBtn.style.background = '';
          submitBtn.style.color      = '';
          submitBtn.style.boxShadow  = '';
        }, 4000);
      }, 1500);
    });
  }
});
