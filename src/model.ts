import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const ink = '#33254d',
  glass = '#486084',
  white = '#fff9ef',
  purple = '#8152f2',
  gold = '#ffb61d',
  red = '#ff5355',
  mint = '#53be90'
type Parent = T.Object3D

export function makeModels() {
  function group(p: Parent, x = 0, y = 0, z = 0) {
    const g = new T.Group()
    g.position.set(x, y, z)
    p.add(g)
    return g
  }
  const scene = new T.Scene(),
    town = group(scene),
    blocks = group(town),
    van = group(town),
    parcel = group(scene)
  const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.81 })
  // Keep independent moving parts, batch the fixed pieces in their parent's space.
  const batches = new Map<Parent, T.BufferGeometry[]>()
  function solid(
    p: Parent,
    geo: T.BufferGeometry,
    c: string,
    x: number,
    y: number,
    z: number,
    rz = 0,
    rx = 0,
  ) {
    const shape = geo.index ? geo.toNonIndexed() : geo
    shape.deleteAttribute('uv')
    const color = new T.Color(c),
      colors = new Float32Array(shape.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i)
    shape.setAttribute('color', new T.BufferAttribute(colors, 3))
    shape.rotateX(rx).rotateZ(rz).translate(x, y, z)
    if (!batches.has(p)) batches.set(p, [])
    batches.get(p)!.push(shape)
  }
  function box(
    p: Parent,
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0,
    rz = 0,
    rx = 0,
  ) {
    solid(p, r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), c, x, y, z, rz, rx)
  }
  function ball(p: Parent, c: string, x: number, y: number, z: number, w: number, h = w, d = w) {
    solid(p, new T.SphereGeometry(1, 12, 10).scale(w, h, d), c, x, y, z)
  }
  function rod(
    p: Parent,
    c: string,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    rz = 0,
    rx = 0,
    top = r,
  ) {
    solid(p, new T.CylinderGeometry(top, r, h, 16), c, x, y, z, rz, rx)
  }
  function sign(
    p: Parent,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    content: string,
    color = ink,
  ) {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 256
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = color
    ctx.strokeStyle = color
    ctx.lineCap = 'round'
    if (content === 'face') {
      for (const a of [74, 438]) {
        ctx.beginPath()
        ctx.ellipse(a, 81, 24, 46, 0, 0, 7)
        ctx.fill()
      }
      ctx.lineWidth = 26
      ctx.beginPath()
      ctx.moveTo(161, 130)
      ctx.bezierCurveTo(180, 239, 332, 239, 351, 130)
      ctx.stroke()
    } else {
      ctx.textAlign = 'center'
      ctx.font = '700 180px Fredoka, sans-serif'
      ctx.fillText(content, 256, 189, 495)
    }
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    const label = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, transparent: true }))
    label.position.set(x, y, z)
    p.add(label)
    return label
  }
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')!
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, '#2d1643')
  grad.addColorStop(0.54, '#40215ab0')
  grad.addColorStop(1, '#54307100')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  const shade = new T.CanvasTexture(canvas)
  shade.colorSpace = T.SRGBColorSpace
  function shadow(p: Parent, x: number, y: number, z: number, w: number, d: number, opacity = 0.32) {
    const s = new T.Mesh(
      new T.PlaneGeometry(w, d),
      new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false, opacity }),
    )
    s.position.set(x, y, z)
    s.rotation.x = -Math.PI / 2
    p.add(s)
  }
  // The island and streets
  shadow(town, 0.19, -0.94, 0.18, 16.8, 12.2, 0.32)
  box(blocks, '#ac90ed', 0, -0.52, 0, 11.97, 0.8, 9.57, 0.24)
  box(blocks, '#777593', 0, -0.17, 0, 12.01, 0.34, 9.61, 0.105)
  const curb = '#ffeedb'
  for (const [x, w] of [
    [-2.75, 6.5],
    [4.4, 3.2],
  ] as const) {
    box(blocks, curb, x, 0.075, -2.05, w, 0.21, 5.5, 0.14)
    box(blocks, curb, x, 0.07, 4.2, w, 0.2, 1.2, 0.13)
    for (let i = x - w / 2 + 0.38; i < x + w / 2 - 0.2; i += 0.7) {
      box(blocks, '#dfcfc7', i, 0.15, 0.52, 0.023, 0.07, 0.34)
      box(blocks, '#dfcfc7', i, 0.14, 3.82, 0.023, 0.07, 0.4)
    }
  }
  for (let i = -5.4; i < 6; i += 1.23)
    if (i < -0.57 || i > 3.3) box(blocks, white, i, 0.009, 2.15, 0.62, 0.018, 0.086)
  for (let i = -4.3; i < 5; i += 1.12)
    if (i < -0.6 || i > 3.75) box(blocks, white, 1.65, 0.009, i, 0.085, 0.018, 0.55)
  for (let i = 0; i < 7; i++) {
    box(blocks, white, 3.28, 0.012, 0.99 + i * 0.39, 0.65, 0.024, 0.2)
    box(blocks, white, -0.01, 0.012, 0.99 + i * 0.39, 0.65, 0.024, 0.2)
    if (i < 6) box(blocks, white, 0.74 + i * 0.36, 0.012, 0.13, 0.18, 0.024, 0.61)
  }
  function windowPane(p: Parent, x: number, y: number, z: number, w: number, h: number) {
    box(p, white, x, y, z, w + 0.13, h + 0.13, 0.1, 0.045)
    box(p, glass, x, y, z + 0.05, w, h, 0.06, 0.026)
    box(p, '#8ec7dc', x, y - 0.045, z + 0.084, w - 0.06, h - 0.1, 0.02)
    box(p, white, x, y, z + 0.1, 0.045, h, 0.035)
    box(p, white, x, y + 0.14, z + 0.1, w, 0.045, 0.035)
    box(p, white, x, y - h / 2 - 0.07, z + 0.07, w + 0.21, 0.1, 0.22, 0.035)
  }
  function apartment(x: number, z: number, w: number, h: number, c: string) {
    const a = group(blocks, x, 0.18, z)
    box(a, c, 0, h / 2, 0, w, h, 1.87, 0.13)
    box(a, white, 0, h, 0, w + 0.14, 0.18, 1.99, 0.075)
    box(a, '#bcabae', 0, h + 0.09, 0, w - 0.22, 0.04, 1.62)
    box(a, c, -0.28, h + 0.31, -0.29, w * 0.45, 0.5, 0.79, 0.065)
    box(a, white, -0.28, h + 0.56, -0.29, w * 0.45 + 0.09, 0.09, 0.88, 0.04)
    const side = group(a, w / 2, 0, 0)
    side.rotation.y = Math.PI / 2
    for (let y = h - 0.67; y > 1; y -= 1.13) {
      for (let i = -1; i <= 1; i++) windowPane(a, i * w * 0.3, y, 0.94, w * 0.17, 0.55)
      for (const i of [-0.43, 0.43]) windowPane(side, i, y, 0, 0.44, 0.55)
    }
  }
  apartment(-4.34, -3.58, 2.33, 3.46, '#ffae67')
  apartment(-1.76, -3.61, 2.34, 4.87, '#77cfca')
  apartment(4.58, -3.46, 2.04, 3.42, '#f49fbb')
  function shop(x: number, w: number, h: number, c: string, trim: string, title: string) {
    const a = group(blocks, x, 0.18, -1.25)
    shadow(a, 0, 0.01, 0, w * 1.7, 4.6)
    box(a, c, 0, h / 2, 0, w, h, 2.44, 0.12)
    box(a, white, 0, h, 0, w + 0.16, 0.2, 2.58, 0.083)
    box(a, trim, 0, h + 0.14, 0, w + 0.21, 0.15, 2.67, 0.067)
    box(a, c, 0, h + 0.22, 0, w - 0.15, 0.06, 2.35)
    box(a, trim, 0, 0.13, 0, w + 0.04, 0.26, 2.49, 0.06)
    box(a, white, w * 0.28, 0.87, 1.25, w * 0.31, 1.74, 0.1, 0.05)
    box(a, trim, w * 0.28, 0.84, 1.31, w * 0.26, 1.68, 0.05)
    box(a, glass, w * 0.28, 1.02, 1.34, w * 0.2, 1.12, 0.055, 0.025)
    ball(a, gold, w * 0.19, 0.77, 1.4, 0.05)
    windowPane(a, -w * 0.178, 0.99, 1.23, w * 0.45, 1.05)
    const side = group(a, w / 2, 0, 0)
    side.rotation.y = Math.PI / 2
    for (const i of [-0.49, 0.49]) windowPane(side, i, 1.03, 0, 0.58, 0.89)
    for (let i = 0; i < 9; i++) {
      const stripe = i % 2 ? white : trim,
        dx = (w + 0.12) / 9
      box(a, stripe, (i - 4) * dx, 1.78, 1.51, dx + 0.005, 0.11, 0.73, 0.035, 0, 0.29)
      box(a, stripe, (i - 4) * dx, 1.6, 1.83, dx + 0.003, 0.29, 0.12, 0.058)
    }
    box(a, trim, 0, 2.21, 1.28, w * 0.84, 0.64, 0.16, 0.076)
    sign(a, 0, 2.19, 1.368, w * 0.69, 0.77, title, white)
    if (h > 3) {
      for (const i of [-1, 0, 1]) windowPane(a, i * w * 0.3, 3.09, 1.22, 0.5, 0.63)
      for (const i of [-0.5, 0.5]) windowPane(side, i, 3.09, 0, 0.54, 0.63)
    }
    return a
  }
  const cafe = shop(-4.41, 2.39, 2.66, '#ffbfae', '#f85264', 'CAFÉ')
  const cup = group(cafe, -0.13, 2.93, 0.09)
  cup.rotation.y = 0.25
  shadow(cup, 0, 0.01, 0, 2.1, 1.7)
  rod(cup, white, 0, 0.056, 0, 0.68, 0.112)
  rod(cup, white, 0, 0.388, 0, 0.348, 0.63, 0, 0, 0.512)
  rod(cup, '#864228', 0, 0.71, 0, 0.454, 0.012)
  solid(cup, new T.TorusGeometry(0.203, 0.072, 8, 20), white, 0.495, 0.422, 0)
  ball(cup, '#ff6b74', -0.078, 0.418, 0.439, 0.09, 0.1, 0.024)
  ball(cup, '#ff6b74', 0.078, 0.418, 0.439, 0.09, 0.1, 0.024)
  solid(cup, new T.ConeGeometry(0.166, 0.19, 12).scale(1, 1, 0.19), '#ff6b74', 0, 0.329, 0.427, Math.PI)
  const post = shop(-1.54, 3.05, 3.73, '#b49aff', '#703ed6', 'POST')
  function pack(p: Parent) {
    box(p, gold, 0, 0, 0, 1.72, 1.4, 1.42, 0.125)
    box(p, '#ffdf86', 0, 0.7, 0, 0.32, 0.024, 1.22)
    box(p, '#ffdf86', 0, 0.46, 0.709, 0.32, 0.34, 0.026, 0.01)
    box(p, '#ffdf86', 0, 0.5, -0.709, 0.32, 0.42, 0.026, 0.01)
    box(p, '#ffdf86', 0, 0.67, 0.68, 0.32, 0.164, 0.024, 0, 0, 0.7854)
    sign(p, 0, -0.075, 0.719, 1.25, 0.74, 'face')
    for (const x of [-0.61, 0.61]) ball(p, '#ff8760', x, -0.16, 0.711, 0.102, 0.054, 0.018)
    for (const z of [-0.32, -0.07]) {
      box(p, ink, 0.866, -0.36, z, 0.019, 0.28, 0.051)
      solid(p, new T.ConeGeometry(0.105, 0.13, 4), ink, 0.87, -0.17, z)
    }
  }
  pack(parcel)
  const mascot = group(post, 0.04, 4.63, 0.19)
  mascot.rotation.y = 0.33
  pack(mascot)
  shadow(post, 0, 3.997, 0, 2.9, 2.6)
  const house = group(blocks, 4.42, 0.18, -1.14)
  box(house, '#ffdb8a', 0, 1.01, 0, 2.37, 2.02, 2.17, 0.056)
  const gable = new T.Shape()
  gable.moveTo(-1.18, 2)
  gable.lineTo(1.18, 2)
  gable.lineTo(0, 3.07)
  solid(house, new T.ExtrudeGeometry(gable, { depth: 2.16, bevelEnabled: false }), '#ffdb8a', 0, 0, -1.08)
  for (const i of [-1, 1]) {
    box(house, red, 0.67 * i, 2.48, 0, 1.94, 0.19, 2.57, 0.07, -i * 0.734)
    for (let j = 0; j < 10; j++)
      rod(house, '#ff6c55', 0.72 * i, 2.56, j * 0.26 - 1.16, 0.046, 1.87, Math.PI / 2 - i * 0.734)
  }
  box(house, '#bd614c', 0.62, 2.79, -0.49, 0.39, 1.06, 0.46, 0.03)
  box(house, white, 0.62, 3.3, -0.49, 0.47, 0.12, 0.53, 0.03)
  box(house, white, -0.46, 0.77, 1.09, 0.96, 1.56, 0.12, 0.05)
  box(house, '#268989', -0.46, 0.73, 1.17, 0.79, 1.46, 0.09, 0.04)
  ball(house, gold, -0.21, 0.7, 1.25, 0.067)
  windowPane(house, 0.56, 1, 1.1, 0.61, 0.81)
  rod(house, white, 0, 2.25, 1.1, 0.255, 0.08, 0, Math.PI / 2)
  rod(house, glass, 0, 2.25, 1.15, 0.18, 0.07, 0, Math.PI / 2)
  const pin = group(town, 4.38, 4.94, 0.2)
  pin.rotation.y = 0.55
  solid(pin, new T.ConeGeometry(0.468, 0.84, 20).scale(1, 1, 0.42), red, 0, -0.34, 0, Math.PI)

  ball(pin, red, 0, 0.14, 0, 0.55, 0.55, 0.26)
  ball(pin, white, 0, 0.145, 0.234, 0.216, 0.216, 0.045)

  function tree(x: number, z: number, s: number, c = mint) {
    const a = group(blocks, x, 0.18, z)
    a.scale.setScalar(s)
    shadow(a, 0, 0.011, 0, 2, 1.7)
    rod(a, '#9b573b', 0, 0.6, 0, 0.115, 1.24)
    rod(a, '#9b573b', 0.16, 0.94, 0, 0.065, 0.56, -0.68)
    ball(a, c, 0, 1.55, 0, 0.62, 0.83, 0.59)
    ball(a, c, -0.32, 1.36, 0.15, 0.42, 0.53, 0.47)
    ball(a, c, 0.34, 1.46, -0.04, 0.4, 0.55, 0.47)
    ball(a, '#b0de50', 0.11, 1.77, 0.55, 0.068, 0.11, 0.04)
    ball(a, '#b0de50', 0.29, 1.62, 0.52, 0.049, 0.08, 0.04)
  }
  tree(-5.48, 4.14, 1.02, '#84ce53')
  tree(-5.56, 0.24, 0.92)
  tree(0.04, -3.12, 1.34, '#87cc4b')
  tree(3.19, -3.63, 1.23)
  tree(5.5, 0.12, 1.04, '#84ce53')
  tree(5.34, 4.15, 0.74)
  tree(-3.14, 0.21, 0.64, '#75be57')
  function bed(x: number, z: number, w: number) {
    const a = group(blocks, x, 0.17, z)
    box(a, white, 0, 0.095, 0, w, 0.19, 0.79, 0.08)
    box(a, '#89c94e', 0, 0.195, 0, w - 0.13, 0.06, 0.69, 0.03)
    for (let i = -w / 2 + 0.27; i < w / 2 - 0.1; i += 0.32) {
      ball(a, mint, i, 0.34, 0, 0.27, 0.23, 0.26)
      ball(a, gold, i, 0.5, 0.145, 0.075)
      ball(a, '#ff8fb5', i - 0.08, 0.48, -0.1, 0.087)
    }
  }
  bed(-4.52, 4.18, 1.26)
  bed(-0.014, 4.17, 0.74)
  bed(3.61, 4.17, 1.47)
  // Bench, mailbox, lamp and people
  for (let i = 0; i < 3; i++) box(blocks, '#df8642', -2.59, 0.45, 3.97 + i * 0.135, 1.25, 0.08, 0.115, 0.026)
  for (const x of [-3, -2.18]) box(blocks, ink, x, 0.3, 4.1, 0.087, 0.27, 0.38)
  box(blocks, red, -4.18, 0.62, 0.39, 0.54, 0.89, 0.42, 0.108)
  box(blocks, ink, -4.18, 0.85, 0.604, 0.38, 0.086, 0.015)
  box(blocks, white, -4.18, 0.61, 0.604, 0.22, 0.15, 0.018)
  for (const [x, z, s] of [
    [0.16, 0.33, 1],
    [3.09, -1.56, -1],
    [-5.87, 3.9, 1],
    [5.76, 3.92, -1],
  ] as const) {
    rod(blocks, ink, x, 1.11, z, 0.042, 1.94)
    rod(blocks, ink, x, 0.34, z, 0.082, 0.32)
    rod(blocks, ink, x + s * 0.21, 2.08, z, 0.043, 0.49, Math.PI / 2)
    rod(blocks, ink, x + s * 0.42, 2.04, z, 0.163, 0.14, 0, 0, 0.08)
    ball(blocks, '#fff3ac', x + s * 0.42, 1.944, z, 0.14, 0.127, 0.14)
  }
  function pal(x: number, z: number, c: string, skin: string, angle: number) {
    const a = group(blocks, x, 0.18, z)
    a.rotation.y = angle
    shadow(a, 0, 0.009, 0, 0.75, 0.54)
    for (const i of [-1, 1]) {
      rod(a, ink, i * 0.086, 0.159, 0, 0.06, 0.29, i * 0.13)
      box(a, white, i * 0.106, 0.055, 0.032, 0.146, 0.11, 0.22, 0.047)
      rod(a, c, i * 0.167, 0.377, 0, 0.055, 0.258, i * 0.32)
      ball(a, skin, i * 0.21, 0.25, 0, 0.055)
    }
    box(a, c, 0, 0.4, 0, 0.31, 0.35, 0.26, 0.109)
    ball(a, skin, 0, 0.734, 0.01, 0.199, 0.215, 0.192)
    ball(a, ink, 0, 0.811, -0.054, 0.221, 0.184, 0.207)
    for (const i of [-1, 1]) ball(a, ink, i * 0.073, 0.716, 0.19, 0.017, 0.029, 0.017)
    ball(a, c, 0, 0.916, -0.03, 0.238, 0.126, 0.229)
    ball(a, c, 0, 0.884, 0.143, 0.219, 0.034, 0.182)
  }
  pal(-1.64, 0.37, gold, '#ac6248', 0.56)
  pal(4.45, 0.4, purple, '#ffc699', -0.4)
  pal(-3.44, 4.27, red, '#ffb486', 1.24)
  pal(3.14, -0.31, mint, '#bb7255', -0.55)

  // Little electric van faces +X
  shadow(van, 0, 0.02, 0, 4.48, 1.94, 0.64)
  box(van, ink, 0, 0.38, 0, 2.84, 0.29, 1.26, 0.13)
  box(van, gold, -0.56, 1.02, 0, 2.03, 1.51, 1.42, 0.15)
  box(van, gold, 0.94, 0.7, 0, 1.29, 0.73, 1.38, 0.146)
  box(van, gold, 0.922, 1.177, 0, 0.992, 0.78, 1.32, 0.165)
  box(van, glass, 0.975, 1.222, 0, 0.99, 0.53, 1.327, 0.109)
  box(van, gold, 0.9, 1.53, 0, 1.025, 0.135, 1.35, 0.065)
  box(van, white, 1.56, 0.455, 0, 0.19, 0.21, 1.44, 0.089)
  for (const i of [-1, 1]) {
    box(van, gold, 1.291, 1.247, i * 0.642, 0.084, 0.51, 0.075, 0.032)
    box(van, ink, 0.685, 0.861, i * 0.7, 0.17, 0.048, 0.03, 0.013)
    box(van, ink, 1.27, 1.047, i * 0.752, 0.12, 0.216, 0.14, 0.045)
    box(van, white, 1.574, 0.766, i * 0.436, 0.073, 0.202, 0.256, 0.036)
    box(van, red, -1.521, 0.634, i * 0.702, 0.095, 0.257, 0.027, 0.01)
    for (const x of [-1.025, 1.022]) {
      rod(van, ink, x, 0.321, i * 0.618, 0.318, 0.286, 0, Math.PI / 2)
      rod(van, white, x, 0.321, i * 0.77, 0.167, 0.039, 0, Math.PI / 2)
      rod(van, '#aaa2c5', x, 0.321, i * 0.8, 0.08, 0.025, 0, Math.PI / 2)
    }
    const panel = group(van, -0.56, 1.075, i * 0.713)
    if (i < 0) panel.rotation.y = Math.PI
    sign(panel, 0, 0.205, 0, 1.51, 0.56, 'Parcel', ink)
    sign(panel, 0, -0.203, 0, 1.16, 0.56, 'Pals', ink)
  }
  box(van, ink, 1.593, 0.665, 0, 0.018, 0.092, 0.456, 0.009)
  // Merge nested static groups once to reduce draw calls.
  scene.updateMatrixWorld(true)
  const fixed: T.BufferGeometry[] = []
  for (const [p, geos] of batches) {
    const g = mergeGeometries(geos)
    if ([pin, van, parcel].includes(p as T.Group)) {
      const mesh = new T.Mesh(g, paint)
      mesh.castShadow = mesh.receiveShadow = true
      p.add(mesh)
    } else fixed.push(g.applyMatrix4(p.matrixWorld))
  }
  const city = new T.Mesh(mergeGeometries(fixed), paint)
  city.castShadow = city.receiveShadow = true
  blocks.add(city)
  return { scene, town, van, parcel, pin }
}
