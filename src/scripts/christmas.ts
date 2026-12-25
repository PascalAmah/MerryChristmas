const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Optional greeting name: /?to=Name
const to = new URLSearchParams(location.search).get('to')?.trim().slice(0, 30);
if (to) $('#greeting').textContent = `Merry Christmas, ${to}!`;

// Scroll reveal
const reveal = (el: Element) => el.classList.add('in');
if (reduce) document.querySelectorAll('[data-reveal], .letter article').forEach(reveal);
else {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); }
  }, { threshold: 0.15 });
  document.querySelectorAll('[data-reveal], .letter article').forEach((el) => io.observe(el));
  // Reveal elements already in view on load (hero-adjacent) straight away
  requestAnimationFrame(() => {
    document.querySelectorAll('[data-reveal], .letter article').forEach((el) => {
      if (el.getBoundingClientRect().top < innerHeight * 0.85) reveal(el);
    });
  });
}

// Scroll progress + active nav link
const progress = $<HTMLElement>('#progress');
const links = [...document.querySelectorAll<HTMLAnchorElement>('nav a')];
const sections = links.map((a) => document.querySelector<HTMLElement>(a.hash)!);
const onScroll = () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  progress.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  let active = 0;
  sections.forEach((s, i) => { if (s.getBoundingClientRect().top <= innerHeight * 0.4) active = i; });
  links.forEach((a, i) => a.setAttribute('aria-current', String(i === active)));
};
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Tree reacts to pointer (subtle tilt + parallax)
const treeWrap = $<HTMLElement>('.tree-wrap');
if (!reduce && matchMedia('(pointer: fine)').matches) {
  const hero = $<HTMLElement>('#home');
  hero.addEventListener('pointermove', (e) => {
    const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
    treeWrap.style.transform = `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 8}deg) translate(${x * 10}px, ${y * 8}px)`;
  });
  hero.addEventListener('pointerleave', () => (treeWrap.style.transform = ''));
}

// Confetti burst on unwrap
const canvas = $<HTMLCanvasElement>('#confetti');
const ctx = canvas.getContext('2d');
const colors = ['#D6B477', '#F8F5EC', '#E8C98A', '#3E8260', '#fff3d6'];
type Bit = { x: number; y: number; vx: number; vy: number; r: number; s: number; c: string; life: number };
let bits: Bit[] = [], raf = 0;
const size = () => { canvas.width = innerWidth; canvas.height = innerHeight; };
size(); addEventListener('resize', size);
const burst = (cx: number, cy: number) => {
  if (reduce || !ctx) return;
  for (let i = 0; i < 140; i++) {
    const a = Math.random() * Math.PI * 2, v = 3 + Math.random() * 8;
    bits.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 4, r: Math.random() * 6.28, s: 3 + Math.random() * 5, c: colors[i % colors.length], life: 1 });
  }
  if (!raf) raf = requestAnimationFrame(tick);
};
const tick = () => {
  ctx!.clearRect(0, 0, canvas.width, canvas.height);
  bits = bits.filter((b) => b.life > 0);
  for (const b of bits) {
    b.vy += 0.16; b.vx *= 0.99; b.x += b.vx; b.y += b.vy; b.r += 0.1; b.life -= 0.012;
    ctx!.save(); ctx!.translate(b.x, b.y); ctx!.rotate(b.r); ctx!.globalAlpha = Math.max(0, b.life);
    ctx!.fillStyle = b.c; ctx!.fillRect(-b.s / 2, -b.s / 2, b.s, b.s * 0.6); ctx!.restore();
  }
  raf = bits.length ? requestAnimationFrame(tick) : 0;
};

// Unwrap surprise: the box opens and the message card flies out in an overlay
const surprise = $<HTMLElement>('#surprise');
const overlay = $<HTMLElement>('#giftOverlay');
const giftBtn = $<HTMLButtonElement>('#unwrap'), unwrapBtn = $<HTMLButtonElement>('#unwrapBtn');
let lastFocus: HTMLElement | null = null;
const openGift = () => {
  if (surprise.classList.contains('open')) return;
  lastFocus = document.activeElement as HTMLElement;
  surprise.classList.add('open');
  unwrapBtn.disabled = true;
  unwrapBtn.setAttribute('aria-expanded', 'true');
  giftBtn.setAttribute('aria-expanded', 'true');
  giftBtn.tabIndex = -1;
  $<HTMLElement>('#unwrappedHint').hidden = false;
  const r = giftBtn.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height / 2);
  setTimeout(() => {
    overlay.hidden = false;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => overlay.classList.add('show'));
    burst(innerWidth / 2, innerHeight * 0.35);
    $<HTMLButtonElement>('#closeGift').focus();
  }, reduce ? 0 : 420);
};
const closeGift = () => {
  overlay.classList.remove('show');
  document.body.style.overflow = '';
  setTimeout(() => { overlay.hidden = true; lastFocus?.focus(); }, reduce ? 0 : 400);
};
giftBtn.addEventListener('click', openGift);
unwrapBtn.addEventListener('click', openGift);
$('#closeGift').addEventListener('click', closeGift);
$('#closeGiftBtn').addEventListener('click', closeGift);
overlay.addEventListener('click', (e) => { if (e.target === overlay) closeGift(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !overlay.hidden) closeGift(); });

// Music
const audio = $<HTMLAudioElement>('#audio'), music = $<HTMLButtonElement>('#music');
const sync = () => {
  const on = !audio.paused;
  music.setAttribute('aria-pressed', String(on));
  music.setAttribute('aria-label', on ? 'Pause music' : 'Play music');
};
audio.volume = 0.5;
audio.addEventListener('play', sync);
audio.addEventListener('pause', sync);
audio.addEventListener('error', () => (music.hidden = true));
music.addEventListener('click', () => (audio.paused ? audio.play().catch(() => (music.hidden = true)) : audio.pause()));

// Wish form (Formspree)
const wishForm = $<HTMLFormElement>('#wishForm');
const wishStatus = $<HTMLElement>('#wishStatus');
const wishBtn = wishForm.querySelector<HTMLButtonElement>('button[type=submit]')!;
wishForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  wishBtn.disabled = true;
  wishStatus.classList.remove('error');
  wishStatus.textContent = 'Sending your wish…';
  try {
    const res = await fetch(wishForm.action, {
      method: 'POST',
      body: new FormData(wishForm),
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) throw new Error();
    wishForm.reset();
    wishStatus.textContent = 'Your wish has been sent with love ✦ Thank you.';
  } catch {
    wishStatus.classList.add('error');
    wishStatus.textContent = 'Something went wrong. Please try again in a moment.';
  } finally {
    wishBtn.disabled = false;
  }
});

// Share link: use the address being viewed if no production URL was set at build time.
const share = $<HTMLAnchorElement>('#share');
let url = $<HTMLLinkElement>('link[rel=canonical]').href;
if (url.includes('localhost')) url = location.origin + location.pathname;
share.href = `https://wa.me/?text=${encodeURIComponent(`${share.dataset.text} ${url}`)}`;
