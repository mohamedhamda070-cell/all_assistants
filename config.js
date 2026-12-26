/* عنوان السيرفر + تعديلات تنضيد صغيرة */
window.API_BASE = "https://script.google.com/macros/s/AKfycbyx2Pf03pNHxowUfkucLHcqdotqWYUwiXyHwQPePskiuMurRsKIdZYZ2iIZSU_G5KwZ/exec";
document.addEventListener('DOMContentLoaded', function () {
  var st = document.createElement('style');
  st.textContent = '.msg{flex-direction:row-reverse}.composer{flex-direction:row-reverse}'
    + '.pagecard.pending .loadline{display:flex;align-items:center;gap:5px;color:#9A93A8;font-size:12px}'
    + '.pagecard.pending .loadline i{width:6px;height:6px;border-radius:50%;background:#C9C2D4;display:block;animation:bl 1s infinite}'
    + '.pagecard.pending .loadline i:nth-child(2){animation-delay:.15s}'
    + '.pagecard.pending .loadline i:nth-child(3){animation-delay:.3s}'
    + '.pagecard .retry{border:0;background:#F3F1FD;color:#5C56A0;border-radius:12px;padding:9px 16px;font-family:inherit;font-size:13px;font-weight:700}';
  document.head.appendChild(st);
});
