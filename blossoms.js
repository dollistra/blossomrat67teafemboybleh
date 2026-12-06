// Christmas: 1 December to 7 January the petals turn to snow (styles.css, .winter)
const today = new Date();
const isWinter = today.getMonth() === 11 || (today.getMonth() === 0 && today.getDate() <= 7);
if (isWinter) {
  document.documentElement.classList.add("winter");
}

const layer = document.querySelector(".ambient-petals");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (layer && !reduceMotion) {
  for (let index = 0; index < 60; index += 1) {
    const bloom = document.createElement("span");
    const isSmallScreen = window.innerWidth <= 620;
    const size = isSmallScreen
      ? 8 + ((index * 5) % 10)
      : 11 + ((index * 7) % 18);

    bloom.className = index % 4 === 3 ? "floating-bloom" : "floating-bloom snowflake";
    bloom.style.left = String((index * 37 + 4) % 99) + "%";
    bloom.style.width = String(size) + "px";
    bloom.style.opacity = (0.14 + ((index * 7) % 21) / 100 + (isWinter && index % 4 !== 3 ? 0.3 : 0)).toFixed(2);
    bloom.style.setProperty("--duration", String(38 + ((index * 11) % 19)) + "s");
    bloom.style.setProperty("--delay", "-" + String((index * 13) % 52) + "s");
    bloom.style.setProperty("--mid-x", String(((index * 17) % 51) - 25) + "px");
    bloom.style.setProperty("--end-x", String(((index * 23) % 31) - 15) + "px");
    layer.appendChild(bloom);
  }
}
