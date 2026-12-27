const $ = (s) => document.querySelector(s);
const root = document.documentElement;

// Theme preference
const savedTheme = localStorage.getItem('zarya-theme');
if (savedTheme) root.dataset.theme = savedTheme;
$('#themeToggle').addEventListener('click', () => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  root.dataset.theme = next;
  localStorage.setItem('zarya-theme', next);
  $('#themeToggle').textContent = next === 'dark' ? '☾' : '☼';
});
$('#themeToggle').textContent = root.dataset.theme === 'dark' ? '☾' : '☼';

// Local clock
function updateClock() {
  $('#clock').textContent = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
  }).format(new Date()) + ' WIB';
}
updateClock(); setInterval(updateClock, 1000);

// Decorative starfield
const starfield = $('#starfield');
for (let i = 0; i < 65; i++) {
  const star = document.createElement('i');
  star.className = 'star';
  star.style.left = Math.random() * 100 + '%';
  star.style.top = Math.random() * 100 + '%';
  star.style.animationDelay = Math.random() * 4 + 's';
  star.style.opacity = .25 + Math.random() * .65;
  starfield.appendChild(star);
}

// Reveal on scroll
const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: .12 });
document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

// Mobile navigation
$('#menuToggle').addEventListener('click', () => $('.nav-links').classList.toggle('open'));
document.querySelectorAll('.nav-links a').forEach(a => a.addEventListener('click', () => $('.nav-links').classList.remove('open')));

// Tora Converter URL: replace this with the deployed Tora Converter address.
const TORA_URL = 'https://example.com';
$('#toraLink').addEventListener('click', e => {
  if (TORA_URL === 'https://example.com') {
    e.preventDefault();
    alert('Tambahkan URL website Tora Converter di file script.js pada bagian TORA_URL.');
  } else {
    e.preventDefault();
    window.open(TORA_URL, '_blank', 'noopener,noreferrer');
  }
});

// First-visit welcome transmission
const overlay = $('#welcomeOverlay');
const welcomeCopy = [
  'Halo, penjelajah! Aku bagian dari kru ZARYA. Di sini, ide-ide kecil mendapat kesempatan untuk tumbuh menjadi sesuatu yang nyata. Siap melihat apa yang sedang kami bangun?',
  'Selamat datang di ZARYA. Kami menjelajahi kemungkinan baru lewat teknologi dan kreativitas. Perjalanan digital kita dimulai dari rasa ingin tahu.',
  'Transmisi diterima! ZARYA adalah ruang untuk bereksperimen, menciptakan, dan menghadirkan solusi digital yang bermanfaat. Yuk, mulai eksplorasi!'
];
function closeIntro() {
  overlay.classList.remove('active');
  overlay.setAttribute('aria-hidden', 'true');
  sessionStorage.setItem('zarya-intro-seen', '1');
}
function typeText(text, index = 0) {
  if (!overlay.classList.contains('active')) return;
  welcomeCopyText.textContent = text.slice(0, index);
  if (index < text.length) setTimeout(() => typeText(text, index + 1), 22);
}
const welcomeCopyText = $('#welcomeText');
if (!sessionStorage.getItem('zarya-intro-seen')) {
  setTimeout(() => {
    overlay.classList.add('active');
    overlay.setAttribute('aria-hidden', 'false');
    typeText(welcomeCopy[Math.floor(Math.random() * welcomeCopy.length)]);
  }, 450);
}
$('#skipBtn').addEventListener('click', closeIntro);
$('#exploreBtn').addEventListener('click', closeIntro);
