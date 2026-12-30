// Edit this file to add games and backgrounds. Only details live here, never game code.
// url: a folder inside public/ (e.g. 'games/nitro-city/index.html') or a full https:// link.
window.GAMES = [
  { id: 'nitro-city',   title: { en: 'Nitro City',   ar: 'نيترو سيتي', ru: 'Нитро-Сити' },        age: 7,  icon: 'assets/games/nitro-city-icon.jpg',   preview: 'assets/games/nitro-city.jpg',   url: 'games/nitro-city/index.html' },
  { id: 'maze-escape',  title: { en: 'Maze Escape',  ar: 'الهروب من المتاهة', ru: 'Побег из лабиринта' }, age: 12, icon: 'assets/games/maze-escape-icon.jpg',  preview: 'assets/games/maze-escape.jpg',  url: 'games/maze-escape/index.html' },
  { id: 'boxing-champ', title: { en: 'Boxing Champ', ar: 'بطل الملاكمة', ru: 'Чемпион бокса' },      age: 16, icon: 'assets/games/boxing-champ-icon.jpg', preview: 'assets/games/boxing-champ.jpg', url: 'games/boxing-champ/index.html' },
  { id: 'star-striker', title: { en: 'Star Striker', ar: 'مقاتل النجوم', ru: 'Звёздный истребитель' },      age: 7,  icon: 'assets/games/star-striker-icon.jpg', preview: 'assets/games/star-striker.jpg', url: 'games/star-striker/index.html' },
  { id: 'kickoff-pro',  title: { en: 'Kickoff Pro',  ar: 'ركلة البداية', ru: 'Первый удар' },      age: 3,  icon: 'assets/games/kickoff-pro-icon.jpg',  preview: 'assets/games/kickoff-pro.jpg',  url: 'games/kickoff-pro/index.html' },
  { id: 'puzzle-quest', title: { en: 'Puzzle Quest', ar: 'مغامرة الألغاز', ru: 'Квест головоломок' },    age: 3,  icon: 'assets/games/puzzle-quest-icon.jpg', preview: 'assets/games/puzzle-quest.jpg', url: 'games/puzzle-quest/index.html' }
];

window.CATEGORIES = ['all', 'neon', 'space', 'nature', 'gaming'];

// Rarity tiers, lowest to highest. Colors are in css/style.css (.r-common, .r-ss ...).
// SS is the top tier (the secret achievement).
window.RARITIES = {
  common:    { en: 'Common',    ar: 'عادي', ru: 'Обычный' },
  uncommon:  { en: 'Uncommon',  ar: 'غير شائع', ru: 'Необычный' },
  rare:      { en: 'Rare',      ar: 'نادر', ru: 'Редкий' },
  epic:      { en: 'Epic',      ar: 'ملحمي', ru: 'Эпический' },
  legendary: { en: 'Legendary', ar: 'أسطوري', ru: 'Легендарный' },
  animated:  { en: 'Animated',  ar: 'متحرك', ru: 'Анимированный' },
  ss:        { en: 'SS',        ar: 'SS', ru: 'SS' }
};

// Prices and rarity shown to guests. Signed-in players get what the Supabase "backgrounds" table says,
// so change both (see supabase/schema.sql). unlockDay = given free on that check-in day;
// with price: null it cannot be bought.
// Backgrounds without an image are drawn by CSS (.bg-<id> in style.css).
window.BACKGROUNDS = [
  { id: 'city',    category: 'neon',   rarity: 'common', price: 100, image: 'assets/backgrounds/city.jpg',    name: { en: 'Neon city',        ar: 'مدينة النيون', ru: 'Неоновый город' } },
  { id: 'waves',   category: 'neon',   rarity: 'rare', price: 600, image: 'assets/backgrounds/waves.jpg',   name: { en: 'Neon waves',       ar: 'أمواج النيون', ru: 'Неоновые волны' } },
  { id: 'sunset',  category: 'gaming', rarity: 'uncommon', price: 300, image: 'assets/backgrounds/sunset.jpg',  name: { en: 'Retro sunset',     ar: 'غروب كلاسيكي', ru: 'Ретро-закат' } },
  { id: 'forest',  category: 'nature', rarity: 'rare', price: 800, image: 'assets/backgrounds/forest.jpg',  name: { en: 'Magic forest',     ar: 'الغابة السحرية', ru: 'Волшебный лес' } },
  { id: 'galaxy',  category: 'space',  rarity: 'epic', price: 1500, image: 'assets/backgrounds/galaxy.jpg',  name: { en: 'Galaxy',           ar: 'المجرة', ru: 'Галактика' } },
  { id: 'islands', category: 'gaming', rarity: 'legendary', price: 2000, image: 'assets/backgrounds/islands.jpg', name: { en: 'Floating islands', ar: 'الجزر الطائرة', ru: 'Парящие острова' } },
  { id: 'gold-veins', category: 'space', rarity: 'epic', price: 1200, image: 'assets/backgrounds/gold-veins.jpg', name: { en: 'Golden veins', ar: 'عروق ذهبية', ru: 'Золотые прожилки' } },
  { id: 'gold-waves', category: 'neon', rarity: 'rare', price: 850, image: 'assets/backgrounds/gold-waves.jpg', name: { en: 'Golden waves', ar: 'أمواج ذهبية', ru: 'Золотые волны' } },
  { id: 'gold-rain', category: 'space', rarity: 'epic', price: 1250, image: 'assets/backgrounds/gold-rain.jpg', name: { en: 'Golden rain', ar: 'المطر الذهبي', ru: 'Золотой дождь' } },
  { id: 'gold-dust', category: 'space', rarity: 'epic', price: 1100, image: 'assets/backgrounds/gold-dust.jpg', name: { en: 'Stardust', ar: 'غبار النجوم', ru: 'Звёздная пыль' } },
  { id: 'crystal-bloom', category: 'gaming', rarity: 'legendary', price: 1700, image: 'assets/backgrounds/crystal-bloom.jpg', name: { en: 'Crystal bloom', ar: 'زهرة الكريستال', ru: 'Хрустальный цветок' } },
  { id: 'pink-splash', category: 'nature', rarity: 'rare', price: 750, image: 'assets/backgrounds/pink-splash.jpg', name: { en: 'Pink tide', ar: 'المد الوردي', ru: 'Розовый прилив' } },
  { id: 'royal-marble', category: 'nature', rarity: 'legendary', price: 1850, image: 'assets/backgrounds/royal-marble.jpg', name: { en: 'Royal marble', ar: 'الرخام الملكي', ru: 'Королевский мрамор' } },
  { id: 'lightning-crystal', category: 'neon', rarity: 'rare', price: 900, image: 'assets/backgrounds/lightning-crystal.jpg', name: { en: 'Lightning crystal', ar: 'بلورة البرق', ru: 'Грозовой кристалл' } },
  { id: 'teal-burst', category: 'gaming', rarity: 'uncommon', price: 150, image: 'assets/backgrounds/teal-burst.jpg', name: { en: 'Teal burst', ar: 'انفجار فيروزي', ru: 'Бирюзовый взрыв' } },
  { id: 'storm-swirl', category: 'neon', rarity: 'epic', price: 1350, image: 'assets/backgrounds/storm-swirl.jpg', name: { en: 'Storm swirl', ar: 'دوامة العاصفة', ru: 'Вихрь бури' } },
  { id: 'digital-grid', category: 'gaming', rarity: 'uncommon', price: 150, image: 'assets/backgrounds/digital-grid.jpg', name: { en: 'Digital grid', ar: 'الشبكة الرقمية', ru: 'Цифровая сетка' } },
  { id: 'green-threads', category: 'neon', rarity: 'uncommon', price: 250, image: 'assets/backgrounds/green-threads.jpg', name: { en: 'Green threads', ar: 'خيوط خضراء', ru: 'Зелёные нити' } },
  { id: 'green-dots', category: 'neon', rarity: 'uncommon', price: 250, image: 'assets/backgrounds/green-dots.jpg', name: { en: 'Dot waves', ar: 'أمواج النقاط', ru: 'Точечные волны' } },
  { id: 'dark-rubble', category: 'gaming', rarity: 'common', price: 50, image: 'assets/backgrounds/dark-rubble.jpg', name: { en: 'Dark rubble', ar: 'حطام داكن', ru: 'Тёмные обломки' } },
  { id: 'grey-triangles', category: 'gaming', rarity: 'common', price: 80, image: 'assets/backgrounds/grey-triangles.jpg', name: { en: 'Steel triangles', ar: 'مثلثات فولاذية', ru: 'Стальные треугольники' } },
  { id: 'grey-layers', category: 'nature', rarity: 'common', price: 60, image: 'assets/backgrounds/grey-layers.jpg', name: { en: 'Grey layers', ar: 'طبقات رمادية', ru: 'Серые слои' } },
  { id: 'shadow-peaks', category: 'nature', rarity: 'rare', price: 650, image: 'assets/backgrounds/shadow-peaks.jpg', name: { en: 'Shadow peaks', ar: 'قمم الظلال', ru: 'Теневые пики' } },
  { id: 'silver-peaks', category: 'nature', rarity: 'common', price: 70, image: 'assets/backgrounds/silver-peaks.jpg', name: { en: 'Silver ridges', ar: 'المرتفعات الفضية', ru: 'Серебряные гряды' } },
  { id: 'glass-panel', category: 'gaming', rarity: 'common', price: 75, image: 'assets/backgrounds/glass-panel.jpg', name: { en: 'Glass panel', ar: 'لوح زجاجي', ru: 'Стеклянная панель' } },
  { id: 'stone-facets', category: 'gaming', rarity: 'uncommon', price: 350, image: 'assets/backgrounds/stone-facets.jpg', name: { en: 'Stone facets', ar: 'أوجه حجرية', ru: 'Каменные грани' } },
  { id: 'black-chevrons', category: 'gaming', rarity: 'uncommon', price: 400, image: 'assets/backgrounds/black-chevrons.jpg', name: { en: 'Black chevrons', ar: 'أسهم سوداء', ru: 'Чёрные шевроны' } },
  { id: 'crystal', category: 'space',  rarity: 'rare', price: null, unlockDay: 14, name: { en: 'Crystal night', ar: 'ليلة الكريستال', ru: 'Хрустальная ночь' } },
  { id: 'aurora',  category: 'nature', rarity: 'animated', price: 2500, unlockDay: 30, name: { en: 'Living aurora', ar: 'الشفق المتحرك', ru: 'Живое сияние' } }
];

// Achievements. metric + goal say what unlocks them. Keep in step with the "achievement_rules" table.
window.ACHIEVEMENTS = [
  { id: 'player',      rarity: 'common',    metric: 'games',       goal: 1,    coins: 100,   xp: 50,   icon: '🎮', en: ['Player One', 'Play your first game'],   ar: ['اللاعب الأول', 'العب أول لعبة'], ru: ['Первый игрок', 'Сыграйте в первую игру'] },
  { id: 'explorer',    rarity: 'uncommon',  metric: 'games',       goal: 3,    coins: 250,   xp: 100,  icon: '🧭', en: ['Explorer', 'Play 3 different games'],   ar: ['المستكشف', 'العب ٣ ألعاب مختلفة'], ru: ['Исследователь', 'Сыграйте в 3 разные игры'] },
  { id: 'arcade',      rarity: 'rare',      metric: 'games',       goal: 6,    coins: 600,   xp: 250,  icon: '🕹️', en: ['Arcade Master', 'Play 6 different games'], ar: ['سيد الألعاب', 'العب ٦ ألعاب مختلفة'], ru: ['Мастер аркад', 'Сыграйте в 6 разных игр'] },
  { id: 'minutes30',   rarity: 'common',    metric: 'minutes',     goal: 30,   coins: 100,   xp: 100,  icon: '⏱️', en: ['Warming Up', 'Play for 30 minutes'],    ar: ['البداية', 'العب ٣٠ دقيقة'], ru: ['Разминка', 'Играйте 30 минут'] },
  { id: 'minutes300',  rarity: 'rare',      metric: 'minutes',     goal: 300,  coins: 800,   xp: 500,  icon: '⌛', en: ['Dedicated', 'Play for 5 hours'],         ar: ['المثابر', 'العب ٥ ساعات'], ru: ['Преданный игрок', 'Играйте 5 часов'] },
  { id: 'minutes1500', rarity: 'epic',      metric: 'minutes',     goal: 1500, coins: 1750,  xp: 1500, icon: '🏅', en: ['Veteran', 'Play for 25 hours'],          ar: ['المخضرم', 'العب ٢٥ ساعة'], ru: ['Ветеран', 'Играйте 25 часов'] },
  { id: 'checkin7',    rarity: 'uncommon',  metric: 'checkins',    goal: 7,    coins: 300,   xp: 100,  icon: '📅', en: ['Regular', 'Check in 7 times'],           ar: ['المنتظم', 'سجّل حضورك ٧ مرات'], ru: ['Завсегдатай', 'Отметьтесь 7 раз'] },
  { id: 'checkin30',   rarity: 'epic',      metric: 'checkins',    goal: 30,   coins: 1500,  xp: 500,  icon: '🗓️', en: ['Loyal', 'Check in 30 times'],            ar: ['الوفي', 'سجّل حضورك ٣٠ مرة'], ru: ['Верный игрок', 'Отметьтесь 30 раз'] },
  { id: 'level5',      rarity: 'common',    metric: 'level',       goal: 5,    coins: 100,   xp: 0,    icon: '⭐', en: ['Rising', 'Reach level 5'],               ar: ['الصاعد', 'صل إلى المستوى ٥'], ru: ['Восходящая звезда', 'Достигните 5 уровня'] },
  { id: 'level10',     rarity: 'uncommon',  metric: 'level',       goal: 10,   coins: 400,   xp: 0,    icon: '🌟', en: ['Skilled', 'Reach level 10'],             ar: ['الماهر', 'صل إلى المستوى ١٠'], ru: ['Умелец', 'Достигните 10 уровня'] },
  { id: 'level25',     rarity: 'rare',      metric: 'level',       goal: 25,   coins: 1100,   xp: 0,    icon: '💫', en: ['Expert', 'Reach level 25'],              ar: ['الخبير', 'صل إلى المستوى ٢٥'], ru: ['Эксперт', 'Достигните 25 уровня'] },
  { id: 'level50',     rarity: 'epic',      metric: 'level',       goal: 50,   coins: 2500,  xp: 0,    icon: '🔮', en: ['Elite', 'Reach level 50'],               ar: ['النخبة', 'صل إلى المستوى ٥٠'], ru: ['Элита', 'Достигните 50 уровня'] },
  { id: 'level100',    rarity: 'legendary', metric: 'level',       goal: 100,  coins: 5000, xp: 0,    icon: '👑', en: ['Legend', 'Reach level 100'],             ar: ['الأسطورة', 'صل إلى المستوى ١٠٠'], ru: ['Легенда', 'Достигните 100 уровня'] },
  { id: 'collector',   rarity: 'common',    metric: 'backgrounds', goal: 1,    coins: 100,    xp: 50,   icon: '🛍️', en: ['Collector', 'Own a background'],         ar: ['جامع الخلفيات', 'امتلك خلفية'], ru: ['Коллекционер', 'Получите один фон'] },
  { id: 'collector3',  rarity: 'uncommon',  metric: 'backgrounds', goal: 3,    coins: 300,   xp: 150,  icon: '🖼️', en: ['Gallery', 'Own 3 backgrounds'],          ar: ['المعرض', 'امتلك ٣ خلفيات'], ru: ['Галерея', 'Соберите 3 фона'] },
  { id: 'night',       rarity: 'common',    metric: 'manual',      goal: 1,    coins: 50,    xp: 20,   icon: '🌙', en: ['Night Owl', 'Try the dark theme'],       ar: ['بومة الليل', 'جرّب المظهر الداكن'], ru: ['Ночная сова', 'Включите тёмную тему'] },
  { id: 'polyglot',    rarity: 'common',    metric: 'manual',      goal: 1,    coins: 50,    xp: 20,   icon: '🌍', en: ['Two Languages', 'Switch the language'],  ar: ['لغتان', 'غيّر اللغة'], ru: ['Полиглот', 'Смените язык'] },
  // The secret one: its name arrives from the database only after it is unlocked.
  { id: 'grandmaster', rarity: 'ss',        metric: 'master',      goal: 1,    coins: 5000, xp: 0,    icon: '🏆', en: ['???', 'Secret achievement'],             ar: ['???', 'إنجاز سري'], ru: ['???', 'Секретное достижение'] }
];

// Challenges pay XP only. Daily 20-100, weekly 100-300, monthly 200-500.
// Keep in step with the "challenge_rules" table.
window.CHALLENGES = [
  { id: 'd_play1', period: 'daily', metric: 'minutes', goal: 1, xp: 20, en: 'Play for 1 minute', ar: 'العب لمدة دقيقة', ru: 'Сыграйте 1 минуту' },
  { id: 'd_play15', period: 'daily', metric: 'minutes', goal: 15, xp: 60, en: 'Play for 15 minutes', ar: 'العب ١٥ دقيقة', ru: 'Играйте 15 минут' },
  { id: 'd_play30', period: 'daily', metric: 'minutes', goal: 30, xp: 100, en: 'Play for 30 minutes', ar: 'العب ٣٠ دقيقة', ru: 'Играйте 30 минут' },
  { id: 'w_days3', period: 'weekly', metric: 'days', goal: 3, xp: 100, en: 'Play on 3 days', ar: 'العب في ٣ أيام', ru: 'Играйте 3 дня' },
  { id: 'w_days5', period: 'weekly', metric: 'days', goal: 5, xp: 200, en: 'Play on 5 days', ar: 'العب في ٥ أيام', ru: 'Играйте 5 дней' },
  { id: 'w_play120', period: 'weekly', metric: 'minutes', goal: 120, xp: 300, en: 'Play for 2 hours', ar: 'العب ساعتين', ru: 'Играйте 2 часа' },
  { id: 'm_days10', period: 'monthly', metric: 'days', goal: 10, xp: 200, en: 'Play on 10 days', ar: 'العب في ١٠ أيام', ru: 'Играйте 10 дней' },
  { id: 'm_days20', period: 'monthly', metric: 'days', goal: 20, xp: 350, en: 'Play on 20 days', ar: 'العب في ٢٠ يوماً', ru: 'Играйте 20 дней' },
  { id: 'm_play600', period: 'monthly', metric: 'minutes', goal: 600, xp: 500, en: 'Play for 10 hours', ar: 'العب ١٠ ساعات', ru: 'Играйте 10 часов' }
];

// Top-up prices shown in the window. The real amounts are credited from the "coin_packages" table.
window.COIN_PACKAGES = [
  { amount: 10,  currency: 'EGP', coins: 100 },
  { amount: 25,  currency: 'EGP', coins: 300 },
  { amount: 50,  currency: 'EGP', coins: 700 },
  { amount: 100, currency: 'EGP', coins: 1500 }
];
