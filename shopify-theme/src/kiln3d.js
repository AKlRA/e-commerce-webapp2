/**
 * Kiln 3D: a procedural vessel engine for the Mitti theme.
 *
 * Every pot is "thrown" from a half-profile (radius, height) on a lathe, so
 * there are no model files to host. One shader extension on
 * MeshPhysicalMaterial gives the clay its look: iron speckle, throwing rings,
 * a dipped glaze line with an unglazed foot, a raw (unfired) state and kiln glow.
 *
 * Three ways it is used, all driven by data attributes in Liquid:
 *   data-kiln="hero"     auto-morphing showcase, drag to turn, glaze chips
 *   data-kiln="process"  scroll-scrubbed: lump -> thrown -> glazed -> fired
 *   data-kiln="studio"   the visitor shapes the clay, picks a glaze and fires it
 *   data-kiln="product"  a single piece, glaze follows the selected variant
 */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, LatheGeometry, Vector2, Vector3,
  MeshPhysicalMaterial, MeshStandardMaterial, ShadowMaterial, PlaneGeometry, CylinderGeometry,
  DirectionalLight, HemisphereLight, Color, PMREMGenerator, ACESFilmicToneMapping, SRGBColorSpace,
  PCFSoftShadowMap, Raycaster, BufferAttribute, SplineCurve, MathUtils,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

/* ------------------------------------------------------------------ */
/* Profiles: 10 control points each, [radius, height] in centimetres   */
/* from the foot up to the rim. Same count so any two can be morphed.  */
/* ------------------------------------------------------------------ */
export const PROFILES = {
  lump:     [[6.5, 0], [8.4, 0.6], [9.6, 2], [10, 3.6], [9.8, 5], [9.2, 6.2], [8, 7.2], [6.2, 7.9], [3.8, 8.3], [1.6, 8.4]],
  cylinder: [[6, 0], [6.4, 0.5], [6.5, 2.5], [6.4, 5], [6.3, 7.5], [6.3, 10], [6.3, 12.5], [6.4, 14.5], [6.5, 16], [6.7, 16.6]],
  moon:     [[4, 0], [5, 0.5], [8, 2.6], [10.2, 6], [10.6, 9.6], [9.4, 13.2], [6.6, 15.8], [5, 16.8], [4.8, 17.6], [5.2, 18]],
  bottle:   [[3.6, 0], [4.6, 0.6], [6, 3.4], [6.2, 7], [5.4, 10.4], [3, 13], [1.8, 15], [1.6, 18], [1.7, 20], [2.1, 20.6]],
  matka:    [[5, 0], [7, 1], [11, 4.2], [13.2, 9], [13, 13.4], [10.8, 17.4], [8, 19.4], [7.2, 20.2], [7.6, 21.2], [8.3, 21.8]],
  bowl:     [[4.2, 0], [4.6, 0.5], [4.4, 0.9], [6.6, 2.2], [9, 3.6], [10.8, 5], [12, 6.2], [12.8, 7.2], [13.3, 8], [13.6, 8.6]],
  shallow:  [[5, 0], [5.4, 0.4], [5.2, 0.8], [8.4, 1.6], [11.4, 2.4], [13.6, 3.2], [15.2, 4], [16.2, 4.7], [16.8, 5.3], [17.2, 5.8]],
  mug:      [[3.8, 0], [4.3, 0.5], [4.5, 1.4], [4.6, 3], [4.6, 4.6], [4.6, 6], [4.6, 7.4], [4.6, 8.4], [4.65, 9], [4.75, 9.4]],
  tumbler:  [[3, 0], [3.4, 0.4], [3.6, 1.4], [3.8, 3], [4, 4.6], [4.2, 6], [4.4, 7.4], [4.5, 8.4], [4.6, 9.1], [4.7, 9.5]],
  kulhad:   [[2.4, 0], [2.7, 0.4], [3.1, 1.6], [3.5, 3.2], [3.9, 4.8], [4.2, 6.2], [4.4, 7.4], [4.5, 8.2], [4.6, 8.8], [4.7, 9.1]],
  planter:  [[5.6, 0], [6.2, 0.5], [6.8, 2], [7.4, 4], [7.9, 6.4], [8.3, 8.6], [8.6, 10.6], [8.8, 12.2], [9.2, 12.8], [9.6, 13.2]],
  teapot:   [[4.6, 0], [5.6, 0.6], [8, 2.6], [9.2, 5.2], [9.2, 8], [8, 10.4], [5.8, 12], [4.4, 12.6], [4.2, 13.2], [4.4, 13.6]],
}

export const SHAPE_NAMES = {
  moon: 'Moon jar', bottle: 'Bud bottle', matka: 'Matka', bowl: 'Serving bowl', shallow: 'Low platter',
  mug: 'Straight mug', tumbler: 'Tumbler', kulhad: 'Kulhad', planter: 'Planter', teapot: 'Teapot body', cylinder: 'Cylinder',
}

const N = 10
const clone = (p) => p.map(([r, h]) => [r, h])
const lerpProfile = (a, b, t) => a.map(([r, h], i) => [r + (b[i][0] - r) * t, h + (b[i][1] - h) * t])
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/* ------------------------------------------------------------------ */
/* Geometry: wall with thickness, rolled rim, trimmed foot ring        */
/* ------------------------------------------------------------------ */
function buildPoints(profile, wall = 0.55) {
  const ctrl = profile.map(([r, h]) => new Vector2(Math.max(r, 0.2), h))
  const outer = new SplineCurve(ctrl).getPoints(72)
  const H = outer[outer.length - 1].y
  // inward normal of the outer wall, for the inner surface
  const inner = []
  for (let i = outer.length - 1; i >= 0; i--) {
    const a = outer[Math.max(0, i - 1)]
    const b = outer[Math.min(outer.length - 1, i + 1)]
    const t = new Vector2(b.x - a.x, b.y - a.y).normalize()
    const n = new Vector2(-t.y, t.x) // points inward (towards the axis) for an upward curve
    const p = outer[i].clone().addScaledVector(n, wall)
    if (p.y < wall * 1.6) continue // stop at the inside floor
    inner.push(new Vector2(Math.max(p.x, 0.05), p.y))
  }
  const top = outer[outer.length - 1]
  const innerTop = inner[0]
  // rolled rim: half circle from outer top to inner top
  const rim = []
  const cx = (top.x + innerTop.x) / 2
  const cy = (top.y + innerTop.y) / 2
  const rad = Math.hypot(top.x - innerTop.x, top.y - innerTop.y) / 2
  for (let i = 1; i < 8; i++) {
    const a = (i / 8) * Math.PI
    rim.push(new Vector2(cx + rad * Math.cos(a), cy + rad * Math.sin(a) * 0.9))
  }
  const foot = outer[0].x
  const floorY = wall * 1.6
  const pts = [
    new Vector2(0.001, 0.32),
    new Vector2(foot * 0.72, 0.32), // recessed base inside the foot ring
    new Vector2(foot * 0.8, 0),
    ...outer,
    ...rim,
    ...inner,
    new Vector2(0.001, floorY),
  ]
  // mark which vertices are on the inner surface (always glazed)
  const innerStart = 3 + outer.length + rim.length
  return { pts, innerStart, H, maxR: Math.max(...profile.map((p) => p[0])) }
}

function latheFrom(profile, segments) {
  const { pts, innerStart, H, maxR } = buildPoints(profile)
  const geo = new LatheGeometry(pts, segments)
  // LatheGeometry orders vertices segment by segment, each holding every profile point
  const count = geo.attributes.position.count
  const inner = new Float32Array(count)
  for (let i = 0; i < count; i++) inner[i] = i % pts.length >= innerStart - 2 ? 1 : 0
  geo.setAttribute('aInner', new BufferAttribute(inner, 1))
  return { geo, H, maxR }
}

/* ------------------------------------------------------------------ */
/* Material: clay body + dipped glaze, in one shader                   */
/* ------------------------------------------------------------------ */
function clayMaterial() {
  const uniforms = {
    uGlaze: { value: new Color('#bcd3c1') },
    uClay: { value: new Color('#c9b7a0') },
    uDip: { value: 0.22 }, // glaze line height as a share of the vessel height
    uHeight: { value: 16 },
    uFired: { value: 1 }, // 0 raw glaze (chalky), 1 fired (glossy)
    uGlazed: { value: 1 }, // 0 bare clay, 1 glaze applied
    uHeat: { value: 0 }, // kiln glow
    uWet: { value: 0 }, // freshly thrown clay sheen
    uRings: { value: 0.035 },
    uGloss: { value: 0.16 },
  }
  const m = new MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.6, clearcoat: 1, clearcoatRoughness: 0.12 })
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aInner; varying float vInner; varying vec3 vObj; varying vec3 vUpView;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vInner = aInner; vObj = position; vUpView = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec3 uGlaze; uniform vec3 uClay; uniform float uDip; uniform float uHeight;
        uniform float uFired; uniform float uGlazed; uniform float uHeat; uniform float uWet;
        uniform float uRings; uniform float uGloss;
        varying float vInner; varying vec3 vObj; varying vec3 vUpView;
        float kHash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float kNoise(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(kHash(i), kHash(i + vec3(1,0,0)), f.x), mix(kHash(i + vec3(0,1,0)), kHash(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(kHash(i + vec3(0,0,1)), kHash(i + vec3(1,0,1)), f.x), mix(kHash(i + vec3(0,1,1)), kHash(i + vec3(1,1,1)), f.x), f.y), f.z); }
        float kMask;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float ang = atan(vObj.z, vObj.x);
        float wave = 0.018 * sin(ang * 3.0 + 1.3) + 0.012 * sin(ang * 7.0) + 0.02 * (kNoise(vec3(ang * 2.0, 0.0, 3.1)) - 0.5);
        float line = uHeight * (uDip + wave);
        kMask = max(smoothstep(line - 0.05, line + 0.05, vObj.y), vInner) * uGlazed;
        float n = kNoise(vObj * 1.7);
        float speck = smoothstep(0.78, 0.86, kNoise(vObj * 38.0)) * smoothstep(0.55, 0.7, kNoise(vObj * 5.0 + 7.0));
        vec3 clay = uClay * (0.9 + 0.16 * n) * (1.0 - speck * 0.35);
        vec3 rawGlaze = mix(uGlaze, vec3(0.93, 0.91, 0.87), 0.55) * (0.94 + 0.08 * n);
        vec3 fired = uGlaze * (0.88 + 0.2 * n);
        // glaze breaks lighter over the rings and pools darker near the line
        fired *= 1.0 - 0.18 * smoothstep(line + 0.9, line, vObj.y) * (1.0 - vInner);
        fired = mix(fired, fired * 0.55, speck * 0.8);
        vec3 glaze = mix(rawGlaze, fired, uFired);
        diffuseColor.rgb = mix(clay, glaze, kMask);
        diffuseColor.rgb *= 1.0 - 0.25 * uWet;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float ring = sin(vObj.y * 9.0 + kNoise(vObj * 0.8) * 2.0);
        normal = normalize(normal + vUpView * ring * uRings * (1.0 - vInner * 0.6));`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        float glossy = kMask * uFired;
        material.roughness = clamp(mix(0.92 - 0.5 * uWet, uGloss + 0.08 * n, glossy), 0.0525, 1.0);
        #ifdef USE_CLEARCOAT
          material.clearcoat = glossy + uWet * 0.35;
        #endif`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec3 ember = mix(vec3(0.6, 0.06, 0.0), vec3(0.95, 0.26, 0.03), uHeat);
        diffuseColor.rgb *= 1.0 - 0.92 * uHeat;
        totalEmissiveRadiance += ember * uHeat * uHeat * (0.95 + 0.45 * kNoise(vObj * 2.0));`)
  }
  m.userData.uniforms = uniforms
  return m
}

/* ------------------------------------------------------------------ */
/* Stage                                                               */
/* ------------------------------------------------------------------ */
const live = new Set()
let rafId = 0
function loop(t) {
  rafId = requestAnimationFrame(loop)
  for (const s of live) if (s.visible) s.tick(t)
}

class Stage {
  constructor(canvas, opts = {}) {
    this.canvas = canvas
    this.opts = opts
    this.segments = opts.segments || 128
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.outputColorSpace = SRGBColorSpace
    this.renderer.toneMapping = ACESFilmicToneMapping
    this.renderer.toneMappingExposure = opts.exposure || 1.05
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = PCFSoftShadowMap

    this.scene = new Scene()
    const pmrem = new PMREMGenerator(this.renderer)
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    this.scene.environmentIntensity = opts.envIntensity ?? 0.7

    this.camera = new PerspectiveCamera(opts.fov || 26, 1, 0.1, 100)
    this.camera.position.set(0, 0.9, 7.4)
    this.camera.lookAt(0, 0.05, 0)

    const key = new DirectionalLight(0xfff1e0, 2.4)
    key.position.set(-3.5, 5.5, 4)
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    key.shadow.camera.left = key.shadow.camera.bottom = -5
    key.shadow.camera.right = key.shadow.camera.top = 5
    key.shadow.radius = 6
    key.shadow.bias = -0.0008
    this.scene.add(key)
    const rim = new DirectionalLight(0xffd2b0, 1.1)
    rim.position.set(4, 2.5, -3)
    this.scene.add(rim)
    this.scene.add(new HemisphereLight(0xfff6ea, 0x3a2e24, 0.35))

    this.pivot = new Group()
    this.scene.add(this.pivot)
    this.material = clayMaterial()
    this.u = this.material.userData.uniforms
    this.mesh = new Mesh(undefined, this.material)
    this.mesh.castShadow = true
    this.mesh.receiveShadow = true
    this.pivot.add(this.mesh)

    const floor = new Mesh(new PlaneGeometry(12, 12), new ShadowMaterial({ opacity: opts.shadow ?? 0.18 }))
    floor.rotation.x = -Math.PI / 2
    floor.receiveShadow = true
    this.floor = floor
    this.scene.add(floor)

    if (opts.wheel) {
      const metal = new MeshStandardMaterial({ color: 0x6b625a, metalness: 0.8, roughness: 0.38 })
      const head = new Mesh(new CylinderGeometry(1.25, 1.25, 0.08, 96), metal)
      head.receiveShadow = true
      this.wheel = head
      this.scene.add(head)
    }

    this.profile = clone(PROFILES[opts.shape] || PROFILES.moon)
    this.spin = 0
    this.spinSpeed = opts.spinSpeed ?? 0.18
    this.dragVel = 0
    this.frame = { s: 1, target: 1 }
    this.dirty = true
    this.visible = false
    this.last = 0

    this.resize = this.resize.bind(this)
    new ResizeObserver(this.resize).observe(canvas)
    this.resize()
    this.io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting }, { rootMargin: '120px' })
    this.io.observe(canvas)
    live.add(this)
    if (!rafId) rafId = requestAnimationFrame(loop)
  }

  resize() {
    const w = this.canvas.clientWidth
    const h = this.canvas.clientHeight
    if (!w || !h) return
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    // keep the vessel the same visual size on tall phone canvases
    this.camera.fov = (this.opts.fov || 26) * Math.max(1, 0.85 / this.camera.aspect)
    this.camera.updateProjectionMatrix()
    // setSize clears the drawing buffer: draw again now so no blank frame shows
    this.renderer.render(this.scene, this.camera)
    this.dirty = true
  }

  setProfile(p) { this.profile = p; this.dirty = true }

  rebuild() {
    const { geo, H, maxR } = latheFrom(this.profile, this.segments)
    this.mesh.geometry?.dispose()
    this.mesh.geometry = geo
    this.u.uHeight.value = H
    // fit: the tallest or widest side fills the same share of the frame
    this.frame.target = (this.opts.fit || 2.35) / Math.max(H, maxR * 2 * 0.92)
    if (!this.built || this.frameSnap) this.frame.s = this.frame.target
    this.built = true
    this.applyFrame()
    this.dirty = false
  }

  applyFrame() {
    this.mesh.scale.setScalar(this.frame.s)
    const base = -0.95
    this.mesh.position.y = base + (this.wheel ? 0.045 : 0)
    this.floor.position.y = base
    if (this.wheel) this.wheel.position.y = base
  }

  setGlaze(hex, instant) {
    const c = new Color(hex)
    if (instant || reduceMotion()) { this.u.uGlaze.value.copy(c); return }
    this.glazeFrom = this.u.uGlaze.value.clone()
    this.glazeTo = c
    this.glazeT = 0
  }

  tick(t) {
    const dt = Math.min(0.05, (t - (this.last || t)) / 1000)
    this.last = t
    this.update?.(dt, t)
    if (this.glazeTo) {
      this.glazeT = Math.min(1, this.glazeT + dt * 2.2)
      this.u.uGlaze.value.copy(this.glazeFrom).lerp(this.glazeTo, ease(this.glazeT))
      if (this.glazeT >= 1) this.glazeTo = null
    }
    if (this.dirty) this.rebuild()
    if (Math.abs(this.frame.target - this.frame.s) > 0.0002) {
      this.frame.s += (this.frame.target - this.frame.s) * Math.min(1, dt * 6)
      this.applyFrame()
    }
    const auto = reduceMotion() ? 0 : this.spinSpeed
    this.dragVel *= Math.pow(0.04, dt)
    this.spin += (auto + this.dragVel) * dt
    this.pivot.rotation.y = this.spin
    if (this.wheel) this.wheel.rotation.y = this.spin
    this.renderer.render(this.scene, this.camera)
  }

  /** Pointer drag turns the piece, with inertia. */
  enableTurn() {
    let x0 = 0
    let down = false
    const el = this.canvas
    el.addEventListener('pointerdown', (e) => { down = true; x0 = e.clientX; el.setPointerCapture(e.pointerId) })
    el.addEventListener('pointermove', (e) => {
      if (!down) return
      const dx = e.clientX - x0
      x0 = e.clientX
      this.spin += dx * 0.012
      this.dragVel = dx * 0.6
    })
    const up = () => { down = false }
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { this.dragVel -= 2.5; e.preventDefault() }
      if (e.key === 'ArrowRight') { this.dragVel += 2.5; e.preventDefault() }
    })
  }
}

/* ------------------------------------------------------------------ */
/* Modes                                                               */
/* ------------------------------------------------------------------ */
function glazeOf(el) { return el.dataset.glaze || getComputedStyle(el).getPropertyValue('--swatch').trim() }

function heroMode(root, canvas) {
  const shapes = (root.dataset.shapes || 'moon,bottle,bowl,matka,kulhad').split(',').map((s) => s.trim()).filter((s) => PROFILES[s])
  const stage = new Stage(canvas, { shape: shapes[0], spinSpeed: 0.22 })
  stage.enableTurn()
  const scope = root.closest('section') || root
  const label = scope.querySelector('[data-kiln-label]')
  const chips = [...scope.querySelectorAll('[data-glaze]')]
  let i = 0
  let from = clone(PROFILES[shapes[0]])
  let to = from
  let t = 1
  let hold = 0
  const interval = Number(root.dataset.interval || 4.2)
  const show = (next) => {
    from = clone(stage.profile)
    to = clone(PROFILES[shapes[next]])
    t = 0
    i = next
    if (label) {
      label.classList.remove('is-in')
      requestAnimationFrame(() => {
        label.textContent = SHAPE_NAMES[shapes[next]] || shapes[next]
        label.classList.add('is-in')
      })
    }
  }
  if (label) { label.textContent = SHAPE_NAMES[shapes[0]]; label.classList.add('is-in') }
  stage.update = (dt) => {
    if (t < 1) {
      t = Math.min(1, t + dt / 1.1)
      stage.setProfile(lerpProfile(from, to, ease(t)))
    } else if (!reduceMotion() && !root.matches(':hover')) {
      hold += dt
      if (hold > interval) { hold = 0; show((i + 1) % shapes.length) }
    }
    // scroll: the piece sinks and turns as the hero leaves
    const r = root.getBoundingClientRect()
    const p = MathUtils.clamp(-r.top / Math.max(1, r.height), 0, 1)
    stage.pivot.position.y = -p * 0.6
    stage.pivot.rotation.x = p * 0.25
  }
  chips.forEach((chip) => chip.addEventListener('click', () => {
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)))
    stage.setGlaze(glazeOf(chip))
  }))
  const first = chips.find((c) => c.getAttribute('aria-pressed') === 'true') || chips[0]
  if (first) stage.setGlaze(glazeOf(first), true)
  scope.querySelector('[data-kiln-next]')?.addEventListener('click', () => { hold = 0; show((i + 1) % shapes.length) })
  return stage
}

/**
 * Process: the section sets --p (0..1) on root while pinned. The piece goes
 * lump -> thrown -> dried -> glazed -> fired, and glows in the kiln.
 */
function processMode(root, canvas) {
  const glaze = root.dataset.glaze || '#bcd3c1'
  const stage = new Stage(canvas, { shape: 'lump', wheel: true, spinSpeed: 1.6, shadow: 0.32, envIntensity: 0.55 })
  stage.setGlaze(glaze, true)
  const u = stage.u
  const end = PROFILES[root.dataset.shape] || PROFILES.moon
  const WET = new Color('#6e4d38')
  const DRY = new Color('#d9c7b0')
  stage.update = () => {
    const p = Number(getComputedStyle(root).getPropertyValue('--p')) || 0
    // 0.00-0.18 wedge/centre (lump), 0.18-0.40 throw, 0.40-0.58 trim & dry, 0.58-0.76 glaze, 0.76-1 fire
    const throwT = ease(MathUtils.clamp((p - 0.12) / 0.26, 0, 1))
    const half = throwT < 0.5 ? lerpProfile(PROFILES.lump, PROFILES.cylinder, throwT * 2) : lerpProfile(PROFILES.cylinder, end, (throwT - 0.5) * 2)
    const key = half.map((v) => v[0].toFixed(2) + v[1].toFixed(2)).join()
    if (key !== stage._key) { stage._key = key; stage.setProfile(half) }
    u.uWet.value = MathUtils.clamp(1 - Math.abs(p - 0.26) / 0.16, 0, 1) * 0.9
    const dry = MathUtils.clamp((p - 0.42) / 0.12, 0, 1)
    u.uClay.value.copy(WET).lerp(DRY, dry)
    u.uGlazed.value = MathUtils.clamp((p - 0.6) / 0.08, 0, 1)
    const heat = MathUtils.clamp(1 - Math.abs(p - 0.86) / 0.1, 0, 1)
    u.uHeat.value = heat
    u.uFired.value = MathUtils.clamp((p - 0.88) / 0.08, 0, 1)
    stage.spinSpeed = reduceMotion() ? 0 : p < 0.56 ? 2.4 : 0.35
    stage.renderer.toneMappingExposure = 1.05 - heat * 0.3
    stage.scene.environmentIntensity = 0.55 * (1 - heat * 0.85)
  }
  return stage
}

/** Studio: the visitor shapes the spinning clay, glazes and fires it. */
function studioMode(root, canvas) {
  const stage = new Stage(canvas, { shape: 'cylinder', wheel: true, spinSpeed: 2.2, shadow: 0.28, fit: 1.95 })
  const u = stage.u
  u.uGlazed.value = 0
  u.uFired.value = 0
  u.uClay.value.set('#a88a72')
  u.uWet.value = 0.7
  const base = clone(PROFILES.cylinder)
  let prof = clone(base)
  let heightK = 1
  let fired = false
  let firing = -1
  const ray = new Raycaster()
  const ndc = new Vector2()
  const status = root.querySelector('[data-kiln-status]')
  const result = root.querySelector('[data-kiln-result]')
  const sliders = {
    belly: root.querySelector('[data-shape="belly"]'),
    neck: root.querySelector('[data-shape="neck"]'),
    height: root.querySelector('[data-shape="height"]'),
  }

  const apply = () => stage.setProfile(prof.map(([r, h]) => [r, h * heightK]))
  const say = (txt) => { if (status) status.textContent = txt }

  // Brush: push or pull the wall around a height (0..1 of the pot)
  const brush = (at, amount) => {
    prof = prof.map(([r, h], i) => {
      if (i < 2) return [r, h]
      const d = i / (N - 1) - at
      const w = Math.exp(-(d * d) / 0.018)
      return [MathUtils.clamp(r + amount * w, 1.2, 13), h]
    })
    apply()
  }
  const syncSliders = () => {
    if (sliders.belly) sliders.belly.value = String(Math.round(prof[4][0] * 10))
    if (sliders.neck) sliders.neck.value = String(Math.round(prof[8][0] * 10))
  }

  let shaping = null
  canvas.addEventListener('pointerdown', (e) => {
    if (fired) return
    const r = canvas.getBoundingClientRect()
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    ray.setFromCamera(ndc, stage.camera)
    const hit = ray.intersectObject(stage.mesh)[0]
    if (!hit) return
    const local = stage.mesh.worldToLocal(hit.point.clone())
    const H = prof[N - 1][1] * heightK
    shaping = { at: MathUtils.clamp(local.y / H, 0.1, 1), x: e.clientX, side: e.clientX > r.left + r.width / 2 ? 1 : -1 }
    canvas.setPointerCapture(e.pointerId)
    root.classList.add('is-shaping')
  })
  canvas.addEventListener('pointermove', (e) => {
    if (!shaping) return
    const dx = (e.clientX - shaping.x) * shaping.side
    shaping.x = e.clientX
    brush(shaping.at, dx * 0.035)
    syncSliders()
  })
  const end = () => { if (shaping) { shaping = null; root.classList.remove('is-shaping'); suggest() } }
  canvas.addEventListener('pointerup', end)
  canvas.addEventListener('pointercancel', end)

  sliders.belly?.addEventListener('input', () => {
    const target = Number(sliders.belly.value) / 10
    brush(0.45, target - prof[4][0])
    suggest()
  })
  sliders.neck?.addEventListener('input', () => {
    const target = Number(sliders.neck.value) / 10
    brush(0.88, target - prof[8][0])
    suggest()
  })
  sliders.height?.addEventListener('input', () => {
    heightK = Number(sliders.height.value) / 100
    apply()
    suggest()
  })

  root.querySelectorAll('[data-preset]').forEach((b) => b.addEventListener('click', () => {
    if (fired) reset()
    const target = PROFILES[b.dataset.preset]
    const from = clone(prof)
    let t = 0
    heightK = 1
    if (sliders.height) sliders.height.value = '100'
    stage.update = (dt) => {
      t = Math.min(1, t + dt / 0.8)
      prof = lerpProfile(from, target, ease(t))
      apply()
      if (t >= 1) { stage.update = fireUpdate; syncSliders(); suggest() }
    }
  }))

  const chips = [...root.querySelectorAll('[data-glaze]')]
  chips.forEach((chip) => chip.addEventListener('click', () => {
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)))
    stage.setGlaze(glazeOf(chip))
    if (!fired) {
      u.uGlazed.value = 1
      u.uWet.value = 0
      u.uClay.value.set('#d8c8b2')
      say(root.dataset.msgGlazed || 'Glazed. Raw glaze looks chalky until it is fired.')
    }
  }))

  const fireBtn = root.querySelector('[data-kiln-fire]')
  const fireUpdate = (dt) => {
    if (firing < 0) return
    firing += dt / (reduceMotion() ? 0.01 : 3.2)
    const p = Math.min(1, firing)
    u.uHeat.value = Math.sin(Math.min(1, p / 0.8) * Math.PI)
    u.uFired.value = MathUtils.clamp((p - 0.45) / 0.35, 0, 1)
    stage.spinSpeed = 0.5
    root.style.setProperty('--heat', u.uHeat.value.toFixed(3))
    if (p >= 1) {
      firing = -1
      fired = true
      root.classList.add('is-fired')
      say(root.dataset.msgFired || 'Fired at 1,280°C. Here is your piece.')
      if (fireBtn) fireBtn.textContent = fireBtn.dataset.again || 'Throw another'
    }
  }
  stage.update = fireUpdate

  const reset = () => {
    fired = false
    root.classList.remove('is-fired')
    u.uFired.value = 0
    u.uGlazed.value = 0
    u.uHeat.value = 0
    u.uWet.value = 0.7
    u.uClay.value.set('#a88a72')
    stage.spinSpeed = 2.2
    chips.forEach((c) => c.setAttribute('aria-pressed', 'false'))
    if (fireBtn) fireBtn.textContent = fireBtn.dataset.label || 'Fire it'
    say(root.dataset.msgStart || 'Drag on the clay to shape it.')
  }

  fireBtn?.addEventListener('click', () => {
    if (fired) { prof = clone(base); heightK = 1; if (sliders.height) sliders.height.value = '100'; apply(); syncSliders(); reset(); suggest(); return }
    if (u.uGlazed.value < 1) {
      const c = chips[0]
      if (c) c.click()
    }
    u.uWet.value = 0
    firing = 0
    say(root.dataset.msgFiring || 'Firing… 1,280°C')
  })

  // What you threw, and where to find something like it
  const suggest = () => {
    if (!result) return
    const H = prof[N - 1][1] * heightK
    const maxR = Math.max(...prof.map((p) => p[0]))
    const rim = prof[N - 1][0]
    const ratio = H / (maxR * 2)
    let kind = 'cups'
    if (ratio < 0.5) kind = 'bowls'
    else if (rim < maxR * 0.6 && ratio > 0.75) kind = 'vases'
    else if (maxR > 7.5) kind = 'planters'
    result.querySelectorAll('[data-kind]').forEach((a) => { a.hidden = a.dataset.kind !== kind })
    const dims = root.querySelector('[data-kiln-dims]')
    if (dims) dims.textContent = `${Math.round(H)} × ${Math.round(maxR * 2)} cm`
  }

  // keyboard access to the brush via the sliders; the canvas itself only turns
  syncSliders()
  suggest()
  apply()
  return stage
}

function productMode(root, canvas) {
  const stage = new Stage(canvas, { shape: root.dataset.shape, spinSpeed: 0.3, shadow: 0.22 })
  stage.enableTurn()
  stage.frameSnap = true
  if (root.dataset.glaze) stage.setGlaze(root.dataset.glaze, true)
  if (root.dataset.clay) stage.u.uClay.value.set(root.dataset.clay)
  if (root.dataset.dip) stage.u.uDip.value = Number(root.dataset.dip)
  if (root.dataset.raw === 'true') stage.u.uGlazed.value = 0
  // the product form dispatches this when the variant changes
  document.addEventListener('kiln:glaze', (e) => {
    if (!e.detail) return
    if (e.detail.raw) { stage.u.uGlazed.value = 0; if (e.detail.hex) stage.u.uClay.value.set(e.detail.hex); return }
    stage.u.uGlazed.value = 1
    stage.setGlaze(e.detail.hex)
  })
  return stage
}

const MODES = { hero: heroMode, process: processMode, studio: studioMode, product: productMode }

function webglOK() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

export function mount(root) {
  if (root.__kiln) return root.__kiln
  const canvas = root.querySelector('canvas[data-kiln-canvas]')
  const mode = MODES[root.dataset.kiln]
  if (!canvas || !mode) return null
  if (!webglOK()) { root.classList.add('kiln-fallback'); return null }
  try {
    root.__kiln = mode(root, canvas)
    root.classList.add('kiln-ready')
    return root.__kiln
  } catch (err) {
    console.warn('[kiln] 3D unavailable', err)
    root.classList.add('kiln-fallback')
    return null
  }
}

export function mountAll(scope = document) {
  scope.querySelectorAll('[data-kiln]').forEach((el) => {
    // mount lazily, shortly before the section scrolls into view
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      mount(el)
    }, { rootMargin: '400px' })
    io.observe(el)
  })
}

mountAll()
// theme editor: re-mount sections when they are added or re-rendered
document.addEventListener('shopify:section:load', (e) => mountAll(e.target))
