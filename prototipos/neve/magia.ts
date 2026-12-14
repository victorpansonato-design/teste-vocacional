import { Run, clamp, choices, lerp, smooth, PI, sin, cos } from './run.ts'

// The emblem travels out of the selected orb. Timings all use the same clock as Lia.
export function magic() {
  const stage = document.createElement('div')
  stage.id = 'magic'
  stage.hidden = true
  stage.setAttribute('aria-hidden', 'true')
  const stars = Array.from({ length: 17 }, () => '<i></i>').join('')
  stage.innerHTML = `<div class="patch"></div><svg viewBox="-200 -200 400 400"><g transform="rotate(-18)">
    <path d="M-160 -20 C-245 80 82 82 169 -41 Q204 -97 95 -84 Q181 -93 173 -49 C134 67 -232 118 -160 -20" fill="white"/>
    <path d="M-82 90 C62 95 200 -34 151 -68 C234 -28 61 115 -82 90" fill="currentColor"/>
    <path d="M-174 9 Q-126 106 147 -2 Q-86 139 -174 9" fill="currentColor"/>
  </g></svg>${stars}`
  document.querySelector('main')!.append(stage)
  const pin = stage.querySelector('div')!,
    arc = stage.querySelector('svg')!
  const specks = Array.from(stage.querySelectorAll('i'))
  let cx = 0.5,
    cy = 0.6
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  return {
    from(el: HTMLElement, pick: number) {
      const rect = el.getBoundingClientRect(),
        area = stage.parentElement!.getBoundingClientRect()
      cx = (rect.x + rect.width / 2 - area.x) / area.width
      cy = (rect.y + rect.height / 2 - area.y) / area.height
      pin.style.setProperty('--index', String(pick))
      stage.style.color = choices[pick].color
      stage.style.setProperty('--accent', choices[pick].light)
    },
    draw(r: Run) {
      const t = r.t - 16
      stage.hidden = r.pick < 0 || t < 0 || t > 1.59 || motion.matches
      if (stage.hidden) return
      const { clientWidth: innerWidth, clientHeight: innerHeight } = stage
      const p = smooth(t, 0, 0.54),
        a = clamp((t - 0.37) / 0.87),
        size = Math.min(innerWidth, innerHeight * 0.76)
      const centerX = innerWidth * 0.5
      const centerY = innerHeight * (0.315 + 0.106 * smooth(t, 0, 0.76))
      pin.style.transform = `translate(${lerp(cx * innerWidth, centerX, p)}px,${lerp(cy * innerHeight, centerY, p) - 0.15 * size * sin(PI * p)}px) translate(-50%,-50%) rotate(${p * 360 - 16}deg) scale(${(1 + 0.47 * sin(PI * p)) * (1 - smooth(p, 0.81, 1))})`
      arc.style.transform = `translate(${centerX}px,${centerY}px) translate(-50%,-50%) rotate(${-95 * a}deg) scale(${0.36 + 1.03 * a})`
      arc.style.opacity = String(sin(a * PI) ** 1.5 * (1 - smooth(t, 0.5, 0.86)))
      specks.forEach((star, i) => {
        const phase = i * 2.4 + 0.5 * sin(PI * a)
        const k = clamp((t - 0.45 - 0.03 * (i % 6)) / 0.91)
        const rad = (0.17 + 0.33 * k) * size
        const scale =
          (0.52 + 0.4 * (i % 4)) * sin(PI * k) * (sin(phase) < -0.27 && Math.abs(cos(phase)) < 0.62 ? 0 : 1)
        star.style.transform = `translate(${centerX + cos(phase) * rad}px,${centerY + sin(phase) * rad * 0.86}px) rotate(${260 * k}deg) scale(${scale})`
      })
    },
  }
}
