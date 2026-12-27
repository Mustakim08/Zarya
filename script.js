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
const TORA_URL = 'ToraConverter/index.html';
$('#toraLink').addEventListener('click', e => {
  e.preventDefault();
  window.open(TORA_URL, '_blank', 'noopener,noreferrer');
});

// First-visit welcome transmission with a randomly selected crew member
const overlay = $('#welcomeOverlay');
const welcomeCopyText = $('#welcomeText');
const crewGreetings = [
  { name: 'REN KISARAGI / COMMANDER', image: 'assets/crew-1.png', text: 'Halo, penjelajah! Aku Ren, komandan kru ZARYA. Di sini, ide-ide kecil punya ruang untuk tumbuh menjadi sesuatu yang nyata. Siap memulai misi?' },
  { name: 'AIKA HOSHINO / SCIENCE', image: 'assets/crew-2.png', text: 'Hai! Aku Aika dari divisi sains. Aku senang menemukan kemungkinan baru dari setiap pertanyaan. Yuk, kita jelajahi ide-ide menarik di ZARYA!' },
  { name: 'HARU TACHIBANA / ENGINEERING', image: 'assets/crew-3.png', text: 'Yo, aku Haru! Tugasku memastikan semua sistem berjalan. Di ZARYA, kita bukan cuma membayangkan sesuatu—kita membangunnya. Siap lihat hasilnya?' },
  { name: 'MIKA AMANE / COMMUNICATION', image: 'assets/crew-4.png', text: 'Halo halo, penjelajah! Aku Mika. Selamat datang di markas ZARYA! Ada banyak hal seru yang sedang kami siapkan. Jangan lupa mampir ke ruang proyek, ya!' }
];
let typingTimer;
function closeIntro() {
  overlay.classList.remove('active');
  overlay.setAttribute('aria-hidden', 'true');
  sessionStorage.setItem('zarya-intro-seen', '1');
  clearTimeout(typingTimer);
}
function typeText(text, index = 0) {
  if (!overlay.classList.contains('active')) return;
  welcomeCopyText.textContent = text.slice(0, index);
  if (index < text.length) typingTimer = setTimeout(() => typeText(text, index + 1), 20);
}
if (!sessionStorage.getItem('zarya-intro-seen')) {
  const member = crewGreetings[Math.floor(Math.random() * crewGreetings.length)];
  $('#welcomeCharacterImage').src = member.image;
  $('#welcomeCharacterName').textContent = member.name;
  setTimeout(() => {
    overlay.classList.add('active');
    overlay.setAttribute('aria-hidden', 'false');
    typeText(member.text);
  }, 450);
}
$('#skipBtn').addEventListener('click', closeIntro);
$('#exploreBtn').addEventListener('click', closeIntro);
