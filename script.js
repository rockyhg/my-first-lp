/* ==========================================================
   CAFÉ ROCKY - script.js
   1. スムーススクロール
   2. ヘッダーの見た目の切り替え
   3. スマートフォン用メニューの開閉
   4. 表示中のセクションに合わせたナビゲーションの強調
   5. メニューのタブ切り替え
   6. スクロール時の表示アニメーション
   7. 営業状況の表示
   8. お問い合わせフォームの入力チェック
   9. フッターの年号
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

/* ---------- 8. お問い合わせフォームの入力チェック ---------- */
const contactForm = document.getElementById('contact-form');
const contactFields = Array.from(contactForm.querySelectorAll('.form-input'));

// 「@ の前後に文字があり、@ の後ろに . を含む」形式かどうかを調べる正規表現
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ブラウザ標準のエラー表示は使わず、下の処理で独自のメッセージを表示する
contactForm.noValidate = true;

// 入力欄(name 属性)ごとのチェック内容。
// 問題があればエラーメッセージを、問題がなければ空文字を返す
const validators = {
  name(value) {
    if (value === '') return 'お名前を入力してください。';
    return '';
  },
  email(value) {
    if (value === '') return 'メールアドレスを入力してください。';
    if (!EMAIL_PATTERN.test(value)) {
      return 'メールアドレスの形式が正しくありません(例:name@example.com)。';
    }
    return '';
  },
  message(value) {
    if (value === '') return 'お問い合わせ内容を入力してください。';
    return '';
  },
};

// 1 つの入力欄をチェックしてエラーメッセージを表示する。問題がなければ true を返す
function validateField(field) {
  // 前後の空白を取り除いてから判定する(空白だけの入力は空欄として扱う)
  const errorMessage = validators[field.name](field.value.trim());
  const errorElement = document.getElementById(`${field.id}-error`);
  const isValid = errorMessage === '';

  errorElement.textContent = errorMessage;
  field.setAttribute('aria-invalid', String(!isValid));

  return isValid;
}

contactFields.forEach((field) => {
  // 入力欄から離れたとき、何か入力されていればチェックする
  // (空欄のチェックは送信時に行う。欄を通過しただけではエラーを出さない)
  field.addEventListener('blur', () => {
    if (field.value !== '') {
      validateField(field);
    }
  });

  // エラー表示中は、入力し直すたびに再チェックする(直した時点でエラーが消える)
  field.addEventListener('input', () => {
    if (field.getAttribute('aria-invalid') === 'true') {
      validateField(field);
    }
  });
});

contactForm.addEventListener('submit', (event) => {
  event.preventDefault(); // ページの再読み込みを止める

  // すべての欄をチェックし、問題のある欄だけを取り出す
  const invalidFields = contactFields.filter((field) => !validateField(field));

  if (invalidFields.length > 0) {
    invalidFields[0].focus(); // 最初のエラー欄にカーソルを移す
    return;
  }

  alert('送信しました');
  contactForm.reset();
});

/* ---------- 9. フッターの年号 ---------- */
document.getElementById('year').textContent = new Date().getFullYear();
