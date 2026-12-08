(() => {
  const api = window.flipAPI;
  const snd = window.flipSound;
  const THEMES = ['obsidian', 'cream', 'clear'];
  const THEME_LABELS = { obsidian: 'OBSIDIAN', cream: 'CREAM', clear: 'CLEAR' };
  const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

  let state = {
    theme: 'obsidian',
    mode: 'clock',
    soundEnabled: true,
    workStart: '09:00',
    workEnd: '18:00',
    monthlySalary: 15000,
    workDaysPerMonth: 21.75
  };
  let knobAngle = 0;
  let prevVals = ['', '', ''];

  const btnThemeKnob = document.getElementById('btnThemeKnob');
  const themeBadge = document.getElementById('themeBadge');
  const btnConfig = document.getElementById('btnConfig');
  const btnSound = document.getElementById('btnSound');
  const btnQuit = document.getElementById('btnQuit');
  const dragHandle = document.getElementById('dragHandle');
  const bayTag = document.getElementById('bayTag');
  const baySub = document.getElementById('baySub');
  const cards = [document.getElementById('card0'), document.getElementById('card1'), document.getElementById('card2')];
  const lbls = [document.getElementById('lbl0'), document.getElementById('lbl1'), document.getElementById('lbl2')];
  const sep0 = document.getElementById('sep0');
  const sep1 = document.getElementById('sep1');
  const gaugeLeft = document.getElementById('gaugeLeft');
  const gaugeRight = document.getElementById('gaugeRight');
  const gaugeFill = document.getElementById('gaugeFill');
  const configPanel = document.getElementById('configPanel');
  const inpStart = document.getElementById('inpStart');
  const inpEnd = document.getElementById('inpEnd');
  const inpSalary = document.getElementById('inpSalary');
  const btnSaveCfg = document.getElementById('btnSaveCfg');

  const pad2 = (n) => String(Math.max(0, Math.floor(n))).padStart(2, '0');

  function parseHM(hm) {
    const [h, m] = String(hm || '09:00').split(':').map(Number);
    return (h || 0) * 3600 + (m || 0) * 60;
  }

  function setCard(idx, val, compact = false, animateSound = false) {
    const el = cards[idx];
    const span = el.querySelector('.flip-val');
    span.classList.toggle('compact', compact);
    if (prevVals[idx] !== val) {
      prevVals[idx] = val;
      span.textContent = val;
      el.classList.remove('flipping');
      void el.offsetWidth;
      el.classList.add('flipping');
      if (animateSound) snd.playFlap();
    }
  }

  function applyThemeAndMode() {
    document.documentElement.setAttribute('data-theme', state.theme || 'obsidian');
    themeBadge.textContent = THEME_LABELS[state.theme] || 'OBSIDIAN';
    snd.enabled = Boolean(state.soundEnabled);
    btnSound.textContent = state.soundEnabled ? '🔊' : '🔇';
    document.querySelectorAll('.mech-tab').forEach((b) => b.classList.toggle('active', b.dataset.mode === state.mode));
    inpStart.value = state.workStart || '09:00';
    inpEnd.value = state.workEnd || '18:00';
    inpSalary.value = String(state.monthlySalary || 15000);
  }

  function tick(playFlapSound = false) {
    const now = new Date();
    const secOfDay = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    const startSec = parseHM(state.workStart);
    const endSec = Math.max(startSec + 60, parseHM(state.workEnd));
    const totalWorkSec = endSec - startSec;
    const elapsedWorkSec = Math.max(0, Math.min(totalWorkSec, secOfDay - startSec));
    const remainSec = Math.max(0, endSec - secOfDay);
    const progressPct = (elapsedWorkSec / totalWorkSec) * 100;

    bayTag.classList.remove('mode-offwork', 'mode-salary');

    if (state.mode === 'clock') {
      bayTag.textContent = '● MECHANICAL CLOCK';
      baySub.textContent = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())} ${WEEKDAYS[now.getDay()]}`;
      sep0.textContent = ':';
      sep1.textContent = ':';
      lbls[0].textContent = 'HRS';
      lbls[1].textContent = 'MIN';
      lbls[2].textContent = 'SEC';
      setCard(0, pad2(now.getHours()), false, playFlapSound);
      setCard(1, pad2(now.getMinutes()), false, playFlapSound);
      setCard(2, pad2(now.getSeconds()), false, false);
      gaugeLeft.textContent = `今日流逝 (${state.workStart} - ${state.workEnd})`;
      gaugeRight.textContent = `${((secOfDay / 86400) * 100).toFixed(1)}%`;
      gaugeFill.style.width = `${((secOfDay / 86400) * 100).toFixed(1)}%`;
    } else if (state.mode === 'offwork') {
      bayTag.textContent = remainSec > 0 ? '● OFF-WORK COUNTDOWN' : '● OFF DUTY · 已下班！';
      bayTag.classList.add('mode-offwork');
      baySub.textContent = `${state.workStart} → ${state.workEnd}`;
      sep0.textContent = ':';
      sep1.textContent = ':';
      lbls[0].textContent = 'HRS';
      lbls[1].textContent = 'MIN';
      lbls[2].textContent = 'SEC';
      const rh = Math.floor(remainSec / 3600);
      const rm = Math.floor((remainSec % 3600) / 60);
      const rs = remainSec % 60;
      setCard(0, pad2(rh), false, playFlapSound);
      setCard(1, pad2(rm), false, playFlapSound);
      setCard(2, pad2(rs), false, false);
      gaugeLeft.textContent = remainSec > 0 ? '今日下班进度 · 坚持住！' : '🎉 恭喜下班，准点溜号！';
      gaugeRight.textContent = `${progressPct.toFixed(1)}%`;
      gaugeFill.style.width = `${progressPct.toFixed(1)}%`;
    } else {
      bayTag.textContent = '● TODAY SALARY EARNED';
      bayTag.classList.add('mode-salary');
      const dailySalary = (Number(state.monthlySalary) || 15000) / (Number(state.workDaysPerMonth) || 21.75);
      const earned = dailySalary * (elapsedWorkSec / totalWorkSec);
      const whole = Math.floor(earned);
      const cents = Math.floor((earned - whole) * 100);
      baySub.textContent = `日薪 ≈ ¥${dailySalary.toFixed(0)}`;
      sep0.textContent = '';
      sep1.textContent = '.';
      lbls[0].textContent = 'CNY';
      lbls[1].textContent = 'YUAN';
      lbls[2].textContent = 'CENT';
      setCard(0, '¥', false, false);
      setCard(1, String(whole), whole >= 1000, playFlapSound);
      setCard(2, pad2(cents), false, false);
      gaugeLeft.textContent = `今日摸鱼已入账（月薪 ¥${Number(state.monthlySalary).toLocaleString()}）`;
      gaugeRight.textContent = `${progressPct.toFixed(1)}%`;
      gaugeFill.style.width = `${progressPct.toFixed(1)}%`;
    }
  }

  document.querySelectorAll('.mech-tab').forEach((btn) => {
    btn.addEventListener('click', async () => {
      snd.playSwitch();
      state = await api.saveState({ mode: btn.dataset.mode });
      prevVals = ['', '', ''];
      applyThemeAndMode();
      tick(true);
    });
  });

  btnThemeKnob.addEventListener('click', async () => {
    knobAngle += 120;
    btnThemeKnob.style.transform = `rotate(${knobAngle}deg)`;
    snd.playSwitch();
    const next = THEMES[(THEMES.indexOf(state.theme) + 1) % THEMES.length];
    state = await api.saveState({ theme: next });
    applyThemeAndMode();
  });

  btnSound.addEventListener('click', async () => {
    state = await api.saveState({ soundEnabled: !state.soundEnabled });
    applyThemeAndMode();
  });

  btnConfig.addEventListener('click', () => {
    snd.playSwitch();
    configPanel.classList.toggle('hidden');
  });

  btnSaveCfg.addEventListener('click', async () => {
    snd.playSwitch();
    state = await api.saveState({
      workStart: inpStart.value || '09:00',
      workEnd: inpEnd.value || '18:00',
      monthlySalary: Math.max(1000, Number(inpSalary.value) || 15000)
    });
    configPanel.classList.add('hidden');
    prevVals = ['', '', ''];
    tick(true);
  });

  btnQuit.addEventListener('click', () => api.quitApp());

  let dragging = false;
  let lastX = 0, lastY = 0;
  dragHandle.addEventListener('mousedown', (e) => {
    if (e.target.closest('button')) return;
    dragging = true;
    lastX = e.screenX;
    lastY = e.screenY;
  });
  window.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    const dx = e.screenX - lastX;
    const dy = e.screenY - lastY;
    lastX = e.screenX;
    lastY = e.screenY;
    if (dx !== 0 || dy !== 0) api.moveWindow(dx, dy);
  });
  window.addEventListener('mouseup', () => { dragging = false; });

  api.onDemoCommand((cmd) => {
    if (!cmd) return;
    if (cmd.action === 'theme' && cmd.theme) {
      state.theme = cmd.theme;
      applyThemeAndMode();
    } else if (cmd.action === 'mode' && cmd.mode) {
      state.mode = cmd.mode;
      prevVals = ['', '', ''];
      applyThemeAndMode();
      tick(false);
    }
  });

  api.getState().then((s) => {
    state = Object.assign({}, state, s);
    applyThemeAndMode();
    tick(false);
    setInterval(() => tick(true), 1000);
  });
})();
