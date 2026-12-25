/** Canvas glow and distance fog. */
export function glow(c: CanvasRenderingContext2D, color: string, draw: () => void, blur = 12): void {
  c.save();
  c.shadowColor = c.fillStyle = c.strokeStyle = color;
  c.shadowBlur = blur;
  draw();
  c.restore();
}

export function fog(c: CanvasRenderingContext2D, x: number, top: number, w: number, h: number): void {
  const g = c.createLinearGradient(0, top, 0, top + h);
  g.addColorStop(0, 'rgba(255,138,101,0)');
  g.addColorStop(1, 'rgba(116,110,160,.55)');
  c.fillStyle = g;
  c.fillRect(x, top, w, h);
}
