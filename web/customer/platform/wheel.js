// On big screens a page can be a narrow column. The wheel beside it scrolls that column too.
const scrolls = (el) => el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(window.getComputedStyle(el).overflowY);
const scrollerOf = (el) => {
  while (el && el !== document.body && !scrolls(el)) el = el.parentElement;
  return el === document.body ? null : el;
};

window.addEventListener('wheel', (e) => {
  if (e.ctrlKey || scrollerOf(e.target)) return;
  const page = scrollerOf(document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2));
  if (page) page.scrollTop += e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
}, { passive: true });
