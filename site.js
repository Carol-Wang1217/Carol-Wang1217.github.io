const root = document.documentElement;
const $ = selector => document.querySelector(selector);
const zh = () => root.lang === 'zh';

// The public page is the complete static list, even without JavaScript.
const localPreview = location.protocol === 'file:' ||
  ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
if (localPreview && new URLSearchParams(location.search).get('view') !== 'public') {
  const filters = document.querySelectorAll('[data-filter]');
  const papers = [...$('#papers').children];
  const firstAuthor = papers.filter(paper => paper.classList.contains('first-author'));
  let preferred = 'all';
  try {
    if (localStorage.getItem('yw-papers') === 'first') preferred = 'first';
  } catch {}

  function filterPapers(mode) {
    for (const button of filters) {
      button.setAttribute('aria-pressed', String(mode === button.dataset.filter));
    }
    for (const paper of papers) {
      paper.hidden = mode === 'first' && !firstAuthor.includes(paper);
    }
  }

  for (const button of filters) {
    const mode = button.dataset.filter;
    button.querySelector('.count').textContent = mode === 'first' ? firstAuthor.length : papers.length;
    button.onclick = () => {
      if (papers.some(p => location.hash === '#' + p.id)) {
        history.replaceState(null, '', '#publications');
      }
      preferred = mode;
      remember('papers', mode);
      filterPapers(mode);
    };
  }

  // A direct link to a co-authored paper should not replace the saved preference.
  function showLinkedPaper() {
    const linked = papers.find(p => location.hash === '#' + p.id);
    filterPapers(linked && !firstAuthor.includes(linked) ? 'all' : preferred);
  }
  showLinkedPaper();
  $('.filters').hidden = false;
  window.addEventListener('hashchange', showLinkedPaper);
}

function remember(key, value) {
  try { localStorage.setItem('yw-' + key, value); } catch {}
}
function setIcon(button, icon) {
  button.querySelector('use').setAttribute('href', '#i-' + icon);
}
function label(button, english, chinese) {
  button.title = zh() ? chinese : english;
  button.setAttribute('aria-label', button.title);
}
function updateLabels() {
  const dark = root.dataset.theme === 'dark';
  setIcon($('#theme'), dark ? 'sun' : 'moon');
  label($('#theme'), 'Dark mode', '夜间模式');
  $('#theme').setAttribute('aria-pressed', String(dark));
  label($('#language'), '切换到中文', 'Switch to English');
  label($('.home'), 'Homepage', '主页');
  $('#nav').setAttribute('aria-label', zh() ? '主导航' : 'Main');
  for (const link of document.querySelectorAll('.paper-link')) {
    const venue = link.closest('li').querySelector('.venue').firstChild.textContent.trim();
    link.setAttribute('aria-label', (zh() ? '论文' : 'Paper') + ' · ' + venue);
  }
  label($('#menu'), 'Navigation menu', '导航菜单');
  label($('#copy'), 'Copy email address', '复制邮箱');
  document.title = zh() ? '王一晴 · Yiqing Wang | 北京航空航天大学' : 'Yiqing Wang · 王一晴 | Beihang University';
}
$('#language').onclick = () => {
  root.lang = zh() ? 'en' : 'zh';
  remember('lang', root.lang);
  updateLabels();
};
$('#theme').onclick = () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  remember('theme', root.dataset.theme);
  updateLabels();
};
updateLabels();

const menu = $('#menu');
const nav = $('#nav');
function showMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  setIcon(menu, open ? 'close' : 'menu');
}
menu.onclick = () => showMenu(!nav.classList.contains('open'));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) showMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    showMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('.bar')) showMenu(false);
});

// Highlight the current section, including Education at the end of a short page.
const sections = [...nav.querySelectorAll('a')].map(link => ({ link, section: $(link.hash) }));
let currentLink;
function updateSection() {
  const threshold = nav.parentElement.offsetHeight + 32;
  const atEnd = scrollY > 0 && scrollY + innerHeight >= root.scrollHeight - 2;
  let active = sections[0].link;
  for (const { link, section } of sections) {
    if (atEnd || section.getBoundingClientRect().top <= threshold) active = link;
  }
  if (currentLink === active) return;
  currentLink?.removeAttribute('aria-current');
  active.setAttribute('aria-current', 'location');
  currentLink = active;
}
window.addEventListener('scroll', updateSection, { passive: true });
window.addEventListener('resize', updateSection);
if ('ResizeObserver' in window) new ResizeObserver(updateSection).observe(document.body);
updateSection();

let noticeTimer;
$('#copy').onclick = async () => {
  const address = $('#address');
  let copied = false;
  try {
    await navigator.clipboard.writeText(address.textContent);
    copied = true;
  } catch {
    // Keep the address selected if the browser blocks automatic copying.
    const selection = window.getSelection();
    selection.selectAllChildren(address);
    try { copied = document.execCommand('copy'); } catch {}
    if (copied) selection.removeAllRanges();
  }
  clearTimeout(noticeTimer);
  setIcon($('#copy'), copied ? 'check' : 'copy');
  $('#notice').textContent = copied
    ? (zh() ? '邮箱已复制' : 'Email copied')
    : (zh() ? '请复制已选中的邮箱' : 'Copy the selected address');
  noticeTimer = setTimeout(() => {
    $('#notice').textContent = '';
    setIcon($('#copy'), 'copy');
  }, 2000);
};
