/* ============================================
   VYOM FITNESS — THREE.JS + LENIS ENGINE
   Fullscreen WebGL · Scroll-driven 3D · 60fps
   ============================================ */

(function () {
  'use strict';

  // ============================================
  // DOM REFERENCES
  // ============================================
  const preloader = document.getElementById('preloader');
  const navbar = document.getElementById('navbar');
  const navLinks = document.querySelectorAll('.nav-link');
  const navHamburger = document.getElementById('nav-hamburger');
  const mobileMenu = document.getElementById('mobile-menu');
  const mobileLinks = document.querySelectorAll('.mobile-link');
  const scrollProgressBar = document.getElementById('scroll-progress-bar');
  const scrollIndicator = document.getElementById('scroll-indicator');
  const cursorGlow = document.getElementById('cursor-glow');
  const canvas = document.getElementById('webgl-canvas');

  // ============================================
  // STATE
  // ============================================
  let scrollProgress = 0;
  let mouseX = 0, mouseY = 0;
  let targetMouseX = 0, targetMouseY = 0;
  let statsAnimated = false;
  let isLoaded = false;

  // ============================================
  // LENIS SMOOTH SCROLL (with fallback)
  // ============================================
  let lenis = null;
  try {
    if (typeof Lenis !== 'undefined') {
      lenis = new Lenis({
        duration: 1.2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        orientation: 'vertical',
        smoothWheel: true,
      });
      lenis.on('scroll', onLenisScroll);
    }
  } catch (e) {
    console.warn('Lenis not available, using native scroll.');
  }

  // Fallback: native scroll listener (always active as backup)
  window.addEventListener('scroll', () => {
    const totalScroll = document.documentElement.scrollHeight - window.innerHeight;
    scrollProgress = totalScroll > 0 ? window.scrollY / totalScroll : 0;

    if (scrollProgressBar) {
      scrollProgressBar.style.width = `${scrollProgress * 100}%`;
    }
    if (window.scrollY > 50) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
    if (scrollIndicator) {
      scrollIndicator.style.opacity = window.scrollY > 100 ? '0' : '1';
    }
    updateActiveNav(window.scrollY);
  }, { passive: true });

  function onLenisScroll({ scroll, limit }) {
    scrollProgress = scroll / limit;

    // Progress bar
    if (scrollProgressBar) {
      scrollProgressBar.style.width = `${scrollProgress * 100}%`;
    }

    // Navbar scroll state
    if (scroll > 50) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }

    // Hide scroll indicator
    if (scrollIndicator) {
      scrollIndicator.style.opacity = scroll > 100 ? '0' : '1';
    }

    // Update active nav
    updateActiveNav(scroll);
  }

  // ============================================
  // THREE.JS SCENE SETUP
  // ============================================
  let scene, camera, renderer;
  let equipmentGroup, particlesObj;
  let neonRedLight, neonBlueLight, spotLight;
  let clock;

  function initThree() {
    clock = new THREE.Clock();
    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050505, 0.035);

    // Camera
    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 2, 8);
    camera.lookAt(0, 0, 0);

    // Renderer
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      alpha: true,
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.outputEncoding = THREE.sRGBEncoding;

    // Lighting
    setupLights();

    // Objects
    createEquipment();
    createParticles();

    // Floor grid
    createFloorGrid();
  }

  // ---- Lighting ----
  function setupLights() {
    // Ambient
    const ambient = new THREE.AmbientLight(0xffffff, 0.08);
    scene.add(ambient);

    // Neon Red (left)
    neonRedLight = new THREE.PointLight(0xff2d55, 2.5, 15);
    neonRedLight.position.set(-5, 3, 2);
    scene.add(neonRedLight);

    // Neon Blue (right)
    neonBlueLight = new THREE.PointLight(0x0a84ff, 2.0, 15);
    neonBlueLight.position.set(5, 2, 3);
    scene.add(neonBlueLight);

    // Top spot
    spotLight = new THREE.SpotLight(0xffffff, 0.6, 20, Math.PI / 6, 0.5);
    spotLight.position.set(0, 8, 0);
    spotLight.target.position.set(0, 0, 0);
    scene.add(spotLight);
    scene.add(spotLight.target);

    // Subtle rim light
    const rimLight = new THREE.PointLight(0xffffff, 0.3, 12);
    rimLight.position.set(0, -2, 5);
    scene.add(rimLight);
  }

  // ---- Create 3D Gym Equipment ----
  function createEquipment() {
    equipmentGroup = new THREE.Group();

    // Material presets
    const metalMat = new THREE.MeshStandardMaterial({
      color: 0x888888, metalness: 0.9, roughness: 0.2,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x222222, metalness: 0.7, roughness: 0.4,
    });
    const rubberMat = new THREE.MeshStandardMaterial({
      color: 0x111111, metalness: 0.1, roughness: 0.8,
    });
    const redAccent = new THREE.MeshStandardMaterial({
      color: 0xC41E3A, metalness: 0.5, roughness: 0.3, emissive: 0xC41E3A, emissiveIntensity: 0.15,
    });

    // === DUMBBELL (left) ===
    const dumbbell = new THREE.Group();

    // Bar
    const dbBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 1.6, 16),
      metalMat
    );
    dbBar.rotation.z = Math.PI / 2;
    dumbbell.add(dbBar);

    // Grip
    const dbGrip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.5, 16),
      darkMat
    );
    dbGrip.rotation.z = Math.PI / 2;
    dumbbell.add(dbGrip);

    // Plates (each side)
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < 2; i++) {
        const plate = new THREE.Mesh(
          new THREE.CylinderGeometry(0.3, 0.3, 0.08, 24),
          rubberMat
        );
        plate.rotation.z = Math.PI / 2;
        plate.position.x = side * (0.6 + i * 0.12);
        dumbbell.add(plate);
      }
      // Red accent ring
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.015, 8, 32),
        redAccent
      );
      ring.rotation.y = Math.PI / 2;
      ring.position.x = side * 0.55;
      dumbbell.add(ring);
    }

    dumbbell.position.set(-2.5, 0.5, 0);
    dumbbell.rotation.set(0.2, 0.3, 0.1);
    equipmentGroup.add(dumbbell);
    dumbbell.userData = { floatOffset: 0, floatSpeed: 1.2, floatAmp: 0.3 };

    // === BARBELL (center) ===
    const barbell = new THREE.Group();

    // Long bar
    const bbBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 4.5, 16),
      metalMat
    );
    bbBar.rotation.z = Math.PI / 2;
    barbell.add(bbBar);

    // Plates (multiple sizes each side)
    const plateSizes = [0.5, 0.42, 0.35];
    for (let side = -1; side <= 1; side += 2) {
      plateSizes.forEach((size, i) => {
        const plate = new THREE.Mesh(
          new THREE.CylinderGeometry(size, size, 0.06, 32),
          i === 0 ? rubberMat : darkMat
        );
        plate.rotation.z = Math.PI / 2;
        plate.position.x = side * (1.8 + i * 0.1);
        barbell.add(plate);
      });
      // Collar
      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 0.12, 16),
        metalMat
      );
      collar.rotation.z = Math.PI / 2;
      collar.position.x = side * 1.65;
      barbell.add(collar);
    }

    barbell.position.set(0, -0.5, 1);
    barbell.rotation.set(-0.1, 0.5, 0.15);
    equipmentGroup.add(barbell);
    barbell.userData = { floatOffset: 1.5, floatSpeed: 0.8, floatAmp: 0.2 };

    // === KETTLEBELL (right) ===
    const kettlebell = new THREE.Group();

    // Body
    const kbBody = new THREE.Mesh(
      new THREE.SphereGeometry(0.35, 32, 32),
      darkMat
    );
    kettlebell.add(kbBody);

    // Handle
    const kbHandle = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.04, 12, 32, Math.PI),
      metalMat
    );
    kbHandle.position.y = 0.3;
    kbHandle.rotation.x = 0;
    kettlebell.add(kbHandle);

    // Flat bottom
    const kbBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 0.04, 24),
      darkMat
    );
    kbBase.position.y = -0.33;
    kettlebell.add(kbBase);

    // Red accent stripe
    const kbStripe = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.02, 8, 32),
      redAccent
    );
    kbStripe.rotation.x = Math.PI / 2;
    kbStripe.position.y = 0.05;
    kettlebell.add(kbStripe);

    kettlebell.position.set(2.5, 1, -0.5);
    kettlebell.rotation.set(0.3, -0.4, 0.2);
    equipmentGroup.add(kettlebell);
    kettlebell.userData = { floatOffset: 3, floatSpeed: 1.0, floatAmp: 0.35 };

    scene.add(equipmentGroup);
  }

  // ---- 3D Particle System ----
  function createParticles() {
    const count = 300;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 20;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 15;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 20;

      const t = Math.random();
      colors[i * 3] = 0.77 * (1 - t) + 0.04 * t;     // R
      colors[i * 3 + 1] = 0.12 * (1 - t) + 0.52 * t;  // G
      colors[i * 3 + 2] = 0.23 * (1 - t) + 0.96 * t;   // B
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: 0.03,
      vertexColors: true,
      transparent: true,
      opacity: 0.6,
      sizeAttenuation: true,
    });

    particlesObj = new THREE.Points(geometry, material);
    scene.add(particlesObj);
  }

  // ---- Floor Grid ----
  function createFloorGrid() {
    const gridHelper = new THREE.GridHelper(30, 30, 0x1a1a1a, 0x0d0d0d);
    gridHelper.position.y = -3;
    gridHelper.material.opacity = 0.3;
    gridHelper.material.transparent = true;
    scene.add(gridHelper);
  }

  // ============================================
  // ANIMATION LOOP
  // ============================================
  function animate(time) {
    if (lenis) lenis.raf(time);

    const elapsed = clock.getElapsedTime();

    // ---- Mouse smoothing ----
    mouseX += (targetMouseX - mouseX) * 0.05;
    mouseY += (targetMouseY - mouseY) * 0.05;

    // ---- Camera scroll-driven movement ----
    const cameraTargetY = 2 - scrollProgress * 3;
    const cameraTargetZ = 8 - scrollProgress * 3;
    const cameraRotX = scrollProgress * 0.3;
    camera.position.y += (cameraTargetY - camera.position.y) * 0.05;
    camera.position.z += (cameraTargetZ - camera.position.z) * 0.05;

    // Mouse influence on camera
    camera.position.x += (mouseX * 0.5 - camera.position.x) * 0.02;
    camera.rotation.x = -cameraRotX + mouseY * 0.1;
    camera.lookAt(0, cameraTargetY - 2, 0);

    // ---- Animate equipment ----
    if (equipmentGroup) {
      equipmentGroup.children.forEach((obj) => {
        const { floatOffset, floatSpeed, floatAmp } = obj.userData;
        if (floatOffset !== undefined) {
          const baseY = obj.position.y;
          obj.position.y += Math.sin(elapsed * floatSpeed + floatOffset) * 0.003 * floatAmp;
          obj.rotation.y += 0.003 + scrollProgress * 0.008;
          obj.rotation.x += Math.sin(elapsed * 0.5 + floatOffset) * 0.001;
        }
      });

      // Scroll-driven group rotation
      equipmentGroup.rotation.y = scrollProgress * Math.PI * 0.5 + Math.sin(elapsed * 0.2) * 0.05;
    }

    // ---- Animate particles ----
    if (particlesObj) {
      particlesObj.rotation.y = elapsed * 0.02 + scrollProgress * 0.5;
      particlesObj.rotation.x = Math.sin(elapsed * 0.1) * 0.02;
    }

    // ---- Dynamic lighting ----
    if (neonRedLight && neonBlueLight) {
      neonRedLight.intensity = 2.5 + Math.sin(elapsed * 1.5) * 0.5;
      neonBlueLight.intensity = 2.0 + Math.cos(elapsed * 1.2) * 0.4;

      // Shift colors based on scroll
      const redIntensity = 2.5 * (1 - scrollProgress * 0.3);
      const blueIntensity = 2.0 + scrollProgress * 1.5;
      neonRedLight.intensity = redIntensity + Math.sin(elapsed * 1.5) * 0.3;
      neonBlueLight.intensity = blueIntensity + Math.cos(elapsed * 1.2) * 0.3;

      // Move lights subtly
      neonRedLight.position.x = -5 + Math.sin(elapsed * 0.3) * 0.5;
      neonBlueLight.position.x = 5 + Math.cos(elapsed * 0.4) * 0.5;
    }

    // ---- Render ----
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }

  // ============================================
  // SCROLL REVEAL (IntersectionObserver)
  // ============================================
  function setupScrollReveal() {
    const revealElements = document.querySelectorAll('[data-reveal]');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          observer.unobserve(entry.target);

          // Stat counter trigger
          if (entry.target.closest('.stats-grid')) {
            animateStats();
          }
        }
      });
    }, { rootMargin: '0px 0px -80px 0px', threshold: 0.1 });

    revealElements.forEach(el => observer.observe(el));
  }

  // ============================================
  // STAT COUNTER ANIMATION
  // ============================================
  function animateStats() {
    if (statsAnimated) return;
    statsAnimated = true;
    const statNumbers = document.querySelectorAll('.stat-number');
    statNumbers.forEach(el => {
      const target = parseInt(el.dataset.target, 10);
      let current = 0;
      const increment = target / 60;
      const timer = setInterval(() => {
        current += increment;
        if (current >= target) {
          current = target;
          clearInterval(timer);
        }
        el.textContent = Math.round(current);
      }, 25);
    });
  }

  // ============================================
  // NAV ACTIVE STATE
  // ============================================
  function updateActiveNav(scrollY) {
    const sections = [
      { id: 'hero', el: document.getElementById('hero') },
      { id: 'training', el: document.getElementById('section-training') },
      { id: 'programs', el: document.getElementById('section-programs') },
      { id: 'transformation', el: document.getElementById('section-transformation') },
    ];

    let activeId = 'hero';
    sections.forEach(sec => {
      if (sec.el && scrollY >= sec.el.offsetTop - 200) {
        activeId = sec.id;
      }
    });

    navLinks.forEach(link => {
      if (link.dataset.section === activeId) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });
  }

  // ============================================
  // MOBILE MENU
  // ============================================
  function toggleMobileMenu() {
    navHamburger.classList.toggle('active');
    mobileMenu.classList.toggle('active');
    document.body.style.overflow = mobileMenu.classList.contains('active') ? 'hidden' : '';
  }

  if (navHamburger) {
    navHamburger.addEventListener('click', toggleMobileMenu);
  }
  mobileLinks.forEach(link => {
    link.addEventListener('click', () => {
      if (mobileMenu.classList.contains('active')) toggleMobileMenu();
    });
  });

  // ============================================
  // MOUSE TRACKING
  // ============================================
  function onMouseMove(e) {
    // Normalize to -1 to 1
    targetMouseX = (e.clientX / window.innerWidth) * 2 - 1;
    targetMouseY = (e.clientY / window.innerHeight) * 2 - 1;

    if (cursorGlow) {
      cursorGlow.style.left = `${e.clientX}px`;
      cursorGlow.style.top = `${e.clientY}px`;
    }
  }

  // ============================================
  // RESIZE HANDLER
  // ============================================
  function onResize() {
    if (camera && renderer) {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    }
  }

  // ============================================
  // SMOOTH SCROLL FOR ANCHORS
  // ============================================
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const href = this.getAttribute('href');
      if (href === '#') return;
      e.preventDefault();
      const target = document.querySelector(href);
      if (target) {
        lenis.scrollTo(target, { offset: -60 });
      }
    });
  });

  // ============================================
  // PRELOADER
  // ============================================
  function hidePreloader() {
    setTimeout(() => {
      preloader.classList.add('hidden');
      navbar.classList.add('visible');
      isLoaded = true;
    }, 1200);
  }

  // ============================================
  // INIT
  // ============================================
  function init() {
    hidePreloader();
    initThree();
    setupScrollReveal();

    window.addEventListener('resize', onResize);
    window.addEventListener('mousemove', onMouseMove, { passive: true });

    requestAnimationFrame(animate);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
