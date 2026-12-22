const menu = document.querySelector('.toggle');
const links = document.querySelector('#links');
const reel = document.querySelector('dialog');
const film = reel.querySelector('video');
const stages = [...document.querySelectorAll('.stage')];
const motion = matchMedia('(prefers-reduced-motion: no-preference)');

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.textContent = open ? 'Close ×' : 'Menu +';
  links.classList.toggle('open', open);
}
menu.addEventListener('click', () => setMenu(!links.classList.contains('open')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && links.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
document.querySelector('.reel').addEventListener('click', () => {
  reel.showModal();
  film.currentTime = 0;
  film.play().catch(() => { /* Native play controls are available. */ });
});
reel.addEventListener('close', () => film.pause());
reel.addEventListener('click', event => {
  if (event.target === reel) reel.close();
});

function select(stage) {
  for (const other of stages) {
    other.classList.toggle('on', other === stage);
    if (stage !== other) other.querySelector('video').pause();
  }
  if (motion.matches) {
    stage.querySelector('video').play().catch(() => { /* Poster stays visible. */ });
  }
}
const visible = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) entry.target.querySelector('video').pause();
  }
});
stages.forEach((stage, index) => {
  const pause = () => stage.querySelector('video').pause();
  visible.observe(stage);
  stage.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'touch') select(stage);
  });
  stage.addEventListener('focus', () => select(stage));
  stage.addEventListener('pointerleave', pause);
  stage.addEventListener('blur', pause);
  stage.addEventListener('keydown', event => {
    if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    const delta = event.key === 'ArrowDown' ? 1 : -1;
    const next = stages[(index + delta + stages.length) % stages.length];
    next.focus({preventScroll:true});
    next.scrollIntoView({block:'center'});
  });
});
document.querySelectorAll('a[href="#stages"]').forEach(link => {
  link.addEventListener('click', event => {
    event.preventDefault(); // following the hash would drop focus from the stage
    document.querySelector('#stages').scrollIntoView();
    stages[0].focus({preventScroll:true});
  });
});