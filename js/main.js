/**
 * 入口脚本：初始化页面、串联各模块与回复策略定时器。
 */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const chatApp = document.querySelector('.chat-app');
    const chatContent = document.getElementById('chat-content');
    const chatInput = document.getElementById('chat-input');
    const btnSend = document.getElementById('btn-send');
    const btnBubbles = document.querySelector('.btn-bubbles');
    const btnKaomoji = document.querySelector('.btn-kaomoji');
    const featurePanel = document.getElementById('feature-panel');
    const bottomBar = document.querySelector('.bottom-bar');
    const btnSettings = document.getElementById('btn-settings');
    const btnCloseSettings = document.getElementById('btn-close-settings');
    const settingsOverlay = document.getElementById('settings-overlay');
    const btnAlbum = document.getElementById('btn-album');
    const btnPat = document.getElementById('btn-pat');
    const patPanel = document.getElementById('pat-panel');
    const stickerPanel = document.getElementById('sticker-panel');
    const panelArea = document.getElementById('panel-area');
    const patBody = document.getElementById('pat-body');
    const albumFileInput = document.getElementById('album-file-input');
    const imageOverlay = document.getElementById('image-overlay');


    // 引用相关 DOM
    const quotePreviewBar = document.getElementById('quote-preview-bar');
    const quotePreviewText = document.getElementById('quote-preview-text');
    const btnCancelQuote = document.getElementById('btn-cancel-quote');

    // 长按菜单 / 多选删除相关的 DOM 与全部交互，已拆分到 js/message-menu.js

    let currentQuoteData = null; // { id, text }
    let currentEditMsgId = null; // 二次编辑消息 ID
    window.isLongPressing = false;

    // 载入本地存储的历史聊天记录与系统样式
    loadChatHistoryUI();

    // 连发模式标记
    let isContinuousMode = false;

    window.addEventListener('resize', () => { refreshAllBubbles(); syncPanelAreaHeight(); if (window.placeTypingFloat) window.placeTypingFloat(); });
    window.addEventListener('load', () => { refreshAllBubbles(); syncPanelAreaHeight(); });
    setTimeout(refreshAllBubbles, 50);

    if (window.visualViewport) {
      const handleViewportResize = () => {
        const currentViewportHeight = window.visualViewport.height;
        if (chatApp) chatApp.style.height = `${currentViewportHeight}px`;
        syncPanelAreaHeight();
        scrollToBottom(chatContent);
        refreshAllBubbles();
      };
      window.visualViewport.addEventListener('resize', handleViewportResize);
      window.visualViewport.addEventListener('scroll', handleViewportResize);
    }

    chatInput.addEventListener('focus', () => {
      // 点输入框 = 收起所有面板，回到打字状态
      if (openPanelName) closeAllPanels();
      setTimeout(() => { scrollToBottom(chatContent); }, 150);
    });

    // 点聊天区：收起面板，回到聊天（多选模式下不干扰勾选）
    chatContent.addEventListener('click', (e) => {
      if (!openPanelName) return;
      const multiBar = document.getElementById('multi-select-bar');
      if (multiBar && multiBar.classList.contains('show')) return;
      if (e.target.closest('.bubble-quote, .bubble-annotation')) return;
      closeAllPanels();
    });

    // 键盘 Esc 也能收起
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && openPanelName) closeAllPanels();
    });

    function updateSendBtnState() {
      if (isContinuousMode || chatInput.value.trim().length > 0 || currentEditMsgId) {
        btnSend.classList.add('active');
      } else {
        btnSend.classList.remove('active');
      }
    }

    function setQuotePreview(msgId, text) {
      currentQuoteData = { id: msgId, text };
      quotePreviewText.textContent = `引用: ${text}`;
      quotePreviewBar.classList.add('show');
    }

    function clearQuotePreview() {
      currentQuoteData = null;
      quotePreviewBar.classList.remove('show');
    }

    // 暴露方法给外部模块（如 sticker.js）使用
    window.getCurrentQuoteData = () => currentQuoteData;
    window.clearQuotePreview = clearQuotePreview;

    if (btnCancelQuote) {
      btnCancelQuote.addEventListener('click', clearQuotePreview);
    }

    if (btnBubbles) {
      btnBubbles.addEventListener('click', () => {
        isContinuousMode = !isContinuousMode;
        btnBubbles.classList.toggle('active', isContinuousMode);
        updateSendBtnState();
      });
    }

    // ==================== 底部面板统一控制 ====================
    // 功能栏 / 表情 / 拍一拍 都在输入栏下方的面板区里展开，
    // 面板区高度跟着当前面板走，切换时平滑过渡、不跳
    let openPanelName = null; // null | 'feature' | 'sticker' | 'pat'

    // 面板区高度 = 当前打开面板的实际高度（关着就是 0）
    function syncPanelAreaHeight() {
      if (!panelArea) return;
      const panel = openPanelName === 'feature' ? featurePanel
        : openPanelName === 'sticker' ? stickerPanel
        : openPanelName === 'pat' ? patPanel : null;
      panelArea.style.height = panel ? `${panel.offsetHeight}px` : '0px';
    }

    function closeAllPanels() {
      openPanelName = null;
      featurePanel.classList.remove('open');
      btnKaomoji.classList.remove('active');
      if (window.StickerUI) window.StickerUI.closePanel();
      if (patPanel) patPanel.classList.remove('open');
      syncPanelAreaHeight();
    }

    function openFeatureBar() {
      if (window.StickerUI) window.StickerUI.closePanel();
      if (patPanel) patPanel.classList.remove('open');
      featurePanel.classList.add('open');
      btnKaomoji.classList.add('active');
      openPanelName = 'feature';
      syncPanelAreaHeight();
    }

    function openSubpage(name) {
      // 功能栏立刻收起，直接进入子页面（不会先被顶上去再消失）
      featurePanel.classList.remove('open');
      btnKaomoji.classList.add('active');
      if (document.activeElement === chatInput) chatInput.blur();

      if (name === 'sticker') {
        if (patPanel) patPanel.classList.remove('open');
        if (window.StickerUI) window.StickerUI.openPanel();
      } else if (name === 'pat') {
        if (window.StickerUI) window.StickerUI.closePanel();
        renderPatItems();
        if (patPanel) patPanel.classList.add('open');
      }
      openPanelName = name;
      syncPanelAreaHeight();
      // 面板撑开后重画一次气泡外框（聊天区变窄/变矮了）
      setTimeout(refreshAllBubbles, 320);
    }

    // 子页面左上「<」：回到功能栏
    function backToFeatureBar() {
      closeAllPanels();
      openFeatureBar();
    }

    // 关闭子页面 / 功能栏：直接回到聊天页面
    function closeToChat() {
      closeAllPanels();
      setTimeout(refreshAllBubbles, 60);
    }

    window.PanelUI = {
      openSubpage: openSubpage,
      openFeatureBar: openFeatureBar,
      closeToChat: closeToChat,
      closeAll: closeAllPanels,
      isSubpageOpen: () => openPanelName === 'sticker' || openPanelName === 'pat'
    };

    if (btnKaomoji && featurePanel) {
      btnKaomoji.addEventListener('click', () => {
        if (openPanelName === 'feature') { closeAllPanels(); return; }
        // 从子页面点回来 → 回到功能栏
        openFeatureBar();
      });
    }

    chatInput.addEventListener('input', updateSendBtnState);

    // 触发对方回复逻辑（读取系统回复策略参数，含 10% 概率引用用户消息）
    function getStrategy() {
      const st = window.SystemState ? window.SystemState.getSettings().replyStrategy : {};
      return st || {};
    }

    // 数字兜底：设置里没填就用默认值
    function num(v, fallback) {
      const n = parseFloat(v);
      return isNaN(n) ? fallback : n;
    }

    function triggerOpponentReply(sourceMsgId) {
      const st = getStrategy();
      const minMs = num(st.minDelay, 2) * 1000;
      const maxMs = Math.max(minMs, num(st.maxDelay, 5) * 1000);
      const delayMs = Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;

      const cMin = Math.max(1, num(st.replyCountMin, 1));
      const cMax = Math.max(cMin, num(st.replyCountMax, 3));
      const count = Math.floor(Math.random() * (cMax - cMin + 1)) + cMin;

      // 已读不回：不回，并在你那条消息的时间左边打个标记
      const noReplyProb = num(st.noReplyProb, 5);
      if (sourceMsgId && noReplyProb > 0 && Math.random() * 100 < noReplyProb) {
        if (typeof applyNoReplyMark === 'function') applyNoReplyMark(sourceMsgId);
        if (window.ChatState) window.ChatState.updateMessage(sourceMsgId, { noReply: true });
        return;
      }

      // 没加过字卡 / 表情 → 他没有可回的内容，直接不回（也不冒「正在输入」）
      if (window.StickerState && typeof window.StickerState.hasReplyContent === 'function'
          && !window.StickerState.hasReplyContent()) {
        return;
      }

      // 你发了消息、确定他要回 → 他的那一侧冒出「小狗正在敲键盘」
      // （他主动来找你时不显示，不然有点怪）
      if (sourceMsgId && typeof showTypingIndicator === 'function') {
        // 提示要撑到回复出现为止，时长按「回复间隔」算
        showTypingIndicator(delayMs + (count - 1) * 900 + 3000);
      }

      // 「他的」拍一拍：回复里有概率以拍一拍形式出现
      // 内容取自 设置 → 拍一拍 → 「他的」（不想让他拍你，就把他那一侧清空）
      let hisPatText = '';
      const patInReplyProb = num(st.patInReplyProb, 25);
      if (window.PatState && patInReplyProb > 0 && Math.random() * 100 < patInReplyProb) {
        hisPatText = window.PatState.getRandomText('his');
      }

      setTimeout(() => {
        let replies = [];
        if (window.StickerState) {
          replies = window.StickerState.getRandomReplyContent(count) || [];
        }

        // 没有可回的内容，别让「正在回复」一直挂着
        if (!replies.length && typeof hideTypingIndicator === 'function') hideTypingIndicator();

        // 按设置的概率引用用户以前的一条历史消息（文本 / 图片 / 表情）
        let replyQuote = null;
        const quoteProb = num(st.quoteProb, 10);
        if (quoteProb > 0 && Math.random() * 100 < quoteProb && window.ChatState) {
          const userMsgs = window.ChatState.getHistory().filter(m => m.isMe);
          if (userMsgs.length > 0) {
            const targetMsg = userMsgs[Math.floor(Math.random() * userMsgs.length)];
            let qText = '[消息]';
            if (targetMsg.type === 'image') qText = '[图片]';
            else if (targetMsg.type === 'sticker') qText = '[表情]';
            else if (targetMsg.text) qText = targetMsg.text;
            replyQuote = { id: targetMsg.id, text: qText };
          }
        }

        // 拍一拍是「附加」的，不再顶掉第一条文字，只比文字早半秒
        const startAt = hisPatText ? 500 : 0;
        if (hisPatText) {
          setTimeout(() => {
            appendPatMessage(chatContent, hisPatText, null, true, null, false);
          }, 0);
        }

        replies.forEach((item, index) => {
          setTimeout(() => {
            const qData = (index === 0) ? replyQuote : null;
            // 先把消息放进页面，再收掉「正在输入」——保证提示一消失就已经有消息
            if (item.type === 'sticker') {
              appendStickerMessage(chatContent, item.val, false, null, true, qData);
            } else {
              appendMessage(chatContent, item.val, false, null, true, qData);
            }
            if (index === 0 && typeof hideTypingIndicator === 'function') hideTypingIndicator();
          }, startAt + index * 900);
        });
      }, delayMs);
    }

    // 最近一条自己发的消息（连发时点发送键，用它定位"哪条被已读不回"）
    let lastSentMsgId = null;

    // 让对面回一次；msgId 用来标记「已读不回」
    function replyForMsg(msgId) {
      triggerOpponentReply(msgId || lastSentMsgId);
    }

    window.replyToMessage = triggerOpponentReply;
    window.replyForMsg = replyForMsg;
    // 表情等别的模块发的消息，也记一下"最近一条"，连发时点发送键要用
    window.noteSentMessage = (id) => { if (id) lastSentMsgId = id; };

    // 我拍他之后：按设置的概率回拍
    function rollPatBack() {
      const st = getStrategy();
      const prob = num(st.patBackProb, 70);
      if (prob <= 0 || !window.PatState) return;
      if (Math.random() * 100 >= prob) return;
      const delay = 1200 + Math.random() * 2000;
      setTimeout(() => {
        const hisText = window.PatState.getRandomText('his');
        if (!hisText) return;
        appendPatMessage(chatContent, hisText, null, true, null, false);
      }, delay);
    }

    // 他不说话时，隔一段时间有概率主动拍你
    function setupProactivePatTimer() {
      const st = getStrategy();
      const mult = st.patProactiveUnit === 'hour' ? 3600000 : 60000;
      const minMs = Math.max(1000, num(st.patProactiveMin, 30) * mult);
      const maxMs = Math.max(minMs, num(st.patProactiveMax, 60) * mult);
      const wait = Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;

      setTimeout(() => {
        const prob = num(getStrategy().patProactiveProb, 20);
        if (Math.random() * 100 < prob && window.PatState) {
          const hisText = window.PatState.getRandomText('his');
          if (hisText) appendPatMessage(chatContent, hisText, null, true, null, false);
        }
        setupProactivePatTimer();
      }, wait);
    }
    setupProactivePatTimer();

    // 联系人主动发消息定时检查机制 (20% 概率)
    function setupProactiveTimer() {
      const st = window.SystemState ? window.SystemState.getSettings().replyStrategy : { proactiveProb: 20, proactiveIntervalMin: 10, proactiveIntervalMax: 30, proactiveUnit: 'min' };
      const unitMult = st.proactiveUnit === 'hour' ? 3600000 : 60000;
      const minMs = (st.proactiveIntervalMin || 10) * unitMult;
      const maxMs = (st.proactiveIntervalMax || 30) * unitMult;
      const nextInterval = Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;

      setTimeout(() => {
        const rand = Math.random() * 100;
        if (rand <= (st.proactiveProb || 20)) {
          triggerOpponentReply();
        }
        setupProactiveTimer();
      }, nextInterval);
    }
    setupProactiveTimer();

    function handleSendText() {
      const text = chatInput.value.trim();
      if (!text) return null;

      // 如果处于二次编辑状态，原地修改该消息（不触发新的回复）
      if (currentEditMsgId) {
        window.ChatState.updateMessage(currentEditMsgId, { text });
        updateMessageInDOM(currentEditMsgId, text);
        currentEditMsgId = null;
        chatInput.value = '';
        return { edited: true };
      }

      const msgId = appendMessage(chatContent, text, true, null, true, currentQuoteData);
      clearQuotePreview();
      chatInput.value = '';
      lastSentMsgId = msgId;
      return { msgId };
    }

    chatInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const res = handleSendText();
        if (!res) return;
        updateSendBtnState();
        // 连发模式：回车只发不回，等他回要按发送键
        if (res.msgId && !isContinuousMode) replyForMsg(res.msgId);
      }
    });

    btnSend.addEventListener('click', () => {
      const res = handleSendText();
      if (res) {
        updateSendBtnState();
        if (res.edited) return;
        // 普通模式：回刚发的这条；连发模式：回这一批
        if (res.msgId) replyForMsg(res.msgId);
        return;
      }
      // 连发模式下输入框是空的，点发送键 = 让他回刚才那一批
      if (isContinuousMode && lastSentMsgId) replyForMsg(lastSentMsgId);
    });


    // 拍一拍：从功能栏进入子页面
    if (btnPat && patPanel && patBody) {
      btnPat.addEventListener('click', () => {
        openSubpage('pat');
      });
    }

    // 子页面的「返回 / 关闭」
    const btnStickerBack = document.getElementById('btn-sticker-back');
    const btnStickerClose = document.getElementById('btn-sticker-close');
    const btnPatBack = document.getElementById('btn-pat-back');
    const btnPatClose = document.getElementById('btn-pat-close');

    if (btnStickerBack) btnStickerBack.addEventListener('click', backToFeatureBar);
    if (btnStickerClose) btnStickerClose.addEventListener('click', closeToChat);
    if (btnPatBack) btnPatBack.addEventListener('click', backToFeatureBar);
    if (btnPatClose) btnPatClose.addEventListener('click', closeToChat);

    function renderPatItems() {
      if (!patBody) return;
      patBody.innerHTML = '';

      // 「我的」内容由 设置 → 拍一拍 管理，这里只负责展示和发送
      const list = (window.PatState && window.PatState.getMine()) || [];

      if (list.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'pat-empty-hint';
        empty.textContent = '还没有内容，去「设置 → 拍一拍」里添加吧';
        patBody.appendChild(empty);
        return;
      }

      list.forEach((item) => {
        const text = window.PatState.resolveText(item.text);
        const el = document.createElement('div');
        el.className = 'pat-item';
        el.textContent = text;
        el.addEventListener('click', () => {
          // 发送后直接回到聊天页面
          closeAllPanels();

          appendPatMessage(chatContent, text, null, true, null, true);
          // 拍一拍不按连发规则：直接按「回拍概率」决定他拍不拍回来
          rollPatBack();
        });
        patBody.appendChild(el);
      });
    }

    // 相册逻辑
    if (btnAlbum && albumFileInput) {
      btnAlbum.addEventListener('click', () => { albumFileInput.click(); });
      albumFileInput.addEventListener('change', (e) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;
        const readPromises = files.map(file => new Promise(resolve => {
          const reader = new FileReader();
          reader.onload = (evt) => resolve(evt.target.result);
          reader.readAsDataURL(file);
        }));
        Promise.all(readPromises).then(imgSrcs => {
          closeAllPanels();
          let lastId = null;
          imgSrcs.filter(Boolean).forEach(src => {
            lastId = appendImageMessage(chatContent, src, true, null, true, currentQuoteData);
          });
          clearQuotePreview();
          if (lastId) lastSentMsgId = lastId;
          // 连发模式：只发不回，等点发送键
          if (!isContinuousMode) replyForMsg(lastId);
        });
        albumFileInput.value = '';
      });
    }

    if (imageOverlay) {
      imageOverlay.addEventListener('click', () => { imageOverlay.classList.remove('show'); });
    }

    btnSettings.addEventListener('click', () => { settingsOverlay.classList.add('show'); });
    if (btnCloseSettings) {
      btnCloseSettings.addEventListener('click', () => { settingsOverlay.classList.remove('show'); });
    }

    // 聊天页左上返回键：回手机主页面
    const btnBackHome = document.querySelector('.btn-back');
    if (btnBackHome) {
      btnBackHome.addEventListener('click', () => {
        if (window.AppShell) window.AppShell.showHome();
      });
    }

    // 把长按菜单、多选删除交给独立模块
    window.MessageMenu.init({
      chatContent: chatContent,
      chatInput: chatInput,
      updateSendBtnState: updateSendBtnState,
      setQuotePreview: setQuotePreview,
      beginEditMessage: (msgId, text) => {
        currentEditMsgId = msgId;
        chatInput.value = text || '';
        chatInput.focus();
        updateSendBtnState();
      }
    });

    window.triggerReply = triggerOpponentReply;
    window.isContinuousMode = () => isContinuousMode;
  });
})();
