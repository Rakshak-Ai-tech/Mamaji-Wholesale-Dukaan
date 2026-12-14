(() => {
  const section = document.querySelector('.story-scroll');
  const canvas = document.querySelector('.hero-canvas');
  const context = canvas.getContext('2d', { alpha: false, desynchronized: true });
  const progressBar = document.querySelector('.progress-bar');
  const frameNumber = document.querySelector('#frame-number');
  const frameCount = 240;
  const images = new Array(frameCount);
  const loaded = new Set();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let targetIndex = 0;
  let drawnIndex = -1;
  let scrollFrame = 0;
  let resizeFrame = 0;

  function framePath(index) {
    return `frames/frame_${String(index + 1).padStart(4, '0')}.jpg`;
  }

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(rect.width * dpr));
    const height = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      drawnIndex = -1;
    }
    paint(targetIndex);
  }

  function paint(index) {
    if (!canvas.width || !canvas.height) return;
    let image = images[index];
    let actualIndex = index;
    if (!image || !image.complete || !image.naturalWidth) {
      // Only use a nearby frame while the exact frame is being fetched.
      for (let distance = 1; distance <= 2; distance += 1) {
        const before = images[index - distance];
        const after = images[index + distance];
        if (before?.complete && before.naturalWidth) { image = before; actualIndex = index - distance; break; }
        if (after?.complete && after.naturalWidth) { image = after; actualIndex = index + distance; break; }
      }
    }
    if (!image || !image.complete || !image.naturalWidth) return;
    const sourceWidth = image.naturalWidth;
    const sourceHeight = image.naturalHeight;
    const canvasRatio = canvas.width / canvas.height;
    const sourceRatio = sourceWidth / sourceHeight;
    let sx = 0, sy = 0, sw = sourceWidth, sh = sourceHeight;
    if (sourceRatio > canvasRatio) {
      sw = sourceHeight * canvasRatio;
      // Keep the shopkeeper in frame on narrow screens while centring on desktop.
      const focusX = canvasRatio < 0.9 ? 0.60 : 0.5;
      sx = Math.max(0, Math.min(sourceWidth - sw, sourceWidth * focusX - sw / 2));
    } else {
      sh = sourceWidth / canvasRatio;
      sy = Math.max(0, (sourceHeight - sh) * 0.42);
    }
    context.drawImage(image, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    drawnIndex = actualIndex;
    frameNumber.textContent = String(actualIndex + 1).padStart(2, '0');
  }

  function updateFromScroll() {
    scrollFrame = 0;
    if (reducedMotion.matches) {
      targetIndex = frameCount - 1;
    } else {
      const rect = section.getBoundingClientRect();
      const travel = Math.max(1, section.offsetHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, -rect.top / travel));
      targetIndex = Math.round(progress * (frameCount - 1));
      progressBar.style.transform = `scaleX(${progress})`;
      prioritize(targetIndex);
    }
    if (targetIndex !== drawnIndex) paint(targetIndex);
  }

  function scheduleScrollUpdate() {
    if (!scrollFrame) scrollFrame = window.requestAnimationFrame(updateFromScroll);
  }

  // Keep only a small number of image decodes active at once. The browser can
  // cache compressed files without holding all 240 full-size bitmaps in RAM.
  const concurrency = 8;
  const queue = Array.from({ length: frameCount }, (_, index) => index);
  const priority = [];
  function prioritize(index) {
    if (!images[index] && !priority.includes(index)) {
      priority.unshift(index);
      pumpQueue();
    } else if (images[index] && !images[index].complete) {
      // An image already in flight can still be promoted when the user scrolls to it.
      images[index].fetchPriority = 'high';
    }
  }
  function pumpQueue() {
    while (loaded.size < concurrency && (priority.length || queue.length)) {
      const index = priority.length ? priority.shift() : queue.shift();
      if (images[index]) continue;
      const image = new Image();
      images[index] = image;
      image.decoding = 'async';
      image.fetchPriority = index === targetIndex ? 'high' : 'low';
      image.onload = () => {
        loaded.delete(index);
        if (Math.abs(index - targetIndex) <= 2 || drawnIndex < 0) paint(targetIndex);
        pumpQueue();
      };
      image.onerror = () => { loaded.delete(index); pumpQueue(); };
      loaded.add(index);
      image.src = framePath(index);
    }
  }

  const menuButton = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.main-nav');
  menuButton.addEventListener('click', () => {
    const open = menuButton.getAttribute('aria-expanded') !== 'true';
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    nav.classList.toggle('open', open);
  });
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) {
      nav.classList.remove('open');
      menuButton.setAttribute('aria-expanded', 'false');
      menuButton.setAttribute('aria-label', 'Open navigation');
    }
  });

  window.addEventListener('scroll', scheduleScrollUpdate, { passive: true });
  window.addEventListener('resize', () => {
    window.cancelAnimationFrame(resizeFrame);
    resizeFrame = window.requestAnimationFrame(resizeCanvas);
    scheduleScrollUpdate();
  }, { passive: true });
  reducedMotion.addEventListener?.('change', scheduleScrollUpdate);
  resizeCanvas();
  scheduleScrollUpdate();
  pumpQueue();

  const translations = {
    en: {
      navDepartments: 'Departments', navPromise: 'Our promise', navVisit: 'Visit us', callUs: 'Call us',
      heroEyebrow: 'YOUR NEIGHBOURHOOD WHOLESALE STORE', heroTitle: 'Good things<br />come in <em>more.</em>',
      heroDescription: 'Everyday essentials, generous choice and the kind of value that makes a little go a long way.',
      exploreStore: 'Explore the store', whatsApp: 'WhatsApp us', heroNote: 'For every home.<br />For every day.', scrollCue: 'SCROLL TO OPEN',
      kickerPromise: 'THE MAMAJI WAY', introTitle: 'A fuller basket.<br /><em>A lighter bill.</em>',
      introLead: 'Good value should feel good, too.',
      introDescription: 'From the daily essentials you reach for to the pantry favourites you stock up on, Mamaji brings it all together under one roof—with a warm welcome every time.',
      knowStore: 'Get to know your store', valueStamp: 'MORE<br />FOR YOUR<br />MONEY',
      kickerDepartments: 'SHOP BY DEPARTMENT', departmentsTitle: 'Everything on<br />your <em>list.</em>',
      departmentsDescription: 'From pantry staples to little everyday comforts, find what you need and discover what you love.',
      deptIndex1: '01 / PANTRY', deptGrocery: 'Grocery', deptGroceryText: 'Everyday staples, well stocked',
      deptIndex2: '02 / HOME', deptHome: 'Home care', deptHomeText: 'A little care goes a long way',
      deptIndex3: '03 / YOU', deptPersonal: 'Personal care', deptPersonalText: 'Your daily feel-good essentials',
      deptIndex4: '04 / LITTLE JOYS', deptSnacks: 'Snacks & more', deptSnacksText: 'A treat for every tea break',
      simplePromise: 'A SIMPLE PROMISE', manifestoTitle: 'Stock up on<br />the <em>good stuff.</em>',
      manifestoCopy: 'A neighbourhood shop with a big heart for good value. Come by for what you came for; leave with a little more.',
      findUs: 'Find your way to us', kickerVisit: 'YOUR NEXT STOP',
      visitTitle: 'We’ll keep<br />a basket <em>ready.</em>',
      visitCopy: 'Drop in for your everyday needs, your monthly stock-up, or just to say hello.', comeVisit: 'COME VISIT',
      visitCategories: 'Grocery · Daily needs · Personal care<br />Home care · Snacks & beverages',
      address: 'Subhash Chandra Bose Chowk, Loni, Ghaziabad, Uttar Pradesh', directions: 'Get directions',
      footerTagline: 'GOOD VALUE. GOOD NEIGHBOURS.', backToTop: 'BACK TO TOP ↑'
    },
    hi: {
      navDepartments: 'विभाग', navPromise: 'हमारी खासियत', navVisit: 'यहाँ आएँ', callUs: 'कॉल करें',
      heroEyebrow: 'आपकी अपनी थोक की दुकान', heroTitle: 'हर ज़रूरत का<br />अपना <em>ठिकाना।</em>',
      heroDescription: 'घर की रोज़मर्रा की ज़रूरतें, भरपूर विकल्प और ऐसे दाम जो आपके बजट को राहत दें।',
      exploreStore: 'दुकान देखें', whatsApp: 'व्हाट्सऐप करें', heroNote: 'हर घर के लिए।<br />हर दिन के लिए।', scrollCue: 'दुकान देखने के लिए स्क्रॉल करें',
      kickerPromise: 'मामाजी की खासियत', introTitle: 'भरपूर सामान।<br /><em>बजट पर हल्का।</em>',
      introLead: 'बचत भी, सुकून भी।',
      introDescription: 'रोज़ की ज़रूरतों से लेकर महीने भर के राशन तक—मामाजी पर सब कुछ एक ही जगह मिलता है, अपनापन भरे स्वागत के साथ।',
      knowStore: 'अपनी दुकान को जानें', valueStamp: 'ज़्यादा सामान<br />आपके<br />बजट में',
      kickerDepartments: 'विभाग के अनुसार खरीदें', departmentsTitle: 'आपकी हर<br /><em>ज़रूरत।</em>',
      departmentsDescription: 'रसोई के सामान से लेकर रोज़मर्रा की छोटी ज़रूरतों तक—जो चाहिए, सब यहाँ मिलेगा।',
      deptIndex1: '01 / किराना', deptGrocery: 'किराना', deptGroceryText: 'रोज़मर्रा का पूरा सामान',
      deptIndex2: '02 / घर', deptHome: 'घर की देखभाल', deptHomeText: 'घर के लिए ज़रूरी चीज़ें',
      deptIndex3: '03 / आप', deptPersonal: 'पर्सनल केयर', deptPersonalText: 'आपकी रोज़ की देखभाल',
      deptIndex4: '04 / छोटी खुशियाँ', deptSnacks: 'नाश्ता और अन्य', deptSnacksText: 'चाय के साथ कुछ ख़ास',
      simplePromise: 'हमारा वादा', manifestoTitle: 'खरीदारी करें<br /><em>बेफ़िक्र होकर।</em>',
      manifestoCopy: 'आपकी अपनी पड़ोस की दुकान, जहाँ अच्छी बचत और अपनापन साथ मिलते हैं। ज़रूरत का सामान लेने आइए, मुस्कान लेकर जाइए।',
      findUs: 'हम तक पहुँचें', kickerVisit: 'अगली मंज़िल',
      visitTitle: 'आपके लिए<br /><em>टोकरी तैयार।</em>',
      visitCopy: 'रोज़मर्रा की ज़रूरत हो, महीने भर की खरीदारी या बस नमस्ते कहने आना हो—स्वागत है।', comeVisit: 'दुकान पर आइए',
      visitCategories: 'किराना · रोज़मर्रा की ज़रूरतें · पर्सनल केयर<br />होम केयर · स्नैक्स और पेय',
      address: 'सुभाष चंद्र बोस चौक, लोनी, गाज़ियाबाद, उत्तर प्रदेश', directions: 'रास्ता देखें',
      footerTagline: 'अच्छी बचत। अपने लोग।', backToTop: 'ऊपर जाएँ ↑'
    }
  };

  const languageButton = document.querySelector('.language-toggle');
  function setLanguage(language) {
    const languageMap = translations[language] || translations.en;
    document.documentElement.lang = language;
    document.querySelectorAll('[data-i18n]').forEach((element) => {
      element.textContent = languageMap[element.dataset.i18n];
    });
    document.querySelectorAll('[data-i18n-html]').forEach((element) => {
      element.innerHTML = languageMap[element.dataset.i18nHtml];
    });
    languageButton.setAttribute('aria-pressed', String(language === 'hi'));
    try { localStorage.setItem('mamaji-language', language); } catch (_) { /* Keep the toggle usable when storage is unavailable. */ }
  }
  languageButton.addEventListener('click', () => {
    setLanguage(document.documentElement.lang === 'hi' ? 'en' : 'hi');
  });
  let initialLanguage = 'en';
  try { initialLanguage = localStorage.getItem('mamaji-language') || 'en'; } catch (_) { /* Use English if storage is unavailable. */ }
  setLanguage(initialLanguage);
})();
