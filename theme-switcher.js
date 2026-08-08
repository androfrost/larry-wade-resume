const root = document.documentElement;
const themeKey = 'currentTheme';

window.currentTheme = localStorage.getItem(themeKey) || 'default';

function applyTheme(theme) {
  root.classList.remove('magical', 'lcars', 'default');

  if (theme === 'magical') {
    root.classList.add('magical');
  } else if (theme === 'lcars') {
    root.classList.add('lcars');
  } else {
    root.classList.add('default');
    theme = 'default';
  }

  window.currentTheme = theme;
  localStorage.setItem(themeKey, theme);
}

function updateThemeSelector() {
  const selector = document.getElementById('themeSelector');
  if (!selector) return;

  selector.value = window.currentTheme;
  selector.addEventListener('change', () => {
    applyTheme(selector.value);
  });
}

function initTheme() {
  applyTheme(window.currentTheme);
  updateThemeSelector();
}

document.addEventListener('DOMContentLoaded', initTheme);
document.addEventListener('navbar-loaded', initTheme);
