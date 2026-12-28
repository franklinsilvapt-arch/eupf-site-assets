/* Personal loan and car loan calculators (EN and AR): links the glossary answer on the debt burden ratio to the
   DBR calculator. The Arabic glossary cannot be edited through the Webflow API, so its wording is fixed here. */
(function () {
  'use strict';
  function run() {
    var AR = /^ar/i.test(document.documentElement.lang || ''), href = (AR ? '/ar' : '') + '/dbr-calculator-uae';
    var h = [].filter.call(document.querySelectorAll('main h3'), function (e) { return e.textContent.indexOf('DBR') > -1; })[0];
    var p = h && h.nextElementSibling;
    if (!p || p.tagName !== 'P' || p.querySelector('a[href="' + href + '"]')) return;
    if (AR) {
      p.textContent = p.textContent
        .replace('لا يمكن للبنوك الإماراتية أن تتجاوز نسبتك الإجمالية 50%.', 'لا يُسمح للبنوك الإماراتية بمنحك تمويلًا يرفع نسبتك الإجمالية فوق 50%.')
        .replace('لترى وزن هذا القرض وحده — واترك مساحة لالتزاماتك الأخرى.', 'لترى نسبة هذا القرض وحده من دخلك، واترك هامشًا لالتزاماتك الأخرى.')
        .replace('لترى وزن قرض السيارة وحده — وتذكّر أن تترك مساحة لالتزاماتك الأخرى.', 'لترى نسبة قرض السيارة وحده من دخلك، وتذكّر أن تترك هامشًا لالتزاماتك الأخرى.');
    }
    var a = document.createElement('a');
    a.className = 'blue-link'; a.href = href; a.textContent = AR ? 'حاسبة نسبة عبء الدين (DBR)' : 'DBR calculator';
    p.appendChild(document.createTextNode(AR ? ' ولجمع كل ديونك ومعرفة المبلغ الذي لا يزال بإمكانك اقتراضه، استخدم ' : ' To add up all your debts and see how much you can still borrow, use our '));
    p.appendChild(a); p.appendChild(document.createTextNode('.'));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
