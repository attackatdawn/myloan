// 电脑端增加等比缩放的手机外框。两种布局共用同一份 DOM，调整宽度时保留交易状态。
function resizePreview() {
  const mobile =
    innerWidth <= 550 ||
    (matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 560);
  document.body.classList.toggle('desktop', !mobile);
  if (!mobile) {
    const fit = Math.min((innerWidth - 28) / 413, (innerHeight - 32) / 872, 1.16);
    document.documentElement.style.setProperty('--fit', fit);
  }
}
resizePreview();
addEventListener('resize', resizePreview);
