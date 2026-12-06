// Winter Wishes: December 1–January 7 (local visitor date, same as the existing site).
const today = new Date();
const isWinter = today.getMonth() === 11 || (today.getMonth() === 0 && today.getDate() <= 7);
if (isWinter) {
  document.documentElement.classList.add('winter');
  const seasonalStyle = document.createElement('link');
  seasonalStyle.rel = 'stylesheet';
  seasonalStyle.href = new URL('winter-polish.css?v=3', document.currentScript.src).href;
  document.head.appendChild(seasonalStyle);
  document.querySelectorAll('.board-top, .board-bottom').forEach(board => {
    for (const side of ['left', 'right']) {
      const frost = document.createElement('span');
      frost.className = `winter-leaf-frost winter-frost-${side}`;
      frost.setAttribute('aria-hidden', 'true');
      board.appendChild(frost);
    }
  });
}
const layer = document.querySelector('.ambient-petals');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isSmallScreen = window.innerWidth <= 620;
if (layer && !reduceMotion) {
  if (isWinter) {
    const snowCount = isSmallScreen ? 22 : 38;
    const count = snowCount + (isSmallScreen ? 12 : 24);
    for (let index = 0; index < count; index++) {
      const bloom = document.createElement('span');
      const petal = index >= snowCount;
      bloom.className = petal ? 'winter-petal' : 'winter-flake';
      bloom.style.left = `${(index * 37 + 4) % 99}%`;
      bloom.style.setProperty('--flake-size', `${petal ? 13 + (index * 7) % 14 : 2 + index % 4}px`);
      bloom.style.setProperty('--flake-opacity', (petal ? .48 + (index % 4) * .07 : .40 + (index % 5) * .065).toFixed(2));
      bloom.style.setProperty('--duration', `${petal ? 29 + (index * 7) % 17 : 19 + (index * 7) % 17}s`);
      bloom.style.setProperty('--delay', `-${(index * 13) % 35}s`);
      bloom.style.setProperty('--mid-x', `${(index * 17) % 47 - 23}px`);
      bloom.style.setProperty('--end-x', `${(index * 23) % 69 - 34}px`);
      layer.appendChild(bloom);
    }
  } else {
    for (let index = 0; index < 60; index++) {
      const bloom = document.createElement('span');
      const size = isSmallScreen ? 8 + (index * 5) % 10 : 11 + (index * 7) % 18;
      bloom.className = 'floating-bloom';
      bloom.style.left = `${(index * 37 + 4) % 99}%`;
      bloom.style.width = `${size}px`;
      bloom.style.opacity = (0.14 + (index * 7) % 21 / 100).toFixed(2);
      bloom.style.setProperty('--duration', `${38 + (index * 11) % 19}s`);
      bloom.style.setProperty('--delay', `-${(index * 13) % 52}s`);
      bloom.style.setProperty('--mid-x', `${(index * 17) % 51 - 25}px`);
      bloom.style.setProperty('--end-x', `${(index * 23) % 31 - 15}px`);
      layer.appendChild(bloom);
    }
  }
}
