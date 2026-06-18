import { Renderer, Camera, Geometry, Program, Mesh } from 'https://esm.sh/ogl@1.0.11';
import * as THREE from 'https://esm.sh/three@0.160.0';

class AetherGoldParticles {
  constructor(container) {
    this.container = container;
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d');
    
    this.canvas.style.position = 'absolute';
    this.canvas.style.top = '0';
    this.canvas.style.left = '0';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.pointerEvents = 'none';
    this.canvas.style.zIndex = '0';
    
    this.container.appendChild(this.canvas);
    
    this.particles = [];
    this.mouse = { x: null, y: null, radius: 180 };
    
    this.init();
    this.setupEvents();
    this.animate();
  }
  
  init() {
    this.resize();
    this.spawnParticles();
  }
  
  resize() {
    this.canvas.width = this.container.clientWidth;
    this.canvas.height = this.container.clientHeight;
  }
  
  spawnParticles() {
    this.particles = [];
    const density = (this.canvas.height * this.canvas.width) / 9000;
    const num = Math.min(Math.max(density, 45), 180);
    
    for (let i = 0; i < num; i++) {
      const size = Math.random() * 2 + 1;
      const x = Math.random() * (this.canvas.width - size * 4) + size * 2;
      const y = Math.random() * (this.canvas.height - size * 4) + size * 2;
      const directionX = (Math.random() * 0.4) - 0.2;
      const directionY = (Math.random() * 0.4) - 0.2;
      const color = 'rgba(230, 184, 48, 0.85)';
      
      this.particles.push({
        x, y,
        directionX, directionY,
        size, color
      });
    }
  }
  
  setupEvents() {
    const handleMouseMove = (e) => {
      const rect = this.container.getBoundingClientRect();
      this.mouse.x = e.clientX - rect.left;
      this.mouse.y = e.clientY - rect.top;
    };
    
    const handleMouseOut = () => {
      this.mouse.x = null;
      this.mouse.y = null;
    };
    
    const handleResize = () => {
      this.resize();
      this.spawnParticles();
    };
    
    this.container.addEventListener('mousemove', handleMouseMove);
    this.container.addEventListener('mouseleave', handleMouseOut);
    window.addEventListener('resize', handleResize);
    
    this.cleanup = () => {
      this.container.removeEventListener('mousemove', handleMouseMove);
      this.container.removeEventListener('mouseleave', handleMouseOut);
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(this.animationFrameId);
    };
  }
  
  animate() {
    const update = () => {
      this.animationFrameId = requestAnimationFrame(update);
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      
      const count = this.particles.length;
      for (let i = 0; i < count; i++) {
        const p = this.particles[i];
        
        if (p.x > this.canvas.width || p.x < 0) p.directionX = -p.directionX;
        if (p.y > this.canvas.height || p.y < 0) p.directionY = -p.directionY;
        
        if (this.mouse.x !== null && this.mouse.y !== null) {
          const dx = this.mouse.x - p.x;
          const dy = this.mouse.y - p.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          if (distance < this.mouse.radius + p.size) {
            const forceDirectionX = dx / distance;
            const forceDirectionY = dy / distance;
            const force = (this.mouse.radius - distance) / this.mouse.radius;
            p.x -= forceDirectionX * force * 3.5;
            p.y -= forceDirectionY * force * 3.5;
          }
        }
        
        p.x += p.directionX;
        p.y += p.directionY;
        
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2, false);
        this.ctx.fillStyle = p.color;
        this.ctx.fill();
      }
      this.connect();
    };
    update();
  }
  
  connect() {
    const count = this.particles.length;
    const maxDistanceSq = (this.canvas.width / 7.5) * (this.canvas.height / 7.5);
    
    for (let a = 0; a < count; a++) {
      const pa = this.particles[a];
      for (let b = a + 1; b < count; b++) {
        const pb = this.particles[b];
        
        const dx = pa.x - pb.x;
        const dy = pa.y - pb.y;
        const distSq = dx * dx + dy * dy;
        
        if (distSq < maxDistanceSq) {
          const opacityValue = 1 - (distSq / 22000);
          if (opacityValue <= 0) continue;
          
          let nearMouse = false;
          if (this.mouse.x !== null && this.mouse.y !== null) {
            const dx_mouse_a = pa.x - this.mouse.x;
            const dy_mouse_a = pa.y - this.mouse.y;
            const dist_mouse_a = Math.sqrt(dx_mouse_a * dx_mouse_a + dy_mouse_a * dy_mouse_a);
            if (dist_mouse_a < this.mouse.radius) {
              nearMouse = true;
            }
          }
          
          if (nearMouse) {
            this.ctx.strokeStyle = `rgba(255, 223, 122, ${opacityValue * 0.85})`;
          } else {
            this.ctx.strokeStyle = `rgba(163, 123, 27, ${opacityValue * 0.5})`;
          }
          
          this.ctx.lineWidth = 0.8;
          this.ctx.beginPath();
          this.ctx.moveTo(pa.x, pa.y);
          this.ctx.lineTo(pb.x, pb.y);
          this.ctx.stroke();
        }
      }
    }
  }
}

class VanillaMagicRings {
  constructor(container, options = {}) {
    this.container = container;
    this.options = Object.assign({
      color: '#A37B1B',
      colorTwo: '#FFDF7A',
      speed: 1.0,
      ringCount: 6,
      attenuation: 10,
      lineThickness: 2,
      baseRadius: 0.35,
      radiusStep: 0.1,
      scaleRate: 0.1,
      opacity: 1,
      blur: 0,
      noiseAmount: 0.1,
      rotation: 0,
      ringGap: 1.5,
      fadeIn: 0.7,
      fadeOut: 0.5,
      followMouse: true,
      mouseInfluence: 0.2,
      hoverScale: 1.2,
      parallax: 0.05,
      clickBurst: true,
      eventSource: null
    }, options);

    this.mouse = [0, 0];
    this.smoothMouse = [0, 0];
    this.hoverAmount = 0;
    this.isHovered = false;
    this.burst = 0;

    this.init();
  }

  init() {
    const mount = this.container;
    const p = this.options;

    if (p.blur > 0) {
      mount.style.filter = `blur(${p.blur}px)`;
    }

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true });
    } catch (e) {
      console.error("WebGL initialization failed:", e);
      return;
    }

    if (!renderer.capabilities.isWebGL2) {
      console.error("WebGL2 is not supported by the browser.");
      renderer.dispose();
      return;
    }

    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.top = '0';
    renderer.domElement.style.left = '0';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.1, 10);
    camera.position.z = 1;

    const vertexShader = `
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `;

    const fragmentShader = `
      precision highp float;

      uniform float uTime, uAttenuation, uLineThickness;
      uniform float uBaseRadius, uRadiusStep, uScaleRate;
      uniform float uOpacity, uNoiseAmount, uRotation, uRingGap;
      uniform float uFadeIn, uFadeOut;
      uniform float uMouseInfluence, uHoverAmount, uHoverScale, uParallax, uBurst;
      uniform vec2 uResolution, uMouse;
      uniform vec3 uColor, uColorTwo;
      uniform float uRingCount;

      const float HP = 1.5707963;
      const float CYCLE = 3.45;

      float fade(float t) {
        return t < uFadeIn ? smoothstep(0.0, uFadeIn, t) : 1.0 - smoothstep(uFadeOut, CYCLE - 0.2, t);
      }

      float ring(vec2 p, float ri, float cut, float t0, float px) {
        float t = mod(uTime + t0, CYCLE);
        float r = ri + t / CYCLE * uScaleRate;
        float d = abs(length(p) - r);
        float a = atan(abs(p.y), abs(p.x)) / HP;
        float th = max(1.0 - a, 0.5) * px * uLineThickness;
        float h = (1.0 - smoothstep(th, th * 1.5, d)) + 1.0;
        d += pow(cut * a, 3.0) * r;
        return h * exp(-uAttenuation * d) * fade(t);
      }

      void main() {
        float px = 1.0 / min(uResolution.x, uResolution.y);
        vec2 p = (gl_FragCoord.xy - 0.5 * uResolution.xy) * px;
        float cr = cos(uRotation), sr = sin(uRotation);
        p = mat2(cr, -sr, sr, cr) * p;
        p -= uMouse * uMouseInfluence;
        float sc = mix(1.0, uHoverScale, uHoverAmount) + uBurst * 0.3;
        p /= sc;
        vec3 c = vec3(0.0);
        float rcf = max(uRingCount - 1.0, 1.0);
        for (int i = 0; i < 10; i++) {
          if (float(i) >= uRingCount) break;
          float fi = float(i);
          vec2 pr = p - fi * uParallax * uMouse;
          vec3 rc = mix(uColor, uColorTwo, fi / rcf);
          c = mix(c, rc, vec3(ring(pr, uBaseRadius + fi * uRadiusStep, pow(uRingGap, fi), i == 0 ? 0.0 : 2.95 * fi, px)));
        }
        c *= 1.0 + uBurst * 2.0;
        float n = fract(sin(dot(gl_FragCoord.xy + uTime * 100.0, vec2(12.9898, 78.233))) * 43758.5453);
        c += (n - 0.5) * uNoiseAmount;
        gl_FragColor = vec4(c, max(c.r, max(c.g, c.b)) * uOpacity);
      }
    `;

    const uniforms = {
      uTime: { value: 0 },
      uAttenuation: { value: p.attenuation },
      uResolution: { value: new THREE.Vector2() },
      uColor: { value: new THREE.Color(p.color) },
      uColorTwo: { value: new THREE.Color(p.colorTwo) },
      uLineThickness: { value: p.lineThickness },
      uBaseRadius: { value: p.baseRadius },
      uRadiusStep: { value: p.radiusStep },
      uScaleRate: { value: p.scaleRate },
      uRingCount: { value: p.ringCount },
      uOpacity: { value: p.opacity },
      uNoiseAmount: { value: p.noiseAmount },
      uRotation: { value: (p.rotation * Math.PI) / 180 },
      uRingGap: { value: p.ringGap },
      uFadeIn: { value: p.fadeIn },
      uFadeOut: { value: p.fadeOut },
      uMouse: { value: new THREE.Vector2() },
      uMouseInfluence: { value: p.followMouse ? p.mouseInfluence : 0 },
      uHoverAmount: { value: 0 },
      uHoverScale: { value: p.hoverScale },
      uParallax: { value: p.parallax },
      uBurst: { value: 0 },
    };

    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      transparent: true
    });

    const quad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
    scene.add(quad);

    const resize = () => {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      const dpr = Math.min(window.devicePixelRatio, 2);
      renderer.setSize(w, h);
      renderer.setPixelRatio(dpr);
      uniforms.uResolution.value.set(w * dpr, h * dpr);
    };
    resize();

    window.addEventListener('resize', resize);
    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    const eventEl = p.eventSource || mount;

    const onMouseMove = (e) => {
      const rect = eventEl.getBoundingClientRect();
      this.mouse[0] = (e.clientX - rect.left) / rect.width - 0.5;
      this.mouse[1] = -((e.clientY - rect.top) / rect.height - 0.5);
    };
    const onMouseEnter = () => { this.isHovered = true; };
    const onMouseLeave = () => {
      this.isHovered = false;
      this.mouse[0] = 0;
      this.mouse[1] = 0;
    };
    const onClick = () => { this.burst = 1; };

    eventEl.addEventListener('mousemove', onMouseMove);
    eventEl.addEventListener('mouseenter', onMouseEnter);
    eventEl.addEventListener('mouseleave', onMouseLeave);
    eventEl.addEventListener('click', onClick);

    let frameId;
    const animate = (t) => {
      frameId = requestAnimationFrame(animate);

      this.smoothMouse[0] += (this.mouse[0] - this.smoothMouse[0]) * 0.08;
      this.smoothMouse[1] += (this.mouse[1] - this.smoothMouse[1]) * 0.08;
      this.hoverAmount += ((this.isHovered ? 1 : 0) - this.hoverAmount) * 0.08;
      this.burst *= 0.95;
      if (this.burst < 0.001) this.burst = 0;

      uniforms.uTime.value = t * 0.001 * p.speed;
      uniforms.uMouse.value.set(this.smoothMouse[0], this.smoothMouse[1]);
      uniforms.uHoverAmount.value = this.hoverAmount;
      uniforms.uBurst.value = p.clickBurst ? this.burst : 0;

      renderer.render(scene, camera);
    };
    frameId = requestAnimationFrame(animate);

    this.cleanup = () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resize);
      ro.disconnect();
      eventEl.removeEventListener('mousemove', onMouseMove);
      eventEl.removeEventListener('mouseenter', onMouseEnter);
      eventEl.removeEventListener('mouseleave', onMouseLeave);
      eventEl.removeEventListener('click', onClick);
      if (mount.contains(renderer.domElement)) {
        mount.removeChild(renderer.domElement);
      }
      renderer.dispose();
      material.dispose();
    };
  }
}


document.addEventListener('DOMContentLoaded', () => {

  // Initialize Hero Aether Gold Particles
  const heroSection = document.getElementById('home');
  if (heroSection) {
    new AetherGoldParticles(heroSection);
  }

  // Initialize Magic Rings in About section
  const aboutRingsContainer = document.getElementById('about-magic-rings');
  const aboutSection = document.getElementById('about');
  if (aboutRingsContainer && aboutSection) {
    new VanillaMagicRings(aboutRingsContainer, {
      color: '#A37B1B',
      colorTwo: '#FFDF7A',
      speed: 0.8,
      ringCount: 6,
      attenuation: 6.0,
      lineThickness: 3.5,
      baseRadius: 0.28,
      radiusStep: 0.07,
      scaleRate: 0.1,
      opacity: 1.0,
      blur: 0,
      noiseAmount: 0.05,
      rotation: 20,
      ringGap: 1.6,
      fadeIn: 0.7,
      fadeOut: 0.5,
      followMouse: true,
      mouseInfluence: 0.15,
      hoverScale: 1.15,
      parallax: 0.04,
      clickBurst: true,
      eventSource: aboutSection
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
        }, 600);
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

  // ═══════════════════════════════════════════════════
  //  WE ALSO WORK WITH — LOGO MARQUEE (pure JS/CSS)
  // ═══════════════════════════════════════════════════
  const PW_PARTNERS = [
    { src: 'images/1.jpeg',  alt: 'Tasheel',                  name: 'Tasheel' },
    { src: 'images/2.jpeg',  alt: 'Amer',                     name: 'Amer' },
    { src: 'images/3.jpeg',  alt: 'Dubai Courts',             name: 'Dubai Courts' },
    { src: 'images/4.jpeg',  alt: 'Dubai Police',             name: 'Dubai Police' },
    { src: 'images/5.jpeg',  alt: 'RTA',                      name: 'Roads & Transport' },
    { src: 'images/6.jpeg',  alt: 'Dubai Economy & Tourism',  name: 'Dubai DET' },
    { src: 'images/Screenshot 2026-06-18 133820.png', alt: 'Shams',     name: 'Sharjah Media City' },
    { src: 'images/Screenshot 2026-06-18 133828.png', alt: 'RAKEZ',     name: 'RAKEZ' },
    { src: 'images/Screenshot 2026-06-18 133840.png', alt: 'Meydan FZ', name: 'Meydan FZ' },
  ];

  function pwBuildCard(p) {
    const li = document.createElement('li');
    li.className = 'pw-item';
    li.setAttribute('role', 'listitem');
    li.innerHTML = `
      <div class="pw-card">
        <img src="${p.src}" alt="${p.alt}" loading="eager" decoding="async" />
        <span class="pw-name">${p.name}</span>
      </div>`;
    return li;
  }

  function pwBuildList(logos, hidden) {
    const ul = document.createElement('ul');
    ul.className = 'pw-list';
    ul.setAttribute('role', 'list');
    if (hidden) ul.setAttribute('aria-hidden', 'true');
    logos.forEach(p => ul.appendChild(pwBuildCard(p)));
    return ul;
  }

  class PwLogoLoop {
    constructor({ trackEl, logos, speed, direction }) {
      this.trackEl   = trackEl;
      this.logos     = logos;
      this.speed     = speed;
      this.direction = direction;
      this.offset    = 0;
      this.velocity  = 0;
      this.target    = direction === 'left' ? speed : -speed;
      this.seqWidth  = 0;
      this.rafId     = null;
      this.lastTs    = null;
      this.isHovered = false;
      this.TAU       = 0.25;
      this._init();
    }

    _init() {
      this.trackEl.innerHTML = '';
      for (let i = 0; i < 4; i++) {
        this.trackEl.appendChild(pwBuildList(this.logos, i > 0));
      }
      const imgs = this.trackEl.querySelectorAll('img');
      let remaining = imgs.length || 1;
      const onLoad = () => { if (--remaining <= 0) this._measureAndStart(); };
      imgs.length === 0 ? this._measureAndStart()
        : imgs.forEach(img => img.complete ? onLoad() : (img.addEventListener('load', onLoad, { once: true }), img.addEventListener('error', onLoad, { once: true })));

      this.trackEl.addEventListener('mouseenter', () => { this.isHovered = true; });
      this.trackEl.addEventListener('mouseleave', () => { this.isHovered = false; });

      if (window.ResizeObserver) {
        new ResizeObserver(() => this._measureAndStart()).observe(this.trackEl.parentElement);
      }
    }

    _measureAndStart() {
      const first = this.trackEl.querySelector('.pw-list');
      if (!first) return;
      this.seqWidth = first.getBoundingClientRect().width;
      this.offset = 0;
      if (this.rafId) cancelAnimationFrame(this.rafId);
      this.lastTs = null;
      this.rafId = requestAnimationFrame(ts => this._frame(ts));
    }

    _frame(ts) {
      if (this.lastTs === null) this.lastTs = ts;
      const dt = Math.min((ts - this.lastTs) / 1000, 0.05);
      this.lastTs = ts;
      const targetV = this.isHovered ? 0 : this.target;
      this.velocity += ((targetV - this.velocity) * (1 - Math.exp(-dt / this.TAU)));
      if (this.seqWidth > 0) {
        this.offset = ((this.offset + this.velocity * dt) % this.seqWidth + this.seqWidth) % this.seqWidth;
        this.trackEl.style.transform = `translate3d(${-this.offset}px,0,0)`;
      }
      this.rafId = requestAnimationFrame(ts => this._frame(ts));
    }
  }

  const pwTrack1 = document.getElementById('pwTrack1');
  const pwTrack2 = document.getElementById('pwTrack2');
  if (pwTrack1) new PwLogoLoop({ trackEl: pwTrack1, logos: PW_PARTNERS, speed: 68, direction: 'left' });
  if (pwTrack2) new PwLogoLoop({ trackEl: pwTrack2, logos: [...PW_PARTNERS].reverse(), speed: 52, direction: 'right' });

  // Partner stats counter
  const pwStatsEl = document.querySelector('.pw-stats');
  if (pwStatsEl) {
    let pwDone = false;
    new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && !pwDone) {
        pwDone = true;
        [['pwNum1', 6, '+'], ['pwNum2', 3, '+']].forEach(([id, target, suffix]) => {
          const el = document.getElementById(id);
          if (!el) return;
          let s = null;
          const step = ts => {
            if (!s) s = ts;
            const p = Math.min((ts - s) / 1600, 1);
            el.textContent = Math.floor((1 - Math.pow(1 - p, 3)) * target) + suffix;
            if (p < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        });
      }
    }, { threshold: 0.3 }).observe(pwStatsEl);
  }

});
