// Player account: Supabase for signed-in players, localStorage for guests.
// Signed-in coins and XP change ONLY through the database functions in supabase/schema.sql.
// The guest rules below copy those functions; change both together.

// XP needed to go from level l to l+1.
window.xpCost = l => (l === 1 ? 100 : l === 2 ? 150 : l <= 4 ? 200 : 300 + 100 * (l - 5));
// Total XP -> { level, into: XP inside this level, need: XP to finish it }
window.levelInfo = total => {
  let level = 1, into = total;
  while (level < 100 && into >= xpCost(level)) { into -= xpCost(level); level++; }
  return { level, into, need: level < 100 ? xpCost(level) : 0 };
};
const MAX_XP = 475650;

// ISO week of a 'YYYY-MM-DD' day, written like the database writes it: 2026-W53.
const isoWeek = day => {
  const d = new Date(day + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));   // the Thursday of that week
  return `${d.getUTCFullYear()}-W${String(Math.ceil(((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7)).padStart(2, '0')}`;
};

window.Account = (() => {
  const KEY = 'img-guest';
  const blank = () => ({
    display_name: '', coins: 0, xp: 0, level: 1, achievements: [], daily_claims: {}, owned_backgrounds: [], equipped_background: null, is_public: false,
    games_played: [], play_minutes: 0, minutes_today: 0, minutes_day: null, last_beat: null,
    checkin_streak: 0, checkin_total: 0, last_checkin: null,
    boost_kind: null, boost_mult: null, boost_until: null, queued_kind: null, queued_mult: null, queued_minutes: null
  });
  const configured = /^https:\/\//.test(CONFIG.SUPABASE_URL) && !CONFIG.SUPABASE_ANON_KEY.startsWith('YOUR_');
  const sb = configured && window.supabase ? window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY) : null;

  let guest = blank(), user = null, profile = null, channel = null, listener = () => {};
  try { guest = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
  const saveGuest = () => { try { localStorage.setItem(KEY, JSON.stringify(guest)); } catch (e) {} };

  const today = () => new Date().toISOString().slice(0, 10); // UTC, the same day the database uses
  const yesterday = () => new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  const data = () => (user ? profile || blank() : guest);
  const item = id => BACKGROUNDS.find(b => b.id === id);
  const boosted = p => !!p.boost_until && Date.parse(p.boost_until) > Date.now();
  const inMinutes = m => new Date(Date.now() + m * 60000).toISOString();

  // ---------- Guest rules (same as the SQL functions) ----------
  function settle(p) {
    if (boosted(p)) return;
    p.boost_kind = p.queued_kind; p.boost_mult = p.queued_mult;
    p.boost_until = p.queued_minutes ? inMinutes(p.queued_minutes) : null;
    p.queued_kind = p.queued_mult = p.queued_minutes = null;
  }
  function grant(p, coins, xp) {
    if (boosted(p)) {
      if (p.boost_kind === 'xp') xp *= p.boost_mult;
    }
    p.coins += coins;
    p.xp = Math.min(p.xp + xp, MAX_XP);
    p.level = levelInfo(p.xp).level;
  }
  function addBoost(p, kind, mult, minutes) {
    if (boosted(p)) {
      if (!p.queued_mult || mult >= p.queued_mult) Object.assign(p, { queued_kind: kind, queued_mult: mult, queued_minutes: minutes });
    } else Object.assign(p, { boost_kind: kind, boost_mult: mult, boost_until: inMinutes(minutes) });
  }
  const periodKey = (period, day) => (period === 'daily' ? day : period === 'weekly' ? isoWeek(day) : day.slice(0, 7));
  function countChallenges(p, day) {
    const c = p.daily_claims;
    if (c.week !== isoWeek(day)) Object.assign(c, { week: isoWeek(day), week_minutes: 0, week_days: 0 });
    if (c.month !== day.slice(0, 7)) Object.assign(c, { month: day.slice(0, 7), month_minutes: 0, month_days: 0 });
    c.week_minutes++; c.month_minutes++;
    if (p.minutes_today === 1) { c.week_days++; c.month_days++; }
    for (const ch of CHALLENGES) {
      const key = periodKey(ch.period, day);
      if (c[ch.id] === key) continue;
      const progress = ch.period === 'daily' ? p.minutes_today : c[`${ch.period === 'weekly' ? 'week' : 'month'}_${ch.metric}`];
      if (progress < ch.goal) continue;
      c[ch.id] = key;
      grant(p, 0, ch.xp);
    }
  }
  // For the screen: is this challenge paid for the current period, and how far is it?
  function challengeState(ch) {
    const p = data(), c = p.daily_claims, day = today();
    if (c[ch.id] === periodKey(ch.period, day)) return { done: true, progress: ch.goal };
    let progress = 0;
    if (ch.period === 'daily') progress = p.minutes_day === day ? p.minutes_today : 0;
    else if (ch.period === 'weekly') progress = c.week === isoWeek(day) ? c[`week_${ch.metric}`] : 0;
    else progress = c.month === day.slice(0, 7) ? c[`month_${ch.metric}`] : 0;
    return { done: false, progress: Math.min(progress || 0, ch.goal) };
  }

  const met = (p, a) => ({
    games: () => p.games_played.length >= a.goal,
    minutes: () => p.play_minutes >= a.goal,
    checkins: () => p.checkin_total >= a.goal,
    level: () => p.level >= a.goal,
    backgrounds: () => p.owned_backgrounds.length >= a.goal,
    manual: () => false,
    master: () => ACHIEVEMENTS.every(x => x.metric === 'master' || p.achievements.includes(x.id))
  })[a.metric]();
  function saveRules() {
    let found = true;
    while (found) {
      found = false;
      for (const a of ACHIEVEMENTS) {
        if (guest.achievements.includes(a.id) || !met(guest, a)) continue;
        grant(guest, a.coins, a.xp);
        guest.achievements.push(a.id);
        found = true;
      }
    }
    saveGuest(); listener();
  }
  function guestDo(action) { settle(guest); action(guest); saveRules(); }

  async function load() {
    const uid = user && user.id;
    if (!uid) return;
    const { data: row, error } = await sb.from('profiles').select('*').eq('id', uid).single();
    if (error) { console.error('Profile not loaded. Did you run supabase/schema.sql?', error.message); return; }
    if (user && user.id === uid) { profile = row; listener(); }
  }

  // Server functions run one at a time so an older reply never overwrites a newer one.
  let queue = Promise.resolve();
  function rpc(name, args) {
    const run = queue.then(async () => {
      const { data: row, error } = await sb.rpc(name, args);
      if (error) throw error;
      profile = row;
      listener();
      return row;
    });
    queue = run.catch(() => {});
    return run;
  }

  // Signing in to a new account moves the guest's progress into it (the database checks and caps it).
  let moved = false;
  async function importGuest() {
    const used = guest.coins || guest.xp || guest.checkin_total || guest.games_played.length || guest.owned_backgrounds.length || guest.display_name;
    if (!profile || profile.guest_imported_at || !used) return;
    const run = queue.then(() => sb.rpc('import_guest', { p: guest }));
    queue = run.catch(() => {});
    const { data: row, error } = await run.catch(e => ({ error: e }));
    if (error) { console.error('Guest progress not moved.', error.message); return; }
    profile = row;
    if (row.guest_imported_at) { guest = blank(); saveGuest(); moved = true; }
  }

  async function setUser(next) {
    if ((next && next.id) === (user && user.id)) return false;
    user = next;
    profile = null;
    if (channel) { sb.removeChannel(channel); channel = null; }
    if (user) {
      await load();
      await importGuest();
      // Live balance: a top-up appears as soon as the webhook credits it.
      channel = sb.channel('me')
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${user.id}` },
          payload => { profile = payload.new; listener(); })
        .subscribe();
    }
    listener();
    return true;
  }

  // Use the database's numbers so what players see matches what they get.
  async function loadCatalog() {
    const [bg, rules, challenges, packs] = await Promise.all([
      sb.from('backgrounds').select('id,price,rarity'),
      sb.from('achievement_rules').select('id,rarity,goal,coins,xp'),
      sb.from('challenge_rules').select('id,period,metric,goal,xp'),
      sb.from('coin_packages').select('amount,currency,coins').order('amount')
    ]);
    (bg.data || []).forEach(row => Object.assign(item(row.id) || {}, row));
    (rules.data || []).forEach(row => Object.assign(ACHIEVEMENTS.find(a => a.id === row.id) || {}, row));
    (challenges.data || []).forEach(row => Object.assign(CHALLENGES.find(c => c.id === row.id) || {}, row));
    if (packs.data && packs.data.length) COIN_PACKAGES = packs.data;
  }

  return {
    get user() { return user; },
    get online() { return !!sb; },
    get ready() { return !user || !!profile; },
    today,
    challengeState,
    boosted: () => boosted(data()),
    data,
    refresh: load,
    takeMoved() { const was = moved; moved = false; return was; },   // true once, right after a move

    async init(onChange, onAuth) {
      listener = onChange;
      if (!sb) return;
      try {
        await loadCatalog();
        const { data: { session } } = await sb.auth.getSession();
        await setUser(session ? session.user : null);
      } catch (e) { console.error(e); }
      sb.auth.onAuthStateChange((event, session) => {
        // Supabase asks us not to call it from inside this callback, hence the timeout.
        setTimeout(async () => onAuth(event, await setUser(session ? session.user : null)), 0);
      });
    },

    // Applies anything due (expired boost, newly earned achievements).
    async sync() {
      if (user) return profile && rpc('sync_player');
      guestDo(() => {});
    },
    async checkIn() {
      if (user) return rpc('check_in');
      if (guest.last_checkin === today()) throw new Error('already_checked_in');
      guestDo(p => {
        p.checkin_streak = p.last_checkin === yesterday() ? p.checkin_streak + 1 : 1;
        p.checkin_total++;
        p.last_checkin = today();
        const day = (p.checkin_streak - 1) % 30 + 1;
        grant(p, day === 7 ? 550 : 50, 0);
        const give = id => { if (!p.owned_backgrounds.includes(id)) p.owned_backgrounds.push(id); };
        if (day === 7) addBoost(p, 'xp', 2, 60);
        if (day === 14) give('crystal');
        if (day === 30) { give('aurora'); addBoost(p, 'xp', 4, 60); }
      });
    },
    // Call when a game opens and every minute while it stays open.
    async tick(game) {
      if (user) return profile && rpc('play_tick', { p_game: game });
      guestDo(p => {
        if (p.minutes_day !== today()) { p.minutes_day = today(); p.minutes_today = 0; }
        if (!p.games_played.includes(game)) p.games_played.push(game);
        const gap = p.last_beat ? Date.now() - Date.parse(p.last_beat) : Infinity;
        if (gap > 150000) p.last_beat = new Date().toISOString();
        else if (gap >= 55000) {
          p.last_beat = new Date().toISOString();
          if (p.minutes_today >= 120) return;
          p.minutes_today++; p.play_minutes++;
          grant(p, 0, 20);
          countChallenges(p, today());
        }
      });
    },
    async unlock(id) {
      if (data().achievements.includes(id)) return;
      if (user) return profile && rpc('unlock_manual', { p_id: id });
      const a = ACHIEVEMENTS.find(x => x.id === id);
      guestDo(p => { grant(p, a.coins, a.xp); p.achievements.push(id); });
    },

    async buy(id) {
      if (user) return rpc('buy_background', { p_id: id });
      if (guest.owned_backgrounds.includes(id)) return;
      if (guest.coins < item(id).price) throw new Error('not_enough_coins');
      guestDo(p => { p.coins -= item(id).price; p.owned_backgrounds.push(id); });
    },

    async equip(id) {
      if (user) return rpc('equip_background', { p_id: id });
      guest.equipped_background = id;
      saveGuest(); listener();
    },

    async playerCount() {
      if (!sb) return null;
      const { data: total, error } = await sb.rpc('player_count');
      if (error) throw error;
      return Number(total);
    },
    async setPublic(on) { return rpc('set_public', { p_public: on }); },
    async leaderboard() {
      const { data: rows, error } = await sb.rpc('leaderboard');
      if (error) throw error;
      return rows;
    },
    async secret() {
      const { data: rows } = await sb.from('secret_achievements').select('*');
      return rows || [];
    },

    async setName(name) {
      if (user) return rpc('set_display_name', { p_name: name });
      guest.display_name = name.trim().slice(0, 24);
      saveGuest(); listener();
    },

    async signIn(email, password) {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
    },
    async signUp(email, password) {
      const { data: res, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } });
      if (error) throw error;
      return !res.session; // true = must confirm by email first
    },
    async google() {
      const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
      if (error) throw error;
    },
    async resetPassword(email) {
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
      if (error) throw error;
    },
    async updatePassword(password) {
      const { error } = await sb.auth.updateUser({ password });
      if (error) throw error;
    },
    async signOut() {
      const { error } = await sb.auth.signOut();
      if (error) throw error;
    }
  };
})();
