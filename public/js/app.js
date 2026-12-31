(() => {
  const $ = id => document.getElementById(id);
  const $$ = sel => document.querySelectorAll(sel);
  const root = document.documentElement;

  // Device preferences
  const PREFS = 'img-prefs';
  let P = { lang: 'en', mode: 'light', sfx: false, vol: 65, quality: 'high', fpsOn: false, alerts: true, invites: true };
  try { Object.assign(P, JSON.parse(localStorage.getItem(PREFS) || localStorage.getItem('img-gaming')) || {}); } catch (e) {}
  if (!I18N[P.lang]) P.lang = 'en';
  const savePrefs = () => { try { localStorage.setItem(PREFS, JSON.stringify(P)); } catch (e) {} };

  const t = key => I18N[P.lang][key] || key;
  // Russian changes the word with the number: 1 монета, 2 монеты, 5 монет.
  const ruPlural = new Intl.PluralRules('ru');
  const coinsText = n => `${n} ${P.lang === 'ru' ? { one: 'монета', few: 'монеты' }[ruPlural.select(n)] || 'монет' : t('coins')}`;
  let view = 'home', tab = 'store', category = 'all', asking = '', toastTimer, started = false;

  function toast(message) {
    $('toast').textContent = message;
    $('toast').hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => ($('toast').hidden = true), 3000);
  }

  // ---------- Rewards ----------
  const fill = (key, values) => Object.entries(values).reduce((text, [k, v]) => text.replace(`{${k}}`, v), t(key));
  let secretName = null;

  // Announces what changed since the last update: new achievements and level ups.
  let seen = null;
  function announce() {
    if (!Account.ready) return;
    const me = Account.data(), who = Account.user ? Account.user.id : 'guest';
    const before = seen;
    seen = { who, level: me.level, achievements: new Set(me.achievements) };
    loadSecret();
    if (!before || before.who !== who || !P.alerts) return;
    const lines = ACHIEVEMENTS.filter(a => me.achievements.includes(a.id) && !before.achievements.has(a.id))
      .map(a => `${a.icon} ${t('unlocked')}: ${a[P.lang][0]}`);
    if (me.level > before.level) lines.unshift(`⬆️ ${t('levelUp')} ${t('level')} ${me.level}`);
    if (lines.length) toast(lines.join('\n'));
  }
  async function loadSecret() {
    if (secretName || !Account.user || !Account.data().achievements.includes('grandmaster')) return;
    secretName = (await Account.secret())[0] || null;
    if (secretName) { renderAchievements(); renderIdentity(); }
  }

  async function run(job, success) {
    try { await job(); if (success) toast(success); return true; }
    catch (e) {
      const code = Object.keys(I18N.en).find(k => k.includes('_') && e.message.includes(k));
      toast(t(code || 'failed')); console.error(e.message); return false;
    }
  }
  // Applies anything already due; theme achievement if dark mode was saved earlier.
  async function catchUp() {
    await run(() => Account.sync());
    if (P.mode === 'dark') await run(() => Account.unlock('night'));
  }

  // ---------- Rendering ----------
  const query = () => $('q').value.trim().toLowerCase();
  const note = text => Object.assign(document.createElement('p'), { className: 'empty', textContent: text });

  function renderGames() {
    const q = view === 'home' ? query() : '';
    const list = GAMES.filter(g => Object.values(g.title).join(' ').toLowerCase().includes(q));
    $('gameGrid').replaceChildren(...list.map(game => {
      const card = document.createElement('button');
      card.className = 'card';
      card.innerHTML = `<img class="art" src="${game.preview}" alt="" loading="lazy"><span class="strip"><span><span class="name">${game.title[P.lang]}</span><span class="age">${t('age')} \u2066${game.age}+\u2069</span></span><img class="icon" src="${game.icon}" alt=""></span>`;
      card.querySelector('.strip').style.setProperty('--art', `url("${new URL(game.preview, document.baseURI).href}")`);
      card.onclick = () => openGame(game);
      return card;
    }));
    if (!list.length) $('gameGrid').append(note(t('noGames')));
  }

  function renderStore() {
    const me = Account.data();
    $('tabStore').setAttribute('aria-pressed', tab === 'store');
    $('tabMine').setAttribute('aria-pressed', tab === 'mine');
    $('cats').replaceChildren(...CATEGORIES.map(c => {
      const b = document.createElement('button');
      b.textContent = t(c);
      b.setAttribute('aria-pressed', c === category);
      b.onclick = () => { category = c; renderStore(); };
      return b;
    }));
    const q = view === 'store' ? query() : '';
    const list = BACKGROUNDS.filter(i =>
      (tab === 'store' || me.owned_backgrounds.includes(i.id)) &&
      (category === 'all' || i.category === category) &&
      (Object.values(i.name).join(' ') + ' ' + i.category).toLowerCase().includes(q));

    $('shopGrid').replaceChildren(...list.map(item => {
      const el = document.createElement('article');
      const owned = me.owned_backgrounds.includes(item.id);
      const equipped = me.equipped_background === item.id;
      el.className = 'item';
      const art = item.image ? `<img src="${item.image}" alt="${item.name[P.lang]}" loading="lazy">` : `<div class="preview bg-${item.id}" role="img" aria-label="${item.name[P.lang]}"></div>`;
      const forSale = item.price != null;
      const free = item.unlockDay ? `📅 ${fill(forSale ? 'freeDay' : 'reachDay', { n: item.unlockDay })}` : '';
      const cost = forSale ? `<i class="coin"></i><b>${coinsText(item.price)}${free && `<small>${free}</small>`}</b>` : `<b>${free}</b>`;
      el.innerHTML = `${art}<span class="tag r-${item.rarity}">${RARITIES[item.rarity][P.lang]}</span><div class="buy">${cost}<button class="btn"></button></div>`;
      const b = el.querySelector('button');
      if (tab === 'mine') {
        b.textContent = t(equipped ? 'equipped' : 'equip');
        b.setAttribute('aria-pressed', equipped);
        b.onclick = () => act(b, () => Account.equip(equipped ? null : item.id));
      } else {
        b.textContent = t(owned ? 'owned' : !forSale ? 'locked' : asking === item.id ? 'confirm' : 'buy');
        b.disabled = owned || !forSale || !Account.ready;
        b.onclick = () => {
          if (Account.data().coins < item.price) return toast(t('noCoins'));
          if (asking !== item.id) { asking = item.id; return renderStore(); }
          asking = '';
          act(b, () => Account.buy(item.id));
        };
      }
      return el;
    }));
    if (!list.length) $('shopGrid').append(note(t(tab === 'mine' && !me.owned_backgrounds.length ? 'empty' : 'noItems')));
  }

  async function act(button, job) {
    button.disabled = true;
    try { await job(); }
    catch (e) { toast(t(/not_enough_coins/.test(e.message) ? 'noCoins' : 'failed')); console.error(e); }
    renderStore();
  }

  function row(icon, title, text, done, rarity) {
    const tag = rarity ? `<span class="tag r-${rarity}">${RARITIES[rarity][P.lang]}</span>` : '';
    return `<div class="panel ${done ? '' : 'locked'}"><span class="medal">${icon}</span><div><b>${title}</b>${tag}<p>${text}</p></div><span>${done ? '✅' : '🔒'}</span></div>`;
  }
  function renderAchievements() {
    const me = Account.data();
    for (const [period, icon] of [['daily', '🔥'], ['weekly', '📆'], ['monthly', '🗓️']]) {
      const checkin = period === 'daily' ? row('📅', t('checkin'), `+${coinsText(50)}`, me.last_checkin === Account.today()) : '';
      $(period + 'List').innerHTML = checkin + CHALLENGES.filter(c => c.period === period).map(c => {
        const { done, progress } = Account.challengeState(c);
        return row(icon, c[P.lang], `+${c.xp} XP · \u2066${progress} / ${c.goal}\u2069`, done);
      }).join('');
    }
    $('awardList').innerHTML = ACHIEVEMENTS.map(a => {
      const done = me.achievements.includes(a.id);
      const secret = a.metric === 'master';
      let [title, text] = a[P.lang];
      if (secret && done && secretName) { title = secretName[`name_${P.lang}`] || secretName.name_en; text = secretName[`desc_${P.lang}`] || secretName.desc_en; }
      const reward = secret && !done ? '' : ` · +${coinsText(a.coins)}${a.xp ? ` · +${a.xp} XP` : ''}`;
      return row(secret && !done ? '❓' : a.icon, title, text + reward, done, a.rarity);
    }).join('');
    $('awardCount').textContent = `${ACHIEVEMENTS.filter(a => me.achievements.includes(a.id)).length} / ${ACHIEVEMENTS.length}`;
  }

  // Gold frame and title for players who hold the secret achievement.
  const isMaster = () => Account.data().achievements.includes('grandmaster');
  function renderIdentity() {
    const me = Account.data(), info = levelInfo(me.xp), master = isMaster();
    $('profileBtn').classList.toggle('master', master);
    $('avatar').classList.toggle('master', master);
    $('masterTitle').hidden = !master;
    $('masterTitle').textContent = (secretName && (secretName[`name_${P.lang}`] || secretName.name_en)) || 'PRO';
    const inLevel = info.need ? `\u2066${info.into} / ${info.need} XP\u2069` : t('maxLevel');
    $('xpLine').textContent = `${t('level')} ${info.level} · ${inLevel} · ${t('totalXp')}: ${me.xp}`;
  }

  function renderHud() {
    const me = Account.data(), info = levelInfo(me.xp);
    $('hudLevel').textContent = info.level;
    $('hudCoins').textContent = me.coins;
    $('xpFill').style.width = (info.need ? (100 * info.into) / info.need : 100) + '%';
    $('xpBar').title = info.need ? `${info.into} / ${info.need} XP` : t('maxLevel');
    $('xpBar').setAttribute('aria-valuemax', info.need || 1);
    $('xpBar').setAttribute('aria-valuenow', info.need ? info.into : 1);

    // The banner exists only while today's reward is waiting.
    const today = Account.today();
    const ready = me.last_checkin !== today && Account.ready && (started || !Account.online);
    $('checkBanner').hidden = !ready;
    $('checkBtn').disabled = false;
    if (ready) {
      const yesterday = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
      const day = (me.last_checkin === yesterday ? me.checkin_streak : 0) % 30 + 1;
      const special = [7, 14, 30].includes(day) ? t('next' + day) : `${t('dayN')} ${day} / 30`;
      $('dayLabel').textContent = special;
    }
    shownDay = today;
    $('statPlayers').textContent = playerCount === null ? '—' : playerCount.toLocaleString(P.lang === 'ru' ? 'ru-RU' : 'en-US');
    renderBoost();
  }

  // Registered players. Stays "—" until Supabase answers.
  let playerCount = null, shownDay = '';
  async function loadPlayerCount() {
    try { playerCount = await Account.playerCount(); renderHud(); }
    catch (e) { console.error(e.message); }
  }

  let boostWasOn = false;
  function renderBoost() {
    const me = Account.data(), on = Account.boosted();
    $('boost').hidden = !on;
    if (on) {
      const left = Math.max(0, Math.round((Date.parse(me.boost_until) - Date.now()) / 1000));
      const clock = [Math.floor(left / 3600), Math.floor(left / 60) % 60, left % 60].map(n => String(n).padStart(2, '0')).join(':');
      const queued = me.queued_mult ? ` · ${fill('boostQueued', { m: me.queued_mult })}` : '';
      $('boost').textContent = `⚡ \u2066${me.boost_mult}x\u2069 ${t('boostXp')} · \u2066${clock}\u2069${queued}`;
    }
    const ended = boostWasOn && !on;
    boostWasOn = on;   // set before syncing: syncing draws this again
    if (ended) run(() => Account.sync());   // starts a waiting boost
  }
  setInterval(() => {
    renderBoost();
    if (shownDay && shownDay !== Account.today()) renderHud();   // a new day: offer the reward again
  }, 1000);

  let achTab = 'awards', boardRows = null;
  function renderBoard() {
    const me = Account.data();
    $('tabAwards').setAttribute('aria-pressed', achTab === 'awards');
    $('tabBoard').setAttribute('aria-pressed', achTab === 'board');
    $('awardsPane').hidden = achTab !== 'awards';
    $('boardPane').hidden = achTab !== 'board';
    $('joinPanel').hidden = !Account.user || me.is_public;
    $('boardNote').textContent = !Account.online ? t('boardOffline') : !Account.user ? t('boardGuest') : boardRows && !boardRows.length ? t('noPlayers') : '';
    $('boardList').replaceChildren(...(boardRows || []).map(r => {
      const li = document.createElement('li');
      li.classList.toggle('me', r.is_me);
      li.innerHTML = `<span class="rank">${['🥇', '🥈', '🥉'][r.rank - 1] || Number(r.rank)}</span><span class="who"><span></span></span><small>${t('level')} ${Number(r.level)}<br>\u2066${Number(r.xp)} XP\u2069</small>`;
      li.querySelector('.who span').textContent = r.is_me ? `${r.name} (${t('you')})` : r.name;   // names are player input
      const title = r[`title_${P.lang}`] || r.title_en;
      if (title) {
        li.classList.add('master');
        li.querySelector('.who').append(Object.assign(document.createElement('em'), { className: 'mtitle', textContent: title }));
      }
      return li;
    }));
  }
  async function loadBoard() {
    if (Account.online) await run(async () => { boardRows = await Account.leaderboard(); });
    renderBoard();
  }
  async function setPublic(on) {
    await run(() => Account.setPublic(on));
    loadBoard();
  }

  function renderAccount() {
    const me = Account.data(), signedIn = !!Account.user;
    const name = me.display_name || 'Player_01';
    $$('.balance').forEach(e => (e.textContent = coinsText(me.coins)));
    $$('.username').forEach(e => (e.textContent = name));
    $$('.shortid').forEach(e => (e.textContent = me.short_id || '…'));
    $$('.uid').forEach(e => (e.hidden = !signedIn));
    if (document.activeElement !== $('pname')) $('pname').value = me.display_name;
    $('pname').placeholder = 'Player_01';
    $('signedIn').hidden = !signedIn;
    $('signedOut').hidden = signedIn;
    $('topUser').hidden = !signedIn;
    $('topGuest').hidden = signedIn;
    $('userEmail').textContent = signedIn ? Account.user.email : '';
    $('authBtn').textContent = signedIn ? '⇥ ' + t('signOut') : t('signIn');
    $('authBtn').classList.toggle('in', !signedIn);
    $('pubSw').checked = signedIn && me.is_public;
    renderHud();
    renderIdentity();
    renderAchievements();
    renderBoard();
    $('packs').innerHTML = COIN_PACKAGES.map(p => `<div class="pack"><b><i class="coin"></i> ${Number(p.coins)}</b>\u2066${Number(p.amount)} ${String(p.currency).replace(/[^A-Z]/g, '')}\u2069</div>`).join('');
    const wall = BACKGROUNDS.find(b => b.id === me.equipped_background);
    root.style.setProperty('--wall', wall && wall.image ? `url("${new URL(wall.image, document.baseURI).href}")` : 'none');
    if (wall && !wall.image) document.body.dataset.wall = wall.id; else delete document.body.dataset.wall;
  }

  function render() {
    root.lang = P.lang;
    root.dir = P.lang === 'ar' ? 'rtl' : 'ltr';
    root.dataset.mode = P.mode;
    root.dataset.q = P.quality;
    $$('[data-t]').forEach(e => (e.textContent = t(e.dataset.t)));
    $$('[data-label]').forEach(e => e.setAttribute('aria-label', t(e.dataset.label)));
    $('q').placeholder = t('ph');
    $('q').setAttribute('aria-label', t('search'));
    $('back').textContent = t('back');
    $$('[data-pref]').forEach(e => (e.checked = !!P[e.dataset.pref]));
    $('vol').value = P.vol;
    $('quality').value = P.quality;
    $('langSel').value = P.lang;
    $$('[data-lang]').forEach(b => b.setAttribute('aria-current', b.dataset.lang === P.lang));
    renderGames(); renderStore(); renderAccount(); runFps(); measure();
  }

  // ---------- Navigation ----------
  function go(next) {
    view = ['home', 'store', 'achievements'].includes(next) ? next : 'home';
    document.body.dataset.view = view;
    $$('main > section').forEach(s => (s.hidden = s.id !== view));
    $$('nav [data-go]').forEach(b => b.dataset.go === view ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    asking = ''; $('q').value = '';
    if (view === 'achievements' && achTab === 'board') loadBoard();
    renderGames(); renderStore(); measure(); scrollTo(0, 0);
  }
  const navigate = next => { history.replaceState(null, '', '#' + next); go(next); };

  function measure() {
    // The header scrolls away with the page, so panels start below whatever part of it is still on screen.
    root.style.setProperty('--top', Math.max(0, document.querySelector('header').offsetHeight - scrollY) + 'px');
    root.style.setProperty('--bot', document.querySelector('nav').offsetHeight + 'px');
  }

  function drawer(open) {
    const was = $('drawer').classList.contains('open');
    if (open === was) return;
    measure();
    $('drawer').classList.toggle('open', open);
    $('scrim').hidden = !open;
    document.querySelector('main').inert = open;
    $('setBtn').setAttribute('aria-expanded', open);
    if (open) setTimeout(() => $('setClose').focus({ preventScroll: true }), 60);
    else $('setBtn').focus({ preventScroll: true });
  }

  function openDialog(id) {
    drawer(false);
    $$('dialog').forEach(d => d.open && d.close());
    message('');
    if (id === 'topup') Account.refresh();
    $(id).showModal();
  }

  // ---------- Game player ----------
  let playing = null, heartbeat = 0;
  function openGame(game) {
    playing = game;
    const frame = document.createElement('iframe');
    frame.src = game.url;
    frame.title = game.title[P.lang];
    frame.allow = 'fullscreen; autoplay; gamepad; microphone';
    frame.allowFullscreen = true;
    frame.onload = () => frame.focus();
    $('frame').replaceChildren(frame);
    $('playTitle').textContent = game.title[P.lang];
    $('player').hidden = false;
    document.body.classList.add('playing');
    $$('header, main, nav').forEach(e => (e.inert = true));
    history.pushState({ game: game.id }, '');   // the phone's Back button closes the game
    run(() => Account.tick(game.id));
    heartbeat = setInterval(() => { if (!document.hidden) run(() => Account.tick(game.id)); }, 60000);
  }
  function closeGame() {
    if (!playing) return;
    playing = null;
    clearInterval(heartbeat);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    $('frame').replaceChildren();   // removes the iframe, which stops its sound
    $('player').hidden = true;
    document.body.classList.remove('playing');
    $$('header, main, nav').forEach(e => (e.inert = false));
  }
  $('back').onclick = () => { closeGame(); if (history.state && history.state.game) history.back(); };
  $('full').onclick = () => $('player').requestFullscreen && $('player').requestFullscreen().catch(() => {});
  addEventListener('popstate', closeGame);

  // ---------- Events ----------
  $('themeBtn').onclick = () => {
    P.mode = P.mode === 'light' ? 'dark' : 'light';
    savePrefs(); render();
    if (P.mode === 'dark') run(() => Account.unlock('night'));
  };
  function setLang(lang) {
    if (lang === P.lang) return;
    P.lang = lang; savePrefs(); render(); run(() => Account.unlock('polyglot'));
  }
  function langMenu(open, refocus) {
    $('langMenu').hidden = !open;
    $('langBtn').setAttribute('aria-expanded', open);
    if (open) $('langMenu').querySelector('[aria-current="true"]').focus({ preventScroll: true });
    else if (refocus) $('langBtn').focus({ preventScroll: true });
  }
  $('langBtn').onclick = () => langMenu($('langMenu').hidden);
  $$('[data-lang]').forEach(b => (b.onclick = () => { langMenu(false, true); setLang(b.dataset.lang); }));
  addEventListener('click', e => { if (!e.target.closest('.langbox')) langMenu(false); });
  document.querySelector('.langbox').addEventListener('focusout', e => {
    if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) langMenu(false);
  });
  $('langMenu').onkeydown = e => {
    const items = $$('[data-lang]'), step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    items[(items.indexOf(document.activeElement) + step + items.length) % items.length].focus();
  };
  $('langSel').onchange = e => setLang(e.target.value);
  $('profileBtn').onclick = () => openDialog('profile');
  $$('[data-open]').forEach(b => (b.onclick = () => openDialog(b.dataset.open)));
  $$('[data-close]').forEach(b => (b.onclick = () => b.closest('dialog').close()));
  $$('dialog').forEach(d => d.addEventListener('mousedown', e => { if (e.target === d) d.close(); }));

  $$('nav [data-go]').forEach(b => (b.onclick = () => { drawer(false); navigate(b.dataset.go); }));
  $('searchBtn').onclick = () => {
    drawer(false);
    if (view === 'achievements') navigate('home');
    scrollTo(0, 0);
    $('q').focus();
  };
  $('q').oninput = () => {
    if (view === 'achievements') { const typed = $('q').value; navigate('home'); $('q').value = typed; }
    view === 'store' ? renderStore() : renderGames();
  };
  $('tabStore').onclick = () => { tab = 'store'; asking = ''; renderStore(); };
  $('tabMine').onclick = () => { tab = 'mine'; asking = ''; renderStore(); };

  $('checkBtn').onclick = async () => {
    $('checkBtn').disabled = true;
    const ok = await run(() => Account.checkIn(), t('claimed'));
    if (!ok) await run(() => Account.refresh());   // it may have been claimed on another device
    renderHud();
  };
  $('tabAwards').onclick = () => { achTab = 'awards'; renderBoard(); };
  $('tabBoard').onclick = () => { achTab = 'board'; loadBoard(); };
  $('joinBtn').onclick = () => setPublic(true);
  $('pubSw').onchange = e => {
    if (Account.user) return setPublic(e.target.checked);
    e.target.checked = false;
    toast(t('boardGuest'));
  };

  $('setBtn').onclick = () => drawer(!$('drawer').classList.contains('open'));
  $('setClose').onclick = $('scrim').onclick = () => drawer(false);
  $$('[data-pref]').forEach(input => (input.onchange = () => {
    P[input.dataset.pref] = input.checked; savePrefs(); runFps();
    if (input.dataset.pref === 'sfx') beep();
  }));
  $('vol').oninput = e => { P.vol = +e.target.value; savePrefs(); };
  $('vol').onchange = () => beep();
  $('quality').onchange = e => { P.quality = e.target.value; savePrefs(); render(); };

  addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (!$('langMenu').hidden) langMenu(false, true); drawer(false); if (playing && !document.fullscreenElement) $('back').click(); }
    if (e.key === '/' && !playing && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && !document.querySelector('dialog[open]')) {
      e.preventDefault(); $('searchBtn').click();
    }
  });
  addEventListener('hashchange', () => { langMenu(false); go(location.hash.slice(1)); });
  addEventListener('resize', measure);
  addEventListener('scroll', measure, { passive: true });
  new ResizeObserver(measure).observe(document.querySelector('header'));
  addEventListener('focus', () => Account.refresh());   // e.g. coming back from SociaBuzz

  // ---------- Profile, sign in, top up ----------
  function message(text, isError) {
    $('authMsg').textContent = text;
    $('authMsg').classList.toggle('error', !!isError);
  }
  async function auth(job, success) {
    if (!Account.online) return message(t('offline'), true);
    message(t('wait'));
    try { const extra = await job(); message(success ? success(extra) : ''); }
    catch (e) { message((e.code && I18N[P.lang][e.code]) || e.message || t('failed'), true); }
  }
  $('authForm').onsubmit = e => {
    e.preventDefault();
    const up = e.submitter && e.submitter.value === 'up';
    const email = $('email').value.trim(), password = $('password').value;
    auth(() => up ? Account.signUp(email, password) : Account.signIn(email, password),
      needsConfirm => (needsConfirm ? t('checkEmail') : ''));
  };
  $('googleBtn').onclick = () => auth(() => Account.google());
  $('forgot').onclick = () => {
    const email = $('email').value.trim();
    if (!email) return message(t('needEmail'), true);
    auth(() => Account.resetPassword(email), () => t('resetSent'));
  };
  $('newPassForm').onsubmit = e => {
    e.preventDefault();
    auth(() => Account.updatePassword($('newPass').value), () => { $('newPassForm').hidden = true; return t('saved'); });
  };
  $('nameForm').onsubmit = async e => {
    e.preventDefault();
    try { await Account.setName($('pname').value); message(t('saved')); }
    catch (err) { message(t('failed'), true); }
  };
  const signOut = () => auth(() => Account.signOut());
  $('signOut').onclick = signOut;
  $('authBtn').onclick = () => (Account.user ? signOut() : openDialog('profile'));

  function copyId(button) {
    const id = Account.data().short_id;
    if (!id || !navigator.clipboard) return;
    navigator.clipboard.writeText(id).then(() => {
      if (!button) return;
      button.textContent = t('copied');
      setTimeout(() => (button.textContent = t('copy')), 1500);
    }).catch(() => {});
  }
  $$('.copy').forEach(b => (b.onclick = () => copyId(b)));
  $('donate').href = CONFIG.DONATE_URL;
  $('donate').onclick = () => copyId();
  $('refreshBtn').onclick = () => Account.refresh();

  // ---------- Sound and FPS ----------
  let audio;
  function beep() {
    if (!P.sfx || !P.vol) return;
    try {
      audio = audio || new AudioContext();
      audio.resume();
      const o = audio.createOscillator(), g = audio.createGain(), n = audio.currentTime;
      o.frequency.setValueAtTime(660, n);
      o.frequency.exponentialRampToValueAtTime(990, n + 0.08);
      g.gain.setValueAtTime(P.vol / 400, n);
      g.gain.exponentialRampToValueAtTime(0.001, n + 0.12);
      o.connect(g).connect(audio.destination);
      o.start(n); o.stop(n + 0.13);
    } catch (e) {}
  }
  document.addEventListener('click', e => { if (e.target.closest('button, a.btn')) beep(); });

  let fpsFrame = 0;
  function runFps() {
    cancelAnimationFrame(fpsFrame);
    $('fps').hidden = !P.fpsOn;
    if (!P.fpsOn) return;
    let frames = 0, last = performance.now();
    $('fps').textContent = '-- FPS';
    const tick = now => {
      frames++;
      if (now - last >= 500) { $('fps').textContent = Math.round(frames * 1000 / (now - last)) + ' FPS'; frames = 0; last = now; }
      fpsFrame = requestAnimationFrame(tick);
    };
    fpsFrame = requestAnimationFrame(tick);
  }

  // ---------- Start ----------
  function onChange() {
    const moved = Account.takeMoved();
    if (moved) seen = null;   // moved achievements are not new ones
    renderAccount(); renderStore(); announce();
    if (moved) toast(t('guestMoved'));
  }
  async function onAuth(event, changed) {
    if (event === 'PASSWORD_RECOVERY') { openDialog('profile'); $('newPassForm').hidden = false; return; }
    if (!changed || !started) return;
    boardRows = null; secretName = null;
    loadPlayerCount();   // a new account changes the total
    if (Account.user) message('');
    await catchUp();
  }
  // A failed Google sign-in comes back with the reason in the address bar. Show it instead of staying silent.
  const authFailed = /[?#&]error_description=/.test(location.search + location.hash);
  if (authFailed) history.replaceState(null, '', location.pathname);
  render();
  go(location.hash.slice(1));
  if (authFailed) { openDialog('profile'); message(t('googleFailed'), true); }
  Account.init(onChange, onAuth).then(async () => {
    started = true;
    render();
    announce();   // remember where we are, so only new things are announced
    loadPlayerCount();
    await catchUp();
  });
})();
