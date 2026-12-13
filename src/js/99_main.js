'use strict';
// ===== はじまり =====
(function start() {
  const boot = () => {
    UI.init();
    Sync.init();
    Voice.init();
    PlayTime.init();
    Save.load();
    if (Save.data) { Sound.setEnabled(Save.data.opt.sound); Music.setEnabled(Save.data.opt.music); }
    UI.go('title');
  };
  window.addEventListener('error', e => {
    console.error(e.error || e.message);
    try { UI.toast('エラーが起きました。画面を読みこみ直してください。'); } catch (_) { /* */ }
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
