/**
 * 词库数据、表情包、系统设置与聊天记录状态管理模块
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'night_glow_dict_groups';
  const STICKER_KEY = 'night_glow_stickers';
  const CHAT_KEY = 'night_glow_chat_history';
  const SYSTEM_KEY = 'night_glow_system_settings';
  const PAT_KEY = 'night_glow_pat_settings';

  function loadData(key) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      console.error('加载数据失败', e);
      return null;
    }
  }

  function saveData(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {
      console.error('保存数据失败', e);
    }
  }

  let groups = loadData(STORAGE_KEY) || [];
  let stickerState = loadData(STICKER_KEY) || {
    myStickers: [],
    groups: [],
    lastColor: '#775c55',
    colorPresets: ['#775c55', '#a4deb9', '#d2c0ba']
  };
  let chatHistory = loadData(CHAT_KEY) || [];

  const defaultSystemState = {
    avatars: { opponent: '', me: '' },
    nicknames: { opponent: '顾时夜', me: '我' },
    bubbles: {
      opponent: { bgColor: '#f2fbfc', strokeColor: '#775c55', textColor: '#2e1f19', fontSize: 14 },
      me: { bgColor: '#d5eae3', strokeColor: '#775c55', textColor: '#2e1f19', fontSize: 14 },
      css: '',
      activePreset: 0,
      presets: [
        { name: '清新绿', oppBg: '#f2fbfc', meBg: '#d5eae3' },
        { name: '暖暖棕', oppBg: '#faf4f0', meBg: '#e5dad4' },
        { name: '薄荷蓝', oppBg: '#f0f9ff', meBg: '#d0f0ed' }
      ]
    },
    fonts: { globalFontSize: 14, fontCustom: '' },
    theme: { topBottomBg: '#e8f4ec', topBottomImg: '', css: '' },
    chatBg: {
      type: 'gradient', color1: '#dcfae2', color2: '#fbfefc', gradientType: 'radial', image: '',
      activePreset: 0,
      presets: [
        { name: '默认草绿', type: 'gradient', color1: '#dcfae2', color2: '#fbfefc', gradientType: 'radial' },
        { name: '温馨暖白', type: 'gradient', color1: '#faf7f2', color2: '#ffffff', gradientType: 'solid' },
        { name: '柔暖粉杏', type: 'gradient', color1: '#faebea', color2: '#fcf8f7', gradientType: 'linear' }
      ]
    },
    replyStrategy: {
      minDelay: 2,
      maxDelay: 5,
      replyCountMin: 1,
      replyCountMax: 3,
      proactiveProb: 20,
      proactiveIntervalMin: 10,
      proactiveIntervalMax: 30,
      proactiveUnit: 'min',
      // 已读不回
      noReplyProb: 5,
      noReplyMark: '●',
      noReplyColor: '#e05252',
      // 其他概率
      quoteProb: 10,
      patInReplyProb: 25,
      // 拍一拍
      patBackProb: 70,
      patProactiveProb: 20,
      patProactiveMin: 30,
      patProactiveMax: 60,
      patProactiveUnit: 'min'
    }
  };

  let systemSettings = Object.assign({}, defaultSystemState, loadData(SYSTEM_KEY) || {});

  global.DictState = {
    getGroups() { return groups; },
    setGroups(newGroups) { groups = newGroups; saveData(STORAGE_KEY, groups); },
    addGroup(name) {
      const cleanName = (name || '').trim();
      if (!cleanName) return null;
      const newGroup = { id: 'g_' + Date.now(), name: cleanName, items: [] };
      groups.push(newGroup);
      saveData(STORAGE_KEY, groups);
      return newGroup;
    },
    updateGroupName(groupId, newName) {
      const grp = groups.find(g => g.id === groupId);
      if (grp) { grp.name = newName.trim(); saveData(STORAGE_KEY, groups); return true; }
      return false;
    },
    deleteGroup(groupId) { groups = groups.filter(g => g.id !== groupId); saveData(STORAGE_KEY, groups); },
    deleteGroups(ids) { const s = new Set(ids); groups = groups.filter(g => !s.has(g.id)); saveData(STORAGE_KEY, groups); },
    deleteAllGroups() { groups = []; saveData(STORAGE_KEY, groups); },
    addCardsToGroup(groupId, cardTexts) {
      const grp = groups.find(g => g.id === groupId);
      if (!grp) return 0;
      const list = Array.isArray(cardTexts) ? cardTexts : cardTexts.split('\n');
      const existing = new Set(grp.items.map(i => i.text.trim()));
      let added = 0;
      list.forEach(raw => {
        const t = raw.trim();
        if (t && !existing.has(t)) {
          grp.items.push({ id: 'c_' + Date.now() + Math.random(), text: t });
          existing.add(t); added++;
        }
      });
      if (added > 0) saveData(STORAGE_KEY, groups);
      return added;
    },
    updateCardText(groupId, cardId, newText) {
      const grp = groups.find(g => g.id === groupId);
      if (!grp) return false;
      const exists = grp.items.some(i => i.id !== cardId && i.text === newText.trim());
      if (exists) return false;
      const card = grp.items.find(i => i.id === cardId);
      if (card) { card.text = newText.trim(); saveData(STORAGE_KEY, groups); return true; }
      return false;
    },
    deleteCard(groupId, cardId) {
      const grp = groups.find(g => g.id === groupId);
      if (grp) { grp.items = grp.items.filter(i => i.id !== cardId); saveData(STORAGE_KEY, groups); }
    },
    deleteCards(groupId, ids) {
      const grp = groups.find(g => g.id === groupId);
      if (grp) { const s = new Set(ids); grp.items = grp.items.filter(i => !s.has(i.id)); saveData(STORAGE_KEY, groups); }
    }
  };

  global.StickerState = {
    getData() { return stickerState; },
    setData(newData) { stickerState = newData; saveData(STICKER_KEY, stickerState); },
    save() { saveData(STICKER_KEY, stickerState); },
    addMyStickers(srcs) {
      srcs.forEach(src => {
        stickerState.myStickers.push({ id: 's_' + Date.now() + Math.random(), src, count: 0 });
      });
      this.save();
    },
    deleteMyStickers(ids) {
      const s = new Set(ids);
      stickerState.myStickers = stickerState.myStickers.filter(i => !s.has(i.id));
      this.save();
    },
    recordUsage(id) {
      const s = stickerState.myStickers.find(i => i.id === id);
      if (s) { s.count = (s.count || 0) + 1; this.save(); }
    },
    addGroup(name, icon, color) {
      const newGroup = {
        id: 'sg_' + Date.now(),
        name: name.trim(),
        icon: icon || '',
        titleColor: color || stickerState.lastColor,
        stickers: []
      };
      stickerState.groups.push(newGroup);
      this.save();
      return newGroup;
    },
    updateGroup(id, data) {
      const g = stickerState.groups.find(i => i.id === id);
      if (g) { Object.assign(g, data); this.save(); }
    },
    deleteGroup(id) {
      stickerState.groups = stickerState.groups.filter(i => i.id !== id);
      this.save();
    },
    addStickersToGroup(groupId, srcs) {
      const g = stickerState.groups.find(i => i.id === groupId);
      if (g) {
        srcs.forEach(src => g.stickers.push({ id: 's_' + Date.now() + Math.random(), src }));
        this.save();
      }
    },
    deleteStickersFromGroup(groupId, ids) {
      const g = stickerState.groups.find(i => i.id === groupId);
      if (g) {
        const s = new Set(ids);
        g.stickers = g.stickers.filter(i => !s.has(i.id));
        this.save();
      }
    },
    // 有没有可回的内容（字卡 / 表情）。都没加就别硬编一句回
    hasReplyContent() {
      const hasText = groups.some(g => g.items && g.items.length);
      const hasSticker = stickerState.groups.some(g => g.stickers && g.stickers.length);
      return hasText || hasSticker;
    },

    getRandomReplyContent(count = 1) {
      const pool = [];
      groups.forEach(g => g.items.forEach(i => pool.push({ type: 'text', val: i.text })));
      stickerState.groups.forEach(g => g.stickers.forEach(i => pool.push({ type: 'sticker', val: i.src })));
      if (pool.length === 0) return [];      // 没内容就不回，别再编「嗯。」
      const res = [];
      for (let i = 0; i < count; i++) res.push(pool[Math.floor(Math.random() * pool.length)]);
      return res;
    }
  };

  global.SystemState = {
    getSettings() { return systemSettings; },
    setSettings(newSettings) {
      systemSettings = Object.assign({}, defaultSystemState, newSettings);
      saveData(SYSTEM_KEY, systemSettings);
    },
    updateSettings(partial) {
      if (partial.avatars) Object.assign(systemSettings.avatars, partial.avatars);
      if (partial.nicknames) Object.assign(systemSettings.nicknames, partial.nicknames);
      if (partial.bubbles) {
        if (partial.bubbles.opponent) Object.assign(systemSettings.bubbles.opponent, partial.bubbles.opponent);
        if (partial.bubbles.me) Object.assign(systemSettings.bubbles.me, partial.bubbles.me);
        if (partial.bubbles.css !== undefined) systemSettings.bubbles.css = partial.bubbles.css;
        if (partial.bubbles.activePreset !== undefined) systemSettings.bubbles.activePreset = partial.bubbles.activePreset;
      }
      if (partial.fonts) Object.assign(systemSettings.fonts, partial.fonts);
      if (partial.theme) Object.assign(systemSettings.theme, partial.theme);
      if (partial.chatBg) Object.assign(systemSettings.chatBg, partial.chatBg);
      if (partial.replyStrategy) Object.assign(systemSettings.replyStrategy, partial.replyStrategy);

      saveData(SYSTEM_KEY, systemSettings);
    }
  };

  /* ==================== 拍一拍：双方各自一套内容 ==================== */
  // 文案里的 {我} / {他} 会在使用时自动替换成当前昵称
  const defaultPatState = {
    mine: [
      { id: 'pat_m1', text: '{我} 拍了拍 {他}' },
      { id: 'pat_m2', text: '{我} 拍了拍 {他} 的肩膀' },
      { id: 'pat_m3', text: '{我} 拍了拍 {他} 的小脑袋' },
      { id: 'pat_m4', text: '{我} 拍了拍 {他} 并递上一杯热茶' },
      { id: 'pat_m5', text: '{我} 拍了拍 {他} 的手心' }
    ],
    his: [
      { id: 'pat_h1', text: '{他} 拍了拍 {我}' },
      { id: 'pat_h2', text: '{他} 拍了拍 {我} 的肩膀' },
      { id: 'pat_h3', text: '{他} 拍了拍 {我} 的小脑袋' },
      { id: 'pat_h4', text: '{他} 揉了揉 {我} 的头发' },
      { id: 'pat_h5', text: '{他} 递来一杯热茶，拍了拍 {我}' }
    ]
  };

  function clonePatList(list) {
    return list.map(item => ({ id: item.id, text: item.text }));
  }

  function normalizePat(raw) {
    const src = raw || {};
    const pick = (arr) => (Array.isArray(arr) ? arr.filter(i => i && typeof i.text === 'string').map(i => ({ id: i.id || ('pat_' + Date.now() + '_' + Math.floor(Math.random() * 1000)), text: i.text })) : null);
    return {
      mine: pick(src.mine) || clonePatList(defaultPatState.mine),
      his: pick(src.his) || clonePatList(defaultPatState.his)
    };
  }

  let patSettings = normalizePat(loadData(PAT_KEY));

  global.PatState = {
    get() { return patSettings; },
    getMine() { return patSettings.mine; },
    getHis() { return patSettings.his; },
    getList(side) { return side === 'his' ? patSettings.his : patSettings.mine; },
    getDefaultList(side) { return clonePatList(side === 'his' ? defaultPatState.his : defaultPatState.mine); },

    // 把 {我} / {他} 换成当前昵称
    resolveText(text) {
      const names = (global.SystemState && global.SystemState.getSettings().nicknames) || { me: '我', opponent: '顾时夜' };
      return String(text == null ? '' : text)
        .replace(/\{我\}/g, names.me || '我')
        .replace(/\{他\}/g, names.opponent || '顾时夜');
    },

    // 随机取一条（已替换昵称），没有内容返回空字符串
    getRandomText(side) {
      const list = this.getList(side);
      if (!list.length) return '';
      return this.resolveText(list[Math.floor(Math.random() * list.length)].text);
    },

    add(side, text) {
      const t = String(text == null ? '' : text).trim();
      if (!t) return false;
      this.getList(side).push({ id: 'pat_' + Date.now() + '_' + Math.floor(Math.random() * 1000), text: t });
      this.save();
      return true;
    },

    update(side, id, text) {
      const t = String(text == null ? '' : text).trim();
      const item = this.getList(side).find(i => i.id === id);
      if (!item || !t) return false;
      item.text = t;
      this.save();
      return true;
    },

    remove(side, id) {
      if (side === 'his') patSettings.his = patSettings.his.filter(i => i.id !== id);
      else patSettings.mine = patSettings.mine.filter(i => i.id !== id);
      this.save();
    },

    reset(side) {
      if (side === 'his') patSettings.his = clonePatList(defaultPatState.his);
      else patSettings.mine = clonePatList(defaultPatState.mine);
      this.save();
    },

    replaceAll(raw) {
      patSettings = normalizePat(raw);
      this.save();
    },

    save() { saveData(PAT_KEY, patSettings); }
  };

  global.ChatState = {
    getHistory() { return chatHistory; },
    addMessage(msg) {
      if (!msg.id) msg.id = 'm_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
      chatHistory.push(msg);
      saveData(CHAT_KEY, chatHistory);
      return msg.id;
    },
    updateMessage(id, partial) {
      const msg = chatHistory.find(m => m.id === id);
      if (msg) {
        Object.assign(msg, partial);
        saveData(CHAT_KEY, chatHistory);
        return true;
      }
      return false;
    },
    deleteMessage(id) {
      chatHistory = chatHistory.filter(m => m.id !== id);
      saveData(CHAT_KEY, chatHistory);
    },
    deleteMessages(ids) {
      const set = new Set(ids);
      chatHistory = chatHistory.filter(m => !set.has(m.id));
      saveData(CHAT_KEY, chatHistory);
    },
    clearHistory() {
      chatHistory = [];
      saveData(CHAT_KEY, chatHistory);
    },
    setHistory(newHistory) {
      chatHistory = newHistory || [];
      saveData(CHAT_KEY, chatHistory);
    }
  };

  global.DataState = {
    exportAllJSON() {
      const allData = {
        version: 1,
        exportedAt: new Date().toISOString(),
        dictGroups: groups,
        stickers: stickerState,
        system: systemSettings,
        pat: patSettings,
        chatHistory: chatHistory
      };
      return JSON.stringify(allData, null, 2);
    },
    importAllJSON(jsonString) {
      try {
        const parsed = JSON.parse(jsonString);
        if (parsed.dictGroups && Array.isArray(parsed.dictGroups)) {
          global.DictState.setGroups(parsed.dictGroups);
        }
        if (parsed.stickers) {
          global.StickerState.setData(parsed.stickers);
        }
        if (parsed.system) {
          global.SystemState.setSettings(parsed.system);
        }
        if (parsed.pat) {
          global.PatState.replaceAll(parsed.pat);
        }
        if (parsed.chatHistory && Array.isArray(parsed.chatHistory)) {
          global.ChatState.setHistory(parsed.chatHistory);
        }
        return true;
      } catch (e) {
        console.error('导入 JSON 失败', e);
        return false;
      }
    },
    clearAllData() {
      global.DictState.deleteAllGroups();
      global.StickerState.setData({
        myStickers: [],
        groups: [],
        lastColor: '#775c55',
        colorPresets: ['#775c55', '#a4deb9', '#d2c0ba']
      });
      global.SystemState.setSettings(defaultSystemState);
      global.PatState.replaceAll(defaultPatState);
      global.ChatState.clearHistory();
    }
  };

})(window);
