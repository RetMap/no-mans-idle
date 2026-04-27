/* ═══════════════════════════════════════════════════════════════
   NO MAN'S IDLE — GAME LOGIC
   A WW1-themed idle strategy game
   ═══════════════════════════════════════════════════════════════ */

'use strict';

// ════════════════════════════════════════════════════════════════
// FORMATTERS
// ════════════════════════════════════════════════════════════════
function fmt(n) {
  if (!isFinite(n) || n < 0) return '0';
  if (n >= 1e15) return (n / 1e15).toFixed(2) + 'Qa';
  if (n >= 1e12) return (n / 1e12).toFixed(2) + 'T';
  if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K';
  return Math.floor(n).toLocaleString();
}

function fmtRate(n) {
  if (!isFinite(n) || n <= 0) return '0/s';
  if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M/s';
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K/s';
  if (n >= 10) return Math.floor(n) + '/s';
  if (n >= 1) return n.toFixed(1) + '/s';
  return n.toFixed(2) + '/s';
}

function fmtTime(sec) {
  if (sec < 60) return Math.ceil(sec) + 's';
  if (sec < 3600) return Math.ceil(sec / 60) + 'm';
  if (sec < 86400) return (sec / 3600).toFixed(1) + 'h';
  return (sec / 86400).toFixed(1) + 'd';
}

// ════════════════════════════════════════════════════════════════
// GAME DATA — UNITS
// ════════════════════════════════════════════════════════════════
const UNITS = [
  {
    id: 'infantry', name: 'Infantry Battalion', icon: '⚔️',
    costRes: 'mp', baseCost: 15, mult: 1.15, minCh: 1,
    desc: 'The backbone of the BEF. Generates Manpower passively.',
    note: 'The BEF numbered just 100,000 "Old Contemptibles" in August 1914.',
    produces: 'manpower', baseRate: 1
  },
  {
    id: 'artillery', name: 'Field Artillery Battery', icon: '💣',
    costRes: 'mat', baseCost: 80, mult: 1.15, minCh: 1,
    desc: 'Royal Field Artillery. Generates Materiel from shell production.',
    note: 'Artillery caused approximately 60% of all WWI casualties.',
    produces: 'materiel', baseRate: 0.8
  },
  {
    id: 'engineers', name: 'Royal Engineers', icon: '🔧',
    costRes: 'mat', baseCost: 200, mult: 1.18, minCh: 2,
    desc: 'Sappers and tunnellers. Strong Materiel generation.',
    note: 'RE tunnelling companies dug over 8 miles beneath no man\'s land.',
    produces: 'materiel', baseRate: 2.5
  },
  {
    id: 'rfc', name: 'Royal Flying Corps', icon: '✈️',
    costRes: 'mat', baseCost: 500, mult: 1.20, minCh: 2,
    desc: 'Aerial reconnaissance. Generates Intelligence.',
    note: 'The RFC grew from 63 aircraft in 1914 to over 3,300 by 1918.',
    produces: 'intelligence', baseRate: 1.5
  },
  {
    id: 'tanks', name: 'Tank Corps', icon: '🚜',
    costRes: 'mat', baseCost: 2200, mult: 1.16, minCh: 3,
    desc: 'Mass shock assault. Massive Manpower output.',
    note: 'The Mark I tank debuted at Flers-Courcelette, 15 September 1916.',
    produces: 'manpower', baseRate: 12
  },
  {
    id: 'naval', name: 'Naval Squadron', icon: '⚓',
    costRes: 'medals', baseCost: 5, mult: 1.30, minCh: 3,
    desc: 'The Grand Fleet. Massive Materiel output via blockade.',
    note: 'The Grand Fleet\'s blockade strangled Germany\'s war economy by 1918.',
    produces: 'materiel', baseRate: 8
  }
];

// ════════════════════════════════════════════════════════════════
// GAME DATA — GENERALS
// ════════════════════════════════════════════════════════════════
const GENERALS = [
  {
    id: 'haig', name: 'Sir Douglas Haig', rank: 'Field Marshal · BEF C-in-C',
    icon: '🎖️', cost: 3, minCh: 1,
    effect: '+15% Manpower production. Automates assault orders.',
    quote: '"Every position must be held to the last man."',
    bonuses: { manMult: 0.15, autoAssault: true }
  },
  {
    id: 'plumer', name: 'Sir Herbert Plumer', rank: 'General · Second Army',
    icon: '🏅', cost: 8, minCh: 2,
    effect: '+25% Materiel production. Unit costs reduced by 15%.',
    quote: '"Trust in God — and dig deep."',
    bonuses: { matMult: 0.25, costReduce: 0.15 }
  },
  {
    id: 'allenby', name: 'Edmund Allenby', rank: 'General · Egyptian Expeditionary Force',
    icon: '🌟', cost: 18, minCh: 3,
    effect: '+60% Tank Corps output. +20% Intelligence generation.',
    quote: '"Allenby never lost a battle, never retreated, never had a reverse."',
    bonuses: { tankMult: 0.60, intelMult: 0.20 }
  },
  {
    id: 'foch', name: 'Ferdinand Foch', rank: 'Maréchal · Supreme Allied Commander',
    icon: '⭐', cost: 40, minCh: 4,
    effect: '+30% to ALL production. +35% battle progress speed.',
    quote: '"My centre is giving way, my right is in retreat; situation excellent. I shall attack."',
    bonuses: { allMult: 0.30, battleMult: 0.35 }
  }
];

// ════════════════════════════════════════════════════════════════
// GAME DATA — RESEARCH TREE
// ════════════════════════════════════════════════════════════════
const RESEARCH = [
  {
    id: 'creeping', name: 'Creeping Barrage', icon: '💥',
    minCh: 1, needs: [],
    cost: { mat: 200 },
    desc: '+25% Manpower. Artillery lifts ahead of advancing infantry.',
    bonus: { manMult: 0.25 }
  },
  {
    id: 'lewis', name: 'Lewis Gun Sections', icon: '🔫',
    minCh: 1, needs: [],
    cost: { mat: 450 },
    desc: '+25% Infantry Battalion output. Light MGs at section level.',
    bonus: { infMult: 0.25 }
  },
  {
    id: 'counter', name: 'Counter-Battery Fire', icon: '🎯',
    minCh: 2, needs: ['creeping'],
    cost: { mat: 900, intel: 50 },
    desc: '+30% Artillery output. Sound ranging locates enemy guns.',
    bonus: { artMult: 0.30 }
  },
  {
    id: 'tunnel', name: 'Tunnelling Companies', icon: '⛏️',
    minCh: 2, needs: ['lewis'],
    cost: { mat: 1200 },
    desc: '+50% Royal Engineer output. Mines beneath enemy lines.',
    bonus: { engMult: 0.50 }
  },
  {
    id: 'aerial', name: 'Aerial Reconnaissance', icon: '🔭',
    minCh: 2, needs: ['counter'],
    cost: { mat: 2000, intel: 200 },
    desc: '+60% RFC output. Photo-mapping of enemy positions.',
    bonus: { rfcMult: 0.60 }
  },
  {
    id: 'tanktac', name: 'Tank Breakthrough Tactics', icon: '⚙️',
    minCh: 3, needs: ['aerial', 'tunnel'],
    cost: { mat: 8000, intel: 500 },
    desc: '+70% Tank Corps output. Cambrai-style mass assault.',
    bonus: { tankMult: 0.70 }
  },
  {
    id: 'room40', name: 'Room 40 — Signals Intelligence', icon: '📡',
    minCh: 3, needs: ['aerial'],
    cost: { mat: 6000, intel: 800 },
    desc: '+50% battle progress rate. Naval intelligence cracks codes.',
    bonus: { battleMult: 0.50 }
  },
  {
    id: 'combined', name: 'Combined Arms Doctrine', icon: '🏆',
    minCh: 4, needs: ['tanktac', 'room40'],
    cost: { mat: 35000, intel: 3500 },
    desc: '+40% to ALL production. The 1918 way of war.',
    bonus: { allMult: 0.40 }
  }
];

// ════════════════════════════════════════════════════════════════
// GAME DATA — CHAPTERS & BATTLES
// ════════════════════════════════════════════════════════════════
const CHAPTERS = [
  {
    id: 1, name: 'CHAPTER I', title: 'The War of Movement', year: '1914',
    desc: 'August–December 1914. The German advance through Belgium. The BEF lands in France. The race to the sea ends in the birth of trench warfare.',
    medal: 5,
    battles: [
      {
        name: 'Battle of Mons', date: '23 AUG 1914', req: 800,
        desc: 'First BEF engagement. 70,000 British vs 160,000 Germans. A fighting retreat becomes the legendary "Miracle of Mons".'
      },
      {
        name: 'First Battle of the Marne', date: '5–12 SEP 1914', req: 4500,
        desc: 'The decisive counterattack that halted the German advance on Paris. Paris taxis carried 6,000 troops to the front line.'
      },
      {
        name: 'First Battle of Ypres', date: 'OCT–NOV 1914', req: 18000,
        desc: 'The last mobile campaign of 1914. Both sides dig in. The trench line now stretches from the sea to Switzerland.'
      }
    ]
  },
  {
    id: 2, name: 'CHAPTER II', title: 'Into the Mud', year: '1915',
    desc: 'January–December 1915. Stalemate deepens. Poison gas is unleashed for the first time. The Gallipoli disaster costs 500,000 Allied casualties.',
    medal: 12,
    battles: [
      {
        name: 'Battle of Neuve Chapelle', date: '10–13 MAR 1915', req: 60000,
        desc: 'Britain\'s first deliberate offensive. A new artillery technique achieves breakthrough — but reserves are too slow to exploit it.'
      },
      {
        name: 'Second Battle of Ypres', date: '22 APR – 25 MAY 1915', req: 220000,
        desc: 'First large-scale use of poison gas. 168 tons of chlorine. A 6km gap torn in the Allied line — then lost through hesitation.'
      },
      {
        name: 'Gallipoli Campaign', date: '25 APR – 20 DEC 1915', req: 850000,
        desc: 'An ill-fated amphibious assault on Ottoman Turkey. 500,000 casualties. The campaign that forged the ANZAC legend.'
      }
    ]
  },
  {
    id: 3, name: 'CHAPTER III', title: 'The Grinding Year', year: '1916',
    desc: 'February–December 1916. The bloodiest year of the war. Verdun grinds for ten months. The Somme — 57,470 British casualties on Day 1. Then tanks arrive.',
    medal: 25,
    battles: [
      {
        name: 'Battle of Verdun', date: '21 FEB – 18 DEC 1916', req: 3500000,
        desc: 'The longest battle in modern history. 300 days. 700,000 casualties. Designed to "bleed France white" — it bled both sides dry.'
      },
      {
        name: 'Battle of the Somme', date: '1 JUL – 18 NOV 1916', req: 14000000,
        desc: '57,470 British casualties on Day 1 — the worst in British military history. Over 1 million total. The first tanks roll forward.'
      },
      {
        name: 'Battle of Jutland', date: '31 MAY – 1 JUN 1916', req: 50000000,
        desc: 'Largest naval battle of WWI. 250 ships. 100,000 men. 8,645 killed. "The German fleet assaulted its jailer — but is still in jail."'
      }
    ]
  },
  {
    id: 4, name: 'CHAPTER IV', title: 'War in the Air', year: '1917',
    desc: '1917. Vimy Ridge falls to Canada. America enters the war. Russia collapses. The RFC fights for aerial supremacy. Crisis and turning points across all fronts.',
    medal: 60,
    battles: [
      {
        name: 'Battle of Vimy Ridge', date: '9–12 APR 1917', req: 180000000,
        desc: '"Canada\'s Easter gift to France." The Canadian Corps captures in hours what others failed to take in years. A masterpiece of planning.'
      },
      {
        name: 'Nivelle Offensive & Mutinies', date: 'APR – MAY 1917', req: 700000000,
        desc: 'Nivelle promises to end the war in 48 hours. 1.2 million men attack. The offensive collapses. French Army mutinies follow.'
      },
      {
        name: 'USA Enters the War', date: '6 APR 1917', req: 2500000000,
        desc: '"The world must be made safe for democracy." The AEF mobilises. Germany\'s gamble on unrestricted submarine warfare has backfired.'
      }
    ]
  },
  {
    id: 5, name: 'CHAPTER V', title: 'The Road to Armistice', year: '1917–1918',
    desc: 'Passchendaele. Cambrai. The Spring Offensive. Then Amiens — the "Black Day of the German Army." The Hundred Days. November 11th, 11:00am.',
    medal: 150,
    battles: [
      {
        name: 'Third Ypres (Passchendaele)', date: '31 JUL – 10 NOV 1917', req: 9000000000,
        desc: 'Four months in the Flanders mud. 487,000 casualties for a gain of 8km. Men and horses drowned in shell craters. Attrition made flesh.'
      },
      {
        name: 'Battle of Amiens', date: '8–12 AUG 1918', req: 40000000000,
        desc: '"The Black Day of the German Army." 580 tanks. Allied forces advance over 7 miles on Day 1 — one of the largest advances of the war.'
      },
      {
        name: 'The Armistice', date: '11 NOV 1918 · 11:00', req: 150000000000,
        desc: 'The guns finally fall silent. 20 million dead. 40 million casualties. The Great War is over. The world will never be the same.'
      }
    ]
  }
];

// ════════════════════════════════════════════════════════════════
// GAME DATA — ACHIEVEMENTS
// ════════════════════════════════════════════════════════════════
const ACHIEVEMENTS = [
  { id: 'a1',  icon: '🎖️', name: 'For King and Country', desc: 'Enlist your first Infantry Battalion.', check: s => (s.uc.infantry || 0) >= 1 },
  { id: 'a2',  icon: '⚔️', name: 'The Old Contemptibles', desc: 'Command 10 Infantry Battalions.', check: s => (s.uc.infantry || 0) >= 10 },
  { id: 'a3',  icon: '💣', name: 'Queen of Battle', desc: 'Deploy your first Artillery Battery.', check: s => (s.uc.artillery || 0) >= 1 },
  { id: 'a4',  icon: '🗂️', name: 'Command Structure', desc: 'Appoint your first General.', check: s => Object.values(s.gen).some(Boolean) },
  { id: 'a5',  icon: '🔥', name: 'Into the Fire', desc: 'Win your first battle.', check: s => s.wonB.length >= 1 },
  { id: 'a6',  icon: '🏅', name: 'The Line Holds', desc: 'Complete Chapter I.', check: s => s.doneC.includes(1) },
  { id: 'a7',  icon: '🔬', name: 'The Science of War', desc: 'Complete your first research project.', check: s => s.doneR.length >= 1 },
  { id: 'a8',  icon: '🚜', name: 'Steel Beasts', desc: 'Deploy your first Tank Corps unit.', check: s => (s.uc.tanks || 0) >= 1 },
  { id: 'a9',  icon: '👥', name: 'A Million Men', desc: 'Generate 1,000,000 total Manpower.', check: s => s.totMP >= 1000000 },
  { id: 'a10', icon: '💥', name: 'The Somme', desc: 'Win the Battle of the Somme.', check: s => s.wonB.includes('Battle of the Somme') },
  { id: 'a11', icon: '⭐', name: 'Supreme Command', desc: 'Appoint all four Generals.', check: s => Object.values(s.gen).filter(Boolean).length >= 4 },
  { id: 'a12', icon: '🕊️', name: 'At the Armistice', desc: 'Complete a full prestige run.', check: s => s.prestige >= 1 },
  { id: 'a13', icon: '🎓', name: 'Total Doctrine', desc: 'Complete every research project.', check: s => s.doneR.length >= RESEARCH.length },
  { id: 'a14', icon: '🌍', name: 'Lest We Forget', desc: 'Complete all 5 chapters of the war.', check: s => s.doneC.length >= 5 }
];

// ════════════════════════════════════════════════════════════════
// GAME STATE
// ════════════════════════════════════════════════════════════════
const SAVE_KEY = 'noMansIdle_v1';
const TICK_MS = 100;
const OFFLINE_CAP_HOURS = 8;
const ASSAULT_CD_MS = 800;

let G = null;     // game state
let UI = {        // UI state (not saved)
  tab: 'front',
  toastTimer: null,
  saveTimer: 0,
  unsavedChanges: false,
};

function newGame(prestige = 0, prevAch = []) {
  return {
    mp: 50, mat: 0, intel: 0, medals: 0,
    totMP: 50, totMat: 0, totIntel: 0,
    uc: {},
    gen: { haig: false, plumer: false, allenby: false, foch: false },
    doneR: [],
    wonB: [],
    doneC: [],
    chapter: 1,
    bIdx: 0,
    bProg: 0,
    ach: prevAch,
    prestige: prestige,
    lastTick: Date.now(),
    assaultCDUntil: 0,
    prestigeAvailable: false,
    gameComplete: false
  };
}

// ════════════════════════════════════════════════════════════════
// PRODUCTION CALCULATION
// ════════════════════════════════════════════════════════════════
function calcProduction(g) {
  const R = id => g.doneR.includes(id);

  // Multipliers
  let manMult  = 1 + (R('creeping') ? 0.25 : 0);
  let infMult  = 1 + (R('lewis') ? 0.25 : 0);
  let artMult  = 1 + (R('counter') ? 0.30 : 0);
  let engMult  = 1 + (R('tunnel') ? 0.50 : 0);
  let rfcMult  = 1 + (R('aerial') ? 0.60 : 0);
  let tankMult = 1 + (R('tanktac') ? 0.70 : 0);
  let battleMult = 1 + (R('room40') ? 0.50 : 0);
  let allMult  = 1 + (R('combined') ? 0.40 : 0);
  let intelMult = 1;

  // General bonuses
  if (g.gen.haig)    { manMult += 0.15; }
  if (g.gen.plumer)  { artMult += 0.25; engMult += 0.25; }
  if (g.gen.allenby) { tankMult += 0.60; intelMult += 0.20; }
  if (g.gen.foch)    { allMult += 0.30; battleMult += 0.35; }

  // Prestige multiplier
  const pBonus = 1 + g.prestige * 0.30;

  // Per-unit production
  const inf  = (g.uc.infantry  || 0) * 1   * infMult;
  const art  = (g.uc.artillery || 0) * 0.8 * artMult;
  const eng  = (g.uc.engineers || 0) * 2.5 * engMult;
  const rfc  = (g.uc.rfc       || 0) * 1.5 * rfcMult;
  const tank = (g.uc.tanks     || 0) * 12  * tankMult;
  const nav  = (g.uc.naval     || 0) * 8;

  const manpower = (inf + tank) * manMult * allMult * pBonus;
  const materiel = (art + eng + nav) * allMult * pBonus;
  const intelligence = rfc * intelMult * allMult * pBonus;
  const battleRate = (manpower + materiel * 0.5 + intelligence * 0.3) * battleMult;

  return { manpower, materiel, intelligence, battleRate };
}

function unitCost(unit, count, gen) {
  const base = unit.baseCost * Math.pow(unit.mult, count);
  const reduce = gen.plumer ? 0.15 : 0;
  return Math.ceil(base * (1 - reduce));
}

function canAfford(cost, g) {
  for (const k in cost) if ((g[k] || 0) < cost[k]) return false;
  return true;
}

// ════════════════════════════════════════════════════════════════
// GAME ACTIONS
// ════════════════════════════════════════════════════════════════
function buyUnit(unitId) {
  const unit = UNITS.find(u => u.id === unitId);
  if (!unit || G.chapter < unit.minCh) return;
  const count = G.uc[unitId] || 0;
  const cost = unitCost(unit, count, G.gen);
  if (G[unit.costRes] < cost) return;
  G[unit.costRes] -= cost;
  G.uc[unitId] = count + 1;
  flashRes(unit.costRes);
  UI.unsavedChanges = true;
  render();
}

function hireGeneral(genId) {
  const gen = GENERALS.find(g => g.id === genId);
  if (!gen || G.gen[genId]) return;
  if (G.chapter < gen.minCh || G.medals < gen.cost) return;
  G.medals -= gen.cost;
  G.gen[genId] = true;
  flashRes('medals');
  toast('chapter', 'GENERAL APPOINTED', `${gen.name} takes command. ${gen.effect}`);
  UI.unsavedChanges = true;
  render();
}

function buyResearch(resId) {
  const r = RESEARCH.find(x => x.id === resId);
  if (!r || G.doneR.includes(resId)) return;
  if (G.chapter < r.minCh) return;
  if (!r.needs.every(n => G.doneR.includes(n))) return;
  if (!canAfford(r.cost, G)) return;
  for (const k in r.cost) G[k] -= r.cost[k];
  G.doneR.push(resId);
  toast('research', 'RESEARCH COMPLETE', `${r.name}. ${r.desc}`);
  UI.unsavedChanges = true;
  render();
}

function orderAssault() {
  if (G.gameComplete) return;
  const now = Date.now();
  if (now < G.assaultCDUntil) return;
  G.assaultCDUntil = now + ASSAULT_CD_MS;
  // Assault gives a flat bonus equivalent to 2s of battle progress
  const prod = calcProduction(G);
  const bonus = Math.max(20, prod.battleRate * 2);
  G.bProg += bonus;
  spawnAssaultIcon();
  UI.unsavedChanges = true;
  checkBattleComplete();
  render();
}

function checkBattleComplete() {
  if (G.gameComplete) return;
  const ch = CHAPTERS[G.chapter - 1];
  if (!ch) return;
  const battle = ch.battles[G.bIdx];
  if (!battle) return;

  if (G.bProg >= battle.req) {
    G.bProg = 0;
    G.wonB.push(battle.name);
    G.medals += Math.ceil(ch.medal / 3);
    toast('battle', 'BATTLE WON', `${battle.name} secured. +${Math.ceil(ch.medal / 3)} medals.`);

    if (G.bIdx >= ch.battles.length - 1) {
      // Chapter complete
      G.doneC.push(ch.id);
      G.medals += ch.medal;
      G.bIdx = 0;

      if (G.chapter >= CHAPTERS.length) {
        G.gameComplete = true;
        G.prestigeAvailable = true;
        toast('chapter', 'THE WAR IS WON', 'You have led the Allies to victory. The Armistice awaits...');
      } else {
        G.chapter++;
        toast('chapter', `${CHAPTERS[G.chapter - 1].name} BEGINS`, `${CHAPTERS[G.chapter - 1].title} (${CHAPTERS[G.chapter - 1].year})`);
      }
    } else {
      G.bIdx++;
    }
  }
}

function checkAchievements() {
  for (const a of ACHIEVEMENTS) {
    if (G.ach.includes(a.id)) continue;
    if (a.check(G)) {
      G.ach.push(a.id);
      toast('achievement', 'ACHIEVEMENT UNLOCKED', `${a.icon} ${a.name}`);
    }
  }
}

// ════════════════════════════════════════════════════════════════
// PRESTIGE SYSTEM
// ════════════════════════════════════════════════════════════════
function openPrestigeModal() {
  if (!G.prestigeAvailable) return;
  const body = document.getElementById('prestigeBody');
  const next = G.prestige + 1;
  const bonusPct = Math.round((1 + next * 0.30 - 1) * 100);
  body.innerHTML = `
    <p class="modal-text" style="margin-bottom:14px;">
      <em>Eleven o'clock, eleven days, eleven months. The guns fall silent across the front.</em>
    </p>
    <p class="modal-text" style="margin-bottom:18px;">
      Sign the Armistice to begin a new campaign with permanent advantages from your hard-won experience.
    </p>
    <div class="condition-row">
      <div class="condition-name">⭐ ALLIED COMMAND EXPERIENCE</div>
      <div class="condition-desc">+${bonusPct}% to ALL resource production permanently.</div>
    </div>
    <div class="condition-row">
      <div class="condition-name">🎖️ DECORATIONS RETAINED</div>
      <div class="condition-desc">Your ${G.ach.length} achievements carry forward — ${ACHIEVEMENTS.length - G.ach.length} more await.</div>
    </div>
    <div class="condition-row">
      <div class="condition-name">⚠️ THE COST</div>
      <div class="condition-desc">All units, resources, generals, and research will be reset. The campaign restarts from August 1914.</div>
    </div>
  `;
  openModal('prestigeModal');
}

function executePrestige() {
  closeModal('prestigeModal');
  const newPrestige = G.prestige + 1;
  const keepAch = [...G.ach];
  G = newGame(newPrestige, keepAch);
  saveGame();
  toast('chapter', 'A NEW CAMPAIGN BEGINS', `Prestige Level ${newPrestige}. The Allies remember.`);
  render();
}

// ════════════════════════════════════════════════════════════════
// SAVE / LOAD
// ════════════════════════════════════════════════════════════════
function saveGame() {
  try {
    G.lastTick = Date.now();
    localStorage.setItem(SAVE_KEY, JSON.stringify(G));
    UI.unsavedChanges = false;
  } catch (e) { console.warn('Save failed:', e); }
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const loaded = JSON.parse(raw);
    // Migrate / fill defaults
    const blank = newGame();
    for (const k in blank) if (loaded[k] === undefined) loaded[k] = blank[k];
    return loaded;
  } catch (e) { console.warn('Load failed:', e); return null; }
}

function processOffline(g) {
  const now = Date.now();
  const elapsed = Math.max(0, (now - g.lastTick) / 1000);
  const cap = OFFLINE_CAP_HOURS * 3600;
  const actualSec = Math.min(elapsed, cap);
  const wasCapped = elapsed > cap;

  if (actualSec < 30) return null;  // Don't show notice for short away time

  // Apply production
  const prod = calcProduction(g);
  const mp = prod.manpower * actualSec;
  const mat = prod.materiel * actualSec;
  const intel = prod.intelligence * actualSec;

  g.mp += mp; g.totMP += mp;
  g.mat += mat; g.totMat += mat;
  g.intel += intel; g.totIntel += intel;

  // Apply battle progress (partial — 50% offline efficiency for battles)
  if (!g.gameComplete) {
    g.bProg += prod.battleRate * actualSec * 0.5;
  }

  return { elapsed, actualSec, wasCapped, mp, mat, intel };
}

function showOfflineModal(report) {
  const body = document.getElementById('welcomeBody');
  const title = document.getElementById('welcomeTitle');
  title.textContent = 'Field Dispatch';

  let html = `<p class="modal-text" style="margin-bottom:14px;">
    <em>Commander, your forces have been active in your absence for ${fmtTime(report.elapsed)}.</em>
  </p>`;

  if (report.wasCapped) {
    html += `<div class="modal-section" style="padding:10px;background:rgba(168,48,48,0.1);border:1px solid var(--red);border-radius:3px;margin-bottom:12px;">
      <div style="font-family:var(--mono);font-size:10px;color:var(--red);letter-spacing:1.5px;">⚠ SUPPLY CAP REACHED</div>
      <div style="font-size:11px;color:var(--text-dim);margin-top:4px;">Production has been at full capacity for the maximum ${OFFLINE_CAP_HOURS} hours. The depots are full, Commander.</div>
    </div>`;
  }

  html += `<div class="modal-label">RESOURCES ACCUMULATED</div>`;
  if (report.mp > 0) html += `<div style="margin:4px 0;">⚔️ Manpower: <strong style="color:var(--gold);">${fmt(report.mp)}</strong></div>`;
  if (report.mat > 0) html += `<div style="margin:4px 0;">🔧 Materiel: <strong style="color:var(--gold);">${fmt(report.mat)}</strong></div>`;
  if (report.intel > 0) html += `<div style="margin:4px 0;">🔭 Intelligence: <strong style="color:var(--gold);">${fmt(report.intel)}</strong></div>`;
  if (report.mp + report.mat + report.intel === 0) html += `<div style="color:var(--text-dim);font-style:italic;">The front was quiet. Train more units to generate resources while away.</div>`;

  body.innerHTML = html;
  openModal('welcomeModal');
}

function exportSave() {
  saveGame();
  const data = btoa(JSON.stringify(G));
  navigator.clipboard.writeText(data).then(() => {
    toast('chapter', 'SAVE EXPORTED', 'Save string copied to clipboard.');
  }).catch(() => {
    prompt('Copy this save string:', data);
  });
}

function importSavePrompt() {
  const data = prompt('Paste save string:');
  if (!data) return;
  try {
    const decoded = JSON.parse(atob(data.trim()));
    if (typeof decoded.mp !== 'number') throw new Error('Invalid save');
    G = decoded;
    saveGame();
    closeModal('settingsModal');
    toast('chapter', 'SAVE IMPORTED', 'Game state restored from save string.');
    render();
  } catch (e) {
    toast('warning', 'IMPORT FAILED', 'Save string is invalid or corrupted.');
  }
}

function confirmReset() {
  if (confirm('Reset ALL progress? This cannot be undone.')) {
    localStorage.removeItem(SAVE_KEY);
    G = newGame();
    closeModal('settingsModal');
    toast('warning', 'PROGRESS RESET', 'Starting from August 1914.');
    render();
  }
}

// ════════════════════════════════════════════════════════════════
// GAME LOOP
// ════════════════════════════════════════════════════════════════
function tick() {
  if (!G) return;
  const now = Date.now();
  const dt = Math.min(1, (now - (G.lastTick || now)) / 1000);
  G.lastTick = now;

  const prod = calcProduction(G);

  // Resources
  const dMP = prod.manpower * dt;
  const dMat = prod.materiel * dt;
  const dIntel = prod.intelligence * dt;

  G.mp += dMP;       G.totMP += dMP;
  G.mat += dMat;     G.totMat += dMat;
  G.intel += dIntel; G.totIntel += dIntel;

  // Battle progress
  if (!G.gameComplete) {
    G.bProg += prod.battleRate * dt;
    // Auto-assault from Haig
    if (G.gen.haig && now >= G.assaultCDUntil) {
      G.assaultCDUntil = now + ASSAULT_CD_MS * 1.5;
      G.bProg += Math.max(15, prod.battleRate * 1.5);
    }
    checkBattleComplete();
  }

  checkAchievements();

  // Render light update
  if (UI.frameSkip === undefined) UI.frameSkip = 0;
  UI.frameSkip++;
  if (UI.frameSkip >= 5) { // Render at ~2fps for full UI to save performance
    UI.frameSkip = 0;
    renderLive();
  }

  // Auto-save every 15 seconds
  UI.saveTimer += TICK_MS;
  if (UI.saveTimer >= 15000) {
    UI.saveTimer = 0;
    if (UI.unsavedChanges) saveGame();
  }
}

// ════════════════════════════════════════════════════════════════
// RENDERING
// ════════════════════════════════════════════════════════════════
function render() {
  renderHeader();
  renderResbar();
  renderTabs();
  renderMain();
}

function renderLive() {
  // Lightweight render — only updates resource amounts and current view
  renderResbar();
  if (UI.tab === 'front') renderFront();
}

function renderHeader() {
  const ch = CHAPTERS[G.chapter - 1];
  const chapterBadge = document.getElementById('chapterBadge');
  if (G.gameComplete) {
    chapterBadge.textContent = '★ ARMISTICE ★';
    chapterBadge.style.color = 'var(--gold-bright)';
  } else if (ch) {
    chapterBadge.innerHTML = `${ch.name} · BATTLE ${G.bIdx + 1}/${ch.battles.length}`;
    chapterBadge.style.color = 'var(--text-dim)';
  }
  const pbadge = document.getElementById('prestigeBadge');
  if (G.prestige > 0) {
    pbadge.style.display = 'block';
    pbadge.innerHTML = `⭐ PRESTIGE ${G.prestige}`;
  } else {
    pbadge.style.display = 'none';
  }
}

function renderResbar() {
  const prod = calcProduction(G);
  const bar = document.getElementById('resbar');
  const items = [
    { k: 'mp',     icon: '⚔️',  label: 'MANPOWER', rate: prod.manpower, color: 'var(--gold)' },
    { k: 'mat',    icon: '🔧',  label: 'MATERIEL', rate: prod.materiel, color: '#a8c4a0' },
    { k: 'intel',  icon: '🔭',  label: 'INTEL',    rate: prod.intelligence, color: '#7ab5d4' },
    { k: 'medals', icon: '🏅',  label: 'MEDALS',   rate: null, color: '#d4af37' },
  ];
  bar.innerHTML = items.map(it => `
    <div class="res-card" id="res-${it.k}" title="${it.label}">
      <span class="res-icon">${it.icon}</span>
      <div class="res-data">
        <div class="res-amount" style="color:${it.color};">${fmt(G[it.k])}</div>
        ${it.rate !== null && it.rate > 0 ? `<div class="res-rate">+${fmtRate(it.rate)}</div>` : ''}
      </div>
    </div>
  `).join('');
}

function flashRes(key) {
  const el = document.getElementById('res-' + key);
  if (!el) return;
  el.classList.remove('flash');
  void el.offsetWidth;
  el.classList.add('flash');
}

function renderTabs() {
  const newAch = ACHIEVEMENTS.length - G.ach.length;
  const tabs = [
    { id: 'front',    icon: '🗺️', label: 'FRONT' },
    { id: 'units',    icon: '⚔️', label: 'UNITS' },
    { id: 'generals', icon: '🎖️', label: 'STAFF' },
    { id: 'research', icon: '🔬', label: 'RESEARCH' },
    { id: 'history',  icon: '📜', label: 'HISTORY' }
  ];
  const nav = document.getElementById('tabnav');
  nav.innerHTML = tabs.map(t => `
    <button class="tab ${UI.tab === t.id ? 'active' : ''}" data-tab="${t.id}">
      <span class="tab-icon">${t.icon}</span>${t.label}
    </button>
  `).join('');
  nav.querySelectorAll('.tab').forEach(b => {
    b.onclick = () => { UI.tab = b.dataset.tab; render(); };
  });
}

function renderMain() {
  if (UI.tab === 'front') renderFront();
  else if (UI.tab === 'units') renderUnits();
  else if (UI.tab === 'generals') renderGenerals();
  else if (UI.tab === 'research') renderResearch();
  else if (UI.tab === 'history') renderHistory();
}

// ── FRONT VIEW ─────────────────────────────────────────────────
function renderFront() {
  const main = document.getElementById('mainView');

  if (G.gameComplete) {
    if (G.prestigeAvailable) {
      main.innerHTML = `
        <div class="prestige-cta">
          <h3>★ THE GREAT WAR HAS ENDED ★</h3>
          <p style="color:var(--text);font-size:12px;line-height:1.6;margin-bottom:14px;">
            <em>The guns have fallen silent. You have led the Allies to victory across all five chapters of the war.</em>
          </p>
          <button class="btn btn-primary btn-large" onclick="openPrestigeModal()">SIGN THE ARMISTICE →</button>
        </div>
        <div class="card">
          <div class="card-header"><span class="card-title">⚱ Hall of Remembrance</span></div>
          <p style="font-size:13px;line-height:1.7;color:var(--text-dim);font-style:italic;">
            "They shall grow not old, as we that are left grow old. Age shall not weary them, nor the years condemn. At the going down of the sun and in the morning, we will remember them."
          </p>
          <p style="font-family:var(--mono);font-size:10px;color:var(--gold-dim);text-align:right;margin-top:10px;letter-spacing:1px;">
            — LAURENCE BINYON, 1914
          </p>
        </div>
      `;
      return;
    }
  }

  const ch = CHAPTERS[G.chapter - 1];
  const battle = ch.battles[G.bIdx];
  const prod = calcProduction(G);
  const pct = Math.min(100, (G.bProg / battle.req) * 100);
  const eta = prod.battleRate > 0 ? (battle.req - G.bProg) / prod.battleRate : Infinity;

  // Priority hint
  let hint = '';
  const totalUnits = Object.values(G.uc).reduce((a,b) => a+b, 0);
  if (totalUnits === 0) {
    hint = `<div class="priority-hint">
      <span class="priority-icon">→</span>
      <div class="priority-text"><span class="priority-label">COMMAND PRIORITY</span>Visit UNITS tab and recruit your first Infantry Battalion.</div>
    </div>`;
  } else if (prod.battleRate < 5 && G.bProg < battle.req * 0.1) {
    hint = `<div class="priority-hint">
      <span class="priority-icon">→</span>
      <div class="priority-text"><span class="priority-label">COMMAND PRIORITY</span>Recruit more units to accelerate the battle. Click ASSAULT below for a manual push.</div>
    </div>`;
  } else if (G.medals >= 3 && !Object.values(G.gen).some(Boolean)) {
    hint = `<div class="priority-hint">
      <span class="priority-icon">→</span>
      <div class="priority-text"><span class="priority-label">COMMAND PRIORITY</span>Visit STAFF tab — you have enough medals to appoint a General.</div>
    </div>`;
  }

  // Trench map progress fill
  const fillW = Math.min(96, pct * 0.96);

  // Assault button or auto indicator
  const now = Date.now();
  const cdLeft = Math.max(0, G.assaultCDUntil - now);
  const cdPct = cdLeft > 0 ? (cdLeft / ASSAULT_CD_MS) * 100 : 0;
  let assaultHTML;
  if (G.gen.haig) {
    assaultHTML = `<div class="auto-indicator"><span class="auto-pulse"></span>HAIG'S HEADQUARTERS — AUTO-ASSAULT ACTIVE</div>`;
  } else {
    assaultHTML = `<button class="btn btn-primary btn-large" onclick="orderAssault()" ${cdLeft > 0 ? 'disabled' : ''} style="flex:1;">
      ${cdLeft > 0 ? '⚔ RELOADING...' : '⚔ ORDER ASSAULT'}
    </button>`;
  }

  main.innerHTML = `
    ${hint}
    <div class="card battle-card">
      <div class="chapter-label">${ch.name}</div>
      <div class="chapter-title">${ch.title}</div>
      <div class="chapter-year">${ch.year}</div>
      <div class="chapter-desc">${ch.desc}</div>

      <div class="battle-name">${battle.name}</div>
      <div class="battle-date">${battle.date}</div>
      <div class="battle-desc">${battle.desc}</div>

      <div class="trench-map" id="trenchMap">
        <div class="trench-line trench-enemy"></div>
        <div class="trench-line-zigzag enemy-zigzag"></div>
        <div class="no-mans-label">NO MAN'S LAND</div>
        <div class="no-mans-fill" style="left:2%;width:${fillW}%;"></div>
        <div class="trench-line trench-allied"></div>
        <div class="trench-line-zigzag allied-zigzag"></div>
      </div>

      <div class="battle-progress-label">
        <span>BATTLE PROGRESS · ${pct.toFixed(1)}%</span>
        <span>ETA ${eta === Infinity ? '∞' : fmtTime(eta)}</span>
      </div>
      <div class="bar bar-tall"><div class="bar-fill" style="width:${pct}%;"></div></div>
      <div style="font-family:var(--mono);font-size:9px;color:var(--text-dim);margin-top:6px;text-align:center;letter-spacing:1px;">
        ${fmt(G.bProg)} / ${fmt(battle.req)} · ${fmtRate(prod.battleRate)}
      </div>

      <div style="margin-top:16px;" class="assault-row">
        ${assaultHTML}
      </div>
    </div>
  `;
}

function spawnAssaultIcon() {
  const map = document.getElementById('trenchMap');
  if (!map) return;
  const icon = document.createElement('div');
  icon.className = 'assault-icon';
  icon.textContent = '🪖';
  icon.style.left = (15 + Math.random() * 70) + '%';
  map.appendChild(icon);
  setTimeout(() => icon.remove(), 2000);
}

// ── UNITS VIEW ─────────────────────────────────────────────────
function renderUnits() {
  const main = document.getElementById('mainView');
  const prod = calcProduction(G);

  let html = `<div class="card">
    <div class="card-header"><span class="card-title">⚔ UNIT BARRACKS</span>
      <span style="font-family:var(--mono);font-size:9px;color:var(--text-dim);">DEPLOY · UPGRADE · COMMAND</span>
    </div>`;

  for (const u of UNITS) {
    const count = G.uc[u.id] || 0;
    const cost = unitCost(u, count, G.gen);
    const locked = G.chapter < u.minCh;
    const afford = !locked && G[u.costRes] >= cost;
    const costIcon = u.costRes === 'mp' ? '⚔️' : u.costRes === 'mat' ? '🔧' : u.costRes === 'medals' ? '🏅' : '🔭';

    // Unit total production
    const baseRate = u.baseRate;
    let rateMult = 1;
    if (u.id === 'infantry') rateMult = (1 + (G.doneR.includes('lewis')?0.25:0));
    if (u.id === 'artillery') rateMult = (1 + (G.doneR.includes('counter')?0.30:0)) * (G.gen.plumer?1.25:1);
    if (u.id === 'engineers') rateMult = (1 + (G.doneR.includes('tunnel')?0.50:0)) * (G.gen.plumer?1.25:1);
    if (u.id === 'rfc') rateMult = (1 + (G.doneR.includes('aerial')?0.60:0)) * (G.gen.allenby?1.20:1);
    if (u.id === 'tanks') rateMult = (1 + (G.doneR.includes('tanktac')?0.70:0)) * (G.gen.allenby?1.60:1);
    const effRate = baseRate * rateMult;

    html += `
      <div class="item-row ${locked ? 'locked' : count > 0 ? 'owned' : ''}" ${locked ? '' : `onclick="buyUnit('${u.id}')"`} style="${locked || !afford ? '' : 'cursor:pointer;'}">
        <div class="item-icon">${u.icon}</div>
        <div class="item-body">
          <div class="item-name">${u.name}</div>
          <div class="item-desc">${u.desc}</div>
          <div class="item-stats">
            <span class="stat-tag good">+${effRate.toFixed(1)} ${u.produces}/s ea.</span>
            ${count > 0 ? `<span class="stat-tag gold">${count} owned</span>` : ''}
          </div>
          <div class="item-note">${u.note}</div>
        </div>
        <div class="item-action">
          <div class="item-count">${count}</div>
          ${locked
            ? `<div class="item-cost" style="color:var(--red);">CH ${u.minCh}+</div>`
            : `<div class="item-cost ${afford ? 'affordable' : ''}"><div class="cost-line">${costIcon} ${fmt(cost)}</div></div>
               <button class="btn" onclick="event.stopPropagation();buyUnit('${u.id}')" ${!afford ? 'disabled' : ''}>RECRUIT</button>`}
        </div>
      </div>`;
  }
  html += `</div>`;
  main.innerHTML = html;
}

// ── GENERALS VIEW ──────────────────────────────────────────────
function renderGenerals() {
  const main = document.getElementById('mainView');
  let html = `<div class="card">
    <div class="card-header"><span class="card-title">🎖 GENERAL HEADQUARTERS</span>
      <span style="font-family:var(--mono);font-size:9px;color:var(--text-dim);">APPOINT COMMANDERS</span>
    </div>
    <p style="font-size:12px;color:var(--text-dim);margin-bottom:14px;font-style:italic;line-height:1.5;">
      Generals automate fronts and provide powerful permanent bonuses. Spend Medals (earned by winning battles) to appoint each commander.
    </p>`;

  for (const g of GENERALS) {
    const owned = G.gen[g.id];
    const locked = G.chapter < g.minCh;
    const afford = !locked && !owned && G.medals >= g.cost;

    html += `
      <div class="item-row ${locked ? 'locked' : owned ? 'owned' : ''}">
        <div class="item-icon">${g.icon}</div>
        <div class="item-body">
          <div class="item-name">${g.name}</div>
          <div class="item-rank">${g.rank}</div>
          <div class="item-desc"><strong style="color:var(--gold);">${g.effect}</strong></div>
          <div class="item-quote">${g.quote}</div>
        </div>
        <div class="item-action">
          ${owned
            ? `<div style="font-family:var(--mono);font-size:11px;color:var(--green);letter-spacing:1px;">✓ APPOINTED</div>`
            : locked
              ? `<div class="item-cost" style="color:var(--red);">CH ${g.minCh}+</div>`
              : `<div class="item-cost ${afford ? 'affordable' : ''}"><div class="cost-line">🏅 ${g.cost}</div></div>
                 <button class="btn btn-primary" onclick="hireGeneral('${g.id}')" ${!afford ? 'disabled' : ''}>APPOINT</button>`}
        </div>
      </div>`;
  }
  html += `</div>`;
  main.innerHTML = html;
}

// ── RESEARCH VIEW ──────────────────────────────────────────────
function renderResearch() {
  const main = document.getElementById('mainView');
  let html = `<div class="card">
    <div class="card-header"><span class="card-title">🔬 RESEARCH BUREAU</span>
      <span style="font-family:var(--mono);font-size:9px;color:var(--text-dim);">${G.doneR.length}/${RESEARCH.length} COMPLETE</span>
    </div>
    <p style="font-size:12px;color:var(--text-dim);margin-bottom:14px;font-style:italic;line-height:1.5;">
      The technological revolution of the Great War. Each project unlocks a permanent multiplier.
    </p>`;

  for (const r of RESEARCH) {
    const done = G.doneR.includes(r.id);
    const chLocked = G.chapter < r.minCh;
    const prereqMet = r.needs.every(n => G.doneR.includes(n));
    const locked = chLocked || !prereqMet;
    const afford = !locked && !done && canAfford(r.cost, G);

    let costStr = '';
    for (const k in r.cost) {
      const icon = k === 'mp' ? '⚔️' : k === 'mat' ? '🔧' : k === 'intel' ? '🔭' : '🏅';
      costStr += `<div class="cost-line">${icon} ${fmt(r.cost[k])}</div>`;
    }

    let lockReason = '';
    if (chLocked) lockReason = `CH ${r.minCh}+`;
    else if (!prereqMet) {
      const missing = r.needs.filter(n => !G.doneR.includes(n))
        .map(n => RESEARCH.find(x => x.id === n)?.name || n).join(', ');
      lockReason = `Needs: ${missing}`;
    }

    html += `
      <div class="item-row ${locked && !done ? 'locked' : done ? 'research-done' : ''}">
        <div class="item-icon">${r.icon}</div>
        <div class="item-body">
          <div class="item-name">${r.name}</div>
          <div class="item-desc">${r.desc}</div>
          ${lockReason ? `<div class="research-prereq">⊘ ${lockReason}</div>` : ''}
        </div>
        <div class="item-action">
          ${done
            ? `<div style="font-family:var(--mono);font-size:11px;color:var(--purple);letter-spacing:1px;">✓ RESEARCHED</div>`
            : `<div class="item-cost ${afford ? 'affordable' : ''}">${costStr}</div>
               <button class="btn" onclick="buyResearch('${r.id}')" ${!afford ? 'disabled' : ''}>RESEARCH</button>`}
        </div>
      </div>`;
  }
  html += `</div>`;
  main.innerHTML = html;
}

// ── HISTORY VIEW ───────────────────────────────────────────────
function renderHistory() {
  const main = document.getElementById('mainView');
  let html = '';

  // Achievements
  html += `<div class="card">
    <div class="card-header">
      <span class="card-title">🏛 HALL OF REMEMBRANCE</span>
      <span style="font-family:var(--mono);font-size:9px;color:var(--text-dim);">${G.ach.length}/${ACHIEVEMENTS.length}</span>
    </div>
    <div class="ach-grid">`;
  for (const a of ACHIEVEMENTS) {
    const got = G.ach.includes(a.id);
    html += `
      <div class="ach-card ${got ? 'unlocked' : 'locked'}">
        <div class="ach-icon">${got ? a.icon : '🔒'}</div>
        <div class="ach-name">${a.name}</div>
        <div class="ach-desc">${a.desc}</div>
      </div>`;
  }
  html += `</div></div>`;

  // Campaign Diary
  html += `<div class="card">
    <div class="card-header"><span class="card-title">📜 CAMPAIGN DIARY</span></div>`;

  if (G.wonB.length === 0) {
    html += `<div class="empty"><div class="empty-icon">📖</div>The diary is blank. Win your first battle to begin recording the campaign.</div>`;
  } else {
    // Group won battles by chapter
    for (const ch of CHAPTERS) {
      const wonInCh = ch.battles.filter(b => G.wonB.includes(b.name));
      if (wonInCh.length === 0) continue;
      html += `<div class="history-section">
        <div class="history-section-title">${ch.name} · ${ch.title} (${ch.year})</div>`;
      for (const b of wonInCh) {
        html += `<div class="battle-log">
          <div class="battle-log-name">✓ ${b.name}</div>
          <div class="battle-log-date">${b.date}</div>
          <div class="battle-log-desc">${b.desc}</div>
        </div>`;
      }
      html += `</div>`;
    }
  }
  html += `</div>`;

  main.innerHTML = html;
}

// ════════════════════════════════════════════════════════════════
// MODALS & TOAST
// ════════════════════════════════════════════════════════════════
function openModal(id) {
  document.getElementById('modalBackdrop').classList.add('show');
  document.getElementById(id).classList.add('show');
}
function closeModal(id) {
  document.getElementById('modalBackdrop').classList.remove('show');
  document.getElementById(id).classList.remove('show');
}

function toast(type, title, body) {
  const t = document.getElementById('toast');
  t.className = 'toast ' + type;
  t.innerHTML = `<div class="toast-title">${title}</div><div class="toast-body">${body}</div>`;
  void t.offsetWidth;
  t.classList.add('show');
  if (UI.toastTimer) clearTimeout(UI.toastTimer);
  UI.toastTimer = setTimeout(() => {
    t.classList.remove('show');
  }, 4500);
}

// ════════════════════════════════════════════════════════════════
// INIT
// ════════════════════════════════════════════════════════════════
function init() {
  const loaded = loadGame();
  if (loaded) {
    G = loaded;
    const offlineReport = processOffline(G);
    if (offlineReport) {
      setTimeout(() => showOfflineModal(offlineReport), 800);
    }
  } else {
    G = newGame();
    // First-time tutorial-ish welcome
    setTimeout(() => {
      const body = document.getElementById('welcomeBody');
      const title = document.getElementById('welcomeTitle');
      title.textContent = 'August, 1914';
      body.innerHTML = `
        <p class="modal-text" style="margin-bottom:12px;">
          <em>Commander, the Imperial German Army has crossed the Belgian frontier. The British Expeditionary Force is mobilising. War has come to Europe.</em>
        </p>
        <p class="modal-text" style="margin-bottom:12px;">
          You are the Allied Supreme Commander. Your duty: lead the Entente through the crucible of the Great War.
        </p>
        <div class="modal-label">YOUR ORDERS</div>
        <ul style="font-size:12px;color:var(--text);line-height:1.7;padding-left:18px;">
          <li><strong style="color:var(--gold);">Recruit Infantry</strong> — visit the UNITS tab.</li>
          <li><strong style="color:var(--gold);">Order Assaults</strong> — push the front line manually from the FRONT tab.</li>
          <li><strong style="color:var(--gold);">Win Battles</strong> — earn Medals to appoint Generals.</li>
          <li><strong style="color:var(--gold);">Research Tech</strong> — unlock the innovations that will win the war.</li>
        </ul>
        <p class="modal-text" style="margin-top:14px;font-size:11px;color:var(--text-dim);">
          The game continues even when you are away — but supply caps after ${OFFLINE_CAP_HOURS} hours.
        </p>
      `;
      openModal('welcomeModal');
    }, 600);
  }

  // Hide loading screen
  setTimeout(() => {
    document.getElementById('loadingScreen').style.opacity = '0';
    document.getElementById('app').style.display = 'block';
    setTimeout(() => {
      document.getElementById('loadingScreen').style.display = 'none';
    }, 600);
  }, 400);

  // Settings button
  document.getElementById('settingsBtn').onclick = () => openModal('settingsModal');

  // Modal backdrop click closes all modals
  document.getElementById('modalBackdrop').onclick = () => {
    document.querySelectorAll('.modal.show').forEach(m => m.classList.remove('show'));
    document.getElementById('modalBackdrop').classList.remove('show');
  };

  // Initial render + start loop
  render();
  setInterval(tick, TICK_MS);

  // Save before unload
  window.addEventListener('beforeunload', () => saveGame());

  // Save on visibility change (mobile background)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) saveGame();
  });

  // Keyboard shortcut: spacebar = assault
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && UI.tab === 'front' && !document.querySelector('.modal.show')) {
      e.preventDefault();
      orderAssault();
    }
  });
}

// Expose handlers
window.buyUnit = buyUnit;
window.hireGeneral = hireGeneral;
window.buyResearch = buyResearch;
window.orderAssault = orderAssault;
window.openModal = openModal;
window.closeModal = closeModal;
window.openPrestigeModal = openPrestigeModal;
window.executePrestige = executePrestige;
window.exportSave = exportSave;
window.importSavePrompt = importSavePrompt;
window.confirmReset = confirmReset;

// Boot
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
