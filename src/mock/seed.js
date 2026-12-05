// 确定性伪随机数（mulberry32），保证每次加载生成一致的演示数据
export function mulberry32(seed) {
  let a = seed >>> 0
  return function () {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function pick(rnd, arr) {
  return arr[Math.floor(rnd() * arr.length)]
}

export function shuffle(rnd, arr) {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function intBetween(rnd, min, max) {
  return min + Math.floor(rnd() * (max - min + 1))
}

// 演示用弱哈希：真实系统必须由后端使用 BCrypt/Argon2 处理口令
export function demoHash(text) {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return 'demo$' + h.toString(16)
}
