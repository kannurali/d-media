'use strict';

/* ═══════════════════════════════════════════════════════════════
   НАСТРОЙКИ — единственное место, которое нужно менять
   ═══════════════════════════════════════════════════════════════ */

const CONFIG = {
  /* Ник менеджера в Telegram, БЕЗ символа @.
     Отсюда берутся контакт в футере и чат, куда уходят заявки из формы. */
  telegramManager: 'Reklama_Dmitry',

  /* Почта для связи. Пустая строка — блок с почтой просто не показывается. */
  email: '',

  /* Шаблон заявки. {name}, {service}, {channel} и {contact} подставляются
     автоматически. Строка с пустым полем выбрасывается целиком. */
  messageTemplate:
    'Заявка с сайта D.MEDIA\n\n' +
    'Имя / ник: {name}\n' +
    'Услуга: {service}\n' +
    'Проект: {channel}\n' +
    'Контакт: {contact}\n\n' +
    'Хочу получить консультацию.',
};

/* ═══════════════════════════════════════════════════════════════
   Дальше менять ничего не нужно
   ═══════════════════════════════════════════════════════════════ */

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── Контакты: Telegram и почта ────────────────────────────────── */
function initContactLinks() {
  const tgUrl = 'https://t.me/' + CONFIG.telegramManager;

  document.querySelectorAll('[data-tg]').forEach(function (el) {
    el.setAttribute('href', tgUrl);
    el.setAttribute('target', '_blank');
    el.setAttribute('rel', 'noopener');
  });
  document.querySelectorAll('[data-tg-label]').forEach(function (el) {
    el.textContent = '@' + CONFIG.telegramManager;
  });

  /* Почта показывается только если она задана — пустой плейсхолдер хуже,
     чем отсутствие строки. */
  const hasEmail = typeof CONFIG.email === 'string' && CONFIG.email.indexOf('@') > 0;

  document.querySelectorAll('[data-email]').forEach(function (el) {
    if (!hasEmail) { el.remove(); return; }
    el.setAttribute('href', 'mailto:' + CONFIG.email);
  });
  if (hasEmail) {
    document.querySelectorAll('[data-email-label]').forEach(function (el) {
      el.textContent = CONFIG.email;
    });
  }
}

/* ── Год в футере ──────────────────────────────────────────────── */
function initYear() {
  const el = document.getElementById('year');
  if (el) el.textContent = String(new Date().getFullYear());
}

/* ── Тень/граница у шапки при скролле ──────────────────────────── */
function initHeader() {
  const header = document.getElementById('site-header');
  if (!header) return;

  let ticking = false;

  function update() {
    header.classList.toggle('is-scrolled', window.scrollY > 8);
    ticking = false;
  }

  window.addEventListener('scroll', function () {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(update);
    }
  }, { passive: true });

  update();
}

/* ── Появление блоков при скролле ──────────────────────────────── */
function initReveal() {
  const items = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if (!items.length) return;

  if (reduceMotion || !('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('is-visible'); });
    return;
  }

  /* Соседние элементы появляются каскадом */
  const seen = new Map();
  items.forEach(function (el) {
    const parent = el.parentElement;
    const index = seen.get(parent) || 0;
    seen.set(parent, index + 1);
    if (index > 0) {
      el.style.setProperty('--reveal-delay', Math.min(index, 5) * 70 + 'ms');
    }
  });

  let observerFired = false;

  const observer = new IntersectionObserver(function (entries) {
    observerFired = true;
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });

  items.forEach(function (el) { observer.observe(el); });

  /* Страховка: если наблюдатель почему-то не отработал (фоновая вкладка,
     заблокированный рендер, экзотический браузер) — просто показываем контент.
     Пустая страница хуже, чем анимация, которая не проигралась. */
  window.setTimeout(function () {
    if (observerFired) return;
    observer.disconnect();
    items.forEach(function (el) {
      el.style.transition = 'none';
      el.classList.add('is-visible');
    });
  }, 2000);
}

/* ── FAQ-аккордеон ─────────────────────────────────────────────── */
function initFaq() {
  const list = document.getElementById('faq-list');
  if (!list) return;

  list.addEventListener('click', function (event) {
    const button = event.target.closest('.faq__q');
    if (!button) return;

    const panel = document.getElementById(button.getAttribute('aria-controls'));
    if (!panel) return;

    const isOpen = button.getAttribute('aria-expanded') === 'true';
    button.setAttribute('aria-expanded', String(!isOpen));

    if (isOpen) closePanel(panel); else openPanel(panel);
  });

  function openPanel(panel) {
    panel.hidden = false;

    if (reduceMotion) { panel.style.height = 'auto'; return; }

    panel.style.height = '0px';
    void panel.offsetHeight;               /* принудительный reflow */
    panel.style.height = panel.scrollHeight + 'px';

    panel.addEventListener('transitionend', function done(e) {
      if (e.propertyName !== 'height') return;
      panel.removeEventListener('transitionend', done);
      panel.style.height = 'auto';         /* чтобы текст мог перетекать */
    });
  }

  function closePanel(panel) {
    if (reduceMotion) { panel.style.height = ''; panel.hidden = true; return; }

    panel.style.height = panel.scrollHeight + 'px';
    void panel.offsetHeight;
    panel.style.height = '0px';

    panel.addEventListener('transitionend', function done(e) {
      if (e.propertyName !== 'height') return;
      panel.removeEventListener('transitionend', done);
      panel.hidden = true;
      panel.style.height = '';
    });
  }
}

/* ── Вкладки направлений: START / MANAGEMENT / ADS ─────────────── */
function initTabs() {
  const tablist = document.querySelector('.dirs[role="tablist"]');
  if (!tablist) return;

  const tabs = Array.prototype.slice.call(tablist.querySelectorAll('[role="tab"]'));
  const panels = tabs.map(function (tab) {
    return document.getElementById(tab.getAttribute('aria-controls'));
  });

  function select(index, moveFocus) {
    tabs.forEach(function (tab, i) {
      const active = i === index;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      if (panels[i]) panels[i].hidden = !active;
    });
    if (moveFocus) tabs[index].focus();
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { select(i, false); });
  });

  /* Стрелки, Home и End — стандартное управление вкладками с клавиатуры */
  tablist.addEventListener('keydown', function (event) {
    const current = tabs.indexOf(document.activeElement);
    if (current === -1) return;

    let next = null;
    switch (event.key) {
      case 'ArrowRight': case 'ArrowDown': next = (current + 1) % tabs.length; break;
      case 'ArrowLeft':  case 'ArrowUp':   next = (current - 1 + tabs.length) % tabs.length; break;
      case 'Home': next = 0; break;
      case 'End':  next = tabs.length - 1; break;
    }
    if (next === null) return;
    event.preventDefault();
    select(next, true);
  });

  /* Ссылка вида #tab-ads или #svc-influence открывает нужное направление */
  function fromHash() {
    const id = window.location.hash.slice(1);
    if (!id) return;
    const target = document.getElementById(id);
    if (!target) return;

    let index = tabs.indexOf(target);
    if (index === -1) {
      index = panels.findIndex(function (panel) { return panel && panel.contains(target); });
    }
    if (index === -1) return;

    select(index, false);
    if (target !== tabs[index]) target.scrollIntoView({ block: 'start' });
  }

  window.addEventListener('hashchange', fromHash);
  fromHash();
}

/* ── Кнопки «Консультация»: подставляют услугу в форму ─────────── */
function initServiceLinks() {
  const select = document.getElementById('service');
  if (!select) return;

  const field = select.closest('.field');
  let flashTimer = 0;

  document.addEventListener('click', function (event) {
    const link = event.target.closest('[data-service]');
    if (!link) return;

    const value = link.getAttribute('data-service');
    const exists = Array.prototype.some.call(select.options, function (option) {
      return option.value === value;
    });
    if (!exists) return;

    select.value = value;

    /* Если заявку уже отправили — возвращаем форму, чтобы было куда подставить */
    const success = document.getElementById('apply-success');
    if (success && !success.hidden) {
      const reset = document.getElementById('apply-reset');
      if (reset) reset.click();
      select.value = value;
    }

    if (field) {
      window.clearTimeout(flashTimer);
      field.classList.add('is-flash');
      flashTimer = window.setTimeout(function () { field.classList.remove('is-flash'); }, 1600);
    }
  });
}

/* ── Форма заявки ──────────────────────────────────────────────── */
function initForm() {
  const form = document.getElementById('apply-form');
  if (!form) return;

  const formWrap = document.getElementById('apply-form-wrap');
  const success  = document.getElementById('apply-success');
  const fallback = document.getElementById('apply-fallback');
  const resetBtn = document.getElementById('apply-reset');

  const fields = [
    {
      input: document.getElementById('name'),
      error: document.getElementById('name-err'),
      validate: function (value) {
        if (!value) return 'Укажите имя или ник — так менеджер поймёт, к кому обращаться.';
        if (value.length < 2) return 'Слишком коротко. Напишите хотя бы два символа.';
        return '';
      },
    },
    {
      /* Ссылка на проект необязательна: проекта может ещё не быть
         (запуск с нуля, закупки, персональный менеджмент). Если поле
         заполнено — проверяем, что это похоже на ссылку или ник. */
      input: document.getElementById('channel'),
      error: document.getElementById('channel-err'),
      validate: function (value) {
        if (!value) return '';
        if (!isProjectLink(value)) {
          return 'Не похоже на ссылку. Примеры: t.me/yourchannel, @username, site.ru';
        }
        return '';
      },
    },
  ];

  /* Необязательные поля — валидация не нужна, только подстановка в текст */
  const contactInput = document.getElementById('contact');
  const serviceSelect = document.getElementById('service');

  let attempted = false;

  function isProjectLink(value) {
    const v = value.trim();
    if (/^@[a-zA-Z0-9_.]{3,32}$/.test(v)) return true;                      /* @username */
    if (/^[a-zA-Z0-9_]{4,32}$/.test(v)) return true;                        /* channel */
    if (/^(https?:\/\/)?(www\.)?(t\.me|telegram\.me|telegram\.dog)\/[+a-zA-Z0-9_\-/]+$/i.test(v)) return true;
    /* любая ссылка или домен: site.ru, vk.com/page, https://youtube.com/@name */
    if (/^(https?:\/\/)?([a-zа-яё0-9-]+\.)+[a-zа-яё]{2,}(\/\S*)?$/i.test(v)) return true;
    return false;
  }

  function check(field) {
    const value = field.input.value.trim();
    const message = field.validate(value);
    const wrapper = field.input.closest('.field');

    if (message) {
      wrapper.classList.add('is-invalid');
      field.input.setAttribute('aria-invalid', 'true');
      field.error.textContent = message;
      field.error.hidden = false;
      return false;
    }

    wrapper.classList.remove('is-invalid');
    field.input.removeAttribute('aria-invalid');
    field.error.hidden = true;
    field.error.textContent = '';
    return true;
  }

  fields.forEach(function (field) {
    field.input.addEventListener('input', function () {
      if (attempted) check(field);
    });
    field.input.addEventListener('blur', function () {
      if (attempted || field.input.value.trim()) check(field);
    });
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    attempted = true;

    let firstInvalid = null;
    fields.forEach(function (field) {
      if (!check(field) && !firstInvalid) firstInvalid = field.input;
    });

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    const values = {
      name:    fields[0].input.value.trim(),
      service: serviceSelect ? serviceSelect.value.trim() : '',
      channel: fields[1].input.value.trim(),
      contact: contactInput ? contactInput.value.trim() : '',
    };

    /* Строку с незаполненным полем убираем целиком, а не оставляем пустую */
    const message = CONFIG.messageTemplate.split('\n')
      .filter(function (line) {
        const match = line.match(/\{(\w+)\}/);
        return !match || values[match[1]];
      })
      .join('\n')
      .replace(/\{(\w+)\}/g, function (_, key) { return values[key] || ''; });

    const url = 'https://t.me/' + CONFIG.telegramManager +
                '?text=' + encodeURIComponent(message);

    /* Открываем Telegram сразу — это пользовательский клик, блокировщик не мешает */
    window.open(url, '_blank', 'noopener');

    fallback.setAttribute('href', url);
    formWrap.hidden = true;
    success.hidden = false;
    fallback.focus({ preventScroll: true });
  });

  resetBtn.addEventListener('click', function () {
    form.reset();
    attempted = false;
    fields.forEach(function (field) {
      field.input.closest('.field').classList.remove('is-invalid');
      field.input.removeAttribute('aria-invalid');
      field.error.hidden = true;
    });
    success.hidden = true;
    formWrap.hidden = false;
    fields[0].input.focus({ preventScroll: true });
  });
}

/* ── Старт ─────────────────────────────────────────────────────── */
function init() {
  initContactLinks();
  initYear();
  initHeader();
  initReveal();
  initFaq();
  initTabs();
  initServiceLinks();
  initForm();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
