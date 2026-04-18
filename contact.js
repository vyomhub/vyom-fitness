/* ============================================
   VYOM FITNESS — CONTACT PAGE SCRIPT
   Lightweight Three.js particles + Form handling
   ============================================ */

(function () {
  'use strict';

  const navbar = document.getElementById('navbar');
  const navHamburger = document.getElementById('nav-hamburger');
  const mobileMenu = document.getElementById('mobile-menu');
  const mobileLinks = document.querySelectorAll('.mobile-link');
  const cursorGlow = document.getElementById('cursor-glow');
  const canvas = document.getElementById('webgl-canvas');
  const contactForm = document.getElementById('contact-form');
  const formSuccess = document.getElementById('form-success');

  // ============================================
  // THREE.JS — PARTICLES ONLY (lightweight)
  // ============================================
  let scene, camera, renderer, particlesObj, clock;
  let mouseX = 0, mouseY = 0;
  let targetMouseX = 0, targetMouseY = 0;

  function initThree() {
    clock = new THREE.Clock();
    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050505, 0.04);

    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0, 6);

    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;

    // Lights
    const neonRed = new THREE.PointLight(0xff2d55, 1.5, 15);
    neonRed.position.set(-4, 3, 2);
    scene.add(neonRed);

    const neonBlue = new THREE.PointLight(0x0a84ff, 1.2, 15);
    neonBlue.position.set(4, -2, 3);
    scene.add(neonBlue);

    scene.add(new THREE.AmbientLight(0xffffff, 0.05));

    // Particles
    const count = 200;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const cols = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 18;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 14;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 18;
      const t = Math.random();
      cols[i * 3] = 0.77 * (1 - t) + 0.04 * t;
      cols[i * 3 + 1] = 0.12 * (1 - t) + 0.52 * t;
      cols[i * 3 + 2] = 0.23 * (1 - t) + 0.96 * t;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));

    particlesObj = new THREE.Points(geo, new THREE.PointsMaterial({
      size: 0.03, vertexColors: true, transparent: true, opacity: 0.5, sizeAttenuation: true,
    }));
    scene.add(particlesObj);

    // Grid
    const grid = new THREE.GridHelper(30, 30, 0x1a1a1a, 0x0d0d0d);
    grid.position.y = -4;
    grid.material.opacity = 0.2;
    grid.material.transparent = true;
    scene.add(grid);
  }

  function animate(time) {
    const elapsed = clock.getElapsedTime();

    mouseX += (targetMouseX - mouseX) * 0.05;
    mouseY += (targetMouseY - mouseY) * 0.05;

    camera.position.x = mouseX * 0.3;
    camera.position.y = mouseY * 0.2;
    camera.lookAt(0, 0, 0);

    if (particlesObj) {
      particlesObj.rotation.y = elapsed * 0.03;
      particlesObj.rotation.x = Math.sin(elapsed * 0.1) * 0.02;
    }

    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }

  // ============================================
  // SCROLL REVEAL
  // ============================================
  function setupScrollReveal() {
    const revealElements = document.querySelectorAll('[data-reveal]');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -60px 0px', threshold: 0.1 });
    revealElements.forEach(el => observer.observe(el));
  }

  // ============================================
  // FORM HANDLING
  // ============================================
  function setupForm() {
    if (!contactForm) return;

    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();

      // Validate
      const name = document.getElementById('name');
      const email = document.getElementById('email');
      let valid = true;

      // Reset styles
      [name, email].forEach(input => {
        input.style.borderColor = '';
      });

      if (!name.value.trim()) {
        name.style.borderColor = 'var(--accent-red)';
        name.focus();
        valid = false;
      }

      if (!email.value.trim() || !email.value.includes('@')) {
        email.style.borderColor = 'var(--accent-red)';
        if (valid) email.focus();
        valid = false;
      }

      if (!valid) return;

      // Simulate submission
      const btn = document.getElementById('btn-submit');
      btn.innerHTML = '<span>Sending...</span>';
      btn.disabled = true;

      setTimeout(() => {
        contactForm.style.display = 'none';
        formSuccess.classList.add('active');
      }, 1500);
    });

    // Focus effects
    document.querySelectorAll('.form-input, .form-select, .form-textarea').forEach(input => {
      input.addEventListener('focus', function () {
        this.style.borderColor = 'var(--accent-red)';
      });
      input.addEventListener('blur', function () {
        this.style.borderColor = '';
      });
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
  window.addEventListener('mousemove', (e) => {
    targetMouseX = (e.clientX / window.innerWidth) * 2 - 1;
    targetMouseY = -(e.clientY / window.innerHeight) * 2 + 1;
    if (cursorGlow) {
      cursorGlow.style.left = `${e.clientX}px`;
      cursorGlow.style.top = `${e.clientY}px`;
    }
  }, { passive: true });

  // ============================================
  // RESIZE
  // ============================================
  window.addEventListener('resize', () => {
    if (camera && renderer) {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    }
  });

  // ============================================
  // NAVBAR SCROLL
  // ============================================
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  }, { passive: true });

  // ============================================
  // INIT
  // ============================================
  function init() {
    initThree();
    setupScrollReveal();
    setupForm();
    requestAnimationFrame(animate);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
