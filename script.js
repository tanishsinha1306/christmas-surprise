const $ = id => document.getElementById(id);
const screens = [...document.querySelectorAll('.screen')];
let current = 0, muted = false, revealed = false, timers = [];
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const stopTimers = () => { timers.forEach(clearTimeout); timers = []; };

/* ---------- Sound (made in the browser, no audio files needed) ---------- */
let audio, master, note = 0;
function tone(freq, start, length, volume, type = 'sine', endFreq) {
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, start + length);
  g.gain.setValueAtTime(0.001, start);
  g.gain.exponentialRampToValueAtTime(volume, start + 0.03);
  g.gain.exponentialRampToValueAtTime(0.001, start + length);
  o.connect(g).connect(master);
  o.start(start); o.stop(start + length);
}
// Jingle Bells, soft music-box style: [frequency, beats]
const E = 659, G = 784, C = 523, D = 587, F = 698;
const song = [[E,1],[E,1],[E,2],[E,1],[E,1],[E,2],[E,1],[G,1],[C,1.5],[D,.5],[E,4],
  [F,1],[F,1],[F,1.5],[F,.5],[F,1],[E,1],[E,1],[E,.5],[E,.5],[E,1],[D,1],[D,1],[E,1],[D,2],[G,2]];
function playNext() {
  const [f, beats] = song[note++ % song.length];
  tone(f, audio.currentTime, beats * .5, .07, 'triangle');
  setTimeout(playNext, beats * 320);
}
function startMusic() {
  if (audio) { audio.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  audio = new AC();
  master = audio.createGain();
  master.gain.value = muted ? 0 : 1;
  master.connect(audio.destination);
  playNext();
}
function hoHoHo() {
  if (!audio || muted) return;
  [0, .4, .8].forEach(t => tone(190, audio.currentTime + t, .32, .35, 'sawtooth', 100));
  if (window.speechSynthesis) {
    const s = new SpeechSynthesisUtterance('Ho! Ho! Ho!');
    s.pitch = .2; s.rate = .8; s.lang = 'en-US';
    speechSynthesis.speak(s);
  }
}
$('mute').onclick = () => {
  muted = !muted;
  startMusic();
  if (master) master.gain.value = muted ? 0 : 1;
  if (muted && window.speechSynthesis) speechSynthesis.cancel();
  $('mute').textContent = muted ? '🔇' : '🔊';
  $('mute').ariaLabel = muted ? 'Unmute sound' : 'Mute sound';
};

/* ---------- Navigation ---------- */
function go(n) {
  stopTimers();
  if (window.speechSynthesis) speechSynthesis.cancel();
  document.querySelectorAll('.modal').forEach(m => m.hidden = true);
  screens[current].classList.remove('active');
  current = n;
  screens[n].classList.add('active');
  $('back').hidden = n === 0;
  window.scrollTo(0, 0);
  $('tree').classList.remove('glow');
  $('envelope').classList.remove('open');
  $('gift').classList.remove('shake');
  $('count').textContent = '';
  $('openGift').hidden = false;
  if (n === 2) showStage();
}
$('back').onclick = () => {
  // If the letter or hug is open, Back closes it first
  const open = document.querySelector('.modal:not([hidden])');
  if (open) closeModals(); else go(current - 1);
};
function closeModals() {
  stopTimers();
  document.querySelectorAll('.modal').forEach(m => m.hidden = true);
  $('envelope').classList.remove('open');
}
document.querySelectorAll('[data-close]').forEach(b => b.onclick = closeModals);
document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(+b.dataset.go));

/* ---------- Screen 1 ---------- */
$('begin').onclick = () => {
  startMusic();
  $('tree').classList.add('glow');
  addFlakes(120);
  stopTimers();
  later(() => { go(1); }, 1400);
};

/* ---------- Screen 2: letter ---------- */
$('openLetter').onclick = () => {
  stopTimers();
  $('envelope').classList.add('open');
  const lines = [...document.querySelectorAll('#message > p, .after')];
  lines.forEach(l => l.classList.remove('show'));
  later(() => {
    $('letter').hidden = false;
    document.querySelector('#letter .sheet').scrollTop = 0;
    lines.forEach((l, i) => later(() => {
      l.classList.add('show');
      l.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }, 500 + i * 1800));
  }, 900);
};

/* ---------- Screen 3: gift and Santa ---------- */
function showStage() {
  $('giftStage').hidden = revealed;
  $('reveal').hidden = !revealed;
  if (revealed) document.querySelectorAll('.pop').forEach(p => p.classList.add('show'));
}
function openGift() {
  if ($('openGift').hidden) return;
  startMusic();
  $('openGift').hidden = true;
  $('gift').classList.add('shake');
  ['3...', '2...', '1...'].forEach((t, i) => later(() => $('count').textContent = t, i * 900));
  later(() => {
    revealed = true;
    document.querySelectorAll('.pop').forEach(p => p.classList.remove('show'));
    $('giftStage').hidden = true;
    $('reveal').hidden = false;
    hoHoHo();
    addFlakes(80);
    document.querySelectorAll('.pop').forEach((p, i) => later(() => {
      p.classList.add('show');
      p.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }, 2200 + i * 1500));
  }, 2900);
}
$('openGift').onclick = openGift;
$('gift').onclick = openGift;
$('santa').onerror = () => $('santa').alt = 'Photo missing: add photos/santa.jpg';

/* ---------- Screen 4 ---------- */
$('hug').onclick = () => {
  stopTimers();
  $('hugModal').hidden = false;
  for (let i = 0; i < 24; i++) later(() => {
    const h = document.createElement('span');
    h.className = 'heart';
    h.textContent = ['❤️', '💖', '💛'][i % 3];
    h.style.left = Math.random() * 95 + 'vw';
    h.style.fontSize = 18 + Math.random() * 26 + 'px';
    document.body.append(h);
    setTimeout(() => h.remove(), 4000);
  }, i * 150);
};
$('replay').onclick = () => { revealed = false; flakes.length = 70; go(0); };

/* ---------- Lights ---------- */
const colors = ['#ff4b55', '#f0c66a', '#7ee0a0', '#ffffff'];
function bulb(parent, i) {
  const s = document.createElement('span');
  s.style.setProperty('--c', colors[i % 4]);
  s.style.animationDelay = (i % 5) * .3 + 's';
  parent.append(s);
  return s;
}
for (let i = 0; i < 14; i++) bulb($('garland'), i);
[[105,55],[85,90],[125,85],[65,130],[105,120],[145,135],[45,175],[85,165],[125,175],[170,180],[25,220],[70,210],[115,220],[160,212],[195,222]]
  .forEach(([x, y], i) => Object.assign(bulb($('tree').querySelector('b'), i).style, { left: x + 'px', top: y + 'px' }));

/* ---------- Snow and sparkles ---------- */
const canvas = $('snow'), ctx = canvas.getContext('2d'), flakes = [];
function resize() { canvas.width = innerWidth; canvas.height = innerHeight; }
function addFlakes(n) {
  for (let i = 0; i < n && flakes.length < 300; i++) flakes.push({
    x: Math.random() * innerWidth, y: Math.random() * innerHeight,
    r: Math.random() * 2.5 + .8, v: Math.random() * .8 + .3
  });
}
function draw(time) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#f0c66a';
  for (let i = 1; i < 30; i++) {   // twinkling stars
    ctx.globalAlpha = .3 + .3 * Math.sin(time / 500 + i);
    ctx.fillRect((i * 137) % canvas.width, (i * 89) % (canvas.height * .7), 2, 2);
  }
  ctx.globalAlpha = .8; ctx.fillStyle = '#fff';
  for (const f of flakes) {
    f.y += f.v; f.x += Math.sin(time / 1000 + f.r * 5) * .3;
    if (f.y > canvas.height) { f.y = -5; f.x = Math.random() * canvas.width; }
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill();
  }
  requestAnimationFrame(draw);
}
addEventListener('resize', resize);
resize(); addFlakes(70); requestAnimationFrame(draw);