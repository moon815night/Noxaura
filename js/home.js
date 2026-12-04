/**
 * 主页面（手机桌面 · 手账风）+ 主题编辑
 * ------------------------------------------------------------
 * 负责：壁纸、日期、名字 / 状态 / 头像、照片、天气、每日一句、心情、
 *       一排小照片、图标名称、三页横滑。
 * 说明：不写 ES Module，靠 index.html 的 <script defer> 引入；
 *       全局只暴露 window.AppShell（切主页面 / 切聊天 / 面板返回）。
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'night_glow_home';

  const WALLS = [
    { id: 'mint', name: '薄荷渐变' },
    { id: 'cream', name: '奶油星星' },
    { id: 'grid', name: '方格笔记' },
    { id: 'plain', name: '纯薄荷' },
    { id: 'kraft', name: '牛皮纸' },
    { id: 'blush', name: '蜜桃粉' }
  ];

  const QUOTES = [
    '想和你一起，看一次傍晚的云。',
    '今天也很喜欢你，和昨天一样。',
    '把日子过成自己喜欢的样子。',
    '慢慢来，比较快。',
    '你在的时候，风都是甜的。',
    '留一点空白，给明天。'
  ];

  const MOODS = [
    { id: 'happy', label: '开心', svg: '<circle cx="7" cy="7" r="5.4"/><path d="M4.7 8c.6 1 1.4 1.5 2.3 1.5S8.7 9 9.3 8"/><circle cx="5.2" cy="5.5" r=".7" fill="currentColor" stroke="none"/><circle cx="8.8" cy="5.5" r=".7" fill="currentColor" stroke="none"/>' },
    { id: 'calm', label: '平静', svg: '<circle cx="7" cy="7" r="5.4"/><path d="M5 8.6h4"/><circle cx="5.2" cy="5.5" r=".7" fill="currentColor" stroke="none"/><circle cx="8.8" cy="5.5" r=".7" fill="currentColor" stroke="none"/>' },
    { id: 'sad', label: '难过', svg: '<circle cx="7" cy="7" r="5.4"/><path d="M4.7 9.4c.6-1 1.4-1.5 2.3-1.5s1.7.5 2.3 1.5"/><circle cx="5.2" cy="5.5" r=".7" fill="currentColor" stroke="none"/><circle cx="8.8" cy="5.5" r=".7" fill="currentColor" stroke="none"/>' },
    { id: 'tired', label: '累了', svg: '<circle cx="7" cy="7" r="5.4"/><path d="M4.8 9h4.4"/><path d="M4.4 5.4l1.6.6M9.6 5.4l-1.6.6"/>' }
  ];

  const DEFAULT_STATE = {
    wall: 'mint',
    name: '顾时夜',
    status: '在线 · 有你在的地方',
    avatar: '',
    dateTip: '今天也要好好生活',
    photo: '',
    photoCaption: '今天也要好好生活',
    weatherText: '晴',
    weatherTemp: '22°',
    quote: '',
    mood: 'happy',
    thumbs: ['', '', '', ''],
    showThumbs: true,
    wallImage: '',
    appLabels: ['聊天', '系统', '絮语', '数据', '拍一拍', '日记', '相册', '主题']
  };

  const EMPTY_APPS = {
    2: [
      { name: '音乐', svg: '<path d="M13 21V9.5l7-1.8v11"/><ellipse cx="10.4" cy="21" rx="2.6" ry="2.1"/><ellipse cx="17.4" cy="18.7" rx="2.6" ry="2.1"/>' },
      { name: '备忘', svg: '<path d="M16 26.5s6.8-7 6.8-11.6a6.8 6.8 0 1 0-13.6 0C9.2 19.5 16 26.5 16 26.5z"/><circle cx="16" cy="14.8" r="2.5"/>' },
      { name: '清单', svg: '<path d="M11.5 10.5h10.5M11.5 16h10.5M11.5 21.5h6.5"/><path d="M7 10.2l1.3 1.3 2-2.1"/><path d="M7 15.7l1.3 1.3 2-2.1"/>' },
      { name: '日历', svg: '<rect x="7" y="8.5" width="18" height="16" rx="2.6"/><path d="M7 13h18M11.5 6v4M20.5 6v4"/>' },
      { name: '习惯', svg: '<path d="M16 7l2.7 7.3L26 17l-7.3 2.7L16 27l-2.7-7.3L6 17l7.3-2.7z"/>' },
      { name: '收藏', svg: '<path d="M11 7.5h10a1 1 0 0 1 1 1v17l-6-4.2-6 4.2v-17a1 1 0 0 1 1-1z"/>' },
      { name: '便签', svg: '<path d="M9.5 7.5h10.5l4 4v13h-14.5z"/><path d="M20 7.5v4h4"/><path d="M13 16h7M13 19.5h4.5"/>' },
      { name: '待定', svg: '<circle cx="16" cy="16" r="9.5" stroke-dasharray="3.4 3.4"/><path d="M16 12.5v7M12.5 16h7"/>' }
    ],
    3: [
      { name: '相册', svg: '<rect x="6.5" y="8" width="19" height="16" rx="2.8"/><circle cx="11.8" cy="13" r="1.7"/><path d="M8 21.5l5.2-5.6 3.6 3.8 2.7-2.5 4.5 4.3"/>' },
      { name: '记账', svg: '<circle cx="16" cy="16" r="9"/><path d="M16 10v12M12.8 12.6c0-1.4 1.4-2.3 3.2-2.3s3.2.9 3.2 2.3-1.4 2.2-3.2 2.4-3.2 1-3.2 2.4 1.4 2.3 3.2 2.3 3.2-.9 3.2-2.3"/>' },
      { name: '计时', svg: '<circle cx="16" cy="17" r="8.2"/><path d="M16 12.5V17l3 2M13 5.5h6"/>' },
      { name: '地图', svg: '<path d="M8 10.5l5-2 6 2 5-2v13l-5 2-6-2-5 2z"/><path d="M13 8.5v13M19 10.5v13"/>' },
      { name: '灵感', svg: '<path d="M13 22h6M13.5 25h5"/><path d="M16 6.5a5.5 5.5 0 0 1 3 10.1v2.4h-6v-2.4A5.5 5.5 0 0 1 16 6.5z"/>' },
      { name: '信封', svg: '<rect x="6.5" y="9.5" width="19" height="13" rx="2.4"/><path d="M7.5 11l8.5 6 8.5-6"/>' },
      { name: '小票', svg: '<path d="M10 6.5h12v19l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4-2 1.4z"/><path d="M13 11h6M13 14.5h6M13 18h3.5"/>' },
      { name: '待定', svg: '<circle cx="16" cy="16" r="9.5" stroke-dasharray="3.4 3.4"/><path d="M16 12.5v7M12.5 16h7"/>' }
    ]
  };

  const WEEK_CN = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

  // 小照片的占位小风景（还没放照片时显示）
  const THUMB_PLACEHOLDER = [
    '<svg viewBox="0 0 62 62" preserveAspectRatio="xMidYMid slice"><rect width="62" height="62" fill="#e8f6ee"/><circle cx="44" cy="19" r="7" fill="#f7e3bb"/><path d="M0 40 Q16 32 32 38 T62 34 V62 H0Z" fill="#cfe8d9"/><path d="M0 50 Q18 44 34 48 T62 46 V62 H0Z" fill="#bfdccb"/></svg>',
    '<svg viewBox="0 0 62 62" preserveAspectRatio="xMidYMid slice"><rect width="62" height="62" fill="#f8f6e2"/><circle cx="20" cy="20" r="6" fill="#f2dcb4"/><path d="M0 42 Q18 34 34 40 T62 36 V62 H0Z" fill="#e8e2c4"/><path d="M0 52 Q20 46 36 50 T62 48 V62 H0Z" fill="#dcd4b2"/></svg>',
    '<svg viewBox="0 0 62 62" preserveAspectRatio="xMidYMid slice"><rect width="62" height="62" fill="#e9f3fa"/><circle cx="42" cy="18" r="6" fill="#fbeacb"/><path d="M0 40 Q16 34 32 39 T62 35 V62 H0Z" fill="#d3e6f2"/><path d="M0 50 Q18 45 34 49 T62 47 V62 H0Z" fill="#c3daea"/></svg>',
    '<svg viewBox="0 0 62 62" preserveAspectRatio="xMidYMid slice"><rect width="62" height="62" fill="#f7f2e6"/><circle cx="22" cy="19" r="6" fill="#eed9b6"/><path d="M0 42 Q18 35 34 41 T62 37 V62 H0Z" fill="#eadfc9"/><path d="M0 52 Q20 47 36 51 T62 49 V62 H0Z" fill="#ded2b9"/></svg>'
  ];

  let state = JSON.parse(JSON.stringify(DEFAULT_STATE));

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      Object.keys(DEFAULT_STATE).forEach((k) => {
        if (saved[k] !== undefined) state[k] = saved[k];
      });
      if (!Array.isArray(state.thumbs) || state.thumbs.length !== 4) {
        state.thumbs = ['', '', '', ''];
      }
      if (!Array.isArray(state.appLabels) || state.appLabels.length !== 8) {
        state.appLabels = DEFAULT_STATE.appLabels.slice();
      }
    } catch (e) {
      /* 读不出来就用默认 */
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      return false;
    }
  }

  /** 图片压一压再存，避免 localStorage 爆掉 */
  function pickImage(file, maxSize, cb) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        cb(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => cb('');
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  document.addEventListener('DOMContentLoaded', () => {
    const screen = document.getElementById('home-screen');
    if (!screen) return;

    const wallpaper = document.getElementById('home-wallpaper');
    const pagesBox = document.getElementById('home-pages');
    const dotsBox = document.getElementById('home-dots');
    const toast = document.getElementById('home-toast');

    const elName = document.getElementById('home-name');
    const elStatus = document.getElementById('home-status');
    const elAvatarImg = document.getElementById('home-avatar-img');
    const elAvatarDoodle = document.getElementById('home-avatar-doodle');
    const elDateBig = document.getElementById('home-date-big');
    const elDateWeek = document.getElementById('home-date-week');
    const elDateTip = document.getElementById('home-date-tip');
    const elPhotoImg = document.getElementById('home-photo-img');
    const elPhotoDoodle = document.getElementById('home-photo-doodle');
    const elPhotoCap = document.getElementById('home-photo-cap');
    const elWeather = document.getElementById('home-weather-main');
    const elQuote = document.getElementById('home-quote');
    const moodBox = document.getElementById('home-mood');
    const thumbsBox = document.getElementById('home-thumbs');
    const appsBox = document.getElementById('home-apps');

    const themeOverlay = document.getElementById('theme-overlay');
    const themeBody = document.getElementById('theme-body');
    const btnOpenTheme = document.getElementById('btn-open-theme');
    const btnBackTheme = document.getElementById('btn-back-theme');
    const btnCloseTheme = document.getElementById('btn-close-theme');

    loadState();

    /* ---------- 日期 ---------- */
    function renderDate() {
      const now = new Date();
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const dd = String(now.getDate()).padStart(2, '0');
      elDateBig.textContent = `${mm}.${dd}`;
      elDateWeek.textContent = WEEK_CN[now.getDay()].split('').join(' ');
    }

    function dayOfYear(d) {
      const start = new Date(d.getFullYear(), 0, 0);
      return Math.floor((d - start) / 86400000);
    }

    /* ---------- 渲染 ---------- */
    function renderAll() {
      renderDate();
      elName.textContent = state.name || DEFAULT_STATE.name;
      elStatus.textContent = state.status || '';
      elDateTip.textContent = state.dateTip || '';
      elPhotoCap.textContent = state.photoCaption || '';
      elWeather.textContent = `${state.weatherText || ''} ${state.weatherTemp || ''}`.trim();
      elQuote.textContent = state.quote || QUOTES[dayOfYear(new Date()) % QUOTES.length];

      // 头像
      if (state.avatar) {
        elAvatarImg.src = state.avatar;
        elAvatarImg.hidden = false;
        elAvatarDoodle.style.display = 'none';
      } else {
        elAvatarImg.removeAttribute('src');
        elAvatarImg.hidden = true;
        elAvatarDoodle.style.display = '';
      }

      // 照片
      if (state.photo) {
        elPhotoImg.src = state.photo;
        elPhotoImg.hidden = false;
        elPhotoDoodle.style.display = 'none';
      } else {
        elPhotoImg.removeAttribute('src');
        elPhotoImg.hidden = true;
        elPhotoDoodle.style.display = '';
      }

      // 壁纸
      applyWall();

      renderMood();
      renderThumbs();
      renderAppLabels();
    }

    function renderMood() {
      moodBox.innerHTML = '';
      MOODS.forEach((m) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `mood-face ${state.mood === m.id ? 'active' : ''}`;
        btn.setAttribute('aria-label', m.label);
        btn.innerHTML = `<svg width="15" height="15" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">${m.svg}</svg>`;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          state.mood = m.id;
          saveState();
          renderMood();
          syncThemeMood();
        });
        moodBox.appendChild(btn);
      });
    }

    function renderThumbs() {
      thumbsBox.innerHTML = '';
      thumbsBox.classList.toggle('is-hidden', !state.showThumbs);
      state.thumbs.forEach((src, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `home-thumb t${i + 1}`;
        if (src) {
          btn.innerHTML = `<img src="${src}" alt="">`;
        } else {
          btn.innerHTML = THUMB_PLACEHOLDER[i] || '';
        }
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          openTheme('theme-sec-thumbs');
        });
        thumbsBox.appendChild(btn);
      });
    }

    function renderAppLabels() {
      appsBox.querySelectorAll('[data-app-label]').forEach((el) => {
        const i = Number(el.dataset.appLabel);
        el.textContent = state.appLabels[i] || DEFAULT_STATE.appLabels[i];
      });
    }

    /* ---------- 分页 ---------- */
    const pageEls = Array.from(pagesBox.querySelectorAll('.home-page'));
    const PAGE_COUNT = pageEls.length;
    const SWIPE_MIN = 60;        // 手指要滑够这么多像素才算一次翻页
    let pageIndex = 0;

    pageEls.forEach((page, i) => {
      const dot = document.createElement('button');
      dot.className = `home-dot ${i === 0 ? 'active' : ''}`;
      dot.type = 'button';
      dot.setAttribute('aria-label', `第 ${i + 1} 页`);
      dot.addEventListener('click', () => goToPage(i));
      dotsBox.appendChild(dot);
    });

    function goToPage(i) {
      pageIndex = Math.max(0, Math.min(PAGE_COUNT - 1, i));
      pagesBox.scrollTo({ left: pageIndex * pagesBox.clientWidth, behavior: 'smooth' });
      updateDots();
    }

    function updateDots() {
      Array.from(dotsBox.children).forEach((dot, i) => {
        dot.classList.toggle('active', i === pageIndex);
      });
    }

    // 滑动翻页：按位移判断，一次手势只翻一页，不跟手
    let startX = 0, startY = 0, tracking = false, swiped = false;

    function tryFlip(dx, dy) {
      // 太轻、或者竖着滑的，都不算翻页
      if (Math.abs(dx) < SWIPE_MIN) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.2) return;
      swiped = true;
      goToPage(pageIndex + (dx < 0 ? 1 : -1));
    }

    // 手指：用 touch 事件（pointer 事件会被浏览器当成手势取消掉）
    pagesBox.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      tracking = true;
      swiped = false;
    }, { passive: true });

    pagesBox.addEventListener('touchend', (e) => {
      if (!tracking) return;
      tracking = false;
      const t = e.changedTouches && e.changedTouches[0];
      if (!t) return;
      tryFlip(t.clientX - startX, t.clientY - startY);
    }, { passive: true });

    pagesBox.addEventListener('touchcancel', () => { tracking = false; }, { passive: true });

    // 电脑上用鼠标拖也能翻，方便预览
    pagesBox.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      startX = e.clientX;
      startY = e.clientY;
      tracking = true;
      swiped = false;
    });

    pagesBox.addEventListener('pointerup', (e) => {
      if (e.pointerType !== 'mouse' || !tracking) return;
      tracking = false;
      tryFlip(e.clientX - startX, e.clientY - startY);
    });

    // 刚滑完那一下别把底下的图标点了
    pagesBox.addEventListener('click', (e) => {
      if (!swiped) return;
      swiped = false;
      e.stopPropagation();
      e.preventDefault();
    }, true);

    window.addEventListener('resize', () => {
      pagesBox.scrollTo({ left: pageIndex * pagesBox.clientWidth, behavior: 'auto' });
    });

    /* ---------- 第二、三页占位 ---------- */
    function buildEmptyPage(grid, pageNo) {
      const list = EMPTY_APPS[pageNo] || [];
      grid.innerHTML = '';
      list.forEach((app) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'home-app is-empty';
        btn.innerHTML = `<span class="app-icon"><svg width="27" height="27" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${app.svg}</svg></span><span class="app-name">${app.name}</span>`;
        btn.addEventListener('click', () => {
          showToast('这一页还没布置好，等你想好再加');
        });
        grid.appendChild(btn);
      });
    }

    document.querySelectorAll('[data-empty-page]').forEach((grid) => {
      buildEmptyPage(grid, Number(grid.dataset.emptyPage));
    });

    /* ---------- 小提示 ---------- */
    let toastTimer = null;
    function showToast(text) {
      toast.textContent = text;
      toast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove('show'), 1800);
    }

    document.querySelectorAll('.home-app[data-placeholder]').forEach((btn) => {
      btn.addEventListener('click', () => showToast('这个还没做，先占个位置'));
    });

    /* ==================== 主题面板 ==================== */
    const themeWalls = document.getElementById('theme-walls');
    const themeMoods = document.getElementById('theme-moods');
    const themeThumbsEdit = document.getElementById('theme-thumbs-edit');
    const themeAppsEdit = document.getElementById('theme-apps-edit');

    const inputName = document.getElementById('theme-name');
    const inputStatus = document.getElementById('theme-status');
    const inputDateTip = document.getElementById('theme-date-tip');
    const inputPhotoCap = document.getElementById('theme-photo-cap');
    const inputWeatherText = document.getElementById('theme-weather-text');
    const inputWeatherTemp = document.getElementById('theme-weather-temp');
    const inputQuote = document.getElementById('theme-quote');
    const inputShowThumbs = document.getElementById('theme-show-thumbs');
    const thumbFile = document.getElementById('theme-thumb-file');

    const avatarFile = document.getElementById('theme-avatar-file');
    const avatarClear = document.getElementById('theme-avatar-clear');
    const avatarPreview = document.getElementById('theme-avatar-preview');
    const photoFile = document.getElementById('theme-photo-file');
    const photoClear = document.getElementById('theme-photo-clear');
    const photoPreview = document.getElementById('theme-photo-preview');
    const wallFile = document.getElementById('theme-wall-file');
    const wallClear = document.getElementById('theme-wall-clear');
    const wallPreview = document.getElementById('theme-wall-preview');

    function openTheme(sectionId) {
      themeOverlay.classList.add('show');
      if (sectionId) {
        const sec = document.getElementById(sectionId);
        if (sec) {
          sec.classList.remove('collapsed');
          setTimeout(() => {
            sec.scrollIntoView({ block: 'start', behavior: 'smooth' });
          }, 260);
        }
      }
    }

    function closeTheme() {
      themeOverlay.classList.remove('show');
    }

    if (btnOpenTheme) btnOpenTheme.addEventListener('click', () => openTheme());
    if (btnCloseTheme) btnCloseTheme.addEventListener('click', closeTheme);
    if (btnBackTheme) btnBackTheme.addEventListener('click', closeTheme);
    themeOverlay.addEventListener('click', (e) => {
      if (e.target === themeOverlay) closeTheme();
    });

    // 折叠
    themeOverlay.querySelectorAll('.system-fold-header').forEach((header) => {
      header.addEventListener('click', () => {
        const card = header.closest('.system-fold-card');
        if (card) card.classList.toggle('collapsed');
      });
    });

    // 壁纸
    function applyWall() {
      const isCustom = state.wall === 'custom' && state.wallImage;
      if (isCustom) {
        wallpaper.dataset.wall = 'custom';
        wallpaper.style.backgroundImage = `url("${state.wallImage}")`;
        screen.classList.add('wall-custom');
      } else {
        const id = WALLS.some((w) => w.id === state.wall) ? state.wall : 'mint';
        wallpaper.dataset.wall = id;
        wallpaper.style.backgroundImage = '';
        screen.classList.remove('wall-custom');
      }
      wallPreview.style.backgroundImage = state.wallImage ? `url("${state.wallImage}")` : '';
    }

    function renderThemeWalls() {
      themeWalls.innerHTML = '';
      WALLS.forEach((w) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `theme-wall-item ${state.wall === w.id ? 'active' : ''}`;
        btn.innerHTML = `<span class="theme-wall-preview" data-wall="${w.id}"></span><span class="theme-wall-name">${w.name}</span>`;
        btn.addEventListener('click', () => {
          state.wall = w.id;
          saveState();
          applyWall();
          renderThemeWalls();
        });
        themeWalls.appendChild(btn);
      });
    }

    // 心情
    function renderThemeMoods() {
      themeMoods.innerHTML = '';
      MOODS.forEach((m) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `theme-mood-item ${state.mood === m.id ? 'active' : ''}`;
        btn.innerHTML = `<svg width="20" height="20" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">${m.svg}</svg><span>${m.label}</span>`;
        btn.addEventListener('click', () => {
          state.mood = m.id;
          saveState();
          renderMood();
          renderThemeMoods();
        });
        themeMoods.appendChild(btn);
      });
    }

    function syncThemeMood() {
      themeMoods.querySelectorAll('.theme-mood-item').forEach((el, i) => {
        el.classList.toggle('active', MOODS[i].id === state.mood);
      });
    }

    // 小照片
    let thumbTarget = 0;

    thumbFile.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      pickImage(file, 420, (data) => {
        if (!data) return;
        state.thumbs[thumbTarget] = data;
        if (!saveState()) showToast('图片有点大，存不下了');
        renderThumbs();
        renderThemeThumbs();
      });
      e.target.value = '';
    });

    function renderThemeThumbs() {
      themeThumbsEdit.innerHTML = '';
      state.thumbs.forEach((src, i) => {
        const slot = document.createElement('div');
        slot.className = 'theme-thumb-slot';
        if (src) {
          slot.innerHTML = `<img src="${src}" alt=""><button class="thumb-del" type="button" aria-label="删除">✕</button>`;
          slot.querySelector('.thumb-del').addEventListener('click', (e) => {
            e.stopPropagation();
            state.thumbs[i] = '';
            saveState();
            renderThumbs();
            renderThemeThumbs();
          });
        } else {
          slot.textContent = '＋';
        }
        slot.addEventListener('click', () => {
          thumbTarget = i;
          thumbFile.click();
        });
        themeThumbsEdit.appendChild(slot);
      });
    }

    // 图标名称
    function renderThemeApps() {
      themeAppsEdit.innerHTML = '';
      DEFAULT_STATE.appLabels.forEach((def, i) => {
        const row = document.createElement('div');
        row.className = 'theme-app-row';
        row.innerHTML = `<span>${def}</span><input type="text" class="system-input-field" maxlength="6" value="${escapeHtml(state.appLabels[i] || def)}">`;
        const input = row.querySelector('input');
        input.addEventListener('input', () => {
          state.appLabels[i] = input.value;
          saveState();
          renderAppLabels();
        });
        themeAppsEdit.appendChild(row);
      });
    }

    // 表单回填
    function fillThemeForm() {
      inputName.value = state.name;
      inputStatus.value = state.status;
      inputDateTip.value = state.dateTip;
      inputPhotoCap.value = state.photoCaption;
      inputWeatherText.value = state.weatherText;
      inputWeatherTemp.value = state.weatherTemp;
      inputQuote.value = state.quote;
      inputShowThumbs.checked = !!state.showThumbs;
      avatarPreview.style.backgroundImage = state.avatar ? `url(${state.avatar})` : '';
      wallPreview.style.backgroundImage = state.wallImage ? `url("${state.wallImage}")` : '';
      photoPreview.style.backgroundImage = state.photo ? `url(${state.photo})` : '';
      renderThemeWalls();
      renderThemeMoods();
      renderThemeThumbs();
      renderThemeApps();
    }

    // 文字类输入
    inputName.addEventListener('input', () => {
      state.name = inputName.value;
      saveState();
      elName.textContent = state.name || DEFAULT_STATE.name;
    });

    inputStatus.addEventListener('input', () => {
      state.status = inputStatus.value;
      saveState();
      elStatus.textContent = state.status;
    });

    inputDateTip.addEventListener('input', () => {
      state.dateTip = inputDateTip.value;
      saveState();
      elDateTip.textContent = state.dateTip;
    });

    inputPhotoCap.addEventListener('input', () => {
      state.photoCaption = inputPhotoCap.value;
      saveState();
      elPhotoCap.textContent = state.photoCaption;
    });

    inputWeatherText.addEventListener('input', () => {
      state.weatherText = inputWeatherText.value;
      saveState();
      elWeather.textContent = `${state.weatherText || ''} ${state.weatherTemp || ''}`.trim();
    });

    inputWeatherTemp.addEventListener('input', () => {
      state.weatherTemp = inputWeatherTemp.value;
      saveState();
      elWeather.textContent = `${state.weatherText || ''} ${state.weatherTemp || ''}`.trim();
    });

    inputQuote.addEventListener('input', () => {
      state.quote = inputQuote.value;
      saveState();
      elQuote.textContent = state.quote || QUOTES[dayOfYear(new Date()) % QUOTES.length];
    });

    inputShowThumbs.addEventListener('change', () => {
      state.showThumbs = inputShowThumbs.checked;
      saveState();
      renderThumbs();
    });

    // 自定义背景图
    wallFile.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      pickImage(file, 1200, (data) => {
        if (!data) return;
        state.wallImage = data;
        state.wall = 'custom';
        if (!saveState()) showToast('图片有点大，存不下了');
        applyWall();
        renderThemeWalls();
      });
      e.target.value = '';
    });

    wallClear.addEventListener('click', () => {
      state.wallImage = '';
      if (state.wall === 'custom') state.wall = 'mint';
      saveState();
      applyWall();
      renderThemeWalls();
    });

    // 头像
    avatarFile.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      pickImage(file, 240, (data) => {
        if (!data) return;
        state.avatar = data;
        if (!saveState()) showToast('图片有点大，存不下了');
        avatarPreview.style.backgroundImage = `url(${data})`;
        elAvatarImg.src = data;
        elAvatarImg.hidden = false;
        elAvatarDoodle.style.display = 'none';
      });
      e.target.value = '';
    });

    avatarClear.addEventListener('click', () => {
      state.avatar = '';
      saveState();
      avatarPreview.style.backgroundImage = '';
      elAvatarImg.removeAttribute('src');
      elAvatarImg.hidden = true;
      elAvatarDoodle.style.display = '';
    });

    // 照片
    photoFile.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      pickImage(file, 900, (data) => {
        if (!data) return;
        state.photo = data;
        if (!saveState()) showToast('图片有点大，存不下了');
        photoPreview.style.backgroundImage = `url(${data})`;
        elPhotoImg.src = data;
        elPhotoImg.hidden = false;
        elPhotoDoodle.style.display = 'none';
      });
      e.target.value = '';
    });

    photoClear.addEventListener('click', () => {
      state.photo = '';
      saveState();
      photoPreview.style.backgroundImage = '';
      elPhotoImg.removeAttribute('src');
      elPhotoImg.hidden = true;
      elPhotoDoodle.style.display = '';
    });

    /* ---------- 主页上点一下就能改 ---------- */
    function bindEdit(id, section) {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        openTheme(section);
      });
    }

    bindEdit('home-head', 'theme-sec-profile');
    bindEdit('home-weather', 'theme-sec-weather');
    bindEdit('home-photo', 'theme-sec-photo');
    bindEdit('home-quote-card', 'theme-sec-quote');
    bindEdit('home-mood-card', 'theme-sec-mood');
    bindEdit('home-thumbs', 'theme-sec-thumbs');

    /* ---------- 主页面 / 聊天页切换 ---------- */
    function showHome() {
      if (global.PanelUI) global.PanelUI.closeAll();
      const settingsOverlay = document.getElementById('settings-overlay');
      if (settingsOverlay) settingsOverlay.classList.remove('show');
      closeTheme();
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      screen.classList.add('show');
    }

    function showChat() {
      closeTheme();
      screen.classList.remove('show');
    }

    function isHome() {
      return screen.classList.contains('show');
    }

    function backFromPanel() {
      if (isHome()) return;
      const settingsOverlay = document.getElementById('settings-overlay');
      if (settingsOverlay) settingsOverlay.classList.add('show');
    }

    global.AppShell = { showHome, showChat, isHome, backFromPanel, showToast, openTheme };

    const btnChat = document.getElementById('home-app-chat');
    if (btnChat) btnChat.addEventListener('click', showChat);

    /* ---------- 初始化 ---------- */
    renderAll();
    fillThemeForm();
    updateDots();

    // 第一次打开时提一句：主页上的东西能点着改
    try {
      if (!localStorage.getItem('night_glow_home_tip')) {
        setTimeout(() => showToast('主页上的照片、名字、文字，点一下就能改'), 1200);
        localStorage.setItem('night_glow_home_tip', '1');
      }
    } catch (e) { /* 忽略 */ }
  });
})(window);
