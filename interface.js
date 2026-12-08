const translatableText = [...document.querySelectorAll('[data-ru]')].map(element => ({
  element,
  kk: element.textContent,
  ru: element.dataset.ru,
}));
const translatableLabels = [...document.querySelectorAll('[data-ru-label]')].map(element => ({
  element,
  kk: element.getAttribute('aria-label'),
  ru: element.dataset.ruLabel,
}));
const languages = document.querySelectorAll('[data-language]');
const titles = {kk: document.title, ru: 'Хакназар Сактаган — веб-разработчик'};
const descriptions = document.querySelector('meta[name="description"]');
const originalDescription = descriptions.content;

function setLanguage(language) {
  document.documentElement.lang = language;
  document.title = titles[language];
  descriptions.content = language === 'ru'
    ? 'Портфолио Хакназара Сактагана. Веб-проекты, услуги и контакты.'
    : originalDescription;
  for (const entry of translatableText) entry.element.textContent = entry[language];
  for (const entry of translatableLabels) entry.element.setAttribute('aria-label', entry[language]);
  for (const button of languages) {
    button.setAttribute('aria-pressed', String(button.dataset.language === language));
  }
  document.dispatchEvent(new Event('portfolio:language'));
}

try {
  if (localStorage.getItem('portfolio-language') === 'ru') setLanguage('ru');
} catch {
  // The switch also works when storage is unavailable.
}

for (const button of languages) {
  button.addEventListener('click', () => {
    const language = button.dataset.language;
    setLanguage(language);
    try {
      localStorage.setItem('portfolio-language', language);
    } catch {
      // The current page already displays the chosen language.
    }
  });
}

const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const projectsToReveal = document.querySelectorAll('.reveal');
if (!motionPreference.matches && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.remove('waiting');
      observer.unobserve(entry.target);
    }
  }, {threshold: .08});
  document.body.classList.add('has-motion');
  for (const project of projectsToReveal) {
    project.classList.add('waiting');
    observer.observe(project);
  }
}

const progress = document.querySelector('.reading-progress');
let progressFrame = 0;
function updateProgress() {
  progressFrame = 0;
  const scrollable = document.documentElement.scrollHeight - innerHeight;
  progress.style.setProperty('--progress', scrollable > 0 ? Math.min(1, scrollY / scrollable) : 0);
}
function queueProgress() {
  if (!progressFrame) progressFrame = requestAnimationFrame(updateProgress);
}
addEventListener('scroll', queueProgress, {passive: true});
addEventListener('resize', queueProgress);
document.addEventListener('portfolio:language', queueProgress);
queueProgress();
