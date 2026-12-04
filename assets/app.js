(function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Constants
  // ---------------------------------------------------------------------------

  const FIB_LEVELS = [
    -1,
    -0.786,
    -0.618,
    -0.427,
    -0.236,
    0,
    0.5,
    0.618,
    0.786,
    1,
    1.236,
    1.427,
    1.618,
    1.786,
    2,
  ];

  const PIVOT_RATIOS = [0.382, 0.618, 1, 1.382, 1.618];

  const COPY_ICON = `
    <svg class="chip-copy h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="2" aria-hidden="true">
      <rect x="9" y="9" width="11" height="11" rx="2"></rect>
      <path d="M5 15V5a2 2 0 0 1 2-2h10"></path>
    </svg>`;

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      }[character];
    });
  }

  function readNum(id) {
    const element = document.getElementById(id);
    if (!element) return null;
    const raw = element.value.trim();
    if (raw === '') return null;
    const value = Number(raw);
    return Number.isFinite(value) ? value : NaN;
  }

  function roundTo(value, decimals) {
    if (!Number.isFinite(value)) return value;
    if (value === 0) return 0;
    const sign = value < 0 ? -1 : 1;
    const factor = Math.pow(10, decimals);
    const rounded = Math.round(Math.abs(value) * factor + 1e-9);
    return (sign * rounded) / factor;
  }

  function formatNumber(value) {
    if (!Number.isFinite(value)) return '—';
    const rounded = roundTo(value, 2);
    return (Object.is(rounded, -0) ? 0 : rounded).toFixed(2);
  }

  function formatPercent(value) {
    return formatNumber(value) + '%';
  }

  function setError(element, message) {
    if (!element) return;
    if (message) {
      element.textContent = message;
      element.classList.remove('hidden');
    } else {
      element.textContent = '';
      element.classList.add('hidden');
    }
  }

  function bindSegmented(selector, onChange) {
    const root = document.querySelector(selector);
    if (!root) return;
    const buttons = Array.from(root.querySelectorAll('button[data-value]'));
    buttons.forEach(function (button) {
      button.addEventListener('click', function () {
        buttons.forEach(function (item) {
          item.setAttribute('aria-pressed', String(item === button));
        });
        onChange(button.dataset.value);
      });
    });
  }

  function chip(label, value, copyValue, extraClass) {
    return (
      '<button type="button" class="chip group ' +
      (extraClass || '') +
      '" data-copy="' +
      escapeHTML(copyValue) +
      '" aria-label="Copy ' +
      escapeHTML(label) +
      ' ' +
      escapeHTML(copyValue) +
      '">' +
      '<span class="chip-label">' +
      escapeHTML(label) +
      '</span>' +
      '<span class="chip-value">' +
      escapeHTML(value) +
      '</span>' +
      COPY_ICON +
      '</button>'
    );
  }

  // ---------------------------------------------------------------------------
  // Copy to clipboard + toast
  // ---------------------------------------------------------------------------

  let toastTimer = null;

  function showToast(message) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.remove('opacity-0', 'translate-y-2');
    toast.classList.add('opacity-100', 'translate-y-0');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove('opacity-100', 'translate-y-0');
      toast.classList.add('opacity-0', 'translate-y-2');
    }, 1600);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (error) {
      // Fall through to the legacy method.
    }

    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '-1000px';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      textarea.remove();
      return copied;
    } catch (error) {
      return false;
    }
  }

  document.addEventListener('click', function (event) {
    const button = event.target.closest('[data-copy]');
    if (!button) return;
    const value = button.getAttribute('data-copy');
    if (value === null || value === '') return;
    copyText(value).then(function (copied) {
      showToast(copied ? 'Copied ' + value : 'Could not copy');
    });
  });

  // ---------------------------------------------------------------------------
  // Tabs
  // ---------------------------------------------------------------------------

  function initTabs() {
    const tabs = Array.from(document.querySelectorAll('.tab-btn'));
    const panels = Array.from(document.querySelectorAll('[role="tabpanel"]'));
    const names = new Set(
      tabs.map(function (tab) {
        return tab.dataset.tab;
      })
    );

    function activate(name, updateHash) {
      if (!names.has(name)) name = 'percent';
      tabs.forEach(function (tab) {
        tab.setAttribute('aria-selected', String(tab.dataset.tab === name));
      });
      panels.forEach(function (panel) {
        panel.classList.toggle('hidden', panel.id !== 'panel-' + name);
      });
      if (updateHash) {
        try {
          history.replaceState(null, '', '#' + name);
        } catch (error) {
          window.location.hash = name;
        }
      }
    }

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        activate(tab.dataset.tab, true);
      });
    });

    const tablist = document.querySelector('[role="tablist"]');
    if (tablist) {
      tablist.addEventListener('keydown', function (event) {
        const current = tabs.findIndex(function (tab) {
          return tab.getAttribute('aria-selected') === 'true';
        });
        if (current < 0) return;

        let next = current;
        if (event.key === 'ArrowRight') next = (current + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') next = (current - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = tabs.length - 1;
        else return;

        event.preventDefault();
        activate(tabs[next].dataset.tab, true);
        tabs[next].focus();
      });
    }

    const initial = window.location.hash.replace('#', '');
    activate(names.has(initial) ? initial : 'percent', false);

    window.addEventListener('hashchange', function () {
      const hash = window.location.hash.replace('#', '');
      if (names.has(hash)) activate(hash, false);
    });
  }

  // ---------------------------------------------------------------------------
  // Enter-key field navigation
  // ---------------------------------------------------------------------------

  function visibleInputs(panel) {
    return Array.from(panel.querySelectorAll('input')).filter(function (input) {
      return (
        !input.disabled &&
        input.type !== 'hidden' &&
        input.getClientRects().length > 0
      );
    });
  }

  function initEnterNavigation() {
    document.querySelectorAll('input.input').forEach(function (input) {
      input.setAttribute('enterkeyhint', 'next');
    });

    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Enter' || event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }

      const input = event.target;
      if (!input || input.tagName !== 'INPUT' || !input.classList.contains('input')) {
        return;
      }

      const panel = input.closest('[role="tabpanel"]');
      if (!panel) return;

      const inputs = visibleInputs(panel);
      const index = inputs.indexOf(input);
      if (index < 0) return;

      event.preventDefault();

      const step = event.shiftKey ? -1 : 1;
      const nextIndex = (index + step + inputs.length) % inputs.length;
      const next = inputs[nextIndex];

      next.focus();
      if (next.value !== '') {
        try {
          next.select();
        } catch (error) {
          // Some browsers do not support selecting number inputs; ignore.
        }
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Theme
  // ---------------------------------------------------------------------------

  function initTheme() {
    const button = document.getElementById('theme-toggle');
    if (button) {
      button.addEventListener('click', function () {
        const isDark = document.documentElement.classList.toggle('dark');
        try {
          localStorage.setItem('cc-theme', isDark ? 'dark' : 'light');
        } catch (error) {
          // Storage can be unavailable in private mode; ignore.
        }
      });
    }

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = function (event) {
      let stored = null;
      try {
        stored = localStorage.getItem('cc-theme');
      } catch (error) {
        // Ignore.
      }
      if (!stored) {
        document.documentElement.classList.toggle('dark', event.matches);
      }
    };

    if (media.addEventListener) media.addEventListener('change', onChange);
  }

  // ---------------------------------------------------------------------------
  // Task 1 — Percentages
  // ---------------------------------------------------------------------------

  const task1 = {
    base: document.getElementById('t1-base'),
    p: document.getElementById('t1-p'),
    r: document.getElementById('t1-r'),
    h: document.getElementById('t1-h'),
    l: document.getElementById('t1-l'),
    error: document.getElementById('t1-error'),
    results: document.getElementById('t1-results'),
    chips: document.getElementById('t1-chips'),
    empty: document.getElementById('t1-empty'),
    direct: document.getElementById('t1-direct'),
    hl: document.getElementById('t1-hl'),
  };

  let task1Mode = 'direct';

  function failTask1(message) {
    task1.empty.classList.add('hidden');
    task1.results.classList.add('hidden');
    setError(task1.error, message);
  }

  function updateTask1() {
    const base = readNum('t1-base');

    setError(task1.error, '');
    task1.results.classList.add('hidden');
    task1.empty.classList.remove('hidden');

    if (base === null) {
      task1.empty.textContent =
        task1Mode === 'direct'
          ? 'Enter B and either P or R to calculate.'
          : 'Enter B, high and low to calculate.';
      return;
    }

    if (!Number.isFinite(base) || base <= 0) {
      failTask1('Base price must be greater than 0.');
      return;
    }

    let range;
    let percent;

    if (task1Mode === 'direct') {
      const percentage = readNum('t1-p');
      const rangeValue = readNum('t1-r');

      if (percentage === null && rangeValue === null) {
        task1.empty.textContent = 'Enter either P or R to calculate.';
        return;
      }

      if (percentage !== null) {
        if (!Number.isFinite(percentage) || percentage < 0) {
          failTask1('Percentage must be zero or greater.');
          return;
        }
        percent = percentage;
        range = (base * percentage) / 100;
      } else {
        if (!Number.isFinite(rangeValue) || rangeValue < 0) {
          failTask1('Range must be zero or greater.');
          return;
        }
        range = rangeValue;
        percent = (rangeValue / base) * 100;
      }
    } else {
      const high = readNum('t1-h');
      const low = readNum('t1-l');

      if (high === null || low === null) {
        task1.empty.textContent = 'Enter high and low to calculate.';
        return;
      }

      if (!Number.isFinite(high) || !Number.isFinite(low)) {
        failTask1('Enter valid high and low values.');
        return;
      }

      if (high < low) {
        failTask1('High must be greater than or equal to low.');
        return;
      }

      range = high - low;
      percent = (range / base) * 100;
    }

    task1.chips.innerHTML = [
      chip('Range (R)', formatNumber(range), formatNumber(range)),
      chip('Percentage (P)', formatPercent(percent), formatNumber(percent)),
      chip('Up target', formatNumber(base + range), formatNumber(base + range)),
      chip('Down target', formatNumber(base - range), formatNumber(base - range)),
    ].join('');

    setError(task1.error, '');
    task1.empty.classList.add('hidden');
    task1.results.classList.remove('hidden');
  }

  function initTask1() {
    bindSegmented('[data-segmented="t1-range"]', function (value) {
      task1Mode = value;
      task1.direct.classList.toggle('hidden', value !== 'direct');
      task1.hl.classList.toggle('hidden', value !== 'hl');
      updateTask1();
    });

    task1.base.addEventListener('input', updateTask1);
    task1.h.addEventListener('input', updateTask1);
    task1.l.addEventListener('input', updateTask1);

    task1.p.addEventListener('input', function () {
      if (task1.p.value.trim() !== '') task1.r.value = '';
      updateTask1();
    });

    task1.r.addEventListener('input', function () {
      if (task1.r.value.trim() !== '') task1.p.value = '';
      updateTask1();
    });

    updateTask1();
  }

  // ---------------------------------------------------------------------------
  // Task 2 — Candle fib position
  // ---------------------------------------------------------------------------

  const task2 = {
    error: document.getElementById('t2-error'),
    results: document.getElementById('t2-results'),
    summary: document.getElementById('t2-summary'),
    stats: document.getElementById('t2-stats'),
    zone: document.getElementById('t2-zone'),
    ladder: document.getElementById('t2-ladder'),
    empty: document.getElementById('t2-empty'),
    single: document.getElementById('t2-single'),
    two: document.getElementById('t2-two'),
    target: document.getElementById('t2-target'),
  };

  let task2Mode = 'single';
  let task2Direction = 'auto';

  function validateCandle(open, high, low, close, label) {
    if (
      !Number.isFinite(open) ||
      !Number.isFinite(high) ||
      !Number.isFinite(low) ||
      !Number.isFinite(close)
    ) {
      return label + ': enter valid numbers.';
    }
    if (high <= low) return label + ': high must be greater than low.';
    if (open < low || open > high || close < low || close > high) {
      return label + ': low ≤ open/close ≤ high is required.';
    }
    return null;
  }

  function fibZone(position) {
    const epsilon = 1e-9;
    const exact = FIB_LEVELS.find(function (level) {
      return Math.abs(position - level) < epsilon;
    });
    if (exact !== undefined) return { type: 'exact', levels: [exact] };

    if (position < FIB_LEVELS[0]) {
      return { type: 'below', levels: [FIB_LEVELS[0]] };
    }

    const last = FIB_LEVELS[FIB_LEVELS.length - 1];
    if (position > last) {
      return { type: 'above', levels: [last] };
    }

    for (let index = 0; index < FIB_LEVELS.length - 1; index += 1) {
      if (position > FIB_LEVELS[index] && position < FIB_LEVELS[index + 1]) {
        return { type: 'between', levels: [FIB_LEVELS[index], FIB_LEVELS[index + 1]] };
      }
    }

    return { type: 'between', levels: [FIB_LEVELS[0], FIB_LEVELS[1]] };
  }

  function failTask2(message) {
    task2.empty.classList.add('hidden');
    task2.results.classList.add('hidden');
    setError(task2.error, message);
  }

  function syncTask2TargetPlaceholder() {
    const nextClose = readNum('t2-c2');
    if (nextClose !== null && Number.isFinite(nextClose)) {
      task2.target.placeholder = 'Defaults to ' + formatNumber(nextClose);
    } else {
      task2.target.placeholder = 'Defaults to next close';
    }
  }

  function updateTask2() {
    syncTask2TargetPlaceholder();
    setError(task2.error, '');
    task2.results.classList.add('hidden');
    task2.empty.classList.remove('hidden');
    task2.empty.textContent =
      task2Mode === 'single'
        ? "Enter the candle's open, high, low and close."
        : 'Enter both candles and an optional target.';

    let high;
    let low;
    let target;
    let autoBullish;
    let autoBearish;

    if (task2Mode === 'single') {
      const open = readNum('t2-o');
      const candleHigh = readNum('t2-h');
      const candleLow = readNum('t2-l');
      const close = readNum('t2-c');

      if (
        open === null ||
        candleHigh === null ||
        candleLow === null ||
        close === null
      ) {
        return;
      }

      const error = validateCandle(open, candleHigh, candleLow, close, 'Candle');
      if (error) {
        failTask2(error);
        return;
      }

      high = candleHigh;
      low = candleLow;
      target = close;
      autoBullish = close > open;
      autoBearish = close < open;
    } else {
      const open1 = readNum('t2-o1');
      const high1 = readNum('t2-h1');
      const low1 = readNum('t2-l1');
      const close1 = readNum('t2-c1');
      const open2 = readNum('t2-o2');
      const high2 = readNum('t2-h2');
      const low2 = readNum('t2-l2');
      const close2 = readNum('t2-c2');

      if (
        open1 === null ||
        high1 === null ||
        low1 === null ||
        close1 === null ||
        open2 === null ||
        high2 === null ||
        low2 === null ||
        close2 === null
      ) {
        return;
      }

      let error = validateCandle(open1, high1, low1, close1, 'Previous candle');
      if (error) {
        failTask2(error);
        return;
      }

      error = validateCandle(open2, high2, low2, close2, 'Next candle');
      if (error) {
        failTask2(error);
        return;
      }

      const targetInput = readNum('t2-target');
      target = targetInput === null ? close2 : targetInput;

      if (!Number.isFinite(target) || target <= 0) {
        failTask2('Target price must be greater than 0.');
        return;
      }

      high = Math.max(high1, high2);
      low = Math.min(low1, low2);
      autoBullish = close2 > open1;
      autoBearish = close2 < open1;
    }

    let direction = task2Direction;
    if (direction === 'auto') {
      if (autoBullish) direction = 'bull';
      else if (autoBearish) direction = 'bear';
      else {
        failTask2('Direction is neutral. Select Bullish or Bearish.');
        return;
      }
    }

    const bullish = direction === 'bull';
    const range = high - low;
    const position = bullish ? (high - target) / range : (target - low) / range;
    const positionPercent = position * 100;

    function priceFor(level) {
      return bullish ? high - level * range : low + level * range;
    }

    const levels = FIB_LEVELS.map(function (level) {
      return { level: level, price: priceFor(level) };
    });

    let nearest = levels[0];
    levels.forEach(function (item) {
      if (
        Math.abs(position - item.level) <
        Math.abs(position - nearest.level)
      ) {
        nearest = item;
      }
    });

    const distance = Math.abs(target - nearest.price);
    const distancePercent = (distance / range) * 100;
    const zone = fibZone(position);
    const zonePrices = zone.levels.map(priceFor);

    let zoneText;
    if (zone.type === 'exact') {
      zoneText = 'At ' + zone.levels[0] + ' (' + formatNumber(zonePrices[0]) + ')';
    } else if (zone.type === 'below' || zone.type === 'above') {
      zoneText = 'Beyond ' + zone.levels[0] + ' (' + formatNumber(zonePrices[0]) + ')';
    } else {
      const first = zonePrices[0];
      const second = zonePrices[1];
      zoneText =
        zone.levels[0] +
        ' – ' +
        zone.levels[1] +
        ' (' +
        formatNumber(Math.max(first, second)) +
        ' – ' +
        formatNumber(Math.min(first, second)) +
        ')';
    }

    const directionLabel = bullish ? 'Bullish' : 'Bearish';
    const targetLabel = task2Mode === 'single' ? 'Close' : 'Target';

    task2.summary.innerHTML =
      '<div class="rounded border-l-4 ' +
      (bullish
        ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/20'
        : 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/20') +
      ' px-3 py-3">' +
      '<div class="flex flex-wrap items-center justify-between gap-2">' +
      '<span class="rounded px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ' +
      (bullish
        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
        : 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300') +
      '">' +
      directionLabel +
      '</span>' +
      '<span class="text-xs font-medium text-slate-500 dark:text-slate-400">' +
      targetLabel +
      ' ' +
      formatNumber(target) +
      '</span>' +
      '</div>' +
      '<p class="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">' +
      'Position <span class="font-mono font-bold text-slate-900 dark:text-slate-100">' +
      formatPercent(positionPercent) +
      '</span>' +
      '<span class="mx-1 text-slate-300 dark:text-slate-600">•</span>' +
      'Nearest <span class="font-mono font-bold text-slate-900 dark:text-slate-100">' +
      nearest.level +
      '</span> @ ' +
      formatNumber(nearest.price) +
      '<span class="mx-1 text-slate-300 dark:text-slate-600">•</span>' +
      'Zone <span class="font-semibold">' +
      zoneText +
      '</span>' +
      '<span class="mx-1 text-slate-300 dark:text-slate-600">•</span>' +
      formatNumber(distance) +
      ' pts away' +
      '</p>' +
      '</div>';

    task2.stats.innerHTML = [
      chip('Range', formatNumber(range), formatNumber(range)),
      chip('Position', formatPercent(positionPercent), formatNumber(positionPercent)),
      chip('Nearest level', String(nearest.level), String(nearest.level)),
      chip('Nearest price', formatNumber(nearest.price), formatNumber(nearest.price)),
      chip('Distance', formatNumber(distance) + ' pts', formatNumber(distance)),
      chip('Distance % of range', formatPercent(distancePercent), formatNumber(distancePercent)),
    ].join('');

    task2.zone.innerHTML =
      '<div class="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">' +
      '<span class="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Active zone</span>' +
      '<span class="font-mono text-xs font-semibold text-slate-700 dark:text-slate-300">' +
      zoneText +
      '</span>' +
      '</div>';

    const zoneSet = new Set(zone.levels);
    const ladderRows = levels
      .slice()
      .sort(function (a, b) {
        return b.price - a.price;
      })
      .map(function (item) {
        const isNearest = item.level === nearest.level;
        const inZone = zoneSet.has(item.level);
        const background = isNearest
          ? 'bg-blue-50 dark:bg-blue-950/30'
          : inZone
          ? 'bg-slate-50 dark:bg-slate-800/40'
          : '';
        const levelClass = isNearest
          ? 'font-bold text-blue-700 dark:text-blue-300'
          : 'text-slate-600 dark:text-slate-300';
        const priceClass = isNearest
          ? 'font-bold text-blue-700 dark:text-blue-300'
          : 'text-slate-800 dark:text-slate-200';

        return (
          '<div class="grid grid-cols-[1fr_1fr_1fr] items-center border-t border-slate-100 px-3 py-1.5 text-sm dark:border-slate-800 ' +
          background +
          '">' +
          '<button type="button" class="flex items-center gap-1.5 text-left font-mono transition hover:text-blue-600 dark:hover:text-blue-400 ' +
          levelClass +
          '" data-copy="' +
          escapeHTML(String(item.level)) +
          '">' +
          (isNearest
            ? '<span class="h-1.5 w-1.5 rounded bg-blue-500"></span>'
            : '') +
          escapeHTML(String(item.level)) +
          '</button>' +
          '<button type="button" class="text-right font-mono tabular-nums transition hover:text-blue-600 dark:hover:text-blue-400 ' +
          priceClass +
          '" data-copy="' +
          formatNumber(item.price) +
          '">' +
          formatNumber(item.price) +
          '</button>' +
          '<button type="button" class="text-right font-mono text-xs tabular-nums text-slate-500 transition hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400" data-copy="' +
          formatNumber(Math.abs(target - item.price)) +
          '">' +
          formatNumber(Math.abs(target - item.price)) +
          '</button>' +
          '</div>'
        );
      })
      .join('');

    task2.ladder.innerHTML = ladderRows;

    setError(task2.error, '');
    task2.empty.classList.add('hidden');
    task2.results.classList.remove('hidden');
  }

  function initTask2() {
    bindSegmented('[data-segmented="t2-mode"]', function (value) {
      task2Mode = value;
      task2.single.classList.toggle('hidden', value !== 'single');
      task2.two.classList.toggle('hidden', value !== 'two');
      updateTask2();
    });

    bindSegmented('[data-segmented="t2-direction"]', function (value) {
      task2Direction = value;
      updateTask2();
    });

    [
      't2-o',
      't2-h',
      't2-l',
      't2-c',
      't2-o1',
      't2-h1',
      't2-l1',
      't2-c1',
      't2-o2',
      't2-h2',
      't2-l2',
      't2-c2',
      't2-target',
    ].forEach(function (id) {
      const input = document.getElementById(id);
      if (input) input.addEventListener('input', updateTask2);
    });

    updateTask2();
  }

  // ---------------------------------------------------------------------------
  // Task 3 — Fibonacci pivots
  // ---------------------------------------------------------------------------

  const task3 = {
    error: document.getElementById('t3-error'),
    results: document.getElementById('t3-results'),
    stats: document.getElementById('t3-stats'),
    nearest: document.getElementById('t3-nearest'),
    table: document.getElementById('t3-table'),
    empty: document.getElementById('t3-empty'),
  };

  let task3Levels = 5;

  function failTask3(message) {
    task3.empty.classList.add('hidden');
    task3.results.classList.add('hidden');
    setError(task3.error, message);
  }

  function updateTask3() {
    setError(task3.error, '');
    task3.results.classList.add('hidden');
    task3.empty.classList.remove('hidden');
    task3.empty.textContent = 'Enter high, low and close to see pivot levels.';

    const high = readNum('t3-h');
    const low = readNum('t3-l');
    const close = readNum('t3-c');
    const current = readNum('t3-current');

    if (high === null || low === null || close === null) return;

    if (!Number.isFinite(high) || !Number.isFinite(low) || !Number.isFinite(close)) {
      failTask3('Enter valid high, low and close values.');
      return;
    }

    if (high <= low) {
      failTask3('High must be greater than low.');
      return;
    }

    if (close < low || close > high) {
      failTask3('Close must be between low and high.');
      return;
    }

    if (current !== null && (!Number.isFinite(current) || current <= 0)) {
      failTask3('Current price must be greater than 0.');
      return;
    }

    const pivot = (high + low + close) / 3;
    const range = high - low;
    const rows = PIVOT_RATIOS.slice(0, task3Levels).map(function (ratio, index) {
      return {
        level: index + 1,
        ratio: ratio,
        support: pivot - ratio * range,
        resistance: pivot + ratio * range,
      };
    });

    let nearest = null;
    let distance = null;

    if (current !== null) {
      const candidates = [{ name: 'PP', type: 'pp', value: pivot }];
      rows.forEach(function (row) {
        candidates.push({ name: 'R' + row.level, type: 'r', value: row.resistance });
        candidates.push({ name: 'S' + row.level, type: 's', value: row.support });
      });

      nearest = candidates.reduce(function (best, item) {
        return Math.abs(current - item.value) < Math.abs(current - best.value)
          ? item
          : best;
      });
      distance = Math.abs(current - nearest.value);
    }

    const pivotHighlight =
      nearest && nearest.type === 'pp' ? 'ring-2 ring-blue-500' : '';

    task3.stats.innerHTML = [
      chip('Pivot (PP)', formatNumber(pivot), formatNumber(pivot), pivotHighlight),
      chip('Range', formatNumber(range), formatNumber(range)),
    ].join('');

    if (nearest) {
      const percentOfPrice = (distance / current) * 100;
      const percentOfRange = (distance / range) * 100;

      task3.nearest.classList.remove('hidden');
      task3.nearest.innerHTML =
        '<div class="flex flex-wrap items-center gap-x-2 gap-y-1 rounded border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-slate-600 dark:border-blue-800 dark:bg-blue-950/30 dark:text-slate-300">' +
        '<span class="text-[10px] font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">Nearest</span>' +
        '<span class="font-mono font-bold text-slate-900 dark:text-slate-100">' +
        nearest.name +
        '</span>' +
        '<span>@</span>' +
        '<button type="button" class="font-mono font-semibold text-slate-900 transition hover:text-blue-600 dark:text-slate-100 dark:hover:text-blue-400" data-copy="' +
        formatNumber(nearest.value) +
        '">' +
        formatNumber(nearest.value) +
        '</button>' +
        '<span class="text-slate-300 dark:text-slate-600">•</span>' +
        '<button type="button" class="font-mono transition hover:text-blue-600 dark:hover:text-blue-400" data-copy="' +
        formatNumber(distance) +
        '">' +
        formatNumber(distance) +
        ' pts</button>' +
        '<span class="text-slate-300 dark:text-slate-600">•</span>' +
        '<button type="button" class="font-mono transition hover:text-blue-600 dark:hover:text-blue-400" data-copy="' +
        formatNumber(percentOfPrice) +
        '">' +
        formatPercent(percentOfPrice) +
        ' of price</button>' +
        '<span class="text-slate-300 dark:text-slate-600">•</span>' +
        '<button type="button" class="font-mono transition hover:text-blue-600 dark:hover:text-blue-400" data-copy="' +
        formatNumber(percentOfRange) +
        '">' +
        formatPercent(percentOfRange) +
        ' of range</button>' +
        '</div>';
    } else {
      task3.nearest.classList.add('hidden');
      task3.nearest.innerHTML = '';
    }

    task3.table.innerHTML = rows
      .map(function (row) {
        const nearestSupport =
          nearest && nearest.type === 's' && nearest.name === 'S' + row.level;
        const nearestResistance =
          nearest && nearest.type === 'r' && nearest.name === 'R' + row.level;

        const supportClass = nearestSupport
          ? 'bg-blue-50 font-bold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
          : 'text-emerald-600 dark:text-emerald-400';
        const resistanceClass = nearestResistance
          ? 'bg-blue-50 font-bold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
          : 'text-rose-600 dark:text-rose-400';

        return (
          '<div class="grid grid-cols-[1fr_1fr_1fr] items-center border-t border-slate-100 px-3 py-2 text-sm dark:border-slate-800">' +
          '<span class="font-mono text-xs text-slate-500 dark:text-slate-400">L' +
          row.level +
          ' · ' +
          row.ratio.toFixed(3) +
          '</span>' +
          '<button type="button" class="rounded px-1 py-0.5 text-right font-mono tabular-nums transition hover:bg-slate-100 dark:hover:bg-slate-800 ' +
          supportClass +
          '" data-copy="' +
          formatNumber(row.support) +
          '">' +
          formatNumber(row.support) +
          '</button>' +
          '<button type="button" class="rounded px-1 py-0.5 text-right font-mono tabular-nums transition hover:bg-slate-100 dark:hover:bg-slate-800 ' +
          resistanceClass +
          '" data-copy="' +
          formatNumber(row.resistance) +
          '">' +
          formatNumber(row.resistance) +
          '</button>' +
          '</div>'
        );
      })
      .join('');

    setError(task3.error, '');
    task3.empty.classList.add('hidden');
    task3.results.classList.remove('hidden');
  }

  function initTask3() {
    bindSegmented('[data-segmented="t3-levels"]', function (value) {
      task3Levels = Number(value);
      updateTask3();
    });

    ['t3-h', 't3-l', 't3-c', 't3-current'].forEach(function (id) {
      const input = document.getElementById(id);
      if (input) input.addEventListener('input', updateTask3);
    });

    updateTask3();
  }

  // ---------------------------------------------------------------------------
  // Boot
  // ---------------------------------------------------------------------------

  function boot() {
    initTheme();
    initEnterNavigation();
    initTabs();
    initTask1();
    initTask2();
    initTask3();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
