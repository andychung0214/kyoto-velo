const fullHD = 1920 * 1080;
const desktopPixels = [fullHD, fullHD, fullHD, 1600 * 900, 1280 * 720];
const mobilePixels = [640000, 365000];

export function compactScreen(width: number, height: number) {
  return width < 700 || (height < 600 && width < 980);
}

// 自動模式先減少動態陰影與遠景，再縮小繪圖緩衝區。獨立控制手機的像素預算。
export function graphicsPlan(width: number, height: number, dpr: number, quality: number, level: number) {
  const mobile = compactScreen(width, height);
  const high = quality === 2;
  const fast = quality === 1;
  const step = fast ? 4 : high ? 0 : level;
  const low = mobile ? !high : step >= 2;
  const pixels = high ? 3200000 : mobile ? mobilePixels[step === 4 && !fast ? 1 : 0] : desktopPixels[step];
  return {
    ratio: Math.min(dpr, Math.sqrt(pixels / (width * height))),
    low,
    shadows: !low && step === 0,
    particles: low ? 78 : step === 0 ? 220 : 135,
  };
}

export class FrameBudget {
  level = 0;
  private samples = 0;
  private duration = 0;
  private healthy = 0;
  private slow = 0;

  reset() {
    this.level = this.samples = this.duration = this.healthy = this.slow = 0;
  }

  sample(dt: number, mobile: boolean) {
    if (dt <= 0) return false;
    this.samples++;
    this.duration += Math.min(0.12, dt);
    if (this.duration < 0.85 || this.samples < 9) return false;
    const mean = this.duration / this.samples;
    this.samples = this.duration = 0;
    const previous = this.level;
    const threshold = mobile ? 0.026 : [0.022, 0.024, 0.031, 0.034, Infinity][this.level];
    this.healthy = mean < 0.0185 ? this.healthy + 1 : 0;
    this.slow = mean > threshold ? this.slow + 1 : 0;
    if (mobile) {
      if (this.slow >= 2 || mean > 0.044) this.level = 4;
      else if (this.healthy >= 7) this.level = 0;
    } else if (this.slow >= 2 || (this.slow && mean > 0.044)) {
      this.level = Math.min(4, this.level + (mean > 0.044 && this.level === 0 ? 2 : 1));
    } else if (this.healthy >= 7) this.level = Math.max(0, this.level - 1);
    if (previous === this.level) return false;
    this.healthy = this.slow = 0;
    return true;
  }
}
