const modelDialog = document.querySelector('#model-dialog');
document.querySelector('#see-more').addEventListener('click', () => modelDialog.showModal());

for (const reference of document.querySelectorAll('.references details')) {
  reference.addEventListener('toggle', () => {
    if (!reference.open) return;
    const frame = reference.querySelector('iframe');
    if (frame && !frame.hasAttribute('src')) frame.src = frame.dataset.src;
  });
}

const reviewer = document.querySelector('.reviewer-frame');
const atlas = document.querySelector('.ontology-frame');
window.addEventListener('message', ({origin, source, data}) => {
  if (origin === location.origin && atlas && source === atlas.contentWindow && data?.type === 'NUCLASS_ATLAS_HEIGHT') {
    if (Number.isFinite(data.height) && data.height >= 300 && data.height <= 6000) atlas.style.setProperty('--atlas-height', `${Math.ceil(data.height) + 2}px`);
    return;
  }
  if (origin !== location.origin || source !== reviewer.contentWindow) return;
  if (data?.type === 'NUCLASS_REVIEWER_HEIGHT') {
    if (Number.isFinite(data.height) && data.height > 0) {
      reviewer.style.setProperty('--reviewer-height', `${data.height + 2}px`);
    } else {
      reviewer.style.removeProperty('--reviewer-height');
    }
  } else if (data?.type === 'NUCLASS_SCROLL_TO_INSPECTOR' && Number.isFinite(data.top)) {
    const top = reviewer.getBoundingClientRect().top + reviewer.clientTop + window.scrollY + data.top;
    window.scrollTo({top});
  }
});
