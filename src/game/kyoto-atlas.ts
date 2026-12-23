import * as THREE from 'three';

// Monochrome surfaces are tinted by vertex colours. All details, including the
// shop names, share one mipmapped atlas so a street segment is one draw call.
export const surface = {
  flat: 0,
  plaster: 1,
  cedar: 2,
  stone: 3,
  glass: 4,
  roof: 5,
  paint: 6,
  lantern: 7,
  shop: 8,
  drape: 18,
  tower: 28,
  plaque: 29,
  wall: 30,
  screen: 31,
  stucco: 32,
  board: 33,
  slats: 34,
  bronze: 35,
  offering: 36,
};

export function randomSource(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function kyotoAtlas(): THREE.CanvasTexture {
  const size = 256;
  const image = document.createElement('canvas');
  image.width = size * 8;
  image.height = size * 5;
  const g = image.getContext('2d', { willReadFrequently: true })!;
  const random = randomSource(612);
  const rect = (x: number, y: number, w: number, h: number, fill: string) => {
    g.fillStyle = fill;
    g.fillRect(x, y, w, h);
  };
  const shade = (intensity: number) => {
    const gradient = g.createLinearGradient(0, 0, 0, 256);
    gradient.addColorStop(0, 'rgba(20,14,10,' + intensity + ')');
    gradient.addColorStop(0.24, 'rgba(15,8,5,0.02)');
    gradient.addColorStop(0.74, 'rgba(15,8,5,0.01)');
    gradient.addColorStop(1, 'rgba(22,18,16,' + intensity * 0.74 + ')');
    g.fillStyle = gradient;
    g.fillRect(0, 0, 256, 256);
  };
  const vertical = (word: string, ink: string, width: number) => {
    g.save();
    g.translate(128, 129);
    g.scale(width / 100, 2.16 / word.length);
    g.fillStyle = ink;
    g.font = 'bold 98px "Yu Mincho", "Hiragino Mincho ProN", "DFKai-SB", serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    [...word].forEach((glyph, i) => g.fillText(glyph, 0, (i + 0.5 - word.length / 2) * 100));
    g.restore();
  };
  const names = ['抹茶', '京料理', '甘味処', '蕎麦', 'お茶', '京菓子', '旅館', '京漬物', '陶器', '稲荷茶屋'];
  for (let tile = 0; tile < 40; tile++) {
    g.save();
    g.translate((tile % 8) * size, Math.floor(tile / 8) * size);
    g.beginPath();
    g.rect(0, 0, size, size);
    g.clip();
    rect(0, 0, 256, 256, '#fff');
    if (tile === surface.plaster || tile === surface.stucco) {
      for (let i = 0; i < 640; i++) {
        rect(random() * 256, random() * 256, 1 + random() * 14, 1 + random() * 8, 'rgba(55,37,18,.035)');
      }
      for (let i = 0; i < 50; i++) {
        rect(random() * 256, 0, random() * 4, 256 * random() ** 4, 'rgba(58,41,25,.07)');
      }
      shade(tile === surface.plaster ? 0.54 : 0.18);
    } else if (tile === surface.cedar || tile === surface.board) {
      for (let i = 0; i < 350; i++) {
        const x = random() * 256;
        const y = random() * 256;
        g.beginPath();
        g.moveTo(x, y);
        g.bezierCurveTo(x + 6, y + 15, x - 9, y + 45, x + 2, y + 110);
        g.strokeStyle = 'rgba(44,19,10,' + random() * 0.32 + ')';
        g.lineWidth = random() * 3;
        g.stroke();
      }
      if (tile === surface.board) {
        for (let x = 0; x < 256; x += 16) {
          rect(x, 0, 16, 256, 'rgba(39,12,6,' + random() * 0.24 + ')');
          rect(x, 0, 1.8, 256, 'rgba(24,15,12,.64)');
          rect(x + 2, 0, 1, 256, 'rgba(255,238,210,.8)');
        }
      }
      shade(0.31);
    } else if (tile === surface.stone || tile === surface.wall) {
      rect(0, 0, 256, 256, '#686563');
      const rows = tile === surface.wall ? 7 : 3;
      for (let row = 0; row < rows; row++) {
        let x = row % 2 ? -28 : -12;
        while (x < 256) {
          const w = 36 + random() * 34;
          g.fillStyle = 'hsl(35,5%,' + (67 + random() * 31) + '%)';
          g.beginPath();
          g.roundRect(x, (row * size) / rows, w - 1.3, size / rows - 2, random() * 5);
          g.fill();
          rect(x + 3, (row * size) / rows, w - 7, 2, '#faf9ed');
          rect(x + 2, ((row + 1) * size) / rows - 5, w - 5, 3, '#0003');
          x += w;
        }
      }
      shade(0.32);
    } else if (tile === surface.glass || tile === surface.tower || tile === surface.screen) {
      const sky = g.createLinearGradient(0, 16, 0, 222);
      sky.addColorStop(0, '#48454b');
      sky.addColorStop(0.19, '#739298');
      sky.addColorStop(0.45, '#aac0bd');
      sky.addColorStop(0.49, '#5f6666');
      sky.addColorStop(0.84, '#322d2e');
      sky.addColorStop(1, '#413736');
      g.fillStyle = sky;
      g.fillRect(0, 0, 256, 256);
      const w = tile === surface.tower ? 16 : 64;
      for (let x = 0; x < 256; x += w) {
        rect(x, 0, w, 256, 'rgba(37,25,20,' + random() * 0.48 + ')');
        rect(x, 0, 2, 256, '#1f211fc9');
        rect(x + 2, 0, 1.5, 256, '#fef2dc65');
        if (tile === surface.screen || random() > 0.72) {
          rect(x + 3, 9, w - 6, 239, 'rgba(255,209,148,' + (0.45 + random() * 0.46) + ')');
        }
      }
      if (tile === surface.screen) {
        for (let y = 0; y < 256; y += 32) rect(0, y, 256, 2.7, '#322621');
      }
      shade(0.64);
    } else if (tile === surface.roof || tile === surface.slats) {
      for (let x = 0; x < 256; x += 8) {
        rect(x, 0, 8, 256, '#797d85');
        rect(x + 2, 0, 5, 256, '#b3b5b3');
        rect(x + 3, 0, 2, 256, '#eeece5');
        rect(x + 6, 0, 2, 256, '#565953');
        rect(x, 0, 8, 256, 'rgba(40,31,28,' + random() * 0.19 + ')');
      }
      if (tile === surface.roof) {
        for (let y = 4; y < 256; y += 17) {
          rect(0, y, 256, 3, '#171d2466');
          rect(0, y + 3, 256, 2, '#f1e6cf3a');
        }
      }
    } else if (tile === surface.paint) {
      for (let j = 0; j < 236; j++) {
        const width = 0.5 + random() * 4.7;
        const color = 'rgba(70,42,28,' + random() * 0.093 + ')';
        rect(random() * 256, random() * 256 - 80, width, random() * 174, color);
      }
      shade(0.21);
    } else if (tile === surface.lantern) {
      rect(0, 0, 256, 256, '#ff491c');
      for (let i = 0; i < 256; i += 13) {
        rect(0, i, 256, 2, '#8b2c1a');
        rect(0, i + 3, 256, 2, '#ff7139');
      }
      vertical('京', '#271612', 71);
      shade(0.46);
    } else if ((tile >= surface.shop && tile < surface.drape) || tile === surface.plaque) {
      const dark = tile % 3 === 1 || tile === surface.plaque;
      const ink = dark ? '#ffebbd' : '#352118';
      rect(0, 0, size, size, dark ? '#33211d' : '#ffdea7');
      for (let i = 0; i < 100; i++) rect(random() * 256, 0, random() * 3, 256, '#733f2014');
      g.strokeStyle = ink;
      g.lineWidth = 3;
      g.strokeRect(13, 8, 230, 240);
      vertical(tile === surface.plaque ? '稲荷大神' : names[tile - surface.shop], ink, 167);
      rect(182, 219, 26, 15, '#b43220');
    } else if (tile >= surface.drape && tile < surface.tower) {
      const colors = [
        '#374d3d',
        '#263849',
        '#883022',
        '#324451',
        '#5c6852',
        '#7f3430',
        '#5a423d',
        '#e1ce9d',
        '#343849',
        '#c43118',
      ];
      rect(0, 0, size, size, colors[tile - surface.drape]);
      const ink = tile === surface.drape + 7 ? '#443320' : '#ffefd5';
      g.strokeStyle = ink;
      g.lineWidth = 6;
      g.beginPath();
      g.arc(128, 130, 81, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = ink;
      for (let j = 0; j < 3 + (tile % 6); j++) {
        g.save();
        g.translate(128, 130);
        g.rotate((j * Math.PI * 2) / (3 + (tile % 6)));
        g.beginPath();
        g.ellipse(0, 41, 15, 26, 0.3, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      for (let x = 0; x < 256; x += 13) {
        rect(x, 0, 6, 256, 'rgba(19,13,12,' + random() * 0.13 + ')');
      }
      shade(0.31);
    } else if (tile === surface.bronze) {
      for (let y = 0; y < 256; y += 24) rect(0, y, 256, 4, '#75685355');
      shade(0.32);
    } else if (tile === surface.offering) {
      rect(0, 0, 256, 256, '#fa4720');
      vertical('奉納', '#241815', 157);
    }
    g.restore();
  }
  const pixels = g.getImageData(0, 0, image.width, image.height);
  const data = pixels.data;
  for (let tile = 1; tile <= surface.offering; tile++) {
    const left = (tile % 8) * size;
    const top = Math.floor(tile / 8) * size;
    const strength = tile === surface.wall || tile === surface.stone ? 50 : 21;
    for (let y = top; y < top + size; y++) {
      let i = 4 * (y * image.width + left);
      for (let x = 0; x < size; x++, i += 4) {
        const grain = (random() - 0.48) * strength;
        data[i] += grain;
        data[i + 1] += grain;
        data[i + 2] += grain;
      }
    }
  }
  g.putImageData(pixels, 0, 0);
  const texture = new THREE.CanvasTexture(image);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
