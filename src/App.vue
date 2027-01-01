<script setup lang="ts">
import { nextTick, computed, onMounted, onUnmounted, ref, watch } from 'vue'
import type { start } from './scene'

const route = [
  [
    'Pickup',
    'Ready at the counter.',
    'Pack your parcel, tape it shut and stick the label on top. Drop it at the purple Post on Market Street by noon for a ride today.',
  ],
  [
    'In transit',
    'A ride across town.',
    'Our little electric van shares the trip with other parcels on your route. Need it sooner? Pick Rush for the next departure.',
  ],
  [
    'Drop-off',
    'Right to their door.',
    'A Pal hands the parcel to your recipient. Nobody home? We bring it back to the Post for collection the next morning.',
  ],
]
const faq = [
  [
    'Can I send a real parcel?',
    'Parcel Pals is an interactive portfolio demo. The city, rates and delivery windows are fictional. Printing a label won’t place an order or charge you.',
  ],
  [
    'What fits in the van?',
    'Small boxes fit a paperback, medium boxes fit a pair of sneakers and large boxes fit a small lamp. Choose the smallest size that fits both the dimensions and weight of your packed item.',
  ],
  [
    'How are prices calculated?',
    'Small, medium and large parcels start at $5, $8 and $12. Each extra district on the route adds $2. Rush delivery adds $4. All prices are in US dollars.',
  ],
  [
    'What happens to my details?',
    'The label is created in this tab. Your entries stay in memory until you refresh or leave the page. Use fictional names and addresses for the demo.',
  ],
]
const boxes = [
  { name: 'Small', dims: '22 × 16 × 8 cm', kg: 1, price: 5 },
  { name: 'Medium', dims: '35 × 25 × 18 cm', kg: 5, price: 8 },
  { name: 'Large', dims: '50 × 40 × 30 cm', kg: 10, price: 12 },
]
const districts = ['Market Street', 'Clover Park', 'Sunset Hill', 'Harbor End']
const destination = ref(1),
  size = ref(0),
  rush = ref(false)
const total = computed(() => boxes[size.value].price + destination.value * 2 + (rush.value ? 4 : 0))
const eta = computed(() => (rush.value ? 'Within 2 hours' : 'Today by 6 pm'))
const form = ref<HTMLDialogElement>(),
  preview = ref(false),
  recipient = ref('Jamie Reed'),
  address = ref('8 Daisy Lane')
const menu = ref(false),
  toggle = ref<HTMLButtonElement>()
const canvas = ref<HTMLCanvasElement>(),
  fallback = ref(false),
  intro = ref(true),
  ready = ref(false)
let scene: ReturnType<typeof start> | undefined
watch(size, (value) => scene?.setSize(1 + value * 0.11))
function closeMenu() {
  menu.value = false
  toggle.value?.focus()
}
async function toggleMenu() {
  menu.value = !menu.value
  await nextTick()
  if (menu.value) document.querySelector<HTMLAnchorElement>('nav a')?.focus()
}
function openLabel() {
  preview.value = false
  menu.value = false
  form.value?.showModal()
  form.value?.scrollTo(0, 0)
}
async function showPreview(value: boolean) {
  preview.value = value
  await nextTick()
  form.value?.scrollTo(0, 0)
  form.value?.querySelector('h2')?.focus({ preventScroll: true })
}
function print() {
  window.print()
}
function focusStep(e: FocusEvent) {
  const link = e.target as HTMLElement
  if (link.matches(':focus-visible') && link.parentElement?.style.opacity === '0') {
    link.closest('section')?.scrollIntoView({ behavior: 'instant' })
  }
}
function updateIntro() {
  intro.value = window.scrollY < innerHeight * 0.27
  const mobile = matchMedia('(max-width:760px),(max-aspect-ratio:9/10)').matches
  const stage = canvas.value?.parentElement
  if (!stage) return
  const sticky = stage.parentElement!.getBoundingClientRect()
  const estimate = document.getElementById('estimate')!.getBoundingClientRect()
  const h = sticky.height
  if (!h) return
  const approach = Math.max(0, Math.min(1, 1 - (estimate.top - sticky.top) / h))
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  for (const section of document.querySelectorAll<HTMLElement>('.step')) {
    const offset = section.getBoundingClientRect().top / h
    const copy = section.firstElementChild as HTMLElement
    // Cross-fade the route copy in a reserved area above the canvas.
    const fade = Math.max(0, Math.min(1, (0.49 - Math.abs(offset)) * 7))
    copy.style.opacity = mobile ? String(reduced ? Math.round(fade) : fade) : ''
    copy.style.transform = mobile ? 'translateY(' + -offset * h + 'px)' : ''
    copy.style.pointerEvents = mobile && fade === 0 ? 'none' : ''
  }
  // Keep the model above the leading edge of the quote as the form enters.
  const shift = Math.min(0, estimate.top - sticky.top - h * 0.55)
  const shrink = 1 - 0.33 * Math.min(1, approach * 1.95)
  stage.style.transform = mobile ? 'translateY(' + shift + 'px) scale(' + shrink + ')' : ''
}
onMounted(async () => {
  window.addEventListener('scroll', updateIntro, { passive: true })
  window.addEventListener('resize', updateIntro)
  updateIntro()
  try {
    const [{ start }] = await Promise.all([import('./scene'), document.fonts.load('700 48px Fredoka')])
    if (!canvas.value?.getContext('webgl2', { alpha: true, antialias: true }))
      throw Error('WebGL unavailable')
    scene = start(
      canvas.value,
      Array.from(document.querySelectorAll<HTMLElement>('.stop')),
      () => (fallback.value = true),
    )
    scene.setSize(1 + size.value * 0.11)
    ready.value = true
  } catch {
    fallback.value = true
  }
})
onUnmounted(() => {
  scene?.destroy()
  window.removeEventListener('scroll', updateIntro)
  window.removeEventListener('resize', updateIntro)
})
</script>

<template>
  <svg class="defs" aria-hidden="true">
    <defs>
      <symbol id="arrow" viewBox="0 0 24 24"><path d="M3 12h17m-7-7 7 7-7 7" /></symbol>
      <symbol id="spark" viewBox="0 0 40 52">
        <path d="M20 2 Q21 23 38 26 Q22 27 20 50 Q18 27 2 26 Q18 24 20 2Z" />
      </symbol>
      <symbol id="tag" viewBox="0 0 24 24">
        <path d="M3 4q0-1 1-1h8l10 10-9 9L3 12Z" />
        <circle cx="8.3" cy="8.3" r="1.4" />
      </symbol>
    </defs>
  </svg>
  <header
    id="home"
    @keydown.esc="closeMenu"
  >
    <a class="brand" href="#home" @click="menu = false"><img src="/pal.svg" alt="" />Parcel Pals</a>
    <nav id="menu" :class="{ open: menu }" @click="menu = false">
      <a href="#route">How it works</a><a href="#estimate">Pricing</a><a href="#faq">FAQs</a>
    </nav>
    <button class="pill dark" @click="openLabel">
      <svg><use href="#tag" /></svg>Create label
    </button>
    <button
      ref="toggle"
      class="menu"
      :aria-expanded="menu"
      aria-controls="menu"
      aria-label="Toggle navigation"
      @click="toggleMenu"
    >
      <svg viewBox="0 0 24 24"><path :d="menu ? 'M5 5l14 14M19 5 5 19' : 'M2 8h20M2 16h20'" /></svg>
    </button>
  </header>
  <main @click="menu = false">
    <div class="journey">
      <div class="sticky">
        <div class="stage" :class="{ intro }">
          <img
            v-if="fallback || !ready"
            class="still"
            src="/city.webp"
            alt="A miniature town with a yellow Parcel Pals delivery van"
          />
          <canvas
            v-show="!fallback"
            ref="canvas"
            aria-label="3D delivery route. Drag sideways to rotate the town."
          ></canvas>
          <template v-if="intro">
            <svg class="spark left"><use href="#spark" /></svg>
            <svg class="spark right"><use href="#spark" /></svg>
            <svg class="spark tiny"><use href="#spark" /></svg>
            <div class="cloud one"></div>
            <div class="cloud two"></div>
          </template>
        </div>
        <button
          v-if="intro && ready && !fallback"
          class="rotate"
          aria-label="Rotate the town"
          @click="scene?.rotate()"
        >
          <span>Give it a spin!</span>
          <svg class="loop" viewBox="0 0 65 32">
            <path d="M2 8c8 19 32 12 27 1-5-11-20 16 31 11m-8-7 9 7-9 8" />
          </svg>
          <svg class="circle" viewBox="0 0 28 28">
            <path d="M8 19c-9-3-7-11 6-11 15 0 16 12 0 12m4-4-4 4 4 4" />
          </svg>
        </button>
      </div>
      <section class="hero stop">
        <div class="copy">
          <h1>
            Big city.<svg class="rays" viewBox="0 0 70 60"><path d="M9 29 16 6m10 31L49 15M36 51l26-4" /></svg
            ><br />
            <span
              >Little van.<svg viewBox="0 0 200 22" preserveAspectRatio="none">
                <path d="M4 17Q93 -6 193 10Q112 9 41 19" /></svg
            ></span>
          </h1>
          <p>Same-day delivery for the little things that matter. From your neighborhood to theirs.</p>
          <a href="#estimate" class="pill"
            >Get an estimate <svg><use href="#arrow" /></svg
          ></a>
        </div>
        <a href="#route" class="scroll"
          ><svg class="circle"><use href="#arrow" /></svg>Scroll to explore</a
        >
      </section>
      <section
        v-for="([name, title, body], i) in route"
        :id="i ? 'step' + i : 'route'"
        :key="name"
        class="step stop"
      >
        <div class="copy">
          <b>0{{ i + 1 }} / 03 &nbsp; · &nbsp; {{ name }}</b>
          <h2>{{ title }}</h2>
          <p>{{ body }}</p>
          <a class="next" @focus="focusStep" :href="i === 2 ? '#estimate' : '#step' + (i + 1)"
            >{{ i === 2 ? 'Estimate my delivery' : route[i + 1][0] }} <svg><use href="#arrow" /></svg
          ></a>
        </div>
      </section>
      <section id="estimate" class="stop">
        <div class="copy">
          <h2>What’s the fare?</h2>
          <p>Demo rates from the Market Street Post</p>
          <label
            >Deliver to
            <select v-model="destination">
              <option v-for="(district, i) in districts" :value="i" :key="district">{{ district }}</option>
            </select>
          </label>
          <fieldset>
            <legend>Box size</legend>
            <div class="choices">
              <button v-for="(box, i) in boxes" :key="box.name" :aria-pressed="size === i" @click="size = i">
                {{ box.name }}
              </button>
            </div>
            <small>{{ boxes[size].dims }} · Up to {{ boxes[size].kg }} kg</small>
          </fieldset>
          <label class="rush"><input type="checkbox" v-model="rush" /> Rush delivery (+$4)</label>
          <div class="quote">
            <output aria-live="polite"
              ><strong>${{ total }} USD</strong>{{ eta }}</output
            >
            <button class="pill" @click="openLabel">
              Create label <svg><use href="#arrow" /></svg>
            </button>
          </div>
        </div>
      </section>
    </div>
    <section id="faq">
      <h2>Good to know.</h2>
      <div>
        <details v-for="[q, a] in faq" :key="q">
          <summary>{{ q }}</summary>
          <p>{{ a }}</p>
        </details>
      </div>
    </section>
  </main>
  <footer>
    <a href="#home" class="brand"><img src="/pal.svg" alt="" />Parcel Pals</a>
    <span>Portfolio demo · No real shipments</span>
    <a href="#home" class="next"
      >Back to top <svg><use href="#arrow" /></svg
    ></a>
  </footer>
  <dialog ref="form" aria-labelledby="label-title">
    <button class="close" aria-label="Close" @click="form?.close()">×</button>
    <h2 id="label-title" tabindex="-1">{{ preview ? 'Your demo label' : 'Create a label' }}</h2>
    <form v-if="!preview" @submit.prevent="showPreview(true)">
      <p>Try a fictional delivery. No booking or payment.</p>
      <label>Recipient<input v-model="recipient" required maxlength="45" pattern=".*\S.*" /></label>
      <label>Street address<input v-model="address" required maxlength="80" pattern=".*\S.*" /></label>
      <label
        >District<select v-model="destination">
          <option v-for="(district, i) in districts" :value="i" :key="district">{{ district }}</option>
        </select></label
      >
      <label
        >Size<select v-model="size">
          <option v-for="(box, i) in boxes" :value="i" :key="box.name">
            {{ box.name }} · {{ box.dims }} · {{ box.kg }} kg
          </option>
        </select></label
      >
      <label class="rush"><input type="checkbox" v-model="rush" />Rush delivery (+$4)</label>
      <button class="pill">
        Preview label · ${{ total }} <svg><use href="#arrow" /></svg>
      </button>
    </form>
    <template v-else>
      <article>
        <div class="brand"><img src="/pal.svg" alt="" />Parcel Pals</div>
        <b>DEMO · NOT VALID FOR SHIPPING</b>
        <p>From &nbsp; Market Street Post</p>
        <small>Deliver to</small>
        <h3>{{ recipient }}<br />{{ address }}<br />{{ districts[destination] }}</h3>
        {{ boxes[size].name }} · {{ boxes[size].kg }} kg max · {{ rush ? 'Rush' : 'Standard' }} · ${{
          total
        }}
        USD
        <div class="bars"></div>
        PP–0{{ destination + 1 }}–0{{ size + 1 }}–SAMPLE
      </article>
      <div class="quote">
        <button class="next" @click="showPreview(false)">Edit details</button
        ><button class="pill" @click="print">Print label</button>
      </div>
    </template>
  </dialog>
</template>
