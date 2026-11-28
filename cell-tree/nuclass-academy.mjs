const modelDialog = document.querySelector('#model-dialog');
document.querySelector('#see-more').addEventListener('click', () => modelDialog.showModal());

for (const reference of document.querySelectorAll('.references details')) {
  reference.addEventListener('toggle', () => {
    if (!reference.open) return;
    const frame = reference.querySelector('iframe');
    if (!frame.hasAttribute('src')) frame.src = frame.dataset.src;
  });
}
