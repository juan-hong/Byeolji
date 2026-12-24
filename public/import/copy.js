// 콘솔에 붙여 넣을 한 줄 복사
document.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', () => {
  const old = b.textContent;
  navigator.clipboard.writeText(b.dataset.copy).then(() => {
    b.textContent = b.dataset.done;
    setTimeout(() => { b.textContent = old; }, 2000);
  }, () => {});
}));
