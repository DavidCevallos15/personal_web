/** Dibuja el tejido de paja toquilla (hebras por encima y por debajo) y lo deja en `--tejido`. */
export function mountWeave() {
  const n = 48, half = n / 2;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = n;
  const g = canvas.getContext('2d');
  if (!g?.roundRect) return;
  g.fillStyle = '#b08f55';
  g.fillRect(0, 0, n, n);
  const strand = (x: number, y: number, across: boolean, tone: string) => {
    const w = across ? half + 6 : half - 3, h = across ? half - 3 : half + 6;
    const px = across ? x - 3 : x + 1.5, py = across ? y + 1.5 : y - 3;
    const shade = across ? g.createLinearGradient(0, py, 0, py + h) : g.createLinearGradient(px, 0, px + w, 0);
    shade.addColorStop(0, '#d3b57a');
    shade.addColorStop(0.28, tone);
    shade.addColorStop(0.66, '#f3e2b8');
    shade.addColorStop(1, '#c7a569');
    g.fillStyle = shade;
    g.beginPath();
    g.roundRect(px, py, w, h, 5);
    g.fill();
  };
  strand(0, 0, true, '#fffaea');
  strand(half, half, true, '#fdf4da');
  strand(half, 0, false, '#fff7e2');
  strand(0, half, false, '#fbf0d2');
  document.documentElement.style.setProperty('--tejido', `url(${canvas.toDataURL()})`);
}
