import * as T from 'three'
import { makeModels } from './model'

const mix = T.MathUtils.lerp
const smooth = (p: number) => T.MathUtils.smoothstep(p, 0, 1)

export function start(canvas: HTMLCanvasElement, stops: HTMLElement[], fallback: () => void) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const { scene, town, van, parcel, pin } = makeModels()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 80)
  const sun = new T.DirectionalLight('#fff1dd', 2.15)
  sun.position.set(-5, 10, 6)
  sun.castShadow = true
  sun.shadow.mapSize.set(1536, 1536)
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 0.1, far: 30 })
  sun.shadow.normalBias = 0.022
  sun.shadow.bias = -0.00025
  sun.shadow.radius = 3
  scene.add(new T.HemisphereLight('#fffaff', '#e1c2fc', 1.88), sun)
  const fill = new T.DirectionalLight('#dfedff', 0.74)
  fill.position.set(6, 4, -3)
  scene.add(fill)

  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const signal = new AbortController()
  let width = 1,
    height = 1,
    frame = 0,
    last = 0
  let step = 0,
    goal = 0,
    tilt = 0,
    yaw = 0,
    targetX = 0,
    targetY = 0,
    turn = 0,
    spin = 0,
    size = 1,
    scale = 1
  let drag: number | undefined,
    origin = 0,
    active = true
  const points = [
    // focus x, y, z, frame width, azimuth, elevation, van x
    [0, 1.28, 0, 15.98, 0.59, 0.56, -1.29],
    [-1.72, 1.68, 1.4, 7.48, 0.39, 0.45, -1.29],
    [1.41, 0.94, 2.36, 7.45, 0.83, 0.54, 1.43],
    [3.93, 1.56, 1.2, 8.38, 0.27, 0.59, 3.53],
    [0, 0, 0, 3.98, 0.62, 0.36, 4.14],
  ]
  function wake() {
    if (active && !frame) frame = requestAnimationFrame(draw)
  }
  function draw(t: number) {
    frame = 0
    const k = motion.matches ? 1 : 1 - Math.exp(-Math.min(55, t - last) / 89)
    last = t
    step = motion.matches ? Math.round(goal) : mix(step, goal, k)
    yaw = mix(yaw, targetX, k)
    tilt = mix(tilt, targetY, k)
    spin = mix(spin, turn, k)
    scale = mix(scale, size, k)
    const s = Math.min(3, Math.floor(step)),
      blend = smooth(step - s)
    const [x, y, z, span, angle, elevation, position] = points[s].map((v, i) =>
      mix(v, points[s + 1][i], blend),
    )
    const morph = smooth(step - 3)
    canvas.parentElement!.classList.toggle('closeup', step > 0.29 && step < 3.77)
    town.visible = morph < 0.999
    parcel.visible = morph > 0.001
    town.scale.setScalar(Math.max(0.001, 1 - morph))
    town.position.set(-morph * 2, -morph * 2, 0)
    van.position.set(position, 0, 2.77)
    pin.rotation.order = 'YXZ'
    pin.rotation.set(-elevation * 0.79, angle + spin + yaw, 0)
    parcel.scale.setScalar(morph * scale)
    parcel.rotation.y = (1 - morph) * -2.7
    parcel.position.set(x, y + (1 - morph) * 1.46, z)
    const a = angle + yaw + spin,
      b = elevation + tilt
    camera.position.set(
      x + 28 * Math.sin(a) * Math.cos(b),
      y + 28 * Math.sin(b),
      z + 28 * Math.cos(a) * Math.cos(b),
    )
    camera.lookAt(x, y, z)
    const aspect = width / height,
      half = (span * Math.max(1, aspect * mix(0.78, 0.85, morph))) / 2
    Object.assign(camera, { left: -half, right: half, top: half / aspect, bottom: -half / aspect })
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    if (
      !motion.matches &&
      Math.abs(step - goal) +
        Math.abs(yaw - targetX) +
        Math.abs(tilt - targetY) +
        Math.abs(spin - turn) +
        Math.abs(size - scale) >
        0.0002
    )
      wake()
  }
  function scroll() {
    const offsets = stops.map((el) => el.getBoundingClientRect().top)
    // Print styles hide the journey. Keep the last valid camera pose until it returns.
    if (offsets.some((top, i) => i > 0 && top <= offsets[i - 1])) return
    const prev = goal
    goal = 0
    for (let i = 1; i < offsets.length; i++) {
      goal += T.MathUtils.clamp(-offsets[i - 1] / (offsets[i] - offsets[i - 1]), 0, 1)
    }
    if (goal !== prev) {
      turn = 0
      wake()
    }
  }
  function resize() {
    if (!canvas.clientHeight || !canvas.clientWidth) return
    width = canvas.clientWidth
    height = canvas.clientHeight
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8, 1600 / width))
    renderer.setSize(width, height, false)
    scroll()
    wake()
  }
  const options = { signal: signal.signal }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  stops.forEach((el) => observer.observe(el))
  window.addEventListener('scroll', scroll, { ...options, passive: true })
  window.addEventListener(
    'pointermove',
    (e) => {
      if (drag !== undefined) {
        turn = origin + ((e.clientX - drag) / width) * 4
      } else if (!motion.matches && e.pointerType === 'mouse') {
        targetX = (e.clientX / innerWidth - 0.5) * 0.21
        targetY = (e.clientY / innerHeight - 0.5) * 0.1
      } else return
      wake()
    },
    options,
  )
  motion.addEventListener(
    'change',
    () => {
      targetX = targetY = 0
      wake()
    },
    options,
  )
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      drag = e.clientX
      origin = turn
      canvas.setPointerCapture(e.pointerId)
    },
    options,
  )
  canvas.addEventListener(
    'lostpointercapture',
    () => {
      drag = undefined
    },
    options,
  )
  canvas.addEventListener(
    'webglcontextlost',
    () => {
      active = false
      fallback()
    },
    options,
  )
  resize()
  step = goal
  return {
    rotate() {
      turn += (Math.PI * 2) / 6
      wake()
    },
    setSize(value: number) {
      size = value
      wake()
    },
    destroy() {
      active = false
      cancelAnimationFrame(frame)
      signal.abort()
      observer.disconnect()
      scene.traverse((obj) => {
        if (obj instanceof T.Mesh) {
          obj.geometry.dispose()
          obj.material.map?.dispose()
          obj.material.dispose()
        }
      })
      sun.shadow.dispose()
      renderer.dispose()
    },
  }
}
