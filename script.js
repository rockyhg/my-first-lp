/* ==========================================================
   CAFÉ ROCKY - script.js
   1. スムーススクロール
   2. ヘッダーの見た目の切り替え
   3. スマートフォン用メニューの開閉
   4. 表示中のセクションに合わせたナビゲーションの強調
   5. メニューのタブ切り替え
   6. スクロール時の表示アニメーション
   7. 営業状況の表示
   8. フッターの年号
   ========================================================== */

// CSS 側で「JavaScript が動いている」ことを判定できるようにする
document.documentElement.classList.add('js');

const header = document.querySelector('.site-header');
const navToggle = document.querySelector('.nav-toggle');
const navLinks = document.querySelectorAll('.global-nav__link');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- 1. スムーススクロール ---------- */
// ページ内リンク(href が # で始まるリンク)をクリックしたら、
// 対象のセクションまでなめらかにスクロールする
document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener('click', (event) => {
    const hash = link.getAttribute('href');
    const target = document.querySelector(hash);
    if (!target) return;

    event.preventDefault();
    closeNav();

    target.scrollIntoView({
      behavior: reducedMotion.matches ? 'auto' : 'smooth',
      block: 'start',
    });

    // URL の # 部分を更新し、キーボード操作の位置も移動先に合わせる
    history.pushState(null, '', hash);
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });
});

/* ---------- 2. ヘッダーの見た目の切り替え ---------- */
// 少しスクロールしたら背景色付きのヘッダーに切り替える
function updateHeader() {
  header.classList.toggle('is-scrolled', window.scrollY > 40);
}

window.addEventListener('scroll', updateHeader, { passive: true });
updateHeader();

/* ---------- 3. スマートフォン用メニューの開閉 ---------- */
function openNav() {
  header.classList.add('is-nav-open');
  document.body.classList.add('is-locked');
  navToggle.setAttribute('aria-expanded', 'true');
  navToggle.setAttribute('aria-label', 'メニューを閉じる');
}

function closeNav() {
  header.classList.remove('is-nav-open');
  document.body.classList.remove('is-locked');
  navToggle.setAttribute('aria-expanded', 'false');
  navToggle.setAttribute('aria-label', 'メニューを開く');
}

navToggle.addEventListener('click', () => {
  const isOpen = navToggle.getAttribute('aria-expanded') === 'true';
  if (isOpen) {
    closeNav();
  } else {
    openNav();
  }
});

// Esc キーで閉じる
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && header.classList.contains('is-nav-open')) {
    closeNav();
    navToggle.focus();
  }
});

// 画面幅が広がって PC 用レイアウトになったら閉じる
window.matchMedia('(min-width: 768px)').addEventListener('change', (event) => {
  if (event.matches) closeNav();
});

/* ---------- 4. ナビゲーションの強調 ---------- */
// 画面の中央付近にあるセクションを判定し、対応するリンクに .is-current を付ける
const sectionObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;

      navLinks.forEach((link) => {
        const isCurrent = link.getAttribute('href') === `#${entry.target.id}`;
        link.classList.toggle('is-current', isCurrent);
        if (isCurrent) {
          link.setAttribute('aria-current', 'true');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    });
  },
  // 画面の上から 45% の位置にある横線と重なったセクションを「表示中」とみなす
  { rootMargin: '-45% 0px -55% 0px' }
);

document.querySelectorAll('main > section[id]').forEach((section) => {
  sectionObserver.observe(section);
});

/* ---------- 5. メニューのタブ切り替え ---------- */
const tabs = Array.from(document.querySelectorAll('.menu-tab'));

function selectTab(selectedTab) {
  tabs.forEach((tab) => {
    const isSelected = tab === selectedTab;
    const panel = document.getElementById(tab.getAttribute('aria-controls'));

    tab.setAttribute('aria-selected', String(isSelected));
    tab.tabIndex = isSelected ? 0 : -1;
    panel.hidden = !isSelected;
  });
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectTab(tab));

  // 左右の矢印キー、Home / End キーでもタブを移動できるようにする
  tab.addEventListener('keydown', (event) => {
    let nextIndex;

    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % tabs.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + tabs.length) % tabs.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = tabs.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    selectTab(tabs[nextIndex]);
    tabs[nextIndex].focus();
  });
});

/* ---------- 6. スクロール時の表示アニメーション ---------- */
// .reveal の付いた要素が画面に入ったら .is-visible を付けて表示する
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;

      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target); // 一度表示したら監視をやめる
    });
  },
  { threshold: 0.15, rootMargin: '0px 0px -8% 0px' }
);

document.querySelectorAll('.reveal').forEach((element) => {
  revealObserver.observe(element);
});

/* ---------- 7. 営業状況の表示 ---------- */
// 曜日ごとの営業時間 [開店, 閉店](24 時間表記)。null は定休日
const BUSINESS_HOURS = {
  Sun: [9, 20],
  Mon: [8, 19],
  Tue: null,
  Wed: [8, 19],
  Thu: [8, 19],
  Fri: [8, 19],
  Sat: [9, 20],
};

const openStatus = document.getElementById('open-status');

// 閲覧している端末の設定に関係なく、日本時間の曜日と時刻を取得する
function getTokyoTime() {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Tokyo',
    weekday: 'short',
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
  }).formatToParts(new Date());

  const get = (type) => parts.find((part) => part.type === type).value;

  return {
    weekday: get('weekday'),
    hour: Number(get('hour')) + Number(get('minute')) / 60,
  };
}

function updateOpenStatus() {
  const { weekday, hour } = getTokyoTime();
  const hours = BUSINESS_HOURS[weekday];
  let isOpen = false;
  let message;

  if (!hours) {
    message = '本日は定休日です';
  } else if (hour < hours[0]) {
    message = `ただいま準備中(本日 ${hours[0]}:00 開店)`;
  } else if (hour < hours[1]) {
    isOpen = true;
    message = `ただいま営業中(${hours[1]}:00 まで)`;
  } else {
    message = '本日の営業は終了しました';
  }

  openStatus.textContent = message;
  openStatus.classList.toggle('is-open', isOpen);
  openStatus.hidden = false;
}

updateOpenStatus();
setInterval(updateOpenStatus, 60 * 1000); // 1 分ごとに更新

/* ---------- 8. フッターの年号 ---------- */
document.getElementById('year').textContent = new Date().getFullYear();
