// =====================
// theme.js — тёмная тема и кастомный курсор
// =====================

document.addEventListener('DOMContentLoaded', function () {

  // ---- Тёмная тема ----
  const themeToggle = document.getElementById('themeToggle');
  const themeIcon = themeToggle.querySelector('i');

  // Применяем сохранённую тему при загрузке
  const savedTheme = localStorage.getItem('taskboard_theme') || 'light';
  applyTheme(savedTheme);

  themeToggle.addEventListener('click', function () {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    localStorage.setItem('taskboard_theme', next);
  });

  function applyTheme(theme) {
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
      themeIcon.className = 'fa-solid fa-sun';
    } else {
      document.documentElement.removeAttribute('data-theme');
      themeIcon.className = 'fa-solid fa-moon';
    }
  }

  // ---- Кастомный курсор ----
  const dot = document.getElementById('cursorDot');
  const ring = document.getElementById('cursorRing');

  // Только для устройств с мышью (на телефонах курсор скрыт через CSS)
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {

    let ringX = 0, ringY = 0;
    let mouseX = 0, mouseY = 0;

    document.addEventListener('mousemove', function (e) {
      mouseX = e.clientX;
      mouseY = e.clientY;
      // Точка следует мгновенно
      dot.style.left = mouseX + 'px';
      dot.style.top = mouseY + 'px';
    });

    // Кольцо плавно "догоняет" точку — анимационный цикл
    function animateRing() {
      ringX += (mouseX - ringX) * 0.15;
      ringY += (mouseY - ringY) * 0.15;
      ring.style.left = ringX + 'px';
      ring.style.top = ringY + 'px';
      requestAnimationFrame(animateRing);
    }
    animateRing();

    // Увеличиваем кольцо над кликабельными элементами
    const hoverTargets = 'a, button, input, select, textarea, .task-card';
    document.addEventListener('mouseover', function (e) {
      if (e.target.closest(hoverTargets)) {
        ring.classList.add('cursor-ring--hover');
      }
    });
    document.addEventListener('mouseout', function (e) {
      if (e.target.closest(hoverTargets)) {
        ring.classList.remove('cursor-ring--hover');
      }
    });
  }
});
