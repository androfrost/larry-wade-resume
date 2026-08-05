const btn = document.getElementById('themeSwitcher');
const root = document.documentElement;

let currentTheme = 'default';

btn.addEventListener('click', () => {
  if (currentTheme === 'default') {
    root.classList.remove('random');
    root.classList.add('magical');
    currentTheme = 'magical';
    btn.textContent = "Switch to Random Theme";

  } else if (currentTheme === 'magical') {
    root.classList.remove('magical');
    root.classList.add('random');
    currentTheme = 'random';
    btn.textContent = "Switch to Default Theme";

  } else {
    root.classList.remove('random');
    currentTheme = 'default';
    btn.textContent = "Switch to Magical Theme";
  }
});
