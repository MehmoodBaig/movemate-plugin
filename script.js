/* MoveMate landing page: menu, WhatsApp links and floating chat assistant
 *
 * 1) WhatsApp: the number is set below ONCE (country code + number, digits only).
 *    Every WhatsApp and Call link on the page uses it.
 *
 * 2) Chat: by default the assistant answers from the built-in knowledge base below (works on GitHub Pages).
 *    To use a real AI model, create a small server-side proxy (for example a Cloudflare Worker) that keeps the
 *    API key secret, then put its URL in CHAT_API_URL. Never put an API key in this file.
 *    The proxy receives { "message": "...", "history": [{ "role": "user"|"assistant", "content": "..." }] }
 *    and must return { "reply": "..." }.
 */
(function () {
  'use strict';

  var WHATSAPP_NUMBER = '923313499695'; // country code + number, digits only
  var WHATSAPP_TEXT = 'Hi, I want to buy MoveMate Pro.';
  var CHAT_API_URL = ''; // e.g. 'https://movemate-chat.YOUR-NAME.workers.dev'

  var waUrl = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(WHATSAPP_TEXT);
  var telUrl = 'tel:+' + WHATSAPP_NUMBER;

  if (/\D/.test(WHATSAPP_NUMBER)) {
    if (window.console) { console.warn('MoveMate page: set WHATSAPP_NUMBER in script.js (digits only).'); }
  }

  function each(list, fn) { Array.prototype.forEach.call(list, fn); }

  /* WhatsApp and call links */
  each(document.querySelectorAll('[data-wa]'), function (a) {
    a.href = waUrl;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  });
  each(document.querySelectorAll('[data-tel]'), function (a) { a.href = telUrl; });

  /* Mobile menu: drawer that slides in from the right */
  var navToggle = document.getElementById('nav-toggle');
  var navPanel = document.getElementById('nav-panel');
  var navClose = document.getElementById('nav-close');
  var navOverlay = document.getElementById('nav-overlay');
  var DESKTOP_NAV = 1280;

  function setNav(open) {
    if (!navToggle || !navPanel) { return; }
    navPanel.classList.toggle('open', open);
    if (navOverlay) { navOverlay.classList.toggle('open', open); }
    document.body.classList.toggle('nav-open', open);
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (open && navClose) { navClose.focus(); }
  }
  if (navToggle && navPanel) {
    navToggle.addEventListener('click', function () { setNav(!navPanel.classList.contains('open')); });
    if (navClose) { navClose.addEventListener('click', function () { setNav(false); navToggle.focus(); }); }
    if (navOverlay) { navOverlay.addEventListener('click', function () { setNav(false); }); }
    each(navPanel.querySelectorAll('a'), function (a) { a.addEventListener('click', function () { setNav(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && navPanel.classList.contains('open')) { setNav(false); navToggle.focus(); } });
    window.addEventListener('resize', function () { if (window.innerWidth >= DESKTOP_NAV) { setNav(false); } });
  }

  /* Highlight the menu item of the section in view */
  var menuLinks = document.querySelectorAll('.nav__menu a[href^="#"]');
  if ('IntersectionObserver' in window && menuLinks.length) {
    var byId = {};
    each(menuLinks, function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) { return; }
        each(menuLinks, function (a) { a.removeAttribute('aria-current'); });
        var link = byId[entry.target.id];
        if (link) { link.setAttribute('aria-current', 'true'); }
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    Object.keys(byId).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) { observer.observe(el); }
    });
  }

  /* Screenshot viewer (lightbox) */
  var lb = document.getElementById('lightbox');
  if (lb) {
    var lbImg = document.getElementById('lb-img');
    var lbCap = document.getElementById('lb-cap');
    var lbClose = document.getElementById('lb-close');
    var lbPrev = document.getElementById('lb-prev');
    var lbNext = document.getElementById('lb-next');
    var shots = [];
    var current = 0;
    var lastFocus = null;

    each(document.querySelectorAll('a[data-lightbox]'), function (a) {
      shots.push({ src: a.getAttribute('href'), cap: a.getAttribute('data-caption') || '' });
    });

    function show(i) {
      if (!shots.length) { return; }
      current = (i + shots.length) % shots.length;
      lbImg.src = shots[current].src;
      lbImg.alt = shots[current].cap;
      lbCap.textContent = shots[current].cap + '  (' + (current + 1) + ' / ' + shots.length + ')';
      var multi = shots.length > 1;
      lbPrev.style.display = multi ? '' : 'none';
      lbNext.style.display = multi ? '' : 'none';
    }
    function openLb(i) {
      lastFocus = document.activeElement;
      show(i);
      lb.hidden = false;
      document.body.classList.add('lb-open');
      lbClose.focus();
    }
    function closeLb() {
      lb.hidden = true;
      document.body.classList.remove('lb-open');
      lbImg.removeAttribute('src');
      if (lastFocus && lastFocus.focus) { lastFocus.focus(); }
    }
    function indexOfSrc(src) {
      for (var i = 0; i < shots.length; i++) { if (shots[i].src === src) { return i; } }
      return -1;
    }

    each(document.querySelectorAll('a[data-lightbox]'), function (a, i) {
      a.addEventListener('click', function (e) { e.preventDefault(); openLb(i); });
    });
    each(document.querySelectorAll('img[data-zoom]'), function (img) {
      img.tabIndex = 0;
      img.setAttribute('role', 'button');
      function go() {
        var idx = indexOfSrc(img.getAttribute('src'));
        if (idx === -1) {
          shots.push({ src: img.getAttribute('src'), cap: img.alt });
          idx = shots.length - 1;
        }
        openLb(idx);
      }
      img.addEventListener('click', go);
      img.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });

    lbClose.addEventListener('click', closeLb);
    lbPrev.addEventListener('click', function () { show(current - 1); });
    lbNext.addEventListener('click', function () { show(current + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) { closeLb(); } });
    document.addEventListener('keydown', function (e) {
      if (lb.hidden) { return; }
      if (e.key === 'Escape') { closeLb(); }
      else if (e.key === 'ArrowLeft') { show(current - 1); }
      else if (e.key === 'ArrowRight') { show(current + 1); }
    });
    var touchX = null;
    lb.addEventListener('touchstart', function (e) { touchX = e.changedTouches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (touchX === null) { return; }
      var dx = e.changedTouches[0].clientX - touchX;
      touchX = null;
      if (Math.abs(dx) > 50) { show(dx < 0 ? current + 1 : current - 1); }
    }, { passive: true });
  }

  /* Chat assistant */
  var LINKS = {
    free: ['Download Free on WordPress.org', 'https://wordpress.org/plugins/movemate-moving-calculator/'],
    pro: ['Get MoveMate Pro', 'https://hubxperts.com/product/movemate-moving-calculator-pro/'],
    demo: ['Free demo', 'https://demo.hubxperts.com/'],
    prodemo: ['Pro demo', 'https://prodemo.hubxperts.com/'],
    support: ['WordPress.org support forum', 'https://wordpress.org/support/plugin/movemate-moving-calculator/'],
    compare: ['Compare Free and Pro', '#compare'],
    fiverr: ['Mehmood on Fiverr', 'https://www.fiverr.com/mehmoodbaig'],
    upwork: ['Mehmood on Upwork', 'https://www.upwork.com/freelancers/~018b47721e4bd5bd12'],
    youtube: ['Code With Mehmood on YouTube', 'https://www.youtube.com/@CodeWithMehmood'],
    linkedin: ['Mehmood on LinkedIn', 'https://pk.linkedin.com/in/mbmugal'],
    wpprofile: ['WordPress.org profile', 'https://profiles.wordpress.org/mehmoodbaig/'],
    wa: ['Message on WhatsApp', waUrl],
    call: ['Call now', telUrl]
  };

  var KB = [
    {
      k: ['mehmood', 'who is', 'who made', 'who created', 'who built', 'author', 'founder', 'owner', 'about you', 'about the developer', 'developer', 'kaun', 'kon hai', 'kisne', 'banaya', 'youtube', 'channel', 'linkedin', 'fiverr', 'upwork', 'hire', 'freelance', 'custom work'],
      t: 'Mehmood Baig Mughal is the author of MoveMate. He is a front-end and full-stack developer who builds custom WordPress themes and plugins, WooCommerce stores and Flutter mobile apps, and converts Figma and PSD designs into responsive websites. You can hire him on Fiverr and Upwork, and he teaches full-stack web development in Urdu and Hindi on his YouTube channel, Code With Mehmood.',
      a: ['fiverr', 'upwork', 'youtube', 'linkedin', 'wpprofile']
    },
    {
      k: ['buy', 'purchase', 'whatsapp', 'order', 'call', 'phone', 'number', 'contact', 'kharid', 'khareed'],
      t: 'You can buy MoveMate Pro directly: send a WhatsApp message or call, or use the store link.',
      a: ['wa', 'call', 'pro']
    },
    {
      k: ['pro', 'upgrade', 'premium', 'paid', 'price', 'pricing', 'cost', 'kitna', 'qeemat', 'paise'],
      t: 'MoveMate Pro adds custom inventory with custom dimensions, vehicle selection with custom pricing, helper and crew management, WooCommerce payments (PayPal, Stripe and more), advanced distance pricing per km or mile, and custom PDF or HTML emails. The current price is on the product page, or ask us directly on WhatsApp.',
      a: ['pro', 'wa', 'compare']
    },
    {
      k: ['free', 'download', 'wordpress.org', 'what do i get'],
      t: 'The free version includes the step-by-step wizard, interactive map with distance calculation, date and time picker, a smart inventory manager with pre-defined items, and lead generation.',
      a: ['free', 'demo']
    },
    {
      k: ['install', 'setup', 'set up', 'shortcode', 'add to page', 'activate', 'kaise', 'how to use', 'get started'],
      t: 'Install and activate WooCommerce first, then upload and activate MoveMate from the Plugins menu. Add the shortcode [movemate_form] to any page to show the calculator.',
      a: ['free']
    },
    {
      k: ['woocommerce', 'payment', 'pay', 'stripe', 'paypal', 'currency', 'checkout'],
      t: 'WooCommerce is required since version 1.0.2, and prices follow your WooCommerce currency settings. Accepting online payments through WooCommerce (PayPal, Stripe and more) is a Pro feature.',
      a: ['pro']
    },
    {
      k: ['map', 'distance', 'route', 'address', 'location', 'mapbox', 'photon', 'leaflet', 'external', 'api'],
      t: 'Address search uses the Photon API by Komoot, and route distance and maps use Leaflet Routing Machine with Mapbox. These external services are needed for the map and distance-based pricing to work. Per km or mile rates are part of Pro.',
      a: ['demo']
    },
    {
      k: ['requirement', 'version', 'php', 'compatible', 'compatibility', 'wordpress version', 'tested', 'theme'],
      t: 'MoveMate needs WordPress 5.8 or higher and PHP 7.4 or higher, and it has been tested up to WordPress 6.9. It is added with a shortcode, so you can place it on any page. Try the free demo to see how it looks.',
      a: ['demo']
    },
    {
      k: ['demo', 'try', 'preview', 'live', 'example', 'see it'],
      t: 'You can try both versions live. The free demo shows the standard wizard, and the Pro demo shows the extra features.',
      a: ['demo', 'prodemo']
    },
    {
      k: ['inventory', 'items', 'furniture', 'dimension', 'weight'],
      t: 'Free includes a pre-defined list of household items. With Pro, customers can also add custom items with their own dimensions and weight.',
      a: ['compare']
    },
    {
      k: ['vehicle', 'truck', 'van', 'helper', 'crew', 'mover', 'worker'],
      t: 'Pro lets you define multiple truck or van types with their own pricing, and lets customers choose the number of movers or helpers.',
      a: ['prodemo']
    },
    {
      k: ['lead', 'email', 'booking', 'quote', 'customer details'],
      t: 'Every estimate collects the customer details so you can follow up. Pro adds custom emails with professional PDF or HTML summaries, and the plugin includes a booking management area in its dashboard.',
      a: ['compare']
    },
    {
      k: ['support', 'help', 'bug', 'problem', 'issue', 'error', 'not working', 'madad'],
      t: 'For help with the free version, please post in the WordPress.org support forum with your WordPress version, PHP version and a short description of the issue. For Pro questions, message us on WhatsApp.',
      a: ['support', 'wa']
    },
    {
      k: ['refund', 'license', 'licence', 'renew', 'expire'],
      t: 'License and refund terms are listed on the Pro product page. If you are unsure, ask us on WhatsApp before buying.',
      a: ['pro', 'wa']
    },
    {
      k: ['hello', 'hi', 'hey', 'salam', 'assalam'],
      t: 'Hello! I can help with MoveMate features, Free vs Pro, setup and requirements. What would you like to know?',
      a: []
    }
  ];

  var FALLBACK = {
    t: 'I am not sure about that one. You can compare Free and Pro, try a live demo, or message us on WhatsApp.',
    a: ['compare', 'demo', 'wa']
  };

  var CHIPS = ['What is in Free?', 'What does Pro add?', 'How do I buy Pro?', 'Who is Mehmood?'];

  var toggle = document.getElementById('chat-toggle');
  var panel = document.getElementById('chat-panel');
  var closeBtn = document.getElementById('chat-close');
  var log = document.getElementById('chat-log');
  var chips = document.getElementById('chat-chips');
  var form = document.getElementById('chat-form');
  var input = document.getElementById('chat-input');
  var history = [];
  var started = false;

  if (!toggle || !panel || !log || !form || !input) { return; }

  function addMessage(role, text, linkKeys) {
    var el = document.createElement('div');
    el.className = 'msg ' + (role === 'user' ? 'msg--user' : 'msg--bot');
    el.textContent = text;
    (linkKeys || []).forEach(function (key) {
      var l = LINKS[key];
      if (!l) { return; }
      var a = document.createElement('a');
      a.textContent = l[0];
      a.href = l[1];
      if (/^https?:/.test(l[1])) {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      } else if (l[1].charAt(0) === '#') {
        a.addEventListener('click', closePanel);
      }
      el.appendChild(a);
    });
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    return el;
  }

  function localAnswer(message) {
    var text = ' ' + message.toLowerCase() + ' ';
    var best = null;
    var bestScore = 0;
    KB.forEach(function (entry) {
      var score = 0;
      entry.k.forEach(function (word) {
        if (text.indexOf(word) !== -1) { score += word.length > 3 ? 2 : 1; }
      });
      if (score > bestScore) { bestScore = score; best = entry; }
    });
    return best || FALLBACK;
  }

  function reply(message) {
    var thinking = addMessage('bot', '...');
    function done(text, links) {
      thinking.remove();
      addMessage('bot', text, links);
      history.push({ role: 'assistant', content: text });
    }
    if (!CHAT_API_URL) {
      var r = localAnswer(message);
      window.setTimeout(function () { done(r.t, r.a); }, 350);
      return;
    }
    fetch(CHAT_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: message, history: history.slice(-8) })
    })
      .then(function (res) { if (!res.ok) { throw new Error('bad status'); } return res.json(); })
      .then(function (data) {
        if (data && typeof data.reply === 'string' && data.reply) { done(data.reply, ['wa']); }
        else { throw new Error('empty'); }
      })
      .catch(function () {
        var r = localAnswer(message);
        done(r.t, r.a);
      });
  }

  function send(message) {
    message = message.trim();
    if (!message) { return; }
    addMessage('user', message);
    history.push({ role: 'user', content: message });
    reply(message);
  }

  function openPanel() {
    panel.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    if (!started) {
      started = true;
      addMessage('bot', 'Hi! Ask me about MoveMate: features, Free vs Pro, setup or requirements, or who built it. To buy Pro, use the WhatsApp buttons above.');
      CHIPS.forEach(function (label) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip';
        b.textContent = label;
        b.addEventListener('click', function () { send(label); });
        chips.appendChild(b);
      });
    }
    input.focus();
  }

  function closePanel() {
    panel.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
  }

  toggle.addEventListener('click', function () { if (panel.hidden) { openPanel(); } else { closePanel(); } });
  closeBtn.addEventListener('click', function () { closePanel(); toggle.focus(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { closePanel(); toggle.focus(); } });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    send(input.value);
    input.value = '';
  });
})();
