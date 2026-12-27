(() => {
"use strict";
// Semua suara disintesis langsung (orisinal, tanpa file audio)
const Ctx = window.AudioContext || window.webkitAudioContext;
const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
let muted = get("tora-mute") === "1", ambientOn = get("tora-ambient") === "1";
let ac, out, noise, hum;
const boot = () => {
  if (!Ctx) return false;
  if (!ac) {
    ac = new Ctx();
    out = ac.createGain(); out.gain.value = 0.35; out.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state === "suspended") ac.resume();
  return true;
};
const env = (dur, peak, attack = 0.02) => {
  const g = ac.createGain(), t = ac.currentTime;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(out); return g;
};
const tone = (type, from, to, dur, peak, delay = 0) => {
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + delay;
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0, ac.currentTime); g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(out); o.start(t); o.stop(t + dur);
};
const hiss = (dur, peak, type, from, to, attack) => {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), t = ac.currentTime;
  s.buffer = noise; f.type = type; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
  s.connect(f).connect(env(dur, peak, attack)); s.start(t); s.stop(t + dur);
};
// auman: dua gelombang gergaji bergetar (getar tenggorokan) + napas
const beast = (dur, pitch, peak) => {
  const t = ac.currentTime, f = ac.createBiquadFilter(), am = ac.createGain(), lfo = ac.createOscillator(), depth = ac.createGain();
  f.type = "lowpass"; f.frequency.setValueAtTime(350, t); f.frequency.linearRampToValueAtTime(900, t + dur * 0.3); f.frequency.linearRampToValueAtTime(250, t + dur);
  am.gain.value = 0.6; lfo.frequency.value = 27; depth.gain.value = 0.4; lfo.connect(depth).connect(am.gain);
  am.connect(f).connect(env(dur, peak, dur * 0.2));
  [1, 1.07].forEach(m => { const o = ac.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(pitch * m, t); o.frequency.linearRampToValueAtTime(pitch * m * 1.35, t + dur * 0.3); o.frequency.linearRampToValueAtTime(pitch * m * 0.6, t + dur); o.connect(am); o.start(t); o.stop(t + dur); });
  lfo.start(t); lfo.stop(t + dur);
  hiss(dur, peak * 0.4, "bandpass", 600, 300, dur * 0.2);
};
const S = {
  click: () => tone("triangle", 520, 240, 0.07, 0.25),
  hover: () => tone("sine", 900, 1100, 0.04, 0.06),
  slash: () => hiss(0.18, 0.6, "highpass", 6000, 1500, 0.01),
  whoosh: () => hiss(0.45, 0.5, "bandpass", 250, 2400, 0.2),
  growl: () => beast(0.7, 58, 0.5),
  roar: () => beast(1.1, 92, 0.9),
  success: () => [523, 659, 784, 1047].forEach((f, i) => tone("sine", f, f, 0.3, 0.22, i * 0.08)),
  error: () => { tone("square", 196, 180, 0.14, 0.1); tone("square", 147, 130, 0.22, 0.1, 0.16); }
};
const dir = new URL("../audio/", document.currentScript.src);
const clips = {};
[["slash", 0.55], ["roar", 0.6]].forEach(([name, volume]) => {
  const a = new Audio(new URL(name + ".mp3", dir));
  a.preload = "auto"; a.volume = volume;
  const synth = S[name];
  clips[name] = a;
  // rekaman asli; suara sintesis hanya cadangan bila file gagal diputar
  S[name] = () => { a.currentTime = 0; a.play().catch(synth); };
});
const play = name => { if (!muted && boot()) S[name](); };
const ambient = () => {
  const want = ambientOn && !muted && !document.hidden;
  if (want && !hum && boot()) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; s.loop = true; f.type = "lowpass"; f.frequency.value = 180; g.gain.value = 0.18;
    s.connect(f).connect(g).connect(out); s.start(); hum = s;
  } else if (!want && hum) { hum.stop(); hum = null; }
};
const mk = (cls, fn, parent) => { const b = document.createElement("button"); b.type = "button"; b.className = cls; b.onclick = fn; parent.append(b); return b; };
const m = mk("snd", () => { muted = !muted; set("tora-mute", muted ? "1" : "0"); if (muted) Object.values(clips).forEach(a => a.pause()); paint(); ambient(); play("click"); }, document.body);
const foot = document.querySelector("footer .footer-bottom");
const a = foot && mk("calm-btn", () => { ambientOn = !ambientOn; set("tora-ambient", ambientOn ? "1" : "0"); paint(); ambient(); }, foot);
const paint = () => {
  m.innerHTML = `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 9h4l5-5v16l-5-5H4z"/><path d="${muted ? "m17 9 5 6m0-6-5 6" : "M17 8q3 4 0 8m3-11q5 7 0 14"}"/></svg>`; m.setAttribute("aria-label", muted ? "Nyalakan suara" : "Matikan suara");
  if (a) a.textContent = ambientOn ? "Ambient: ON" : "Ambient: OFF";
};
paint();
document.addEventListener("click", e => {
  ambient();
  if (e.target.closest(".tiger")) play("roar");
  else if (e.target.closest("button:not(.snd), .btn2, .tool-card, .donate-btn")) play("click");
}, true);
if (matchMedia("(hover: hover)").matches) document.addEventListener("pointerover", e => {
  const t = e.target.closest("button, .btn2, .tool-card, .donate-btn, .social a");
  // hanya bila audio sudah diaktifkan oleh klik pengguna
  if (t && ac && !t.contains(e.relatedTarget)) play("hover");
});
document.addEventListener("visibilitychange", ambient);
document.addEventListener("tora:roar", () => play("roar"));
document.addEventListener("tora:slash", () => { play("slash"); play("whoosh"); });
const status = document.querySelector(".ch-status");
let prev = "";
if (status) new MutationObserver(() => {
  const s = status.dataset.state || "";
  if (s === prev) return;
  prev = s;
  if (s === "ok") play("success");
  if (s === "err") { play("error"); play("growl"); }
}).observe(status, { attributes: true });

// Head tracking, magnetic button, parallax
const root = document.documentElement, calm = () => root.classList.contains("calm");
let px = 0, py = 0, wait = false;
const track = e => {
  px = e.clientX; py = e.clientY;
  if (wait || calm()) return;
  wait = true;
  requestAnimationFrame(() => {
    wait = false;
    document.querySelectorAll(".tiger:not(.off)").forEach(t => {
      const r = t.getBoundingClientRect(), clamp = v => Math.max(-1, Math.min(1, v));
      const x = clamp((px - r.left - r.width / 2) / 200), y = clamp((py - r.top - r.height / 2) / 200);
      t.style.setProperty("--hx", x * 6 + "px"); t.style.setProperty("--hy", y * 4 + "px"); t.style.setProperty("--hr", x * 7 + "deg");
      t.style.setProperty("--ex", x * 1.3 + "px"); t.style.setProperty("--ey", y + "px");
    });
  });
};
addEventListener("pointermove", track, { passive: true });
addEventListener("pointerdown", track, { passive: true });
if (matchMedia("(pointer: fine)").matches) document.querySelectorAll(".btn2, .donate-btn, .social a").forEach(b => {
  b.addEventListener("pointermove", e => {
    if (calm()) return;
    const r = b.getBoundingClientRect();
    b.style.setProperty("--mx", (e.clientX - r.left - r.width / 2) * 0.2 + "px");
    b.style.setProperty("--my", (e.clientY - r.top - r.height / 2) * 0.3 + "px");
  });
  b.addEventListener("pointerleave", () => { b.style.removeProperty("--mx"); b.style.removeProperty("--my"); });
});
const fx = document.querySelector(".fx");
if (fx) addEventListener("scroll", () => { if (!calm() && scrollY < 900) fx.style.setProperty("--px", scrollY * 0.35 + "px"); }, { passive: true });
})();
