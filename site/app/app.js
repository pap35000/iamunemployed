/* iAmUnemployed app. Everything a member does is saved on the server through /api.
   The browser itself only remembers which tab was open. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fmt = n => (Number(n) || 0).toLocaleString('en-US');
const pad = (n, w = 4) => String(Math.max(0, Math.min(9999, Number(n) || 0))).padStart(w, '0');

/* dates in local time */
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parseYmd = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
const todayStr = () => ymd(new Date());
const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
const diffDays = (a, b) => Math.round((parseYmd(b) - parseYmd(a)) / 86400000);

/* content (keep the lists in step with server/util.js) */
const TITLES = [[0, 30, 'On Vacation (Allegedly)'], [31, 90, 'LinkedIn Ambassador'], [91, 180, 'PhD in Iced Coffee'], [181, 365, 'Couch Sage'], [366, Infinity, 'Living Legend']];
const tierOf = d => Math.max(0, TITLES.findIndex(t => d >= t[0] && d <= t[1]));
const titleFor = d => TITLES[tierOf(d)][2];

const COUNTRIES = [['US', 'United States'], ['UK', 'United Kingdom'], ['IE', 'Ireland'], ['CA', 'Canada'], ['AU', 'Australia'], ['GR', 'Greece'], ['XX', 'Somewhere else']];
const countryName = c => (COUNTRIES.find(x => x[0] === c) || COUNTRIES[6])[1];
const HELP = {
  US: [['988', 'Suicide & Crisis Lifeline. Call or text, 24/7.']],
  UK: [['116 123', 'Samaritans. Free, 24/7.']],
  IE: [['116 123', 'Samaritans. Free, 24/7.']],
  CA: [['988', 'Suicide Crisis Helpline. Call or text, 24/7.']],
  AU: [['13 11 14', 'Lifeline. 24/7.']],
  GR: [['1018', 'Klimaka suicide prevention line.'], ['10306', 'Mental health support line.']],
  XX: []
};
const INDUSTRIES = ['Tech', 'Design', 'Marketing', 'Hospitality', 'Retail', 'Healthcare', 'Education', 'Finance', 'Other'];
const CATS = ['Mental Health', 'Interviews', 'CVs & Résumés', 'Rejections', 'Benefits & Paperwork', 'Career Change', 'Wins', 'Memes'];
// What an empty category suggests, and the starter line shown in the composer for it.
const CAT_GUIDE = {
  'Mental Health': ['How are you holding up, honestly? Others here are carrying the same weight, and nobody is grading this.', 'This week has been heavy because…'],
  'Interviews': ['Got an interview coming up, or just survived one? Share a question that stumped you or a tip that worked.', 'They asked me…'],
  'CVs & Résumés': ['Stuck on a bullet point? Ask for a second pair of eyes or share what finally got past the ATS.', 'How do I describe…'],
  'Rejections': ['Got a “we’ve decided to move forward with other candidates”? Post it here. Rejections are lighter in company.', 'Today’s rejection said…'],
  'Benefits & Paperwork': ['Forms, deadlines, offices that open at 9 and close at 9:05. Ask a question or share what you figured out.', 'Does anyone know how to…'],
  'Career Change': ['Thinking of switching fields? Share where you’re heading or ask someone who already made the jump.', 'I’m thinking of moving into…'],
  'Wins': ['Every win counts here: a reply, a callback, a finished course, getting out of bed. Start the board.', 'Small win today:'],
  'Memes': ['Turn the hiring process into a meme. Job ads asking for 10 years of experience in a 3-year-old tool are fair game.', 'Job ad of the day:']
};
const COMPOSE_HINT = 'A rejection, a win, a question, a rant. It all counts.';
const MOVES = [['applied', 'Applied'], ['interview', 'Interview'], ['course', 'Course'], ['coffee', 'Coffee chat'], ['workout', 'Workout'], ['helped', 'Helped someone'], ['rejected', 'Got rejected'], ['ghosted', 'Got ghosted']];
const moveLabel = k => (MOVES.find(m => m[0] === k) || [k, k])[1];
const MOVE_TOAST = {
  applied: 'Application logged. The ATS has been notified.',
  interview: 'Interview logged. Go get them.',
  course: 'Course logged. Big brain energy.',
  coffee: 'Coffee chat logged. Networking unlocked.',
  workout: 'Workout logged. Body and mind.',
  helped: 'Thanks for helping someone in the queue.',
  rejected: 'Rejection logged. It still counts as effort.'
};
const MOODS = [['awful', '😫', 'Awful'], ['low', '😕', 'Low'], ['meh', '😐', 'Meh'], ['okay', '🙂', 'Okay'], ['good', '😄', 'Good']];
const MOOD_TOAST = {
  awful: 'Rough day. Be gentle with yourself. The Feed is here if you want to talk.',
  low: 'Noted. Small steps count today.',
  meh: 'Meh is allowed. You showed up.',
  okay: 'Okay is good. Keep going.',
  good: 'Love that. Ride the wave.'
};
const REACTS = {post: ['same', 'hug', 'haha'], escape: ['congrats', 'hug'], hiring: ['useful', 'congrats']};
const REACT_LABEL = {same: 'Same', hug: 'Hug', haha: 'Haha', congrats: 'Congrats', useful: 'Useful'};

const ADS = [
  {co: 'Example Media Ltd', when: 'posted 2 days ago', text: 'Entry-level marketing assistant. 5+ years of experience required. Must be fluent in 4 languages. Salary: competitive.'},
  {co: 'Sample Labs Inc', when: 'posted 3 days ago', text: 'Junior developer. Expert in 9 frameworks, including 2 that haven’t been released yet. Unpaid 6-month trial.'},
  {co: 'Placeholder & Co', when: 'posted 4 days ago', text: 'Social media manager. Reachable 24/7 because “we’re a family here”. Pay: exposure, plus free coffee on Fridays.'}
];

// The Daily Decoder: one job-ad phrase a day (the server picks which, by date). `real` is the index of
// the honest meaning in `options`. Keep the length in step with DECODER_PHRASES in server/util.js.
const DECODER = [
  {ad: 'Competitive salary', options: ['Above the market rate', 'We’d rather not say', 'Paid in company stock'], real: 1, line: 'If the number were good, it would be in the ad.'},
  {ad: 'We’re like a family here', options: ['Boundaries are optional', 'Sunday lunch is provided', 'Everyone is related to the CEO'], real: 0, line: 'Like a family: nobody can leave the group chat.'},
  {ad: 'Fast-paced environment', options: ['Standing desks for everyone', 'Two people doing five jobs', 'The office has a running track'], real: 1, line: 'The pace is fast because the team is small.'},
  {ad: 'Self-starter', options: ['You’ll get a free alarm clock', 'Morning people only', 'There is no onboarding'], real: 2, line: 'Your laptop and your manager arrive in week three.'},
  {ad: 'Wears many hats', options: ['Generous clothing allowance', 'Hat-friendly dress code', 'One salary, several job titles'], real: 2, line: 'Hats included. Pay for the hats not included.'},
  {ad: 'Work hard, play hard', options: ['Mandatory company sports team', 'Ping-pong table, no time to use it', 'Four-day week'], real: 1, line: 'The ping-pong table is in mint condition.'},
  {ad: 'Entry level, 3–5 years of experience', options: ['A typo in the ad', 'Interns welcome', 'Entry level, but not for you'], real: 2, line: 'The entry is on the fourth floor. There are no stairs.'},
  {ad: 'Thrives under pressure', options: ['Scuba diving team-building', 'Pressure-cooker lunches', 'Deadlines were yesterday'], real: 2, line: 'The deadline was moved up, again, while you read this.'},
  {ad: 'Flexible hours', options: ['Your hours flex upwards', 'Start whenever you like', 'Working from a yoga studio'], real: 0, line: 'Flexible in one direction: more.'},
  {ad: 'Unlimited holiday', options: ['A year off, paid', 'Holiday is mandatory', 'Unlimited, in theory'], real: 2, line: 'Unlimited holiday, limited courage to ask for it.'},
  {ad: 'Rockstar developer wanted', options: ['Will work nights, paid in snacks', 'Must play guitar', 'Comes with a tour bus'], real: 0, line: 'The groupies are mostly bug reports.'},
  {ad: 'Must be a team player', options: ['Takes the blame quietly', 'Five-a-side on Fridays', 'Shares their lunch'], real: 0, line: 'There is no I in team. There is a “me” in “blame”.'},
  {ad: 'Dynamic start-up', options: ['Office on a moving train', 'Lots of exciting gadgets', 'Funding runs out in March'], real: 2, line: 'Very dynamic. The org chart changes weekly.'},
  {ad: 'Attention to detail is a must', options: ['The ad has three typos', 'Eye test required', 'You will count paperclips'], real: 0, line: 'Please send your CV to the adress below.'},
  {ad: 'Passion for our mission', options: ['A mission statement quiz', 'Lower pay, more feelings', 'Company tattoo encouraged'], real: 1, line: 'Passion is great. Rent is due monthly.'},
  {ad: 'Ambitious targets', options: ['A bonus you’ll never see', 'Archery is a big part of it', 'A free gym membership'], real: 0, line: 'The targets were set by someone who has since left.'},
  {ad: 'Some travel required', options: ['Two airports a week', 'A yearly offsite in Bali', 'Travel to the office kitchen'], real: 0, line: '“Some” is doing a lot of work in that sentence.'},
  {ad: 'Immediate start', options: ['We’re just very excited', 'Start date is negotiable', 'The last person left last week'], real: 2, line: 'Your handover is a sticky note that says “good luck”.'},
  {ad: 'Comfortable with ambiguity', options: ['Abstract art in the office', 'Riddles in the interview', 'Nobody knows what the job is'], real: 2, line: 'Your job description will be written by you, later.'},
  {ad: 'Exposure to senior leadership', options: ['A mentor programme', 'A seat at the board table', 'They will email you at 11pm'], real: 2, line: 'Senior leadership is very exposed. Mostly to your inbox.'},
  {ad: 'Join a growing team', options: ['Office plants are thriving', 'A new office is opening', 'Everyone else just quit'], real: 2, line: 'Growing, after shrinking a lot first.'},
  {ad: 'Excellent communication skills', options: ['Writes the emails others avoid', 'Speaks six languages', 'Good at karaoke'], real: 0, line: 'You will be cc’d on everything. Forever.'},
  {ad: 'Results-driven culture', options: ['Weekly team awards', 'Nobody asks how you are', 'A company car'], real: 1, line: 'The results are in. They want more results.'},
  {ad: 'Hybrid working', options: ['Home on days nobody notices', 'In the office when the boss is', 'Half robot, half human'], real: 1, line: 'Hybrid: commute three days to join video calls.'},
  {ad: 'Office snacks provided', options: ['The salary is the snack', 'A full-time chef', 'Fruit on Mondays only'], real: 0, line: 'One banana per quarter, shared.'},
  {ad: 'Ideal candidate is a ninja', options: ['Martial arts required', 'Black clothing only', 'Will do the work nobody sees'], real: 2, line: 'Silent, invisible, and not on the payroll yet.'},
  {ad: 'Must be able to multitask', options: ['Three jobs, one chair', 'Good at juggling, literally', 'Two monitors provided'], real: 0, line: 'Answering emails during the meeting about emails.'},
  {ad: 'Opportunity for growth', options: ['A clear path to promotion', 'Indoor plants to care for', 'The job will grow. The pay won’t.'], real: 2, line: 'Your responsibilities will grow at a healthy rate.'},
  {ad: 'Familiar with a wide range of tools', options: ['Fixes the printer', 'Owns a toolbox', 'Can use 40 apps at once'], real: 0, line: 'You will be the office printer whisperer.'},
  {ad: 'Unpaid trial day', options: ['A free day of your work', 'A fun day out', 'A day to meet the team'], real: 0, line: 'A whole day to show them what they’re not paying for.'},
  {ad: 'Small “test project” required', options: ['A short quiz', 'A coding game', 'Their next product, for free'], real: 2, line: 'Fun fact: your test project launches next quarter.'},
  {ad: 'We move fast and break things', options: ['A demolition company', 'Bring your own helmet', 'Things are broken'], real: 2, line: 'They broke the hiring process first.'},
  {ad: 'Salary depends on experience', options: ['Pay grows each year', 'Paid by the hour', 'Salary depends on you not asking'], real: 2, line: 'Your experience will be valued at slightly less.'},
  {ad: 'Must be available on weekends', options: ['Occasionally, just in case', 'A free weekend trip', 'Weekends are now weekdays'], real: 2, line: 'Saturday is just Friday with fewer emails.'},
  {ad: 'Collaborative workspace', options: ['A shared hobby room', 'Free team lunches', 'Open plan, no quiet anywhere'], real: 2, line: 'Collaborate on finding a free meeting room.'},
  {ad: 'Customer-obsessed', options: ['Lots of happy customers', 'Free product samples', 'Customers have your number'], real: 2, line: 'The customer is always right, and always calling.'},
  {ad: 'Proactive mindset', options: ['Do your job and your boss’s', 'Positive thinking classes', 'Morning meditation'], real: 0, line: 'Be proactive: anticipate the work nobody assigned.'},
  {ad: 'Rapidly scaling company', options: ['A fish-scale factory', 'Nobody has time to train you', 'Lots of new desks'], real: 1, line: 'Scaling so fast the onboarding doc is a voice note.'},
  {ad: 'We value work-life balance', options: ['Life fits around work', 'Free gym and spa', 'A four-day week'], real: 0, line: 'The balance tips one way. You can guess which.'},
  {ad: 'We’ll be in touch', options: ['You will hear back soon', 'You will not hear back', 'Expect a phone call'], real: 1, line: 'The most honest phrase in the whole process. Sort of.'}
];

// The first Decoder day, and how far back Catch up reaches. Keep DECODER_START in step with server/util.js.
const DECODER_START = '2026-12-01', CATCHUP_DAYS = 7;

const PHRASES = ['We’ll keep your CV on file', 'You’re over­qualified', 'Went with an internal candidate', 'Looking for someone with passion', 'Ghosted after the final round', 'Unpaid trial day', 'Entry level, 5+ years', 'Salary: compet­itive', 'We’re like a family', 'Fast-paced environ­ment', 'What’s your biggest weakness?', 'Rejected by auto-email', 'Re­scheduled 3 times', 'Free “test project”', 'Not a culture fit'];
const FREE = -1, FREE_AT = 5;
const LINES = [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11], [12, 13, 14, 15], [0, 4, 8, 12], [1, 5, 9, 13], [2, 6, 10, 14], [3, 7, 11, 15], [0, 5, 10, 15], [3, 6, 9, 12]];
function bingoOrder(shuffle) {
  const idx = PHRASES.map((_, i) => i);
  if (shuffle) for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  idx.splice(FREE_AT, 0, FREE);
  return idx;
}

const JOKES = [
  () => 'The ATS rejected me before a human could. Honestly, respect the efficiency.',
  () => 'My CV has more versions than my phone’s operating system.',
  () => `Applied to ${S.totals.applied} jobs. Heard back from my mum.`,
  d => `Current title: ${titleFor(d)}. Salary: vibes.`,
  () => `Ghosted ${S.totals.ghosted} times. Starting to think I’m the ghost.`,
  () => 'Still here. Still sending CVs at 3am.',
  () => 'Entry-level role, they said. Only 5 years of experience required.',
  () => 'The job ad says “fast-paced, family culture”. The interview process says “see you in six weeks”.'
];
const NICKS = ['CoverLetterPoet', 'InterviewSurvivor', 'RejectionCollector', 'PortfolioPending', 'OpenToWorkOwl', 'CVsAtMidnight', 'FrappeFanatic', 'Ghosted_Twice'];
const CRISIS = /\b(hopeless|worthless|give up on (life|everything)|giving up on (life|everything)|end it all|end my life|can[’']?t go on|kill myself|suicid\w*|want to die|no reason to live|better off dead)\b/i;

/* talking to the server */
class ApiError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}
async function api(path, method = 'GET', body) {
  const init = {method, headers: {'X-Local-Date': todayStr()}, credentials: 'same-origin', cache: 'no-store'};
  if (method !== 'GET') { init.headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(body || {}); }
  let res;
  try { res = await fetch('/api' + path, init); }
  catch (e) { throw new ApiError(0, 'offline', 'Can’t reach iAmUnemployed right now. Check your connection and try again.'); }
  let data = null;
  try { data = await res.json(); } catch (e) { /* not JSON */ }
  if (!res.ok) {
    const err = new ApiError(res.status, (data && data.error) || 'error', (data && data.message) || 'Something went wrong. Please try again.');
    if (res.status === 401 && S && !path.startsWith('/auth/')) signedOut();
    throw err;
  }
  return data;
}

// Changes run one after another, so answers from the server arrive in the order of the taps.
let chain = Promise.resolve();
function queued(fn) { const run = chain.then(fn); chain = run.catch(() => {}); return run; }

/* passwords: stretched on this device, so the server never receives them */
const ROUNDS = 600000;
const encoder = new TextEncoder();
const b64url = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const cleanNick = v => Array.from(String(v || '').normalize('NFC').trim().replace(/\s+/g, '_').replace(/[^\p{L}\p{N}_.\-]/gu, '')).slice(0, 20).join('');
async function passwordKey(nick, password) {
  if (!window.crypto || !crypto.subtle) throw new Error('This browser can’t log in securely. Please use an up-to-date browser.');
  const base = await crypto.subtle.importKey('raw', encoder.encode(password.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode('iamunemployed/v1/' + nick.normalize('NFC').toLowerCase()), iterations: ROUNDS}, base, 256);
  return b64url(new Uint8Array(bits));
}

/* state */
const TAB_KEY = 'iamunemployed-tab';
let S = null; // the signed-in member, as the server sees them
const UI = {tab: 'home', board: 'legends', cat: 'All', joke: 0, backConfirm: false, goalEdit: false, pending: null, armed: null, code: null, codeIsNew: false, refreshedFor: null, moodDay: null, recapHidden: null, newSupport: null, movesFix: false, climb: null, feedSince: null, mineGain: null, dayRecord: null, ladder: false, decoderAll: false, escFilter: 'all', q: '', sort: 'new', searchJump: false, catchupShow: null, outcomeSpan: 'all', actWeek: null, actKind: 'all'};
let DATA = {boards: {}, feed: null, unicorn: null, decoder: null, feedSeq: 0};
let meAt = 0;

function setMe(me) {
  // The bingo card lives in this tab while it is open; the server keeps a copy for next time.
  const card = S ? S.bingo : null;
  S = me;
  if (card) S.bingo = card;
  else if (!S.bingo) S.bingo = {order: bingoOrder(true), marks: [FREE_AT], won: false};
  meAt = Date.now();
}
function forget() {
  S = null;
  DATA = {boards: {}, feed: null, unicorn: null, decoder: null, feedSeq: 0};
  Object.assign(UI, {backConfirm: false, goalEdit: false, pending: null, armed: null, moodDay: null, recapHidden: null, newSupport: null, movesFix: false, climb: null, feedSince: null, mineGain: null, ladder: false, decoderAll: false, q: '', sort: 'new', searchJump: false, catchupShow: null, outcomeSpan: 'all', actWeek: null, actKind: 'all'});
}
function loadTab() { try { const t = localStorage.getItem(TAB_KEY); if (t) UI.tab = t; } catch (e) { /* storage unavailable */ } }
function saveTab() { try { localStorage.setItem(TAB_KEY, UI.tab); } catch (e) { /* storage unavailable */ } }
const days = () => S.escaped ? (S.escapedDays || 0) : Math.max(0, diffDays(S.startDate, todayStr()));

/* badges */
const CLOCKED_DAYS = 30; // best streak that earns Clocked In; it stays earned after the streak ends
const DECODER_RING_DAYS = 7; // Daily Decoder days in a row that earn Decoder Ring; it stays earned too
const GOAL_GETTER_WEEKS = 4; // weeks in a row with the weekly goal met that earn Goal Getter; past weeks are fixed, so it stays earned once the run is behind you
const goalBest = () => { const gs = S.goalStreak || {}; return Math.max(gs.best || 0, gs.current || 0); };
const decoderBest = () => Math.max(S.decoderBest || 0, DATA.decoder && DATA.decoder.data ? DATA.decoder.data.best || 0 : 0);
const peakDays = () => Math.max(days(), S.escapedDays || 0, S.peak || 0);
const BADGES = [
  {id: 'centurion', name: 'Centurion', desc: '100 days in the queue', prog: () => [Math.min(peakDays(), 100), 100]},
  {id: 'ghost', name: 'Ghost Whisperer', desc: 'Ghosted by 10 companies', prog: () => [Math.min(S.totals.ghosted || 0, 10), 10]},
  {id: 'thick', name: 'Thick Skin', desc: '50 rejections logged', prog: () => [Math.min(S.totals.rejected || 0, 50), 50]},
  {id: 'clocked', name: 'Clocked In', desc: 'A 30-day streak of check-ins or moves. Unpaid, but on time', prog: () => [Math.min(Math.max(S.bestStreak || 0, S.streak || 0), CLOCKED_DAYS), CLOCKED_DAYS]},
  {id: 'goalgetter', name: 'Goal Getter', desc: 'Reached your weekly application goal 4 weeks in a row. Self-set, self-met, no recruiter required', prog: () => [Math.min(goalBest(), GOAL_GETTER_WEEKS), GOAL_GETTER_WEEKS]},
  {id: 'helper', name: 'Helping Hand', desc: 'Helped someone 15 times', prog: () => [Math.min(S.totals.helped || 0, 15), 15]},
  {id: 'boss', name: 'Final Boss Survivor', desc: 'Five interview rounds for one job', claim: true},
  {id: 'speedrun', name: 'Speedrun Rejection', desc: 'Rejected within 3 minutes of applying', claim: true},
  {id: 'exposure', name: 'Paid in Exposure', desc: 'Offered an unpaid “opportunity”', claim: true},
  {id: 'podium', name: 'Podium Finish', desc: 'Finished in the top three of Grind of the Week. Gold-medal effort, zero salary', earned: () => !!S.podium},
  {id: 'unicorn', name: 'Unicorn Spotter', desc: 'Voted for Unicorn of the Week', earned: () => !!S.unicornEver},
  {id: 'decoder', name: 'Decoder Ring', desc: 'Played the Daily Decoder 7 days in a row. Fluent in job-ad', prog: () => [Math.min(decoderBest(), DECODER_RING_DAYS), DECODER_RING_DAYS]},
  {id: 'bingo', name: 'Bingo!', desc: 'A full line in Rejection Bingo', earned: () => !!(S.bingo && S.bingo.won)},
  {id: 'escapee', name: 'Escapee', desc: 'Landed a job', earned: () => !!S.escapeNo},
  {id: 'sequel', name: 'The Sequel', desc: 'Came back after an escape, with zero shame', earned: () => !!S.sequel},
  {id: 'liberator', name: 'Liberator', desc: 'Someone got hired through your referral', soon: true}
];
function isEarned(b) {
  if (b.claim) return !!(S.claimed && S.claimed[b.id]);
  if (b.prog) { const [n, m] = b.prog(); return n >= m; }
  if (b.earned) return b.earned();
  return false;
}
const earnedIds = () => new Set(BADGES.filter(isEarned).map(b => b.id));
async function withBadges(fn) {
  const before = earnedIds();
  await fn();
  const after = earnedIds();
  return BADGES.filter(b => after.has(b.id) && !before.has(b.id)).map(b => b.name);
}
function unlockedMsg(names) {
  if (!names.length) return '';
  const list = names.join(', ');
  return ` Badge unlocked: ${list}${/[.!?]$/.test(list) ? '' : '.'}`;
}

/* small helpers */
const hash = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.codePointAt(0)) >>> 0; return h; };
const avClass = n => 'abcd'[hash(n) % 4];
function initials(n) {
  const s = String(n || '');
  const letters = s.replace(/[^\p{L}]/gu, '');
  if (!letters) return '?';
  const cap = s.slice(1).match(/\p{Lu}/u);
  return (letters[0] + (cap ? cap[0] : (letters[1] || ''))).toUpperCase();
}
function ago(ts) {
  const s = Math.max(0, (Date.now() - ts) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s / 60) + 'm';
  if (s < 86400) return Math.floor(s / 3600) + 'h';
  return Math.floor(s / 86400) + 'd';
}
function whenText(dateStr) {
  if (!dateStr) return '';
  const n = diffDays(dateStr, todayStr());
  return n <= 0 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`;
}
function guessCountry() {
  const langs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || '']).map(l => String(l).toLowerCase());
  for (const l of langs) {
    if (l === 'el' || l.startsWith('el-') || l.endsWith('-gr')) return 'GR';
    if (l.endsWith('-us')) return 'US';
    if (l.endsWith('-gb')) return 'UK';
    if (l.endsWith('-ie')) return 'IE';
    if (l.endsWith('-ca')) return 'CA';
    if (l.endsWith('-au')) return 'AU';
  }
  return 'XX';
}
const winningLines = () => LINES.filter(l => l.every(i => S.bingo.marks.includes(i)));
// How close the card is to a (new) line: the fewest squares still missing in a line that isn't full yet,
// and the unmarked squares that would complete a line on their own.
function bingoReach() {
  const m = S.bingo.marks.includes(FREE_AT) ? S.bingo.marks : [...S.bingo.marks, FREE_AT];
  const open = LINES.map(l => l.filter(i => !m.includes(i))).filter(miss => miss.length);
  const closest = open.length ? Math.min(...open.map(miss => miss.length)) : 0;
  const finishers = new Set(open.filter(miss => miss.length === 1).map(miss => miss[0]));
  return {marked: m.length, closest, finishers};
}
function bingoReachHTML(reach, won) {
  const {marked, closest, finishers} = reach;
  const squares = n => `${n} ${n === 1 ? 'square' : 'squares'}`;
  let msg;
  if (!closest) msg = 'Every line is full. The hiring process has nothing left to surprise you with.';
  else if (finishers.size) msg = `${squares(finishers.size)} would ${won ? 'add another line' : 'win it'}. ${finishers.size === 1 ? 'It’s' : 'They’re'} outlined below.`;
  else msg = `Closest line: ${squares(closest)} to go${won ? ' for another BINGO' : ''}.`;
  return `<div class="bingo-reach"><span class="tag">${marked} of 16 marked</span><p class="hint">${esc(msg)}</p></div>`;
}
const memeCard = (top, big, left, right) => `<div class="meme-card"><span class="top">${esc(top)}</span><span class="big">${esc(big)}</span><span class="foot"><span>${esc(left)}</span><span>${esc(right)}</span></span></div>`;
function cheersText() {
  if (S.cheers > 0) return `${fmt(S.cheers)} ${S.cheers === 1 ? 'person has' : 'people have'} congratulated you`;
  return S.escapeWall ? 'Your escape is on the Wall. The congratulations will roll in.' : 'You kept this escape private. Congratulations from us!';
}
const calmBox = what => `<div class="calm-box"><h2>Calm mode is on</h2><p class="hint">${what} are hidden for today. Take it easy. You can turn this off whenever you like.</p><button class="btn ghost small" data-action="calm-off" data-k="calm-off">Turn off calm mode</button></div>`;
const emptyBox = msg => `<div class="empty"><p class="hint">${msg}</p></div>`;
const errorBox = (msg, action) => `<div class="empty"><p class="hint">${esc(msg)}</p><button class="btn ghost small" data-action="${action}" data-k="${action}">Try again</button></div>`;
const loadingLine = '<p class="hint">Loading…</p>';
function helpHTML() {
  const lines = HELP[S ? S.country : 'XX'] || [];
  return `<div class="helpbox">${lines.map(([n, t]) => `<div class="line"><b>${n}</b><span>${t}</span></div>`).join('')}<div class="line"><b><a href="https://findahelpline.com" target="_blank" rel="noopener noreferrer">findahelpline.com</a></b><span>${lines.length ? 'Free, confidential lines in other countries.' : 'Free, confidential lines in your country.'}</span></div></div>`;
}

/* weekly application goal */
const GOAL_MAX = 50;
function goalHTML() {
  const g = S.weekGoal || 0, n = S.weekApplied || 0;
  if (UI.goalEdit) {
    return `<form class="block" id="goal-form" novalidate>
    <h2>This week’s goal</h2>
    <div class="field"><label for="goal-n">Applications to send this week</label>
      <div class="row"><input id="goal-n" type="number" inputmode="numeric" min="1" max="${GOAL_MAX}" step="1" value="${g || 5}" aria-describedby="goal-help" data-k="goal-n"><button class="btn small" type="submit" data-k="goal-save">Save goal</button></div>
      <small id="goal-help">From 1 to ${GOAL_MAX}. Only you see it, and the count starts over every Monday.</small></div>
    <p class="err" role="alert" hidden></p>
    <div class="row">${g ? '<button class="btn ghost small" type="button" data-action="goal-clear" data-k="goal-clear">Remove goal</button>' : ''}<button class="btn ghost small" type="button" data-action="goal-cancel" data-k="goal-cancel">Cancel</button></div>
  </form>`;
  }
  if (!g) {
    return `<div class="block">
    <h2>This week’s goal</h2>
    <p class="hint">Pick how many applications you want to send this week. A number you choose beats an inbox that chooses for you.</p>
    ${goalStreakHTML()}
    <button class="btn ghost small" data-action="goal-edit" data-k="goal-edit">Set a weekly goal</button>
  </div>`;
  }
  const done = n >= g, left = g - n, label = `${n} of ${g} ${g === 1 ? 'application' : 'applications'}`;
  const msg = done
    ? (n > g ? `Goal smashed: ${n - g} extra. The hiring process should take notes.` : 'Goal reached. Anything more this week is a bonus.')
    : `${left} more to go. ${goalPace(left)}`;
  return `<div class="block">
    <h2>This week’s goal</h2>
    <div class="progress goal">
      <div class="bar${done ? ' done' : ''}" role="progressbar" aria-label="Weekly application goal" aria-valuemin="0" aria-valuemax="${g}" aria-valuenow="${Math.min(n, g)}" aria-valuetext="${label}"><i style="width:${Math.min(100, Math.round((n / g) * 100))}%"></i></div>
      <span>${label}</span>
    </div>
    ${goalWeekHTML()}
    <p class="hint">${esc(msg)}</p>
    ${goalStreakHTML()}
    <div class="row wrap">${done && !S.calm ? '<button class="btn small joke" data-action="open-goal-share" data-k="open-goal-share" aria-haspopup="dialog">Make a goal card</button>' : ''}<button class="btn ghost small" data-action="goal-edit" data-k="goal-edit">Change goal</button></div>
  </div>`;
}
// The day this week's application count first reached the goal, from the private move history.
function goalReachedDay() {
  const g = S.weekGoal || 0, today = S.today.date, mon = addDays(today, -((parseYmd(today).getDay() + 6) % 7));
  let sum = 0;
  for (let i = 0; i < 7 && g; i++) {
    const day = addDays(mon, i);
    if (day > today) break;
    for (const m of S.moveDays || []) if (m.kind === 'applied' && m.day === day) sum += m.n;
    if (sum >= g) return day;
  }
  return null;
}

/* weeks in a row with the goal met, counted by the server from each week's own goal */
const weeksText = n => `${n} ${n === 1 ? 'week' : 'weeks'}`;
function goalStreakHTML() {
  const gs = S.goalStreak || {current: 0, best: 0, thisWeek: false}, cur = gs.current || 0, best = gs.best || 0;
  if (!S.weekGoal) {
    return best ? `<p class="hint goal-streak">Your best goal streak: <b>${weeksText(best)}</b> in a row. Set a goal to start a new one.</p>` : '';
  }
  let line;
  if (!cur) line = best ? `Your last goal streak ended. Your best is ${weeksText(best)}; reach this week’s goal to start again.` : 'Reach this week’s goal to start a goal streak.';
  else if (gs.thisWeek) line = cur >= best && cur > 1 ? 'Your longest run yet. Consistency: the one skill no job ad asks you to prove.' : (cur === 1 ? 'This week counts. Keep it going next week.' : `Best: ${weeksText(best)}.`);
  else line = `Reach this week’s goal to make it ${weeksText(cur + 1)}.${best > cur ? ` Best: ${weeksText(best)}.` : ''}`;
  if (goalBest() < GOAL_GETTER_WEEKS) {
    const left = GOAL_GETTER_WEEKS - cur;
    line += gs.thisWeek
      ? ` ${left === 1 ? 'One more week' : `${left} more weeks`} in a row ${left === 1 ? 'earns' : 'earn'} the Goal Getter badge.`
      : (left === 1 ? ' This week’s goal earns the Goal Getter badge.' : ` ${weeksText(left)} in a row from this one earn the Goal Getter badge.`);
  }
  return `<p class="goal-streak"><span class="sr">Goal streak: </span>${cur ? `<b>${fmt(cur)}</b> <span>${cur === 1 ? 'week' : 'weeks'} in a row</span>` : '<span>No goal streak yet</span>'}</p>
    <p class="hint">${esc(line)}</p>`;
}

/* this week's applications day by day under the goal, and the pace still needed */
function goalWeekHTML() {
  const today = S.today.date, idx = (parseYmd(today).getDay() + 6) % 7, mon = addDays(today, -idx);
  const per = {};
  for (const m of S.moveDays || []) if (m.kind === 'applied' && m.day >= mon && m.day <= today) per[m.day] = (per[m.day] || 0) + m.n;
  const cells = [];
  for (let i = 0; i < 7; i++) {
    const day = addDays(mon, i), c = per[day] || 0, ahead = day > today;
    const label = `${day === today ? 'Today' : parseYmd(day).toLocaleDateString('en-GB', {weekday: 'long'})}: ${ahead ? 'still ahead' : `${c} ${c === 1 ? 'application' : 'applications'}`}`;
    cells.push(`<li class="${c ? 'on' : ''}${day === today ? ' today' : ''}${ahead ? ' ahead' : ''}" title="${esc(label)}"><span class="sr">${esc(label)}</span><b aria-hidden="true">${ahead ? '·' : c}</b><span class="d" aria-hidden="true">${esc(parseYmd(day).toLocaleDateString('en-GB', {weekday: 'narrow'}))}</span></li>`);
  }
  return `<h3 class="sr" id="goal-week-h">This week, day by day</h3>
    <ol class="goal-week" aria-labelledby="goal-week-h">${cells.join('')}</ol>`;
}
function goalPace(left) {
  const daysLeft = 7 - (parseYmd(S.today.date).getDay() + 6) % 7;
  return daysLeft === 1
    ? 'Today is the last day of this week’s count. Get there, or get a fresh start on Monday. Both are fine.'
    : `${daysLeft} days left, today included: about ${Math.ceil(left / daysLeft)} a day gets you there. Rest days are allowed.`;
}

/* days since the last logged interview, on the Queue tab */
function interviewHTML() {
  const last = S.lastInterview;
  if (!last) {
    return `<div class="block since">
    <h2>Since your last interview</h2>
    <p class="hint">No interviews logged yet. When you land one, tap Interview above and this counter starts.</p>
  </div>`;
  }
  const n = Math.max(0, diffDays(last, S.today.date));
  const when = n === 0 ? 'Today' : n === 1 ? 'Yesterday' : parseYmd(last).toLocaleDateString('en-GB', {weekday: 'long', day: 'numeric', month: 'long'});
  const tip = n === 0 ? 'Go get them. Then go get a snack.'
    : n <= 7 ? 'Still warm. A short thank-you note never hurts.'
    : 'Long gaps are normal. Hiring moves at the speed of a committee that meets to schedule meetings.';
  return `<div class="block since">
    <h2>Since your last interview</h2>
    <p class="since-n"><b>${fmt(n)}</b> <span>${n === 1 ? 'day' : 'days'}</span></p>
    <p class="hint">Last one: ${esc(when)}.</p>
    <p class="hint${n > 7 ? ' joke' : ''}">${esc(tip)}</p>
  </div>`;
}

/* streak milestones: a small celebration when a check-in or move reaches one */
const STREAK_MILESTONES = [7, 14, 30, 60, 100, 200, 365];
const STREAK_LINES = {
  7: ['A full week of showing up.', 'Seven days straight. Longer than most recruiters take to reply. Allegedly.'],
  14: ['Two weeks in a row. That’s a habit now.', 'Two weeks straight. Some interview processes are still on round one.'],
  30: ['A whole month of showing up for yourself.', 'Thirty days straight. A month-long streak, zero onboarding paperwork.'],
  60: ['Two months of steady effort. That takes real grit.', 'Sixty days straight. Your consistency has outlasted three “quick follow-ups”.'],
  100: ['One hundred days in a row. Truly remarkable.', 'A hundred days straight. The ATS would be impressed, if it read anything.'],
  200: ['Two hundred days of showing up. Wow.', 'Two hundred days straight. Some job ads have been “urgently hiring” for less.'],
  365: ['A full year, every single day. Thank you for staying with it.', 'A whole year straight. Somewhere, a hiring committee is still scheduling a call about you.']
};
const nextMilestone = n => STREAK_MILESTONES.find(m => m > n) || 0;
function streakNextHTML() {
  const m = nextMilestone(S.streak || 0);
  if (!S.streak || !m) return '';
  const left = m - S.streak;
  return `<p class="hint streak-next">${left} ${left === 1 ? 'day' : 'days'} to your ${m}-day streak milestone. Check in or log a move each day to keep it going.</p>`;
}
// Opens the celebration sheet when the streak went from below a milestone to it or past it.
// The usual toast goes inside the sheet instead, so the two don't overlap.
function celebrateStreak(before, msg) {
  const n = S.streak || 0;
  const hit = STREAK_MILESTONES.filter(m => before < m && n >= m).pop();
  if (!hit) return false;
  const [calm, fun] = STREAK_LINES[hit];
  const next = nextMilestone(n);
  $('#streak-h').textContent = `${hit}-day streak!`;
  $('#streak-n').textContent = pad(n, String(n).length > 3 ? 4 : 3);
  $('#streak-msg').textContent = S.calm ? calm : fun;
  $('#streak-also').textContent = msg || '';
  $('#streak-also').hidden = !msg;
  $('#streak-next').textContent = next ? `Next milestone: ${next} days.` : 'That’s the top milestone. Everything from here is pure legend.';
  openOv('ov-streak');
  return true;
}

/* beating the best streak ever: a nudge on the Queue tab, and a note the day it happens */
// The record is from an earlier run when the current streak is shorter, or level with it but
// reached before yesterday (while a record run goes on, its day moves forward every day).
const recordIsOld = (streak, best, bestDay, today) => best >= 2
  && (streak < best || (streak === best && !!bestDay && bestDay < addDays(today, -1)));
const streakSnap = () => ({streak: S.streak || 0, best: S.bestStreak || 0, day: S.bestStreakDay});
function streakRecordHTML() {
  const n = S.streak || 0, best = S.bestStreak || 0;
  if (!n || n !== best || !recordIsOld(n, best, S.bestStreakDay, S.today.date)) return '';
  const msg = S.lastCheckin === S.today.date
    ? `You’ve matched your best streak of ${best} days. Show up tomorrow and it’s a new record.`
    : `Check in or log a move today to beat your best streak of ${best} days.`;
  return `<p class="hint streak-record">${esc(msg)}</p>`;
}
// The extra line for the toast (or milestone sheet) on the day the old record falls.
function newRecordMsg(before) {
  const n = S.streak || 0;
  if (n <= before.best || !recordIsOld(before.streak, before.best, before.day, S.today.date)) return '';
  return ` New personal best: ${n} days in a row, beating your old record of ${before.best}.${S.calm ? '' : ' No reference check required.'}`;
}

/* current and best streak on the Me tab, private to the member */
function streakBestHTML() {
  const now = S.streak || 0, best = Math.max(S.bestStreak || 0, now);
  const dayWord = n => (n === 1 ? 'day' : 'days');
  let hint, joke = '';
  if (!best) hint = 'Check in or log a move today to start your first streak.';
  else if (now === best) {
    hint = now === 1 ? 'Day one of your best streak so far. Every day from here sets a new record.' : 'You’re on your best streak ever right now. Every day from here sets a new record.';
    joke = 'More consistent than any recruiter’s follow-up schedule.';
  } else {
    const when = S.bestStreakDay ? ', reached on ' + parseYmd(S.bestStreakDay).toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'}) : '';
    const left = best - now + 1;
    hint = `Your best is ${best} ${dayWord(best)}${when}. ${left} more ${dayWord(left)} in a row ${now ? 'and you beat it' : 'beats it'}.`;
    joke = 'Unlike job offers, this record can’t be rescinded.';
  }
  if (now && best < CLOCKED_DAYS) hint += ` ${CLOCKED_DAYS - now} more ${dayWord(CLOCKED_DAYS - now)} in a row earns the Clocked In badge.`;
  return `<h3 id="streaks-h">Streaks</h3>
  <div class="stats" role="group" aria-labelledby="streaks-h">
    <div><b>${fmt(now)}</b><span>${dayWord(now)} streak now</span></div>
    <div><b>${fmt(best)}</b><span>best streak ever</span></div>
  </div>
  <p class="hint streak-best">${esc(hint)}${joke ? ` <span class="joke">${esc(joke)}</span>` : ''}</p>`;
}

/* personal records from the member's whole history, private to the member */
const shortDay = day => parseYmd(day).toLocaleDateString('en-GB', day.slice(0, 4) === S.today.date.slice(0, 4) ? {day: 'numeric', month: 'short'} : {day: 'numeric', month: 'short', year: 'numeric'});
function recordsHTML() {
  const rec = S.records || {}, today = S.today.date;
  const tile = (r, word, when) => `<div><b>${r ? fmt(r.n) : '–'}</b><span>${word}</span><span class="rec-when">${r ? esc(when(r)) : 'No record yet'}</span></div>`;
  const dayWhen = r => (r.day === today ? 'Today' : shortDay(r.day));
  const weekWhen = r => (r.week === addDays(lastMonday(), 7) ? 'This week' : 'Week of ' + shortDay(r.week));
  const todayAll = todayMoveCount();
  let hint, joke = '';
  if (!rec.day) hint = 'Log a move on the Queue tab and your busiest day, most applications in a day and busiest week will show up here.';
  else if (rec.day.day === today) {
    hint = `Today is your busiest day yet, with ${fmt(rec.day.n)} ${rec.day.n === 1 ? 'move' : 'moves'}.`;
    joke = 'Somebody update the LinkedIn headline.';
  } else if (todayAll && todayAll === rec.day.n) hint = 'Today ties your busiest day. One more move sets a new record.';
  else {
    hint = 'Records count every move you’ve logged, rejections included. Rest days don’t take anything away.';
    joke = 'Your personal bests, reviewed by nobody’s hiring committee.';
  }
  return `<h3 id="records-h">Personal records</h3>
  <div class="stats records" role="group" aria-labelledby="records-h">
    ${tile(rec.day, 'moves in one day', dayWhen)}
    ${tile(rec.applied, 'applications in one day', dayWhen)}
    ${tile(rec.week, 'moves in one week', weekWhen)}
  </div>
  <p class="hint streak-best">${esc(hint)}${joke ? ` <span class="joke">${esc(joke)}</span>` : ''} Only you see this.</p>`;
}

/* chasing the busiest day: a line under today's moves on the Queue tab, and a note when a move beats an older record.
   A tie keeps the older day as the record, so a record dated today is always a new one. */
const recordSnap = () => ({day: S.records && S.records.day, applied: S.records && S.records.applied});
const todayMoveCount = () => MOVES.reduce((n, [k]) => n + (S.today.moves[k] || 0), 0);
function recordChaseHTML() {
  const rec = S.records && S.records.day, today = S.today.date, n = todayMoveCount();
  if (!rec || !n) return '';
  let msg;
  if (rec.day === today) {
    if (UI.dayRecord !== today) return '';
    msg = `New busiest day: ${fmt(n)} ${n === 1 ? 'move' : 'moves'} and counting.`;
  } else {
    const need = rec.n + 1 - n;
    msg = need === 1
      ? `One more move beats your busiest day (${fmt(rec.n)} on ${shortDay(rec.day)}).`
      : `${fmt(need)} more moves beat your busiest day (${fmt(rec.n)} on ${shortDay(rec.day)}).`;
  }
  return `<p class="log record-chase" data-k="record-chase">${esc(msg)}</p>`;
}
function newDayRecordMsg(before) {
  const today = S.today.date, rec = S.records || {};
  const beat = (old, now) => old && old.day !== today && now && now.day === today && now.n > old.n;
  const notes = [];
  if (beat(before.day, rec.day)) {
    UI.dayRecord = today;
    notes.push(`New record: ${fmt(rec.day.n)} moves today, your busiest day yet (old best ${fmt(before.day.n)}).`);
  }
  if (beat(before.applied, rec.applied)) {
    notes.push(notes.length
      ? `That’s also your most applications in one day: ${fmt(rec.applied.n)}.`
      : `New record: ${fmt(rec.applied.n)} applications today, your most in one day (old best ${fmt(before.applied.n)}).`);
  }
  if (!notes.length) return '';
  return ' ' + notes.join(' ') + (S.calm ? '' : ' Productivity this high used to come with a salary.');
}

/* support other members left on the member's own posts, private to the member */
const RECEIVED_ORDER = ['hug', 'same', 'congrats', 'useful', 'haha'];
/* reactions that arrived since the member last looked, remembered only in this browser */
const SEEN_KEY = 'iamunemployed-support-seen:';
const seenKey = () => SEEN_KEY + S.nick.toLowerCase();
const receivedNow = () => Object.fromEntries(RECEIVED_ORDER.map(k => [k, Math.max(0, (S.received || {})[k] || 0)]));
function markSupportSeen() { try { localStorage.setItem(seenKey(), JSON.stringify(receivedNow())); } catch (e) { /* storage unavailable */ } }
function forgetSupportSeen() { try { localStorage.removeItem(seenKey()); } catch (e) { /* storage unavailable */ } }
function supportSince() {
  let before = null;
  try { before = JSON.parse(localStorage.getItem(seenKey()) || 'null'); } catch (e) { before = null; }
  const now = receivedNow();
  markSupportSeen();
  // a first visit on this device has nothing to compare with
  if (!before || typeof before !== 'object') return null;
  const fresh = {};
  for (const k of RECEIVED_ORDER) {
    const d = now[k] - (Number.isInteger(before[k]) ? before[k] : now[k]);
    if (d > 0) fresh[k] = d;
  }
  return Object.keys(fresh).length ? fresh : null;
}
const supportList = got => RECEIVED_ORDER.filter(k => got[k]).map(k => `${REACT_LABEL[k]} ×${fmt(got[k])}`).join(' · ');
const supportCount = got => RECEIVED_ORDER.reduce((n, k) => n + (got[k] || 0), 0);
function supportNewHTML() {
  const fresh = UI.newSupport;
  if (!fresh) return '';
  const n = supportCount(fresh);
  return `<p class="support-new"><b>+${fmt(n)} new</b> since your last visit: ${esc(supportList(fresh))}</p>`;
}
function supportHTML() {
  // looking at this card counts as seeing the reactions in it
  markSupportSeen();
  const got = S.received || {}, posts = S.postCount || 0;
  const total = supportCount(got);
  let hint, joke = '';
  if (!posts) hint = 'Post in the Feed and the hugs and “same”s other members leave you will add up here.';
  else if (!total) {
    hint = 'No reactions yet. People read more than they react.';
    joke = 'Like hiring managers, but kinder.';
  }
  else {
    hint = `From other members: ${supportList(got)}. Anonymous posts count too. Only you see this.`;
    joke = 'More replies than your last ten applications combined.';
  }
  const btn = posts
    ? '<button class="btn ghost small" data-action="my-posts" data-k="my-posts">See my posts</button>'
    : '<button class="btn ghost small" data-action="open-compose" data-k="support-compose">Write a post</button>';
  return `<h3 id="support-h">Support received</h3>
  <div class="support" role="group" aria-labelledby="support-h">
    <div class="stats">
      <div><b>${fmt(total)}</b><span>${total === 1 ? 'reaction' : 'reactions'} from others</span></div>
      <div><b>${fmt(posts)}</b><span>${posts === 1 ? 'post' : 'posts'} in the Feed</span></div>
    </div>
    ${supportNewHTML()}
    <p class="hint">${esc(hint)}${joke ? ` <span class="joke">${esc(joke)}</span>` : ''}</p>
    ${btn}
  </div>`;
}

/* private mood history on the Me tab; tap a day to see its moves */
const MOOD_DAYS = 14;
const longDay = day => parseYmd(day).toLocaleDateString('en-GB', {weekday: 'long', day: 'numeric', month: 'long'});
function moodDayHTML(day, mood) {
  const moves = (S.moveDays || []).filter(m => m.day === day);
  const counts = Object.fromEntries(moves.map(m => [m.kind, m.n]));
  const list = MOVES.filter(([k]) => counts[k]).map(([k, l]) => l + (counts[k] > 1 ? ' ×' + counts[k] : ''));
  const name = day === S.today.date ? 'Today' : longDay(day);
  const moodLine = mood ? `Mood: ${mood[1]} ${mood[2]}` : 'No check-in';
  const tough = counts.rejected || counts.ghosted;
  const note = list.length
    ? (tough ? ' <span class="joke">Rejections and ghostings still count. Showing up is the hard part.</span>' : '')
    : ' Rest days count too.';
  return `<div class="mood-day">
    <p><b>${esc(name)}</b> · ${esc(moodLine)}</p>
    <p class="hint">${list.length ? 'Moves: ' + esc(list.join(' · ')) + '.' : 'No moves logged.'}${note}</p>
  </div>`;
}
function moodStripHTML() {
  const end = S.today.date, start = addDays(end, 1 - MOOD_DAYS);
  const byDay = new Map((S.moodDays || []).map(c => [c.day, c.mood]));
  const moved = new Set((S.moveDays || []).map(m => m.day));
  if (UI.moodDay && (UI.moodDay < start || UI.moodDay > end)) UI.moodDay = null;
  const cells = [];
  for (let i = 0; i < MOOD_DAYS; i++) {
    const day = addDays(start, i), mood = MOODS.find(([k]) => k === byDay.get(day));
    const date = parseYmd(day);
    const label = `${day === end ? 'Today' : longDay(day)}: ${mood ? mood[2] : 'no check-in'}${moved.has(day) ? ', moves logged' : ''}`;
    const on = UI.moodDay === day;
    cells.push(`<li class="${mood ? 'on' : ''}${day === end ? ' today' : ''}${moved.has(day) ? ' moved' : ''}"><button type="button" data-action="mood-day" data-day="${day}" data-k="mood-day-${day}" aria-pressed="${on}" aria-controls="mood-day-box" title="${esc(label)}"><span class="sr">${esc(label)}</span><span class="e" aria-hidden="true">${mood ? mood[1] : '·'}</span><span class="d" aria-hidden="true">${esc(date.toLocaleDateString('en-GB', {weekday: 'narrow'}))}</span></button></li>`);
  }
  const n = byDay.size;
  const hint = n
    ? `You checked in on ${n} of the last ${MOOD_DAYS} days. Tap a day to see what you logged. Only you can see this, which is more attention than most applications get.`
    : 'Check in on the Queue tab and your moods will line up here. Tap a day to see its moves. Only you can see this.';
  const sel = UI.moodDay ? moodDayHTML(UI.moodDay, MOODS.find(([k]) => k === byDay.get(UI.moodDay))) : '';
  return `<h3 id="mood-h">Your last ${MOOD_DAYS} days</h3>
  <div class="block mood-strip"><ol aria-labelledby="mood-h">${cells.join('')}</ol><div id="mood-day-box" aria-live="polite">${sel}</div><p class="hint">${esc(hint)}</p></div>`;
}

/* the activity calendar on the Me tab: moves per day over the last 12 weeks, one column per week
   (Monday on top). Tap a week to see its days. Switch between all moves and applications only.
   Private to the member, from me.activity ({day, n, a}: a counts the day's applications). */
const ACT_WEEKS = 12;
const ACT_KINDS = [['all', 'All moves'], ['applied', 'Applications']];
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const actLevel = (n, top) => (n > 0 ? Math.min(4, Math.max(1, Math.ceil((n / top) * 4))) : 0);
const movesText = n => `${fmt(n)} ${n === 1 ? 'move' : 'moves'}`;
const appsText = n => `${fmt(n)} ${n === 1 ? 'application' : 'applications'}`;
function actWeekHTML(mon, byDay, unit, apps) {
  const today = S.today.date;
  const list = WEEKDAYS.map((w, i) => [w, addDays(mon, i)]).filter(([, day]) => day <= today);
  const total = list.reduce((n, [, day]) => n + (byDay.get(day) || 0), 0);
  const active = list.filter(([, day]) => byDay.get(day)).length;
  const items = list.map(([w, day]) => `<li${byDay.get(day) ? ' class="on"' : ''}><span>${esc(w.slice(0, 3))}${day === today ? ' (today)' : ''}</span><b>${byDay.get(day) ? fmt(byDay.get(day)) : '–'}</b></li>`).join('');
  return `<div class="act-week">
    <p><b>${mon === addDays(lastMonday(), 7) ? 'This week' : 'Week of ' + esc(shortDay(mon))}</b> · ${total ? `${unit(total)} on ${dayCount(active)}` : `no ${apps ? 'applications' : 'moves'} logged`}</p>
    <ul aria-label="${apps ? 'Applications' : 'Moves'} per day">${items}</ul>
  </div>`;
}
function activityHTML() {
  const today = S.today.date, thisMon = addDays(lastMonday(), 7), start = addDays(thisMon, -7 * (ACT_WEEKS - 1));
  const apps = UI.actKind === 'applied', unit = apps ? appsText : movesText;
  const count = a => Math.max(0, Number(apps ? a.a : a.n) || 0);
  const byDay = new Map((S.activity || []).filter(a => a && /^\d{4}-\d{2}-\d{2}$/.test(String(a.day)) && count(a) > 0 && a.day >= start && a.day <= today).map(a => [a.day, count(a)]));
  const top = Math.max(1, ...byDay.values());
  if (UI.actWeek && (UI.actWeek < start || UI.actWeek > thisMon)) UI.actWeek = null;
  const cols = [];
  for (let w = 0; w < ACT_WEEKS; w++) {
    const mon = addDays(start, 7 * w);
    let sum = 0, cells = '';
    for (let i = 0; i < 7; i++) {
      const day = addDays(mon, i), n = day <= today ? byDay.get(day) || 0 : 0;
      sum += n;
      cells += `<span class="c l${actLevel(n, top)}${day === today ? ' today' : ''}${day > today ? ' future' : ''}"><i></i></span>`;
    }
    const label = `${mon === thisMon ? 'This week' : 'Week of ' + shortDay(mon)}: ${unit(sum)}`;
    cols.push(`<li><button type="button" data-action="act-week" data-week="${mon}" data-k="act-week-${mon}" aria-pressed="${UI.actWeek === mon}" aria-controls="act-week-box" aria-label="${esc(label)}" title="${esc(label)}">${cells}</button></li>`);
  }
  const total = [...byDay.values()].reduce((a, n) => a + n, 0);
  // The longest run of days in a row with a move (or application), and the weekday with the most.
  let run = 0, best = 0;
  for (let day = start; day <= today; day = addDays(day, 1)) { run = byDay.has(day) ? run + 1 : 0; best = Math.max(best, run); }
  const perDow = [0, 0, 0, 0, 0, 0, 0];
  for (const [day, n] of byDay) perDow[(parseYmd(day).getDay() + 6) % 7] += n;
  const busiest = perDow.indexOf(Math.max(...perDow));
  const hint = total
    ? `${unit(total)} on ${dayCount(byDay.size)} in the last ${ACT_WEEKS} weeks. Longest run: ${dayCount(best)} in a row. Your busiest ${apps ? 'day for applying' : 'weekday'} is ${WEEKDAYS[busiest]}.`
    : apps
      ? `No applications logged in the last ${ACT_WEEKS} weeks. Tap Applied on the Queue tab when you send one and it shows up here.`
      : `Log a move on the Queue tab and this calendar starts filling in, one square a day. Rejections count too.`;
  const kinds = ACT_KINDS.map(([k, l]) => `<button class="chip" data-action="act-kind" data-kind="${k}" data-k="act-kind-${k}" aria-pressed="${(apps ? 'applied' : 'all') === k}">${l}</button>`).join('');
  const legend = [0, 1, 2, 3, 4].map(l => `<span class="c l${l}"><i></i></span>`).join('');
  return `<h3 id="act-h">Your last ${ACT_WEEKS} weeks</h3>
  <div class="block activity" role="group" aria-labelledby="act-h">
    <div class="chips" role="group" aria-label="Show on the calendar">${kinds}</div>
    <div class="act-grid"><span class="act-days" aria-hidden="true"><span>M</span><span></span><span>W</span><span></span><span>F</span><span></span><span>S</span></span><ol aria-label="${apps ? 'Applications' : 'Moves'} per week, oldest first. Pick a week to see its days.">${cols.join('')}</ol></div>
    <p class="act-legend" aria-hidden="true">Less ${legend} More</p>
    <div id="act-week-box" aria-live="polite">${UI.actWeek ? actWeekHTML(UI.actWeek, byDay, unit, apps) : ''}</div>
    <p class="hint" aria-live="polite">${esc(hint)}${total ? ' Tap a week to see its days.' : ''} Only you see this.${total ? ' <span class="joke">More consistent than any hiring timeline.</span>' : ''}</p>
  </div>`;
}

/* the member's own Daily Decoder answers on the Me tab, private, and hidden with the games in calm mode */
const DECODER_RECENT = 7; // answers shown before Show all
const decoderAt = i => DECODER[((Number(i) || 0) % DECODER.length + DECODER.length) % DECODER.length];
function decoderHistoryHTML() {
  if (S.calm) return '';
  const box = DATA.decoder;
  const head = '<h3 id="dhist-h">Decoder history</h3>';
  if (!box || !box.data) return head + (box && box.error ? errorBox(box.error, 'decoder-retry') : loadingLine);
  const data = box.data, hist = Array.isArray(data.history) ? data.history : [];
  const played = Math.max(Number(data.played) || 0, hist.length);
  const playBtn = '<button class="btn ghost small" data-action="tab" data-tab="fun" data-k="dhist-play">Play today’s Decoder</button>';
  if (!played) {
    return `${head}<div class="block decoder-history"><p class="hint">Play the Daily Decoder on the Fun tab and every job-ad phrase you decode will collect here, with what it really meant. Only you see this.</p>${playBtn}</div>`;
  }
  const right = hist.filter(h => h.pick === decoderAt(h.phrase).real).length;
  const shown = UI.decoderAll ? hist : hist.slice(0, DECODER_RECENT);
  const items = shown.map(h => {
    const d = decoderAt(h.phrase), ok = h.pick === d.real;
    const when = h.day === S.today.date ? 'Today' : shortDay(h.day);
    const said = ok
      ? `Decoded: “${esc(d.options[d.real])}”.`
      : `You picked “${esc(d.options[h.pick] || '–')}”. It means “${esc(d.options[d.real])}”.`;
    return `<li class="${ok ? 'ok' : 'miss'}"><span class="mark" aria-hidden="true">${ok ? '✓' : '✗'}</span><div><p><b>“${esc(d.ad)}”</b> <span class="when">${esc(when)}</span></p><p class="hint"><span class="sr">${ok ? 'Right. ' : 'Not quite. '}</span>${said}</p></div></li>`;
  }).join('');
  const more = hist.length > DECODER_RECENT
    ? `<button class="btn ghost small" data-action="decoder-all" data-k="decoder-all" aria-expanded="${UI.decoderAll}" aria-controls="dhist-list">${UI.decoderAll ? 'Show fewer' : `Show all ${fmt(hist.length)}`}</button>`
    : '';
  const scope = played > hist.length ? ` of your last ${fmt(hist.length)}` : '';
  const pct = hist.length ? Math.round((right / hist.length) * 100) : 0;
  const todayBtn = data.mine === null ? playBtn : '';
  return `${head}
  <div class="block decoder-history" role="group" aria-labelledby="dhist-h">
    <div class="stats">
      <div><b>${fmt(played)}</b><span>${played === 1 ? 'phrase' : 'phrases'} played</span></div>
      <div><b>${fmt(right)}</b><span>decoded right${esc(scope)}</span></div>
      <div><b>${fmt(data.best || 0)}</b><span>best Decoder streak</span></div>
    </div>
    <ol id="dhist-list" aria-label="Your Decoder answers, newest first">${items}</ol>
    ${more}
    <p class="hint">${data.mine === null ? 'Today’s phrase is still waiting on the Fun tab. ' : ''}Right or wrong, every day you play counts. Only you see this. <span class="joke">${pct >= 50 ? 'Fluent in job-ad. Put it on the CV.' : 'Job ads are hard to read. That’s on them.'}</span></p>
    ${todayBtn}
  </div>`;
}

/* this week so far next to last week, from the private 14-day history */
const WEEK_ROWS = [['applied', 'Applications'], ['interview', 'Interviews'], ['*', 'All moves'], ['checkin', 'Check-ins']];
function weekCompareHTML() {
  const today = S.today.date, dow = (parseYmd(today).getDay() + 6) % 7;
  const thisMon = addDays(today, -dow), lastMon = addDays(thisMon, -7), lastSame = addDays(today, -7);
  const sum = (from, to, kind) => kind === 'checkin'
    ? (S.moodDays || []).filter(c => c.day >= from && c.day <= to).length
    : (S.moveDays || []).filter(m => m.day >= from && m.day <= to && (kind === '*' || m.kind === kind)).reduce((n, m) => n + m.n, 0);
  const rows = WEEK_ROWS.map(([k, l]) => `<tr><th scope="row">${l}</th><td>${fmt(sum(lastMon, addDays(thisMon, -1), k))}</td><td>${fmt(sum(thisMon, today, k))}</td></tr>`).join('');
  const now = sum(thisMon, today, '*'), then = sum(lastMon, lastSame, '*');
  const dayName = parseYmd(today).toLocaleDateString('en-GB', {weekday: 'long'});
  const by = dow === 6 ? 'last week' : `by ${dayName} last week`;
  let hint, joke = '';
  if (!now && !then) hint = 'No moves logged in either week yet. Rest weeks happen. One small move on the Queue tab starts the count.';
  else if (now > then) {
    hint = `${fmt(now)} ${now === 1 ? 'move' : 'moves'} so far, ${fmt(now - then)} more than ${by}.`;
    joke = 'More momentum than most hiring pipelines.';
  }
  else if (now === then) hint = `${fmt(now)} ${now === 1 ? 'move' : 'moves'} so far, the same pace as ${by}. Steady counts.`;
  else hint = `${fmt(now)} ${now === 1 ? 'move' : 'moves'} so far, against ${fmt(then)} ${by}. Some weeks are slower, and that’s fine.`;
  return `<h3 id="week-h">This week vs last week</h3>
  <div class="block week-compare">
    <table aria-labelledby="week-h"><thead><tr><td></td><th scope="col">Last week</th><th scope="col">This week so far</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="hint">${esc(hint)}${joke ? ` <span class="joke">${esc(joke)}</span>` : ''} Weeks start on Monday. Only you see this.</p>
  </div>`;
}

/* application outcomes on the Me tab: what came back from the applications, all time or the last 14 days.
   Moves are not linked to one application, so the shares are of everything that was logged, and
   "No answer logged" is whatever the outcomes don't cover. Private to the member. */
const OUTCOMES = [['interview', 'Interviews', 'oc-int'], ['rejected', 'Rejections', 'oc-rej'], ['ghosted', 'Ghostings', 'oc-gho']];
const OUTCOME_SPANS = [['all', 'All time'], ['recent', `Last ${MOOD_DAYS} days`]];
function outcomeCounts(span) {
  if (span === 'all') return Object.fromEntries(['applied', ...OUTCOMES.map(o => o[0])].map(k => [k, Math.max(0, S.totals[k] || 0)]));
  const from = addDays(S.today.date, 1 - MOOD_DAYS), c = {applied: 0, interview: 0, rejected: 0, ghosted: 0};
  for (const m of S.moveDays || []) if (m.day >= from && m.kind in c) c[m.kind] += m.n;
  return c;
}
const pctOf = (n, of) => (of ? Math.round((n / of) * 100) : 0);
function outcomesHTML() {
  const span = OUTCOME_SPANS.some(s => s[0] === UI.outcomeSpan) ? UI.outcomeSpan : 'all';
  const c = outcomeCounts(span), heard = OUTCOMES.reduce((n, [k]) => n + c[k], 0);
  // Outcomes can outnumber applications (rejections from before joining), so the bar never overflows.
  const base = Math.max(c.applied, heard), quiet = base - heard;
  const parts = [...OUTCOMES.map(([k, l, cls]) => [c[k], l, cls]), [quiet, 'No answer logged', 'oc-quiet']];
  const chips = OUTCOME_SPANS.map(([k, l]) => `<button class="chip" data-action="outcome-span" data-span="${k}" data-k="outcome-${k}" aria-pressed="${span === k}">${l}</button>`).join('');
  const where = span === 'all' ? 'yet' : `in the last ${MOOD_DAYS} days`;
  let body, hint, joke = '';
  if (!base) {
    body = '';
    hint = `No applications or answers logged ${where}. Tap Applied on the Queue tab when you send one, and Interview, Got rejected or Got ghosted when they answer.`;
  } else {
    const bar = parts.filter(p => p[0] > 0).map(([n, , cls]) => `<i class="${cls}" style="width:${(n / base) * 100}%"></i>`).join('');
    const list = parts.map(([n, l, cls]) => `<li><span class="oc-key ${cls}" aria-hidden="true"></span><span>${l}</span><b>${fmt(n)}</b><small>${pctOf(n, base)}%</small></li>`).join('');
    body = `<div class="oc-bar" aria-hidden="true">${bar}</div><ul class="oc-list">${list}</ul>`;
    const apps = `${fmt(c.applied)} ${c.applied === 1 ? 'application' : 'applications'}`;
    if (c.interview && c.applied) {
      const every = Math.max(1, Math.round(c.applied / c.interview));
      hint = `${apps} and ${fmt(c.interview)} ${c.interview === 1 ? 'interview' : 'interviews'}: about one interview for every ${every === 1 ? 'application' : `${fmt(every)} applications`}.`;
      joke = 'Better odds than most job boards admit to.';
    } else if (c.applied) {
      hint = `${apps} and no interview logged ${where}. Interviews often come in bunches after a quiet stretch.`;
      joke = 'The silence is the hiring process, not a review of you.';
    } else hint = `Answers logged ${where} but no applications. Tap Applied on the Queue tab when you send one.`;
    if (c.ghosted && c.ghosted >= c.rejected && c.ghosted >= c.interview) joke = 'Ghosting leads the chart. Somewhere, a recruiter is “circling back”.';
  }
  return `<h3 id="outcomes-h">Application outcomes</h3>
  <div class="block outcomes" role="group" aria-labelledby="outcomes-h">
    <div class="chips" role="group" aria-label="Count applications from">${chips}</div>
    ${body}
    <p class="hint" aria-live="polite">${esc(hint)}${joke ? ` <span class="joke">${esc(joke)}</span>` : ''} Moves aren’t tied to one application, so this is a rough picture. Only you see this.</p>
  </div>`;
}

/* last week in review on the Queue tab, from the private 14-day history, hideable until next Monday */
const RECAP_KEY = 'iamunemployed-recap-hidden';
const lastMonday = () => { const t = S.today.date; return addDays(t, -((parseYmd(t).getDay() + 6) % 7) - 7); };
function recapHidden() { try { return localStorage.getItem(RECAP_KEY) === lastMonday(); } catch (e) { return false; } }
function hideRecap() { try { localStorage.setItem(RECAP_KEY, lastMonday()); } catch (e) { /* storage unavailable */ } }
function recapHTML() {
  if (UI.recapHidden === lastMonday() || recapHidden()) return '';
  const from = lastMonday(), to = addDays(from, 6);
  const moods = (S.moodDays || []).filter(c => c.day >= from && c.day <= to);
  const moves = (S.moveDays || []).filter(m => m.day >= from && m.day <= to);
  if (!moods.length && !moves.length) return '';
  const count = k => moves.filter(m => k === '*' || m.kind === k).reduce((n, m) => n + m.n, 0);
  const all = count('*'), applied = count('applied'), interviews = count('interview');
  const tally = {};
  for (const c of moods) tally[c.mood] = (tally[c.mood] || 0) + 1;
  // The most common mood; on a tie, the brighter one.
  const top = [...MOODS].reverse().reduce((a, m) => ((tally[m[0]] || 0) > (a ? tally[a[0]] : 0) ? m : a), null);
  const perDay = {};
  for (const m of moves) perDay[m.day] = (perDay[m.day] || 0) + m.n;
  const busy = Object.keys(perDay).sort().reduce((a, d) => (perDay[d] > (a ? perDay[a] : 0) ? d : a), null);
  const lines = [];
  if (top) lines.push(`Most common mood: ${top[1]} ${top[2]}.`);
  if (busy) lines.push(`Busiest day: ${parseYmd(busy).toLocaleDateString('en-GB', {weekday: 'long'})}, with ${fmt(perDay[busy])} ${perDay[busy] === 1 ? 'move' : 'moves'}.`);
  const g = S.weekGoal || 0;
  if (g) lines.push(applied >= g ? `That meets your current goal of ${g} a week.` : `Your current goal is ${g} a week, and this week’s count starts fresh.`);
  const joke = all ? 'A full performance review, and nobody asked you to rate yourself out of five.' : '';
  const span = `${parseYmd(from).toLocaleDateString('en-GB', {day: 'numeric', month: 'short'})} to ${parseYmd(to).toLocaleDateString('en-GB', {day: 'numeric', month: 'short'})}`;
  return `<section class="block recap" aria-labelledby="recap-h">
    <h2 id="recap-h">Last week in review</h2>
    <p class="hint">${esc(span)}. Only you see this.</p>
    <div class="stats">
      <div><b>${fmt(applied)}</b><span>${applied === 1 ? 'application' : 'applications'}</span></div>
      <div><b>${fmt(interviews)}</b><span>${interviews === 1 ? 'interview' : 'interviews'}</span></div>
      <div><b>${fmt(moods.length)}/7</b><span>days checked in</span></div>
    </div>
    <p class="hint">${esc(`${fmt(all)} ${all === 1 ? 'move' : 'moves'} in all. ` + lines.join(' '))}${joke ? ` <span class="joke">${esc(joke)}</span>` : ''}</p>
    <button class="btn ghost small" data-action="recap-hide" data-k="recap-hide">Hide until next Monday</button>
  </section>`;
}

/* views */
/* taking back a mis-tapped move, for today's moves only */
function undoHTML(logged) {
  if (!logged.length) return '';
  if (!UI.movesFix) return '<button class="btn ghost small undo-open" data-action="moves-fix" data-k="moves-fix" aria-expanded="false">Undo a move</button>';
  return `<div class="undo" role="group" aria-labelledby="undo-h">
    <p class="hint" id="undo-h">Tapped by mistake? Remove one of today’s moves. Your streak stays.</p>
    <div class="chips">${logged.map(([k, l]) => { const n = S.today.moves[k]; return `<button class="chip" data-action="move-undo" data-move="${k}" data-k="undo-${k}" aria-label="Remove one ${l}, ${n} logged today"><span aria-hidden="true">−</span> ${l}<span class="n">${n}</span></button>`; }).join('')}</div>
    <button class="btn ghost small" data-action="moves-fix" data-k="moves-fix" aria-expanded="true">Done</button>
  </div>`;
}

function homeHTML() {
  const d = days(), ti = tierOf(d), cur = TITLES[ti], next = TITLES[ti + 1];
  const pct = next ? Math.min(100, Math.round(((d - cur[0]) / (cur[1] - cur[0] + 1)) * 100)) : 100;
  const toNext = next ? next[0] - d : 0;
  const logged = MOVES.filter(([k]) => S.today.moves[k]);
  const logLine = logged.length ? 'Today: ' + logged.map(([k, l]) => l + (S.today.moves[k] > 1 ? ' ×' + S.today.moves[k] : '')).join(' · ') : 'Nothing logged yet today.';
  return `
  <div class="calm-only calm-note">Calm mode is on. Memes, titles and leaderboards are hidden. One step at a time.</div>
  <div class="tk">
    <div class="tk-label">Your number</div>
    <span class="led big">${pad(d)}</span>
    <div class="tk-sub">days in the queue</div>
    <div class="tk-pills joke"><span class="pill on-tk">${titleFor(d)}</span>${S.escapeNo ? '<span class="pill on-tk">Escapee</span>' : ''}</div>
    <div class="progress joke">
      <div class="bar" aria-hidden="true"><i style="width:${pct}%"></i></div>
      <span>${next ? `${toNext} ${toNext === 1 ? 'day' : 'days'} until ${next[2]}` : 'Top rank. Nothing ranks above Living Legend.'}</span>
    </div>
  </div>
  <div class="stats">
    <div><b>${S.streak}</b><span>day streak</span></div>
    <div><b>${S.weekMoves}</b><span>moves this week</span></div>
    <div class="joke"><b>#${S.grindRank}</b><span>Grind of the Week</span></div>
  </div>
  ${streakRecordHTML()}
  ${streakNextHTML()}
  ${recapHTML()}
  <div class="block">
    <h2>Today’s check-in</h2>
    <p class="hint">How are you feeling?</p>
    <div class="moods">${MOODS.map(([k, e, l]) => `<button class="mood" data-action="mood" data-mood="${k}" data-k="mood-${k}" aria-pressed="${S.today.mood === k}" aria-label="${l}" title="${l}">${e}</button>`).join('')}</div>
    <p class="hint">Log a move. Rejections count too.</p>
    <div class="chips">${MOVES.map(([k, l], i) => `<button class="chip" data-action="move" data-move="${k}" data-k="move-${k}"${i === 0 ? ' aria-keyshortcuts="M"' : ''}>${l}${S.today.moves[k] ? `<span class="n">${S.today.moves[k]}</span>` : ''}</button>`).join('')}</div>
    <p class="log">${esc(logLine)}</p>
    ${recordChaseHTML()}
    ${undoHTML(logged)}
  </div>
  ${goalHTML()}
  ${interviewHTML()}
  <div class="block joke">
    <h2>Share my day</h2>
    <p class="hint">Turn today into a meme card for TikTok or Instagram.</p>
    <button class="btn ticket" data-action="open-share" data-k="open-share">Make my card</button>
  </div>
  <div class="block">
    <h2>Got a job?</h2>
    <p class="hint">Leave the queue in style. Everyone gets to celebrate with you.</p>
    <button class="btn escape" data-action="open-escape" data-k="open-escape">I escaped!</button>
  </div>`;
}

function escapedHomeHTML() {
  return `
  <div class="tk escaped">
    <div class="tk-label">iWasUnemployed</div>
    <span class="led big ok">${pad(S.escapedDays)}</span>
    <div class="tk-sub">days in the queue</div>
    <div class="tk-pills"><span class="pill on-esc">Escapee #${fmt(S.escapeNo)}</span>${S.escapeRole ? `<span class="pill on-esc">${esc(S.escapeRole)}</span>` : ''}</div>
    <p class="cheers" data-cheers-home>${esc(cheersText())}</p>
  </div>
  <div class="block">
    <h2>Mentor mode</h2>
    <p class="hint">You know the queue from the inside. Help the people still in it.</p>
    <label class="set" for="set-mentor"><span><b>Available as a mentor</b><small>Shows a Mentor badge on your profile, so members know they can ask you for CV tips.</small></span><input type="checkbox" class="switch" role="switch" id="set-mentor" data-k="set-mentor" ${S.mentor ? 'checked' : ''}></label>
    <form class="field" id="hire-form" novalidate>
      <label for="hire-role">Is your company hiring?</label>
      <div class="row"><input id="hire-role" maxlength="40" placeholder="e.g. Junior Designer" autocomplete="off"><button class="btn small" type="submit">Post</button></div>
      <small>Your post gets a Referral tag in the Feed.</small>
    </form>
  </div>
  <div class="block">
    <h2>Back in the queue?</h2>
    <p class="hint">Jobs don’t always work out. No shame. Your counter restarts and your Escapee badge stays.</p>
    ${UI.backConfirm
      ? `<div class="row fill"><button class="btn ghost" data-action="back-no" data-k="back-no">Cancel</button><button class="btn" data-action="back-yes" data-k="back-yes">Yes, I’m back</button></div>`
      : `<button class="btn ghost" data-action="back-ask" data-k="back-ask">I’m back</button>`}
  </div>`;
}

/* the member's spot on Grind of the Week: places moved since they last looked (this week,
   remembered only in this browser) and how many moves it takes to pass the next spot */
const CLIMB_KEY = 'iamunemployed-grind-seen:';
const climbKey = () => CLIMB_KEY + S.nick.toLowerCase();
function forgetClimb() { try { localStorage.removeItem(climbKey()); } catch (e) { /* storage unavailable */ } }
function climbDelta(me) {
  const week = addDays(lastMonday(), 7);
  if (!UI.climb || UI.climb.week !== week) {
    let before = null;
    try { before = JSON.parse(localStorage.getItem(climbKey()) || 'null'); } catch (e) { before = null; }
    UI.climb = {week, rank: before && before.week === week && Number.isInteger(before.rank) && before.moves > 0 ? before.rank : null};
  }
  try { localStorage.setItem(climbKey(), JSON.stringify({week, rank: me.rank, moves: me.moves})); } catch (e) { /* storage unavailable */ }
  return UI.climb.rank === null ? 0 : UI.climb.rank - me.rank;
}
function climbHTML(rows, me) {
  if (!me) return '';
  if (!me.moves) return `<div class="block climb"><p class="hint"><b>You’re not on this week’s board yet.</b> One move puts you on it, and a rejection counts too.</p><button class="btn small" data-action="climb-move" data-k="climb-move">Log a move</button></div>`;
  const delta = climbDelta(me);
  const moved = delta > 0 ? `Up ${delta} ${delta === 1 ? 'place' : 'places'} since you last looked.`
    : delta < 0 ? `Down ${-delta} ${delta === -1 ? 'place' : 'places'} since you last looked. The week isn’t over.` : '';
  const above = me.rank > 1 ? rows[me.rank - 2] : null;
  const need = above ? above.moves - me.moves + 1 : 0;
  let next = '';
  if (me.rank === 1) next = 'You’re #1 this week. Recruiters still haven’t called, but the board noticed.';
  else if (above) next = `${need} more ${need === 1 ? 'move' : 'moves'} to pass #${above.rank}${me.rank > 2 ? `, ${rows[0].moves - me.moves + 1} to take #1` : ''}.`;
  return `<div class="block climb" role="group" aria-labelledby="climb-h">
    <div class="climb-top"><span class="led" aria-hidden="true">#${me.rank}</span><p class="hint"><b id="climb-h">Your spot: #${me.rank} with ${me.moves} ${me.moves === 1 ? 'move' : 'moves'}.</b>${moved ? ` <span class="${delta > 0 ? 'climb-up' : ''}">${moved}</span>` : ''}</p></div>
    ${next ? `<p class="hint">${next}</p>` : ''}
  </div>`;
}

/* last week's podium on the Grind board: the top three public members by moves last week,
   and where the member finished (private members see their own place, never on the podium) */
const MEDALS = ['🥇', '🥈', '🥉'];
function podiumHTML(last) {
  if (!last || !Array.isArray(last.rows) || !/^\d{4}-\d{2}-\d{2}$/.test(String(last.week))) return '';
  const me = last.me, rows = last.rows.slice(0, 3);
  if (!rows.length && !me) return '';
  const moves = n => `${fmt(n)} ${n === 1 ? 'move' : 'moves'}`;
  const range = `${esc(shortDay(last.week))} to ${esc(shortDay(addDays(last.week, 6)))}`;
  const list = rows.map((r, i) => rowHTML(`<span aria-hidden="true">${MEDALS[i]}</span><span class="sr">#${fmt(r.rank)}</span>`, r.nick, '',
    `<span class="right"><span class="led">${pad(r.moves, 3)}</span><small>${r.moves === 1 ? 'move' : 'moves'}</small></span>`, r.me, false)).join('');
  // Escapees left the grind behind, so they get the podium without a line about their own finish.
  const line = S.escaped ? ''
    : !me ? 'You didn’t log a move last week. Fresh week, fresh board: everyone started from zero on Monday.'
    : rows.some(r => r.me) ? `You made the podium at #${fmt(me.rank)} with ${moves(me.moves)}. The recruiters didn’t notice, but the queue did.`
    : !S.publicBoard && me.rank <= 3 ? `You’d have taken #${fmt(me.rank)} with ${moves(me.moves)}. Only you can see this, since you’re off the public boards.`
    : `You finished #${fmt(me.rank)} with ${moves(me.moves)}.${me.rank <= 10 ? ' Top ten. Respect.' : ''}`;
  return `<div class="block podium-box" role="group" aria-labelledby="podium-h">
    <h3 id="podium-h">Last week’s podium</h3>
    <p class="hint">Most moves from ${range}.</p>
    ${rows.length ? `<ol class="board">${list}</ol>` : '<p class="hint">Nobody on the public board logged a move last week.</p>'}
    ${line ? `<p class="hint">${line}</p>` : ''}
    ${S.escaped ? '' : podiumBadgeLine()}
  </div>`;
}

/* the Podium Finish badge: earned the first week a member finishes in Grind of the Week's top three
   (the server keeps that week and place), announced once per browser */
const PODIUM_KEY = 'iamunemployed-podium-seen:';
const podiumWhen = p => `#${fmt(p.rank)} in the week of ${shortDay(p.week)}`;
function podiumBadgeLine() {
  const p = S.podium;
  return `<p class="hint podium-badge">${p && /^\d{4}-\d{2}-\d{2}$/.test(String(p.week))
    ? `<b>Podium Finish badge earned</b>: ${esc(podiumWhen(p))}.`
    : 'Finish a week in the top three to earn the <b>Podium Finish</b> badge.'}</p>`;
}
// The toast line the first time this browser sees the badge, then never again.
function podiumNews() {
  const p = S.podium;
  // Calm mode hides the leaderboards, so the news waits until it is off.
  if (S.calm || !p || !/^\d{4}-\d{2}-\d{2}$/.test(String(p.week))) return '';
  const key = PODIUM_KEY + S.nick.toLowerCase();
  try {
    if (localStorage.getItem(key) === p.week) return '';
    localStorage.setItem(key, p.week);
  } catch (e) { return ''; }
  return `Badge unlocked: Podium Finish, for ${podiumWhen(p)} on Grind of the Week. Somewhere a recruiter is still “reviewing your profile”.`;
}

function rowHTML(rk, nick, pill, right, me, onlyYou, extra) {
  return `<li class="${me ? 'me' : ''} ${extra || ''}"><span class="rk">${rk}</span><span class="who"><b>${esc(nick)}${me ? ' <em>(you)</em>' : ''}</b>${pill}${onlyYou ? '<small>Only visible to you</small>' : ''}</span>${right}</li>`;
}
/* the member's title ladder on the Legends board: every queue title, which ones they hold or held,
   and the day each next one arrives (worked out from their start date, nothing stored) */
const rangeText = t => t[1] === Infinity ? `Day ${fmt(t[0])} and up` : `Days ${fmt(t[0])} to ${fmt(t[1])}`;
function ladderHTML() {
  if (S.escaped || !S.startDate) return '';
  const d = days(), ti = tierOf(d), next = TITLES[ti + 1];
  const on = t => shortDay(addDays(S.startDate, t[0]));
  const toNext = next ? next[0] - d : 0;
  const head = next
    ? `<b id="ladder-h">Next title: ${esc(next[2])}</b> in ${fmt(toNext)} ${toNext === 1 ? 'day' : 'days'}, on ${esc(on(next))}.`
    : `<b id="ladder-h">You hold the top title, ${esc(TITLES[ti][2])}.</b> The only way up from here is out.`;
  const items = TITLES.map((t, i) => {
    const state = i < ti ? 'done' : i === ti ? 'now' : 'later';
    const left = t[0] - d;
    const when = state === 'done' ? `${i === 0 ? 'Started' : 'Earned'} ${on(t)}` : state === 'now' ? `You’re here · day ${fmt(d)}`
      : `In ${fmt(left)} ${left === 1 ? 'day' : 'days'} · ${on(t)}`;
    return `<li class="${state}"${state === 'now' ? ' aria-current="step"' : ''}><span class="ladder-mark" aria-hidden="true">${state === 'done' ? '✓' : state === 'now' ? '●' : '○'}</span><span class="who"><b>${esc(t[2])}</b><small>${rangeText(t)}</small></span><small class="when">${esc(when)}</small></li>`;
  }).join('');
  return `<div class="block ladder-box" role="group" aria-labelledby="ladder-h">
    <p class="hint">${head}</p>
    <button class="btn ghost small" data-action="ladder" data-k="ladder" aria-expanded="${UI.ladder}" aria-controls="ladder-list">${UI.ladder ? 'Hide the title ladder' : 'See the whole title ladder'}</button>
    <ol class="ladder" id="ladder-list"${UI.ladder ? '' : ' hidden'}>${items}</ol>
    ${UI.ladder ? '<p class="hint">Every title is a joke at the queue’s expense. Escaping outranks all of them.</p>' : ''}
  </div>`;
}
/* escape stats on the Escapees board: every escape on the wall, the median wait, and how many
   escaped while holding each queue title, with the member's own title marked */
function escStatsHTML(st) {
  if (!st || !st.total || !Array.isArray(st.tiers)) return '';
  const top = Math.max(1, ...st.tiers);
  const ti = tierOf(days());
  const mark = S.escaped || S.startDate ? ti : -1;
  const items = TITLES.map((t, i) => {
    const n = Number(st.tiers[i]) || 0;
    const tag = i === mark ? `<small class="esc-you">${S.escaped ? 'Your exit' : 'You’re here'}</small>` : '';
    return `<li class="${i === mark ? 'now' : ''}"><span class="who"><b>${esc(t[2])}</b><small>${rangeText(t)}</small>${tag}</span><div class="bar" aria-hidden="true"><i style="width:${Math.round((n / top) * 100)}%"></i></div><span class="n">${fmt(n)}<span class="sr"> ${n === 1 ? 'escape' : 'escapes'}</span></span></li>`;
  }).join('');
  let line = '';
  if (mark >= 0 && !S.escaped) {
    const n = Number(st.tiers[mark]) || 0;
    line = n ? `${fmt(n)} ${n === 1 ? 'member' : 'members'} escaped as ${esc(TITLES[mark][2])}, the title you hold now. The door works from every rung.`
      : `Nobody has escaped as ${esc(TITLES[mark][2])} yet. The first one gets to brag.`;
  }
  return `<div class="block esc-stats" role="group" aria-labelledby="escstats-h">
    <p class="hint"><b id="escstats-h">${fmt(st.total)} ${st.total === 1 ? 'escape' : 'escapes'} on the wall.</b>${st.median == null ? '' : st.total === 1 ? ` It took ${fmt(st.median)} ${st.median === 1 ? 'day' : 'days'} in the queue.` : ` Half of them took ${fmt(st.median)} ${st.median === 1 ? 'day' : 'days'} or fewer.`}</p>
    <h3>Escaped while holding</h3>
    <ul class="esc-tiers">${items}</ul>
    ${line ? `<p class="hint">${line}</p>` : ''}
  </div>`;
}
/* filters for the Escapees wall: every escape shown, the last 30 days, or the members who escaped
   while holding the member's own title (worked out from the rows already loaded, nothing stored) */
function escFilters(rows) {
  const ti = S.escaped || S.startDate ? tierOf(days()) : -1;
  const since = addDays(S.today.date, -29);
  const list = [['all', 'All', () => true], ['recent', 'Last 30 days', r => /^\d{4}-\d{2}-\d{2}$/.test(String(r.day)) && r.day >= since]];
  if (ti >= 0) list.push(['title', S.escaped ? 'Your exit title' : 'Your title', r => tierOf(r.days) === ti]);
  return list.map(([k, label, keep]) => ({k, label, rows: rows.filter(keep)}));
}
/* congrats from the Escapees wall: the same Congrats reaction as on the escape's post in the Feed,
   so it counts toward the escapee's cheers. Rows whose post is gone have nothing to cheer. */
function cheerHTML(r) {
  const n = Number(r.congrats) || 0;
  if (!r.post) return '';
  if (r.me) return `<small class="cheer-n">🎉 ${n ? `${fmt(n)} congrats on your escape` : 'No congrats yet. They’re coming.'}</small>`;
  return `<button class="react cheer" data-action="wall-cheer" data-no="${Number(r.no)}" data-k="cheer-${Number(r.no)}" aria-pressed="${!!r.cheered}"><span aria-hidden="true">🎉</span> Congrats<span class="sr"> ${esc(r.nick)}</span> <span class="cheer-count">${fmt(n)}</span></button>`;
}
function escWallHTML(rows, total) {
  const fs = escFilters(rows);
  const f = fs.find(x => x.k === UI.escFilter) || fs[0];
  const chips = fs.map(x => `<button class="chip" data-action="esc-filter" data-f="${x.k}" data-k="esc-filter-${x.k}" aria-pressed="${f.k === x.k}">${esc(x.label)}<span class="n" aria-hidden="true">${fmt(x.rows.length)}</span><span class="sr">, ${fmt(x.rows.length)}</span></button>`).join('');
  const n = f.rows.length, of = total > rows.length ? `the latest ${fmt(rows.length)}` : `all ${fmt(rows.length)}`;
  const title = esc(TITLES[tierOf(days())][2]);
  const line = f.k === 'all' ? '' : n
    ? `Showing ${fmt(n)} of ${of} ${rows.length === 1 ? 'escape' : 'escapes'}: ${f.k === 'recent' ? 'the ones from the last 30 days' : `the members who left as ${title}, ${S.escaped ? 'like you did' : 'the title you hold now'}`}.`
    : f.k === 'recent' ? 'No escapes in the last 30 days. Hiring season is clearly on a coffee break.'
      : `Nobody on the wall escaped as ${title} yet. The first one gets to brag.`;
  const list = n ? `<ol class="board">${f.rows.map(r => rowHTML('#' + fmt(r.no), r.nick, `<span class="pill esc">Escaped as ${esc(titleFor(r.days))}</span>${cheerHTML(r)}`, `<span class="right"><span class="led ok">${pad(r.days)}</span><small>${esc(whenText(r.day))}</small></span>`, r.me, false)).join('')}</ol>` : '';
  return `<div class="chips esc-filter" role="group" aria-label="Show escapes">${chips}</div>
    <p class="hint" aria-live="polite" data-k="esc-filter-line">${line}</p>${list}`;
}
function boardsHTML() {
  if (S.calm) return calmBox('Leaderboards');
  const tabs = [['legends', 'Legends'], ['escapees', 'Escapees'], ['grind', 'Grind']];
  const seg = `<div class="seg" role="tablist" aria-label="Leaderboards">${tabs.map(([k, l]) => `<button role="tab" aria-selected="${UI.board === k}" data-action="board" data-board="${k}" data-k="board-${k}">${l}</button>`).join('')}</div>`;
  const banner = S.publicBoard || S.escaped ? '' : `<div class="banner"><span>You’re private right now. Your row is only visible to you.</span><button class="btn small" data-action="join-board" data-k="join-board">Join under my nickname</button></div>`;
  const titles = {legends: 'Legends of the Queue', escapees: 'The Escapees', grind: 'Grind of the Week'};
  const box = DATA.boards[UI.board];
  let body;
  if (!box || !box.data) body = box && box.error ? errorBox(box.error, 'board-retry') : loadingLine;
  else if (UI.board === 'escapees') {
    const rows = box.data.rows;
    body = rows.length
      ? escStatsHTML(box.data.stats) + escWallHTML(rows, box.data.stats ? Number(box.data.stats.total) || 0 : rows.length)
      : emptyBox('No escapes yet. The first member to land a job gets the party started.');
    body += '<p class="note">Days in the queue before escaping, and the title held on the way out. Every escape is a party for everyone.</p>';
  } else if (UI.board === 'grind') {
    const {rows, me} = box.data;
    const right = (moves, streak) => `<span class="right"><span class="led">${pad(moves, 3)}</span><small>${streak}-day streak</small></span>`;
    let list = rows.map(r => rowHTML(String(r.rank), r.nick, '', right(r.moves, r.streak), r.me, false)).join('');
    if (me && !rows.some(r => r.me)) list += rowHTML(String(me.rank), S.nick, '', right(me.moves, me.streak), true, !S.publicBoard, 'gap');
    body = climbHTML(rows, me) + (list ? `<ol class="board">${list}</ol>` : emptyBox('No moves logged this week yet. Log one on Queue and take #1.'))
      + podiumHTML(box.data.last) + '<p class="note">Every move counts, rejections included. Resets Monday, local time.</p>';
  } else {
    const {rows, me} = box.data;
    const pill = d => `<span class="pill">${titleFor(d)}</span>`;
    let list = rows.map(r => rowHTML(String(r.rank), r.nick, pill(r.days), `<span class="led">${pad(r.days)}</span>`, r.me, false)).join('');
    if (me && !rows.some(r => r.me)) list += rowHTML(String(me.rank), S.nick, pill(me.days), `<span class="led">${pad(me.days)}</span>`, true, !S.publicBoard, 'gap');
    body = ladderHTML() + (list ? `<ol class="board">${list}</ol>` : emptyBox('Nobody is on the public board yet.'))
      + '<p class="note">The longer the wait, the more ridiculous the title. Only members who join the public boards are listed.</p>';
  }
  return `${seg}<h2>${titles[UI.board]}</h2>${banner}${body}`;
}

const reactHTML = (p, r, i) => `<button class="react" data-action="react" data-post="${p.id}" data-r="${r}" data-k="react-${p.id}-${r}" aria-pressed="${!!p.my[r]}"${i === 0 ? ' aria-keyshortcuts="R"' : ''}>${REACT_LABEL[r]}<span>${fmt(p.r[r] || 0)}</span></button>`;
function toolHTML(p, action, label, armedLabel) {
  const key = `${action}-${p.id}`;
  const armed = UI.armed === key;
  return `<button class="tool${armed ? ' armed' : ''}" data-action="${action}" data-post="${p.id}" data-k="${key}">${armed ? armedLabel : label}</button>`;
}
/* posts that arrived since the member last opened the Feed, remembered only in this browser by the newest post id seen */
const FEED_KEY = 'iamunemployed-feed-seen:';
const feedKey = () => FEED_KEY + S.nick.toLowerCase();
function forgetFeedSeen() { try { localStorage.removeItem(feedKey()); } catch (e) { /* storage unavailable */ } }
// The first Feed load of a visit fixes what counts as new until the next visit (0: nothing to compare with on this device).
// Only the All view moves the mark forward, so posts in categories the member did not open are not skipped.
function markFeedSeen(cat, posts) {
  let before = 0;
  try { before = Number(localStorage.getItem(feedKey())) || 0; } catch (e) { before = 0; }
  if (UI.feedSince === null) UI.feedSince = Number.isSafeInteger(before) && before > 0 ? before : 0;
  if (cat !== 'All') return;
  const top = posts.reduce((m, p) => Math.max(m, Number(p.id) || 0), 0);
  if (top > before) try { localStorage.setItem(feedKey(), String(top)); } catch (e) { /* storage unavailable */ }
}
const isNewPost = p => !p.mine && UI.feedSince > 0 && p.id > UI.feedSince;
/* reactions other members left on each of the member's own posts, remembered only in this browser,
   so the Mine view can mark the posts that got new ones since the member last looked there */
const MINE_KEY = 'iamunemployed-mine-seen:';
const MINE_KEEP = 200; // own posts remembered per device, newest first
const mineKey = () => MINE_KEY + S.nick.toLowerCase();
function forgetMineSeen() { try { localStorage.removeItem(mineKey()); } catch (e) { /* storage unavailable */ } }
// The member's own reaction on their own post does not count as support.
const othersOn = p => Object.fromEntries(RECEIVED_ORDER
  .map(k => [k, Math.max(0, (Number((p.r || {})[k]) || 0) - ((p.my || {})[k] ? 1 : 0))]).filter(([, n]) => n > 0));
// The first time a post shows in Mine during a visit fixes its New mark until the next visit
// (UI.mineGain: post id -> new reactions by kind, or null). A post older than everything this
// device remembers has nothing to compare with, so it gets no mark.
function markMineSeen(posts) {
  let seen = null;
  try { seen = JSON.parse(localStorage.getItem(mineKey()) || 'null'); } catch (e) { seen = null; }
  const ok = seen && typeof seen === 'object' && Number.isSafeInteger(seen.top) && seen.posts && typeof seen.posts === 'object';
  if (!ok) seen = {top: 0, posts: {}};
  if (!UI.mineGain) UI.mineGain = {first: !ok, posts: {}};
  for (const p of posts) {
    const id = Number(p.id);
    if (!p.mine || !Number.isSafeInteger(id)) continue;
    const now = othersOn(p);
    if (!(id in UI.mineGain.posts)) {
      const was = seen.posts[id];
      const before = was && typeof was === 'object' ? was : ok && id > seen.top ? {} : null;
      const gain = {};
      if (before) for (const k of RECEIVED_ORDER) { const d = (now[k] || 0) - (Number(before[k]) || 0); if (d > 0) gain[k] = d; }
      UI.mineGain.posts[id] = Object.keys(gain).length ? gain : null;
    }
    seen.posts[id] = now;
    seen.top = Math.max(seen.top, id);
  }
  const keep = Object.keys(seen.posts).map(Number).filter(Number.isSafeInteger).sort((a, b) => b - a).slice(0, MINE_KEEP);
  try { localStorage.setItem(mineKey(), JSON.stringify({top: seen.top, posts: Object.fromEntries(keep.map(id => [id, seen.posts[id]]))})); }
  catch (e) { /* storage unavailable */ }
}
const mineGainOf = p => (p.mine && UI.mineGain && UI.mineGain.posts[p.id]) || null;
// Feed search results: every place the searched words appear in a post, in <mark>. Like the
// server, it folds only A to Z, so the text keeps its length and the marks line up.
const foldAZ = s => s.replace(/[A-Z]/g, c => c.toLowerCase());
function markedText(text, q) {
  const t = String(text == null ? '' : text), needle = foldAZ(String(q || ''));
  if (!needle) return esc(t);
  const hay = foldAZ(t);
  let out = '', from = 0, at;
  while ((at = hay.indexOf(needle, from)) !== -1) {
    out += esc(t.slice(from, at)) + `<mark class="hit">${esc(t.slice(at, at + needle.length))}</mark>`;
    from = at + needle.length;
  }
  return out + esc(t.slice(from));
}
function postHTML(p, q) {
  const nick = p.anon ? 'Anonymous' : p.nick;
  // Anonymous posts come without a day count, so nobody can match them to the boards.
  const pill = p.anon ? '' : p.escapee ? '<span class="pill esc">Escapee</span>' : `<span class="pill joke">${titleFor(p.days)}</span>`;
  const gain = mineGainOf(p);
  const tag = (p.kind === 'hiring' ? '<span class="tag">Referral</span>' : '') + (isNewPost(p) ? ' <span class="tag new">New</span>' : '')
    + (gain ? ` <span class="tag new">+${fmt(supportCount(gain))} new</span>` : '');
  const when = p.anon ? '' : `${p.escapee ? `Escaped after ${p.days} days` : `Day ${p.days}`} · `;
  const sub = `${when}${esc(p.cat)} · ${ago(p.ts)}`;
  const tools = (p.mine ? '' : toolHTML(p, 'report', 'Report', 'Tap again to report'))
    + (p.canDelete ? toolHTML(p, 'del-post', p.mine ? 'Delete' : 'Remove', p.mine ? 'Tap again to delete' : 'Tap again to remove') : '');
  // tabindex -1: J and K move keyboard focus from post to post without adding Tab stops.
  return `<article class="post ${p.kind === 'escape' ? 'escape' : ''}${isNewPost(p) || gain ? ' fresh' : ''}" tabindex="-1" data-k="post-${p.id}">
    <header><span class="av ${p.anon ? 'x' : avClass(nick)}" aria-hidden="true">${p.anon ? '?' : esc(initials(nick))}</span>
      <div class="meta"><div class="name">${esc(nick)}${p.mine ? ' <span class="you">(you)</span>' : ''} ${pill} ${tag}</div><div class="sub">${sub}</div></div></header>
    <p>${typeof q === 'string' && q ? markedText(p.text, q) : esc(p.text)}</p>
    ${gain ? `<p class="gain">New since your last look: ${esc(supportList(gain))}</p>` : ''}
    <div class="reacts">${(REACTS[p.kind] || REACTS.post).map((r, i) => reactHTML(p, r, i)).join('')}<span class="tools">${tools}</span></div>
  </article>`;
}
// 'Mine' is not a category: it asks the API for the member's own posts, anonymous ones too.
const MINE = 'Mine';
const feedQuery = (cat, q, sort) => ({...(cat === MINE ? {mine: '1'} : cat === 'All' ? {} : {cat}), ...(q ? {q} : {}), ...(sort === 'top' ? {sort} : {})});
// Most support: the last week's posts with the most reactions from other members first.
// It ranks posts, never people, and stays off in calm mode like the boards.
const TOP_DAYS = 7;
function sortHTML() {
  if (S.calm) return '';
  const opt = (v, label) => `<button class="chip" data-action="feed-sort" data-sort="${v}" data-k="sort-${v}" aria-pressed="${UI.sort === v}">${label}</button>`;
  return `<div class="feed-sort"><span class="hint" id="sort-label">Sort</span><div class="chips" role="group" aria-labelledby="sort-label">${opt('new', 'Newest')}${opt('top', 'Most support')}</div></div>`;
}
function topNoteHTML(n) {
  const where = UI.cat === 'All' ? '' : UI.cat === MINE ? ' of yours' : ` in ${UI.cat}`;
  return `<p class="hint new-since" data-k="top-note"><b>${n ? `Top ${fmt(n)}` : 'No posts'}${esc(where)}</b> from the last ${TOP_DAYS} days${n ? ', with the most reactions from other members first' : ' yet'}. Finally, a ranking where nobody gets rejected.</p>`;
}
// Feed search: words to look for in post text, tidied the way the server reads them.
const SEARCH_MIN = 2, SEARCH_MAX = 40;
const cleanSearch = v => Array.from(String(v || '').replace(/\s+/g, ' ').trim()).slice(0, SEARCH_MAX).join('').trim();
function searchHTML() {
  return `<form class="feed-search" id="feed-search" role="search" novalidate>
    <label class="sr" for="feed-q">Search posts</label>
    <div class="row"><input id="feed-q" type="search" maxlength="${SEARCH_MAX}" placeholder="Search posts, e.g. interview" autocomplete="off" enterkeyhint="search" aria-keyshortcuts="/" value="${esc(UI.q)}" data-k="feed-q"><button class="btn small" type="submit" data-k="feed-search-go">Search</button></div>
    <p class="err" role="alert" hidden></p>
  </form>`;
}
/* the member's last few Feed searches, remembered only in this browser so they can tap one again */
const RECENT_KEY = 'iamunemployed-recent-searches:';
const RECENT_KEEP = 5;
const recentKey = () => RECENT_KEY + S.nick.toLowerCase();
function recentSearches() {
  let v;
  try { v = JSON.parse(localStorage.getItem(recentKey()) || '[]'); } catch (e) { v = []; }
  if (!Array.isArray(v)) return [];
  const seen = new Set();
  return v.map(cleanSearch).filter(q => Array.from(q).length >= SEARCH_MIN && !seen.has(q.toLowerCase()) && seen.add(q.toLowerCase())).slice(0, RECENT_KEEP);
}
function rememberSearch(q) {
  const keep = [q, ...recentSearches().filter(x => x.toLowerCase() !== q.toLowerCase())].slice(0, RECENT_KEEP);
  try { localStorage.setItem(recentKey(), JSON.stringify(keep)); } catch (e) { /* storage unavailable */ }
}
function forgetRecentSearches() { try { localStorage.removeItem(recentKey()); } catch (e) { /* storage unavailable */ } }
// Under the search box while no search is on: the recent searches as chips, and a way to clear them.
function recentSearchesHTML() {
  if (UI.q) return '';
  const list = recentSearches();
  if (!list.length) return '';
  const chips = list.map((q, i) => `<button class="chip" data-action="search-again" data-i="${i}" data-k="recent-${i}" aria-label="Search again for ${esc(q)}">${esc(q)}</button>`).join('');
  return `<div class="recent-searches" data-k="recent-searches"><span class="hint" id="recent-label">Recent searches</span><div class="chips" role="group" aria-labelledby="recent-label">${chips}</div><button class="tool" data-action="recent-clear" data-k="recent-clear">Clear recent</button></div>`;
}
// Over the results: what was searched, where, and a way back to the whole feed.
function searchNoteHTML(n, more) {
  const where = UI.cat === 'All' ? '' : UI.cat === MINE ? ' in your posts' : ` in ${UI.cat}`;
  const what = n ? `${fmt(n)}${more ? '+' : ''} ${n === 1 && !more ? 'post' : 'posts'} with` : 'No posts with';
  const span = UI.sort === 'top' ? ` from the last ${TOP_DAYS} days, most support first` : '';
  const tail = n ? '. Matches are highlighted.' : UI.cat === 'All' ? ' yet. Try a shorter word.' : ' yet. Try the All chip or a shorter word.';
  return `<p class="hint search-note" tabindex="-1" data-k="search-note"><b>${what} “${esc(UI.q)}”</b>${esc(where)}${span}${tail} <button class="tool" data-action="search-clear" data-k="search-clear">Clear search</button></p>`;
}
// A first post for an empty category: what fits there, and a button that opens the composer in it.
function catEmptyHTML(cat) {
  const g = CAT_GUIDE[cat];
  return `<div class="empty"><p class="hint"><b>Nothing in ${esc(cat)} yet.</b> ${g ? esc(g[0]) : 'Be the first to post.'}</p><button class="btn ghost small" data-action="open-compose" data-cat="${esc(cat)}" data-k="cat-compose">Post in ${esc(cat)}</button></div>`;
}
// Above the member's own posts: how many got new reactions since the last look, and what kind.
function mineGainHTML(posts) {
  const g = UI.mineGain;
  if (!g) return '';
  const got = posts.map(mineGainOf).filter(Boolean);
  if (!got.length) {
    return g.first ? '<p class="note">From your next visit, posts that got new reactions from other members are marked here.</p>' : '';
  }
  const sum = {};
  for (const x of got) for (const k in x) sum[k] = (sum[k] || 0) + x[k];
  return `<p class="hint new-since" data-k="mine-gain"><b>${fmt(got.length)} of your posts</b> got new reactions since your last look: ${esc(supportList(sum))}. Marked below.${S.calm ? '' : ' Better feedback than any application portal.'}</p>`;
}
function feedHTML() {
  if (S.calm && UI.cat === 'Memes') UI.cat = 'All';
  if (S.calm) UI.sort = 'new';
  const cats = ['All', MINE, ...CATS].filter(c => !(S.calm && c === 'Memes'));
  const chips = cats.map(c => `<button class="chip" data-action="cat" data-cat="${esc(c)}" data-k="cat-${esc(c)}" aria-pressed="${UI.cat === c}">${esc(c)}</button>`).join('');
  const f = DATA.feed;
  let body;
  const shown = f && f.cat === UI.cat && f.q === UI.q && f.sort === UI.sort;
  if (!shown || !f.posts) body = shown && f.error ? errorBox(f.error, 'feed-retry') : loadingLine;
  else if (UI.q) {
    const posts = f.posts.filter(p => !(S.calm && p.cat === 'Memes'));
    body = searchNoteHTML(posts.length, f.more) + posts.map(p => postHTML(p, UI.q)).join('');
  } else {
    const posts = f.posts.filter(p => !(S.calm && p.cat === 'Memes'));
    const mine = UI.cat === MINE, top = UI.sort === 'top';
    // New since the last visit: a count on top and a line where the member left off (only in newest-first order).
    const fresh = mine || top ? 0 : posts.filter(isNewPost).length;
    const cut = fresh ? posts.findIndex(p => p.id <= UI.feedSince) : -1;
    const list = posts.map((p, i) => (i === cut && i > 0 ? `<div class="caught-up" role="separator" aria-label="You’re caught up. Older posts below." data-k="caught-up"><span>You’re caught up · older posts</span></div>` : '') + postHTML(p)).join('');
    body = top
      ? topNoteHTML(posts.length) + (posts.length ? list : `<div class="empty"><button class="btn ghost small" data-action="feed-sort" data-sort="new" data-k="top-empty-new">Show newest posts</button></div>`)
      : posts.length
      ? (mine ? `<p class="hint">${posts.length}${f.more ? '+' : ''} ${posts.length === 1 && !f.more ? 'post' : 'posts'} from you. Anonymous ones are marked as yours only on your screen.</p>${mineGainHTML(posts)}`
        : fresh ? `<p class="hint new-since" data-k="new-since"><b>${fresh}${f.more && cut < 0 ? '+' : ''} new</b> since your last look, marked New.${cut > 0 ? ' A line shows where you left off.' : ''}</p>` : '') + list
      : mine
        ? `<div class="empty"><p class="hint">You haven’t posted yet. Everything you share, anonymous posts included, collects here so you can find it again.</p><button class="btn ghost small" data-action="open-compose" data-k="mine-compose">Write your first post</button></div>`
        : UI.cat === 'All' ? emptyBox('No posts yet. Be the first to share something with the queue.') : catEmptyHTML(UI.cat);
  }
  if (shown && f.posts && f.more) {
    body += `<button class="btn ghost small more" data-action="more-posts" data-k="more-posts"${f.loadingMore ? ' disabled' : ''}>${f.loadingMore ? 'Loading…' : 'Show older posts'}</button>`;
  }
  return `<button class="compose-btn" data-action="open-compose" data-k="open-compose"><span class="av ${avClass(S.nick)}" aria-hidden="true">${esc(initials(S.nick))}</span>${composeLabelHTML(loadDraft())}</button>
  ${searchHTML()}
  ${recentSearchesHTML()}
  <div class="chips scroll" role="group" aria-label="Show posts">${chips}</div>
  ${sortHTML()}
  ${body}`;
}

const dayCount = n => `${n} ${n === 1 ? 'day' : 'days'}`;
function decoderHTML() {
  const box = DATA.decoder;
  if (!box || !box.data) return box && box.error ? errorBox(box.error, 'decoder-retry') : loadingLine;
  const {phrase, counts, mine, streak, best} = box.data;
  const d = DECODER[((Number(phrase) || 0) % DECODER.length + DECODER.length) % DECODER.length];
  let body;
  if (mine === null) {
    const tag = streak > 0 ? `${dayCount(streak)} in a row · play today to keep it` : 'Start a streak today';
    body = `<span class="tag">${esc(tag)}</span>
      <p class="decoder-ad">“${esc(d.ad)}”</p>
      <div class="decoder-opts" role="group" aria-label="What does it really mean?">${d.options.map((o, i) =>
        `<button class="btn ghost" data-action="decode" data-pick="${i}" data-k="decode-${i}">${esc(o)}</button>`).join('')}</div>`;
  } else {
    const total = counts.reduce((a, n) => a + n, 0);
    const rows = d.options.map((o, i) => {
      const pct = total ? Math.round(((counts[i] || 0) / total) * 100) : 0;
      const notes = [i === d.real ? 'real meaning' : '', i === mine ? 'your pick' : ''].filter(Boolean).join(' · ');
      return `<li class="${i === d.real ? 'real' : ''}"><span class="decoder-opt">${esc(o)}</span><div class="bar" aria-hidden="true"><i style="width:${pct}%"></i></div><span class="note">${pct}%${notes ? ' · ' + notes : ''}</span></li>`;
    }).join('');
    body = `<span class="tag">${esc(`${dayCount(streak)} in a row · best ${best}`)}</span>
      <p class="decoder-ad">“${esc(d.ad)}”</p>
      <p class="decoder-verdict" tabindex="-1" data-k="decoder-result"><strong>${mine === d.real ? 'Decoded.' : 'Not quite.'}</strong> It means “${esc(d.options[d.real])}”. ${esc(d.line)}</p>
      <ul class="decoder-split" aria-label="How members answered today">${rows}</ul>
      <p class="note">${fmt(total)} ${total === 1 ? 'member has' : 'members have'} decoded today. New phrase tomorrow.</p>
      <button class="btn ghost small decoder-share" data-action="open-decoder-share" data-k="open-decoder-share">Make a card</button>`;
  }
  return `<h2 id="decoder-h">Daily Decoder</h2>
  <p class="hint">One job-ad phrase a day. Pick what it really means. Right or wrong, playing keeps your streak.</p>
  <article class="block decoder" aria-labelledby="decoder-h">${body}${decoderRingHTML(streak, mine !== null)}</article>`;
}

// Progress towards the Decoder Ring badge, counted from the streak that is still alive.
function decoderRingHTML(streak, played) {
  if (decoderBest() >= DECODER_RING_DAYS) return '<p class="note decoder-ring"><strong>Decoder Ring</strong> earned. Fluent in job-ad.</p>';
  const left = Math.max(1, DECODER_RING_DAYS - streak);
  const dw = n => `${n} more ${n === 1 ? 'day' : 'days'} in a row`;
  const how = played
    ? (left === 1 ? 'Come back tomorrow' : `Come back ${dw(left)}`)
    : (left === 1 ? 'Play today' : `Play today and ${dw(left - 1)}`);
  return `<p class="note decoder-ring">${how} to earn the <strong>Decoder Ring</strong> badge.</p>`;
}

/* Catch up: practice the phrases of the last few days the member missed. Practice picks stay in this
   browser only and never touch the streak, the badge or the shared answers. */
const CATCHUP_KEY = 'iamunemployed-catchup:';
const catchupKey = () => CATCHUP_KEY + S.nick.toLowerCase();
function catchupPicks() {
  let v = null;
  try { v = JSON.parse(localStorage.getItem(catchupKey()) || 'null'); } catch (e) { v = null; }
  return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
}
function forgetCatchup() { try { localStorage.removeItem(catchupKey()); } catch (e) { /* storage unavailable */ } }
// Missed days in the window, newest first, each with its phrase and any practice pick.
function catchupDays(data) {
  const today = /^\d{4}-\d{2}-\d{2}$/.test(String(data.day)) ? data.day : S.today.date;
  const played = new Set((Array.isArray(data.history) ? data.history : []).map(h => h.day));
  const picks = catchupPicks(), out = [];
  for (let i = 1; i <= CATCHUP_DAYS; i++) {
    const day = addDays(today, -i);
    if (day < DECODER_START) break;
    if (played.has(day)) continue;
    const pick = Number.isInteger(picks[day]) ? picks[day] : null;
    out.push({day, phrase: (Number(data.phrase) || 0) - i, pick});
  }
  return out;
}
// How members answered on the missed day itself, shown once the member has made a practice pick.
function catchupSplitHTML(data, shown, d) {
  const entry = (Array.isArray(data.past) ? data.past : []).find(x => x && x.day === shown.day);
  const counts = entry && Array.isArray(entry.counts) ? entry.counts.map(n => Math.max(0, Number(n) || 0)) : [];
  const total = counts.reduce((a, n) => a + n, 0);
  if (!total) return '<p class="note" data-k="catchup-split">Nobody decoded this one on the day, so there’s no split to show. Your practice pick stays on this device.</p>';
  const pctOf = i => Math.round(((counts[i] || 0) / total) * 100);
  const rows = d.options.map((o, i) => {
    const notes = [i === d.real ? 'real meaning' : '', i === shown.pick ? 'your practice pick' : ''].filter(Boolean).join(' · ');
    return `<li class="${i === d.real ? 'real' : ''}"><span class="decoder-opt">${esc(o)}</span><div class="bar" aria-hidden="true"><i style="width:${pctOf(i)}%"></i></div><span class="note">${pctOf(i)}%${notes ? ' · ' + notes : ''}</span></li>`;
  }).join('');
  const right = pctOf(d.real);
  const verdict = total < 3 ? '' : shown.pick === d.real
    ? (right < 50 ? ' You beat most of them.' : ' You’re in good company.')
    : (right === 0 ? ' The job ad wins this round.' : right < 50 ? ' Most of them missed it too.' : ' Next time it’s yours.');
  return `<ul class="decoder-split" aria-label="How members answered on ${esc(shortDay(shown.day))}" data-k="catchup-split">${rows}</ul>
      <p class="note">${fmt(total)} ${total === 1 ? 'member' : 'members'} decoded it on the day, ${right}% got it right.${verdict}</p>`;
}
function catchupHTML() {
  const box = DATA.decoder;
  if (!box || !box.data || box.data.mine === null) return '';
  const days = catchupDays(box.data);
  if (!days.length) return '';
  const open = days.filter(x => x.pick === null);
  const shown = days.find(x => x.day === UI.catchupShow && x.pick !== null) || open[0];
  const head = '<h3 id="catchup-h">Catch up</h3>';
  if (!shown) {
    return `${head}<div class="block catchup"><p class="hint" tabindex="-1" data-k="catchup-done">All caught up on the last ${CATCHUP_DAYS} days. You now read job ads better than most hiring managers write them.</p></div>`;
  }
  const d = decoderAt(shown.phrase);
  const left = open.filter(x => x.day !== shown.day).length;
  const leftText = `${left} missed ${left === 1 ? 'phrase' : 'phrases'} left`;
  let body;
  if (shown.pick === null) {
    body = `<p class="decoder-ad">“${esc(d.ad)}”</p>
      <div class="decoder-opts" role="group" aria-label="What does it really mean?">${d.options.map((o, i) =>
        `<button class="btn ghost" data-action="catchup-pick" data-day="${shown.day}" data-pick="${i}" data-k="catchup-${i}">${esc(o)}</button>`).join('')}</div>`;
  } else {
    const ok = shown.pick === d.real;
    body = `<p class="decoder-ad">“${esc(d.ad)}”</p>
      <p class="decoder-verdict" tabindex="-1" data-k="catchup-result"><strong>${ok ? 'Decoded.' : 'Not quite.'}</strong> It means “${esc(d.options[d.real])}”. ${esc(d.line)}</p>
      ${catchupSplitHTML(box.data, shown, d)}
      ${left ? '<button class="btn ghost small catchup-next" data-action="catchup-next" data-k="catchup-next">Next missed phrase</button>' : ''}`;
  }
  return `${head}
  <p class="hint">Phrases from days you missed. Practice only: they don’t change your streak and nobody else sees your picks.</p>
  <article class="block catchup" aria-labelledby="catchup-h">
    <span class="tag">${esc(`Missed · ${shortDay(shown.day)} · ${leftText}`)}</span>
    ${body}
  </article>`;
}

// Last week's Unicorn of the Week: the ad (or tied ads) with the most votes, and how the member's own vote did.
function lastUnicornHTML(last) {
  if (!last || !Array.isArray(last.counts) || !Array.isArray(last.winners) || !/^\d{4}-\d{2}-\d{2}$/.test(String(last.week))) return '';
  const winners = last.winners.filter(i => Number.isInteger(i) && ADS[i]);
  if (!winners.length) return '';
  const total = last.counts.reduce((s, n) => s + (Number(n) || 0), 0);
  const votes = n => `${fmt(n)} ${n === 1 ? 'vote' : 'votes'}`;
  const tie = winners.length > 1;
  const mine = Number.isInteger(last.mine) && ADS[last.mine] ? last.mine : null;
  const range = `${esc(shortDay(last.week))} to ${esc(shortDay(addDays(last.week, 6)))}`;
  const ads = winners.map(i => {
    const n = Number(last.counts[i]) || 0;
    return `<article class="ad voted">
      <div class="co"><span class="tag">${tie ? 'Joint winner' : 'Winner'}</span> · <span class="blur" aria-hidden="true">${esc(ADS[i].co)}</span><span class="sr">Company name hidden</span></div>
      <p class="ad-text">“${esc(ADS[i].text)}”</p>
      <div class="votes"><div class="bar" aria-hidden="true"><i style="width:${pctOf(n, total)}%"></i></div><span>${pctOf(n, total)}% · ${votes(n)} of ${fmt(total)}${mine === i ? ' · your vote' : ''}</span></div>
    </article>`;
  }).join('');
  const line = mine === null ? 'You didn’t vote that week. This week’s vote is just below.'
    : winners.includes(mine) ? `You called it. Your eye for absurd job ads is ${tie ? 'shared by many' : 'unmatched'}.`
    : 'Your pick lost, which only proves how much competition there is for the most absurd ad.';
  return `<div class="block unicorn-last" role="group" aria-labelledby="unicorn-last-h">
    <h3 id="unicorn-last-h">Last week’s Unicorn</h3>
    <p class="hint">${tie ? `A ${winners.length}-way tie` : 'The winner'} of the vote from ${range}.</p>
    ${ads}
    <p class="hint">${esc(line)}</p>
  </div>`;
}
function funHTML() {
  if (S.calm) return calmBox('Games');
  const month = new Date().toLocaleString('en-US', {month: 'long'});
  const u = DATA.unicorn;
  let ads;
  if (!u || !u.data) ads = u && u.error ? errorBox(u.error, 'unicorn-retry') : loadingLine;
  else {
    const {counts, mine} = u.data;
    const total = counts.reduce((s, n) => s + n, 0);
    ads = `<div class="stack">${ADS.map((a, i) => {
      const v = counts[i] || 0;
      const pct = total ? Math.round((v / total) * 100) : 0;
      return `<article class="ad ${mine === i ? 'voted' : ''}">
        <div class="co"><span class="blur" aria-hidden="true">${esc(a.co)}</span><span class="sr">Company name hidden</span> · ${a.when}</div>
        <p class="ad-text">“${esc(a.text)}”</p>
        ${mine === null
          ? `<button class="btn small ticket" data-action="vote" data-ad="${i}" data-k="vote-${i}">Vote for this one</button>`
          : `<div class="votes"><div class="bar" aria-hidden="true"><i style="width:${pct}%"></i></div><span>${pct}% · ${fmt(v)} ${v === 1 ? 'vote' : 'votes'}${mine === i ? ' · your vote' : ''}</span></div>`}
      </article>`;
    }).join('')}</div>`;
    ads = lastUnicornHTML(u.data.last) + ads;
  }
  const win = winningLines();
  const winCells = new Set(win.flat());
  const reach = bingoReach();
  const cells = S.bingo.order.map((pi, idx) => {
    const free = pi === FREE;
    const on = free || S.bingo.marks.includes(idx);
    const near = !on && reach.finishers.has(idx);
    return `<button class="cell ${free ? 'free' : ''} ${winCells.has(idx) ? 'win' : ''} ${near ? 'near' : ''}" data-action="cell" data-cell="${idx}" data-k="cell-${idx}" aria-pressed="${on}" ${free ? 'disabled' : ''}>${free ? 'STILL HERE' : esc(PHRASES[pi])}${near ? '<span class="sr"> (completes a line)</span>' : ''}</button>`;
  }).join('');
  return `
  ${decoderHTML()}
  ${catchupHTML()}
  <h2>Unicorn of the Week</h2>
  <p class="hint">Vote for the most absurd job ad. The winner becomes Friday’s meme. Company names are hidden automatically. Example ads.</p>
  ${ads}
  <h2>Rejection Bingo · ${month}</h2>
  <p class="hint">Tap everything that happened to you this month. Get a full line to win.</p>
  ${bingoReachHTML(reach, win.length > 0)}
  <div class="bingo">${cells}</div>
  ${win.length ? `<div class="block win-banner"><strong>BINGO!</strong><p class="hint">A full line of corporate nonsense. Share it with the queue.</p><div class="row wrap"><button class="btn" data-action="open-bingo-share" data-k="open-bingo-share" aria-haspopup="dialog">Make a card</button><button class="btn ghost" data-action="copy-bingo" data-k="copy-bingo">Copy caption</button></div></div>` : ''}
  <button class="btn ghost" data-action="bingo-new" data-k="bingo-new">New card</button>`;
}

function meHTML() {
  const d = days();
  const since = parseYmd(S.startDate).toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'});
  const status = S.escaped ? `Escaped after ${S.escapedDays} days` : `In the queue since ${since}`;
  const base = S.escaped ? S.escapedDays : d;
  const tiles = [[S.totals.applied, 'applications'], [S.totals.interview, 'interviews'], [S.totals.rejected, 'rejections'], [S.totals.ghosted, 'ghostings'], [S.totals.course, 'courses'], [Math.round(base * 0.95), 'iced coffees (est.)']];
  const earned = earnedIds();
  const badges = BADGES.map(b => {
    const got = earned.has(b.id);
    let state;
    if (got) state = `<span class="state">Earned${b.id === 'podium' && S.podium && /^\d{4}-\d{2}-\d{2}$/.test(String(S.podium.week)) ? ` · ${esc(podiumWhen(S.podium))}` : ''}</span>`;
    else if (b.claim) state = `<button class="btn small ghost" data-action="claim" data-badge="${b.id}" data-k="claim-${b.id}">It happened to me</button>`;
    else if (b.prog) { const [n, m] = b.prog(); state = `<div class="bar" aria-hidden="true"><i style="width:${Math.round((n / m) * 100)}%"></i></div><span class="state">${n} / ${m}</span>`; }
    else if (b.soon) state = '<span class="state">Comes with referrals</span>';
    else state = '<span class="state">Locked</span>';
    return `<div class="badge ${got ? 'earned' : ''}"><b>${b.name}</b><small>${esc(b.desc)}</small>${state}</div>`;
  }).join('');
  const countryOpts = COUNTRIES.map(([c, n]) => `<option value="${c}"${S.country === c ? ' selected' : ''}>${n}</option>`).join('');
  return `
  <div class="profile"><span class="av big ${avClass(S.nick)}" aria-hidden="true">${esc(initials(S.nick))}</span>
    <div class="pmeta"><h2>${esc(S.nick)}</h2><p class="hint">${status} · ${esc(S.industry)} · ${countryName(S.country)}</p>
      <div class="pills">${S.escaped ? '' : `<span class="pill joke">${titleFor(d)}</span>`}${S.escapeNo ? '<span class="pill esc">Escapee</span>' : ''}${S.escaped && S.mentor ? '<span class="pill">Mentor</span>' : ''}${S.admin ? '<span class="pill">Admin</span>' : ''}</div></div></div>
  <h3>Your Wrapped so far</h3>
  <div class="wrapped">${tiles.map(([n, l]) => `<div><b>${fmt(n)}</b><span>${l}</span></div>`).join('')}</div>
  ${streakBestHTML()}
  ${recordsHTML()}
  ${supportHTML()}
  ${moodStripHTML()}
  ${activityHTML()}
  ${weekCompareHTML()}
  ${outcomesHTML()}
  ${decoderHistoryHTML()}
  <h3>Badges</h3>
  <div class="badges">${badges}</div>
  <h3>Settings</h3>
  <div class="settings">
    <label class="set" for="set-public"><span><b>Show me on public leaderboards</b><small>Always under your nickname. When off, only you see your row.</small></span><input type="checkbox" class="switch" role="switch" id="set-public" data-k="set-public"${S.publicBoard ? ' checked' : ''}></label>
    <label class="set" for="set-calm"><span><b>Not in the mood for jokes today</b><small>Hides memes, titles, leaderboards and games.</small></span><input type="checkbox" class="switch" role="switch" id="set-calm" data-k="set-calm"${S.calm ? ' checked' : ''}></label>
    <button class="set kb-only" type="button" data-action="open-keys" data-k="open-keys" aria-keyshortcuts="?"><span><b>Keyboard shortcuts</b><small>Switch tabs with 1 to 5, start a post with N, move through the Feed with J and K, react with R, log a move with M and undo it with U. Press ? any time.</small></span></button>
    <div class="set"><span><b><label for="set-country">Country</label></b><small>Sets your helplines and resources.</small></span><select id="set-country" data-k="set-country">${countryOpts}</select></div>
  </div>
  <h3>Need to talk to someone?</h3>
  ${helpHTML()}
  <h3>Try this</h3>
  <ul class="tips"><li>Log moves on Queue and climb Grind of the Week.</li><li>Make a meme card with Share my day.</li><li>Post in the Feed, anonymously if you like.</li><li>Get a full line in Rejection Bingo.</li><li>Turn on calm mode above on heavy days.</li></ul>
  <div class="settings">
    <a class="set" href="/features.html" data-k="features"><span><b>See every feature</b><small>Everything the app can do, tab by tab, and what’s new this week.</small></span></a>
  </div>
  <h3>Account</h3>
  <div class="settings">
    <a class="set" href="/api/me/export" download data-k="export"><span><b>Download my data</b><small>Everything iAmUnemployed stores about you, in one file.</small></span></a>
    <button class="set" type="button" data-action="logout" data-k="logout"><span><b>Log out</b><small>Log back in on any device with your nickname and password.</small></span></button>
    <button class="set danger" type="button" data-action="open-delete" data-k="open-delete"><span><b>Delete my account</b><small>Removes your profile, check-ins and posts for good.</small></span></button>
  </div>
  <p class="note">Your account is saved on our server, so it works on any device. <a href="/privacy" target="_blank" rel="noopener">How we handle your data</a></p>`;
}

const VIEWS = {home: () => (S.escaped ? escapedHomeHTML() : homeHTML()), boards: boardsHTML, feed: feedHTML, fun: funHTML, me: meHTML};

/* rendering */
function renderChrome() {
  const dev = $('#device');
  dev.dataset.calm = String(!!S.calm);
  dev.dataset.escaped = String(!!S.escaped);
  $('#logo-word').textContent = S.escaped ? 'WasUnemployed' : 'AmUnemployed';
  $('#logo-sr').textContent = S.escaped ? 'iWasUnemployed' : 'iAmUnemployed';
  $('#streak').textContent = S.streak;
  $$('.tab').forEach(t => { if (t.dataset.tab === UI.tab) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current'); });
  $$('.view').forEach(v => { v.hidden = v.dataset.view !== UI.tab; });
}
function render() {
  if (!S) return;
  if (!VIEWS[UI.tab]) UI.tab = 'home';
  // A new day began while the app was open: fetch today's numbers once.
  const t = todayStr();
  if (S.today.date !== t && UI.refreshedFor !== t) { UI.refreshedFor = t; refreshMe(); }
  renderChrome();
  const a = document.activeElement;
  const key = a && a.dataset ? a.dataset.k : null;
  const v = $('#view-' + UI.tab);
  const typed = {};
  $$('input[id]:not([type="checkbox"])', v).forEach(i => { typed[i.id] = i.value; });
  v.innerHTML = VIEWS[UI.tab]();
  for (const [id, value] of Object.entries(typed)) { const i = v.querySelector('#' + id); if (i) i.value = value; }
  if (key) { const el = $$('[data-k]', v).find(e => e.dataset.k === key); if (el) el.focus({preventScroll: true}); }
  load(UI.tab);
}
function go(tab) { UI.tab = tab; UI.armed = null; saveTab(); render(); $('#views').scrollTop = 0; }

/* loading data for each tab */
const STALE = 30000;
function load(tab) {
  if (tab === 'boards' && !S.calm) loadBoard(UI.board);
  else if (tab === 'feed') loadFeed();
  else if (tab === 'fun' && !S.calm) { loadDecoder(); loadUnicorn(); }
  else if ((tab === 'home' || tab === 'me') && Date.now() - meAt > 60000) refreshMe();
  if (tab === 'me' && !S.calm) loadDecoder();
}
async function fetchInto(holder, key, path, stillShown) {
  const box = holder[key];
  if (box && (box.loading || Date.now() - box.at < STALE)) return;
  holder[key] = {data: box && box.data, loading: true, at: Date.now()};
  try { holder[key] = {data: await api(path), at: Date.now()}; }
  catch (err) { holder[key] = {data: box && box.data, error: err.message, at: Date.now()}; }
  if (S && stillShown()) render();
}
function loadBoard(kind, force) {
  if (force) delete DATA.boards[kind];
  return fetchInto(DATA.boards, kind, '/boards/' + kind, () => UI.tab === 'boards' && UI.board === kind);
}
function loadDecoder(force) {
  if (force) DATA.decoder = null;
  return fetchInto(DATA, 'decoder', '/decoder', () => UI.tab === 'fun' || UI.tab === 'me');
}
function loadUnicorn(force) {
  if (force) DATA.unicorn = null;
  return fetchInto(DATA, 'unicorn', '/unicorn', () => UI.tab === 'fun');
}
function loadFeed(force) {
  const cat = UI.cat, search = UI.q, sort = UI.sort;
  const f = DATA.feed;
  const same = f && f.cat === cat && f.q === search && f.sort === sort;
  if (!force && same && (f.loading || Date.now() - f.at < STALE)) return;
  const seq = ++DATA.feedSeq;
  const keep = same ? f : null;
  DATA.feed = {cat, q: search, sort, posts: keep ? keep.posts : null, more: keep ? keep.more : false, loading: true, at: Date.now()};
  const data = DATA;
  const q = new URLSearchParams(feedQuery(cat, search, sort)).toString();
  api('/posts' + (q ? '?' + q : '')).then(r => {
    if (data.feedSeq === seq) data.feed = {cat, q: search, sort, posts: r.posts, more: r.more, at: Date.now()};
    // Search results and Most support never move the New mark: they skip posts the member has not seen.
    if (data === DATA && S) { markFeedSeen(search || sort === 'top' ? '' : cat, r.posts); if (cat === MINE) markMineSeen(r.posts); }
  }, err => {
    if (data.feedSeq === seq) data.feed = {cat, q: search, sort, posts: data.feed.posts, more: data.feed.more, error: err.message, at: Date.now()};
  }).then(() => { if (S && UI.tab === 'feed') { render(); searchLanded(); } });
}
let refreshing = null;
function refreshMe() {
  if (refreshing || !S) return refreshing;
  refreshing = queued(() => api('/me'))
    .then(r => { if (S) { setMe(r.me); render(); } }, () => { /* keep what is on screen */ })
    .finally(() => { refreshing = null; });
  return refreshing;
}
const findPost = id => (DATA.feed && DATA.feed.posts ? DATA.feed.posts.find(p => p.id === id) : null);
function dropPost(id) { if (DATA.feed && DATA.feed.posts) DATA.feed.posts = DATA.feed.posts.filter(p => p.id !== id); }

// The composer suggests a starter line once a category is chosen for it.
function composeHint(byCat = true) {
  const g = byCat && CAT_GUIDE[$('#composer-cat').value];
  $('#composer-text').placeholder = g ? g[1] : COMPOSE_HINT;
}
/* an unfinished post, kept only in this browser for this member so closing the sheet or the app does not lose it */
const DRAFT_KEY = 'iamunemployed-draft:';
const draftKey = () => DRAFT_KEY + S.nick.toLowerCase();
function loadDraft() {
  let v;
  try { v = JSON.parse(localStorage.getItem(draftKey()) || 'null'); } catch (e) { v = null; }
  if (!v || typeof v !== 'object' || typeof v.text !== 'string' || !v.text.trim()) return null;
  return {text: v.text.slice(0, 500), cat: CATS.includes(v.cat) ? v.cat : '', anon: v.anon === true, at: Number(v.at) || 0};
}
function forgetDraft() { try { localStorage.removeItem(draftKey()); } catch (e) { /* storage unavailable */ } }
// What the composer holds now, saved as the member types; an empty box removes the draft.
function saveDraft() {
  if (!S) return;
  const text = $('#composer-text').value;
  if (!text.trim()) forgetDraft();
  else try { localStorage.setItem(draftKey(), JSON.stringify({text, cat: $('#composer-cat').value, anon: $('#composer-anon').checked, at: Date.now()})); } catch (e) { /* storage unavailable */ }
  draftNote();
}
// Puts this member's draft (or nothing) into the composer, e.g. after signing in.
function fillComposer() {
  const d = S && loadDraft();
  $('#composer-text').value = d ? d.text : '';
  $('#composer-anon').checked = d ? d.anon : false;
  if (d && d.cat && !(S.calm && d.cat === 'Memes')) $('#composer-cat').value = d.cat;
  draftNote(d);
}
function draftNote(d = S && loadDraft()) {
  const note = $('#compose-draft');
  note.hidden = !d;
  disarmDraft();
  const msg = d && d.at && Date.now() - d.at > 60000 ? `Draft from ${ago(d.at)} ago, saved on this device only.` : 'Draft saved on this device only.';
  if (d && $('#compose-draft-msg').textContent !== msg) $('#compose-draft-msg').textContent = msg;
  const label = $('#view-feed .draft-label');
  if (label) label.outerHTML = composeLabelHTML(d);
}
let draftTimer = 0;
function disarmDraft() {
  clearTimeout(draftTimer);
  const b = $('#draft-discard');
  if (!b.classList.contains('armed')) return;
  b.classList.remove('armed');
  b.textContent = 'Discard draft';
}
// The Feed's compose button offers to pick the draft back up.
function composeLabelHTML(d) {
  if (!d) return '<span class="draft-label">Share something with the queue…</span>';
  const t = d.text.trim().replace(/\s+/g, ' ');
  const short = Array.from(t).length > 48 ? Array.from(t).slice(0, 47).join('') + '…' : t;
  return `<span class="draft-label"><b>Continue your draft:</b> ${esc(short)}</span>`;
}

// A toast can carry an Undo for the move just logged (undo = that move's kind). It stays longer then,
// and holds still while the pointer or keyboard focus is on it.
let toastTimer = 0, toastUndo = null;
function hideToast() { $('#toast').hidden = true; toastUndo = null; }
function toastLater(ms) { clearTimeout(toastTimer); toastTimer = setTimeout(hideToast, ms); }
function toast(msg, undo) {
  const el = $('#toast'), act = $('#toast-act');
  el.hidden = true; void el.offsetWidth;
  toastUndo = undo || null;
  $('#toast-msg').textContent = msg;
  act.hidden = !toastUndo;
  if (toastUndo) act.setAttribute('aria-label', `Undo the ${moveLabel(toastUndo)} move you just logged`);
  el.classList.toggle('has-act', !!toastUndo);
  el.hidden = false;
  toastLater(toastUndo ? 7000 : 3400);
}
const toastBox = $('#toast');
toastBox.addEventListener('pointerenter', () => { if (toastUndo) clearTimeout(toastTimer); });
toastBox.addEventListener('pointerleave', () => { if (toastUndo && !toastBox.contains(document.activeElement)) toastLater(2500); });
toastBox.addEventListener('focusin', () => clearTimeout(toastTimer));
toastBox.addEventListener('focusout', e => { if (!toastBox.contains(e.relatedTarget)) toastLater(2500); });

function openOv(id) {
  const o = $('#' + id);
  o._ret = document.activeElement;
  o.hidden = false;
  const f = o.querySelector('textarea:not([readonly]), input:not([type="checkbox"]), button:not(.x)');
  if (f) f.focus({preventScroll: true});
}
function closeOv(o) {
  o.hidden = true;
  const r = o._ret;
  if (r && document.contains(r) && r.offsetParent !== null) r.focus({preventScroll: true});
}
function closeAll() { $$('.overlay').forEach(o => { o.hidden = true; }); $('#scr-ceremony').hidden = true; }

let armTimer = 0;
function arm(key) {
  UI.armed = key;
  clearTimeout(armTimer);
  armTimer = setTimeout(() => { if (UI.armed === key) { UI.armed = null; if (S && UI.tab === 'feed') render(); } }, 3500);
  render();
}

function copyText(text, okMsg) {
  const fallback = () => { const t = $('#copy-text'); t.value = text; openOv('ov-copy'); t.focus(); t.select(); };
  try {
    const p = navigator.clipboard && navigator.clipboard.writeText(text);
    if (!p) { fallback(); return; }
    p.then(() => toast(okMsg || 'Caption copied. Paste it with your card.'), fallback);
  } catch (e) { fallback(); }
}

/* forms */
function formError(form, msg, focusSel) {
  const box = form && $('.err', form);
  if (box) { box.textContent = msg || ''; box.hidden = !msg; }
  if (focusSel) { const f = $(focusSel); if (f) f.focus(); }
}
async function submitting(form, fn) {
  if (form.dataset.busy) return;
  form.dataset.busy = '1';
  const btn = $('button[type="submit"]', form);
  const label = btn ? btn.textContent : '';
  if (btn) { btn.disabled = true; btn.textContent = 'One moment…'; }
  formError(form, '');
  try { await fn(); }
  catch (err) { formError(form, err.message || 'Something went wrong. Please try again.'); }
  finally {
    delete form.dataset.busy;
    if (btn) { btn.disabled = false; btn.textContent = label; }
  }
}

/* share card */
const shareJoke = () => JOKES[UI.joke % JOKES.length](days());
function renderShare() { const d = days(); $('#share-card').innerHTML = memeCard(`iAmUnemployed · DAY ${d}`, shareJoke(), titleFor(d), '#iAmUnemployed'); }
const shareCaption = () => `Day ${days()} of being unemployed. ${shareJoke()} #iAmUnemployed #dayXunemployed`;
function bingoCaption() {
  const month = new Date().toLocaleString('en-US', {month: 'long'});
  const line = winningLines()[0] || [];
  const items = line.map(i => S.bingo.order[i]).filter(pi => pi !== FREE).map(pi => PHRASES[pi].replace(/­/g, ''));
  return `BINGO! Rejection Bingo, ${month} edition: ${items.join(' / ')}. #iAmUnemployed`;
}
// The Rejection Bingo card, once a line is won: the card's marks as a small grid, the winning line spelled out.
const bingoShout = n => (n >= 10 ? 'Blackout BINGO!' : n === 3 ? 'Triple BINGO!' : n === 2 ? 'Double BINGO!' : n > 3 ? `${n}-line BINGO!` : 'BINGO!');
function renderBingoCard() {
  const win = winningLines();
  if (S.calm || !win.length) return false;
  const month = new Date().toLocaleString('en-US', {month: 'long', year: 'numeric'}).toUpperCase();
  const winCells = new Set(win.flat()), marks = S.bingo.marks;
  const marked = new Set([...marks, FREE_AT]).size;
  const grid = S.bingo.order.map((pi, idx) => `<i class="${pi === FREE ? 'free' : marks.includes(idx) ? 'on' : ''}${winCells.has(idx) ? ' win' : ''}"></i>`).join('');
  const items = win[0].map(i => S.bingo.order[i]).filter(pi => pi !== FREE).map(pi => `<li>${esc(PHRASES[pi])}</li>`).join('');
  const label = win.length > 1 ? `One of ${win.length} winning lines:` : 'The winning line:';
  $('#bingo-card').innerHTML = `<div class="meme-card bingo-card"><span class="top">${esc(`REJECTION BINGO · ${month}`)}</span><span class="big">${esc(bingoShout(win.length))}</span><span class="bc-body"><span class="bc-grid" aria-hidden="true">${grid}</span><span class="bc-line"><small>${esc(label)}</small><ul>${items}</ul></span></span><span class="foot"><span>${esc(`${marked} of 16 marked`)}</span><span>#iAmUnemployed</span></span></div>`;
  return true;
}
// The Daily Decoder card and caption, for after today's pick. They show the phrase and its real meaning.
function decoderToday() {
  const data = DATA.decoder && DATA.decoder.data;
  if (!data || data.mine === null) return null;
  return {data, d: DECODER[((Number(data.phrase) || 0) % DECODER.length + DECODER.length) % DECODER.length]};
}
function renderDecoderCard() {
  const t = decoderToday();
  if (!t) return false;
  const {data, d} = t;
  const date = new Date().toLocaleDateString('en-GB', {day: 'numeric', month: 'short'}).toUpperCase();
  $('#decoder-card').innerHTML = `<div class="meme-card decoder-card"><span class="top">${esc(`DAILY DECODER · ${date}`)}</span><span class="big">“${esc(d.ad)}”<span class="means">really means: ${esc(d.options[d.real])}</span></span><span class="sub">${esc(d.line)}</span><span class="foot"><span>${esc(`Decoder streak · ${dayCount(data.streak)}`)}</span><span>#iAmUnemployed</span></span></div>`;
  return true;
}
function decoderCaption() {
  const t = decoderToday();
  if (!t) return '';
  return `Job-ad decoder: “${t.d.ad}” really means “${t.d.options[t.d.real]}”. ${t.d.line} #iAmUnemployed #jobaddecoder`;
}
// The weekly goal card, only once the goal is reached and never in calm mode.
const GOAL_LINES = [
  'Every one of them survived a portal that wanted my CV, then my CV typed out again.',
  'Replies so far: under review. Effort so far: fully reviewed and approved.',
  'Somewhere, an applicant tracking system is tired of me. Good.',
  'Cover letters written: plenty. Ones that started with “I am excited”: fewer than you think.'
];
function goalCard() {
  const g = S.weekGoal || 0, n = S.weekApplied || 0;
  if (S.calm || !g || n < g) return null;
  const mon = addDays(S.today.date, -((parseYmd(S.today.date).getDay() + 6) % 7));
  const reached = goalReachedDay();
  return {g, n, mon, reached, line: GOAL_LINES[Math.floor(parseYmd(mon).getTime() / 6048e5) % GOAL_LINES.length]};
}
function renderGoalCard() {
  const c = goalCard();
  if (!c) return false;
  const week = parseYmd(c.mon).toLocaleDateString('en-GB', {day: 'numeric', month: 'short'}).toUpperCase();
  const when = c.reached ? (c.reached === S.today.date ? 'Reached today' : `Reached on ${parseYmd(c.reached).toLocaleDateString('en-GB', {weekday: 'long'})}`) : 'Goal reached';
  const big = `${c.n} of ${c.g} ${c.g === 1 ? 'application' : 'applications'} sent.`;
  $('#goal-card').innerHTML = `<div class="meme-card goal-card"><span class="top">${esc(`WEEKLY GOAL · WEEK OF ${week}`)}</span><span class="big">${esc(c.n > c.g ? `Goal smashed: ${big}` : `Goal reached: ${big}`)}<span class="sub">${esc(c.line)}</span></span><span class="foot"><span>${esc(when)}</span><span>#iAmUnemployed</span></span></div>`;
  return true;
}
function goalCaption() {
  const c = goalCard();
  return c ? `Weekly goal ${c.n > c.g ? 'smashed' : 'reached'}: ${c.n} of ${c.g} ${c.g === 1 ? 'application' : 'applications'} sent this week. ${c.line} #iAmUnemployed #jobsearch` : '';
}
const escapeCaption = () => `I’m out. ${S.escapedDays} days in the queue, ${S.totals.applied} applications, ${S.totals.interview} interviews. Escapee #${fmt(S.escapeNo)}. #iAmUnemployed #iescaped`;

/* escape ceremony */
function updateCheers() { $$('[data-cheers-home]').forEach(el => { el.textContent = cheersText(); }); }
function confetti() {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = $('#confetti');
  const r = c.getBoundingClientRect();
  if (!r.width || !r.height) return;
  const dpr = window.devicePixelRatio || 1;
  c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr);
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const cs = getComputedStyle(document.documentElement);
  const cols = ['--ticket', '--escape', '--led', '--av-a-ink'].map(v => cs.getPropertyValue(v).trim() || '#F2C230');
  const P = Array.from({length: 150}, (_, i) => ({x: Math.random() * r.width, y: -Math.random() * r.height * 0.6 - 10, vx: (Math.random() - 0.5) * 1.6, vy: 1.6 + Math.random() * 2.6, a: Math.random() * 6.28, va: (Math.random() - 0.5) * 0.25, w: 5 + Math.random() * 5, h: 8 + Math.random() * 7, col: cols[i % cols.length]}));
  const t0 = performance.now();
  const frame = t => {
    ctx.clearRect(0, 0, r.width, r.height);
    let alive = false;
    for (const p of P) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.02; p.a += p.va;
      if (p.y < r.height + 20) alive = true;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.col; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
    }
    if (alive && t - t0 < 7000 && !$('#scr-ceremony').hidden) requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, r.width, r.height);
  };
  requestAnimationFrame(frame);
}

/* posting and escaping */
function publishPost(p, msg) {
  return submitting($('#compose-form'), () => queued(async () => {
    await api('/posts', 'POST', p);
    $('#composer-text').value = '';
    $('#composer-anon').checked = false;
    forgetDraft();
    draftNote(null);
    closeOv($('#ov-compose'));
    if (UI.cat !== MINE && UI.cat !== p.cat) UI.cat = 'All';
    UI.q = ''; // a search could hide the new post
    UI.sort = 'new'; // and a new post with no reactions yet would sit at the bottom of Most support
    const box = $('#feed-q');
    if (box) box.value = '';
    DATA.feed = null;
    go('feed');
    toast(msg);
  }));
}
function onCompose(form) {
  const text = $('#composer-text').value.trim();
  if (!text) return formError(form, 'Write something first.', '#composer-text');
  const p = {cat: $('#composer-cat').value, text, anon: $('#composer-anon').checked};
  if (CRISIS.test(text)) { UI.pending = p; $('#crisis-help').innerHTML = helpHTML(); openOv('ov-crisis'); return; }
  return publishPost(p, 'Posted to the queue.');
}
function onEscape(form) {
  const role = $('#esc-role').value.trim().slice(0, 40);
  const wall = $('#esc-wall').checked;
  return submitting(form, () => queued(async () => {
    const names = await withBadges(async () => setMe((await api('/escape', 'POST', {role, wall})).me));
    UI.backConfirm = false;
    DATA.boards = {};
    DATA.feed = null;
    closeOv($('#ov-escape'));
    const d = S.escapedDays;
    $('#cer-ticket').innerHTML = `<div class="tk-label">iWasUnemployed</div><span class="led big ok">${pad(d)}</span><div class="tk-sub">days in the queue</div><div class="tk-pills"><span class="pill on-esc">Escapee #${fmt(S.escapeNo)}</span>${S.escapeRole ? `<span class="pill on-esc">${esc(S.escapeRole)}</span>` : ''}</div>`;
    $('#cer-stats').innerHTML = [[S.totals.applied, 'applications'], [S.totals.interview, 'interviews'], [S.totals.rejected, 'rejections survived'], [Math.round(d * 0.95), 'iced coffees (est.)']].map(([n, l]) => `<div><b>${fmt(n)}</b><span>${l}</span></div>`).join('');
    $('#cer-badges').textContent = names.length ? `Badge unlocked: ${names.join(', ')}. Your profile now says iWasUnemployed.` : 'Your profile now says iWasUnemployed.';
    UI.tab = 'home'; saveTab(); render();
    const scr = $('#scr-ceremony');
    scr.hidden = false; scr.scrollTop = 0;
    updateCheers();
    $('#cer-done').focus({preventScroll: true});
    confetti();
  }));
}
function onHire() {
  const input = $('#hire-role');
  const role = input.value.trim().slice(0, 40);
  if (!role) { toast('Add the role first.'); input.focus(); return; }
  return queued(async () => {
    await api('/posts', 'POST', {kind: 'hiring', role});
    const field = $('#hire-role');
    if (field) field.value = '';
    DATA.feed = null;
    toast('Posted to the Feed. Referrals make the queue shorter.');
  });
}
function saveSettings(change, okMsg) {
  return queued(async () => {
    try { setMe((await api('/me', 'PATCH', change)).me); DATA.boards = {}; toast(okMsg()); }
    catch (err) { toast(err.message); }
    render();
  });
}
function focusKey(k) { const el = $(`#view-${UI.tab} [data-k="${k}"]`); if (el) el.focus({preventScroll: true}); }
function onSearch(form) {
  const i = $('#feed-q', form);
  const q = cleanSearch(i.value);
  if (q && Array.from(q).length < SEARCH_MIN) return formError(form, `Type at least ${SEARCH_MIN} characters to search.`, '#feed-q');
  runSearch(q);
}
// Runs a search from the box or from a recent-search chip, and remembers it on this device.
function runSearch(q) {
  const i = $('#feed-q');
  if (i) i.value = q;
  if (q) rememberSearch(q);
  UI.q = q;
  UI.searchJump = !!q;
  render();
  $('#views').scrollTop = 0;
  searchLanded();
}
// After a search, focus moves to the line that says what was found, so screen readers read it out.
function searchLanded() {
  const note = UI.searchJump && UI.tab === 'feed' ? $('#view-feed [data-k="search-note"]') : null;
  if (note) { UI.searchJump = false; note.focus({preventScroll: true}); }
}
function saveGoal(n, okMsg) {
  return queued(async () => {
    const names = await withBadges(async () => setMe((await api('/me', 'PATCH', {weekGoal: n})).me));
    UI.goalEdit = false;
    toast(okMsg + unlockedMsg(names));
    render();
    focusKey('goal-edit');
  });
}
function onGoal(form) {
  const raw = $('#goal-n').value.trim();
  const n = Number(raw);
  if (!/^\d{1,2}$/.test(raw) || n < 1 || n > GOAL_MAX) return formError(form, `Pick a number from 1 to ${GOAL_MAX}.`, '#goal-n');
  return submitting(form, () => saveGoal(n, `Goal set: ${n} ${n === 1 ? 'application' : 'applications'} this week. You’ve got this.`));
}
function saveBingo() {
  const card = JSON.parse(JSON.stringify(S.bingo));
  queued(() => api('/me/game', 'PUT', {bingo: card})).catch(err => toast(err.status ? err.message : 'Couldn’t save your bingo card. Check your connection.'));
}

/* signing up, logging in, resetting the password */
const PANES = ['ob-1', 'ob-form', 'ob-login', 'ob-reset', 'ob-3'];
function showPane(id, focusSel) {
  $('#scr-splash').hidden = true;
  const scr = $('#scr-onboard');
  scr.hidden = false;
  for (const p of PANES) $('#' + p).hidden = p !== id;
  $$('#scr-onboard .err').forEach(e => { e.hidden = true; });
  scr.scrollTop = 0;
  const f = focusSel ? $(focusSel) : $('#' + id + ' .btn');
  if (f) f.focus({preventScroll: true});
}
function startSignup() {
  $('#ob-nick').value = '';
  $('#ob-pass').value = '';
  $('#ob-industry').value = 'Other';
  $('#ob-country').value = guessCountry();
  const t = todayStr(), st = $('#ob-start');
  st.max = t; st.value = addDays(t, -30);
  // reuse the start date picked on the homepage ticket, if there is one
  try { const v = localStorage.getItem('iamunemployed-landing-start'); if (v && /^\d{4}-\d{2}-\d{2}$/.test(v) && v <= t) st.value = v; } catch (e) { /* storage unavailable */ }
  $('#ob-public').checked = false;
  showPane('ob-form', '#ob-nick');
}
function enterApp(me) {
  forget();
  setMe(me);
  UI.board = 'legends';
  UI.cat = 'All';
  UI.dayRecord = null;
  $('#scr-splash').hidden = true;
  fillComposer();
  UI.newSupport = supportSince();
  render();
  const podium = podiumNews();
  if (UI.newSupport) {
    const n = supportCount(UI.newSupport);
    toast(`Since your last visit, other members left ${fmt(n)} ${n === 1 ? 'reaction' : 'reactions'} on your posts: ${supportList(UI.newSupport)}.${S.calm ? '' : ' Faster than any recruiter.'}${podium ? ' ' + podium : ''}`);
  } else if (podium) toast(podium);
}
function showCode(code, isNew) {
  const d = days();
  UI.code = code;
  UI.codeIsNew = isNew;
  $('#ob-3').innerHTML = `
    ${isNew
      ? `<div class="tk"><div class="tk-label">Your number</div><span class="led big">${pad(d)}</span><div class="tk-sub">days in the queue</div><div class="tk-pills"><span class="pill on-tk">${titleFor(d)}</span></div></div>
    <h1>You’re in, ${esc(S.nick)}.</h1>
    <p class="hint">Your title gets more ridiculous the longer you wait. The real goal is the Escapees board, and the whole queue is rooting for you.</p>`
      : `<h1>New password saved.</h1><p class="hint">You’re logged in here, and logged out everywhere else.</p>`}
    <div class="field"><b>Your recovery code</b>
      <div class="code-box">${esc(code)}</div>
      <small>Save it somewhere safe, like your password manager or a photo. If you forget your password, it’s the only way back in, and we can’t show it again.</small></div>
    <button class="btn ghost wide" type="button" data-action="copy-code">Copy the code</button>
    ${isNew ? `<button class="btn ticket wide" type="button" data-action="ob-share">Share my Day ${d}</button>` : ''}
    <button class="btn wide" type="button" data-action="ob-done">${isNew ? 'Enter the queue' : 'Back to the queue'}</button>`;
  showPane('ob-3');
}
function onSignup(form) {
  const nick = cleanNick($('#ob-nick').value);
  $('#ob-nick').value = nick;
  const pass = $('#ob-pass').value;
  const start = $('#ob-start').value;
  if (Array.from(nick).length < 3) return formError(form, 'Pick a nickname with at least 3 letters or numbers, or tap Suggest.', '#ob-nick');
  if (pass.length < 8) return formError(form, 'Use a password with at least 8 characters.', '#ob-pass');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return formError(form, 'Pick the day your job search started.', '#ob-start');
  if (start > todayStr()) return formError(form, 'Your start date can’t be in the future.', '#ob-start');
  return submitting(form, async () => {
    const key = await passwordKey(nick, pass);
    const r = await api('/auth/signup', 'POST', {nick, key, industry: $('#ob-industry').value, country: $('#ob-country').value, startDate: start, publicBoard: $('#ob-public').checked});
    $('#ob-pass').value = '';
    UI.tab = 'home';
    saveTab();
    enterApp(r.me);
    showCode(r.recoveryCode, true);
  });
}
function onLogin(form) {
  const nick = cleanNick($('#li-nick').value);
  const pass = $('#li-pass').value;
  if (!nick) return formError(form, 'Type your nickname.', '#li-nick');
  if (!pass) return formError(form, 'Type your password.', '#li-pass');
  return submitting(form, async () => {
    const r = await api('/auth/login', 'POST', {nick, key: await passwordKey(nick, pass)});
    $('#li-pass').value = '';
    enterApp(r.me);
    $('#scr-onboard').hidden = true;
    toast(`Welcome back, ${S.nick}.`);
  });
}
function onReset(form) {
  const nick = cleanNick($('#rs-nick').value);
  const code = $('#rs-code').value;
  const pass = $('#rs-pass').value;
  if (!nick) return formError(form, 'Type your nickname.', '#rs-nick');
  if (code.toUpperCase().replace(/[^A-Z0-9]/g, '').length !== 16) return formError(form, 'The recovery code has 16 letters and numbers.', '#rs-code');
  if (pass.length < 8) return formError(form, 'Use a new password with at least 8 characters.', '#rs-pass');
  return submitting(form, async () => {
    const r = await api('/auth/reset', 'POST', {nick, code, key: await passwordKey(nick, pass)});
    $('#rs-pass').value = '';
    $('#rs-code').value = '';
    enterApp(r.me);
    showCode(r.recoveryCode, false);
  });
}
function onDelete(form) {
  const typed = cleanNick($('#del-nick').value);
  if (typed.toLowerCase() !== S.nick.toLowerCase()) return formError(form, 'Type your nickname exactly to confirm.', '#del-nick');
  return submitting(form, () => queued(async () => {
    await api('/me', 'DELETE', {nick: typed});
    forgetSupportSeen();
    forgetClimb();
    forgetFeedSeen();
    forgetMineSeen();
    forgetCatchup();
    forgetRecentSearches();
    forgetDraft();
    closeAll();
    forget();
    fillComposer();
    showPane('ob-1');
    toast('Your account and everything in it are deleted.');
  }));
}
function signedOut() {
  forget();
  closeAll();
  showPane('ob-login', '#li-nick');
  toast('Please log in again.');
}
async function boot() {
  $('#splash-msg').textContent = 'Getting your ticket…';
  $('#splash-retry').hidden = true;
  $('#scr-splash').hidden = false;
  try {
    enterApp((await api('/me')).me);
  } catch (err) {
    if (err.status === 401) {
      // the homepage links here with #login for members who already have an account
      if (location.hash === '#login') showPane('ob-login', '#li-nick'); else showPane('ob-1');
      return;
    }
    $('#splash-msg').textContent = err.message;
    $('#splash-retry').hidden = false;
  }
}

// Removes one of today's moves of kind k. fromToast: the member tapped Undo in the toast for the move just logged.
function undoMove(k, fromToast) {
  return queued(async () => {
    if (!S.today.moves[k]) return toast(`No ${moveLabel(k)} left to undo today.`);
    setMe((await api('/moves', 'DELETE', {kind: k})).me);
    delete DATA.boards.grind;
    const left = MOVES.filter(([m]) => S.today.moves[m]);
    if (!left.length) UI.movesFix = false;
    render();
    if (fromToast) { if (UI.tab === 'home') focusKey(`move-${k}`); }
    else if (!S.today.moves[k]) focusKey(left.length ? `undo-${left[0][0]}` : `move-${k}`);
    toast(`Removed one ${moveLabel(k)} from today.${S.calm ? '' : ' If only “we’ll be in touch” came with an undo button.'}`);
  });
}

/* actions */
const A = {
  tab: el => go(el.dataset.tab),
  mood(el) {
    const k = el.dataset.mood;
    return queued(async () => {
      const streakBefore = S.streak || 0, rec = streakSnap();
      const names = await withBadges(async () => setMe((await api('/checkin', 'POST', {mood: k})).me));
      const msg = MOOD_TOAST[k] + newRecordMsg(rec) + unlockedMsg(names);
      render();
      if (!celebrateStreak(streakBefore, msg)) toast(msg);
    });
  },
  move(el) {
    const k = el.dataset.move;
    return queued(async () => {
      const before = S.grindRank, appliedBefore = S.weekApplied || 0, streakBefore = S.streak || 0, rec = streakSnap(), dayRec = recordSnap();
      const names = await withBadges(async () => setMe((await api('/moves', 'POST', {kind: k})).me));
      let msg = k === 'ghosted' ? `Ghosting logged. Ghost Whisperer ${Math.min(S.totals.ghosted, 10)}/10.` : MOVE_TOAST[k];
      if (S.weekGoal && appliedBefore < S.weekGoal && S.weekApplied >= S.weekGoal) {
        msg += ' Weekly goal reached!';
        const run = S.goalStreak ? S.goalStreak.current : 0;
        if (run > 1) msg += ` That’s ${weeksText(run)} in a row.`;
      }
      if (!S.calm && S.grindRank < before) msg += ` You’re now #${S.grindRank} on Grind of the Week.`;
      msg += newRecordMsg(rec) + newDayRecordMsg(dayRec);
      delete DATA.boards.grind;
      msg += unlockedMsg(names);
      render();
      if (!celebrateStreak(streakBefore, msg)) toast(msg, k);
    });
  },
  'moves-fix'() { UI.movesFix = !UI.movesFix; render(); },
  'move-undo': el => undoMove(el.dataset.move, false),
  'toast-undo'() {
    const k = toastUndo;
    hideToast();
    if (k) return undoMove(k, true);
  },
  'recap-hide'() { UI.recapHidden = lastMonday(); hideRecap(); render(); focusKey(`mood-${MOODS[0][0]}`); toast('Recap hidden. A fresh one arrives next Monday.'); },
  'mood-day'(el) { const d = el.dataset.day; UI.moodDay = UI.moodDay === d ? null : d; render(); },
  'goal-edit'() { UI.goalEdit = true; render(); const i = $('#goal-n'); if (i) { i.focus({preventScroll: true}); i.select(); } },
  'goal-cancel'() { UI.goalEdit = false; render(); focusKey('goal-edit'); },
  'goal-clear'() { return saveGoal(0, 'Goal removed. Set a new one whenever you like.'); },
  'open-share'() { UI.joke = days() % JOKES.length; renderShare(); openOv('ov-share'); },
  shuffle() { UI.joke = (UI.joke + 1) % JOKES.length; renderShare(); },
  'copy-share'() { copyText(shareCaption()); },
  'open-escape'() { $('#esc-role').value = ''; $('#esc-wall').checked = true; formError($('#escape-form'), ''); openOv('ov-escape'); },
  close(el) { const o = el.closest('.overlay'); if (o) closeOv(o); },
  'back-ask'() { UI.backConfirm = true; render(); const b = $('[data-k="back-no"]'); if (b) b.focus({preventScroll: true}); },
  'back-no'() { UI.backConfirm = false; render(); },
  'back-yes'() {
    return queued(async () => {
      const names = await withBadges(async () => setMe((await api('/back', 'POST')).me));
      UI.backConfirm = false;
      DATA.boards = {};
      toast('Welcome back. No shame, and your Escapee badge stays.' + unlockedMsg(names)); render();
    });
  },
  board(el) { UI.board = el.dataset.board; render(); },
  'board-retry'() { loadBoard(UI.board, true); render(); },
  'climb-move'() { jumpToMoves(); },
  ladder() { UI.ladder = !UI.ladder; render(); },
  'esc-filter'(el) { UI.escFilter = el.dataset.f; render(); },
  'wall-cheer'(el) {
    const box = DATA.boards.escapees, no = Number(el.dataset.no);
    const row = box && box.data && box.data.rows.find(x => x.no === no);
    if (!row || !row.post || row.me) return;
    const paint = () => {
      const b = $(`#view-boards [data-k="cheer-${no}"]`);
      if (b) { b.setAttribute('aria-pressed', String(row.cheered)); b.querySelector('.cheer-count').textContent = fmt(row.congrats); }
      // keep the escape's post in a loaded Feed in step
      const p = findPost(row.post);
      if (p) { p.my.congrats = row.cheered; p.r.congrats = row.congrats; }
    };
    const was = {on: row.cheered, n: row.congrats}, on = !was.on;
    row.cheered = on; row.congrats = Math.max(0, was.n + (on ? 1 : -1)); paint();
    return queued(async () => {
      try {
        const res = await api(`/posts/${row.post}/react`, 'POST', {r: 'congrats', on});
        row.cheered = !!res.on; row.congrats = Number(res.count) || 0;
        if (on && row.cheered) toast(`Congrats sent to ${row.nick}. Escapes are a party for everyone.`);
      } catch (err) { row.cheered = was.on; row.congrats = was.n; toast(err.message); }
      paint();
    });
  },
  'outcome-span'(el) { UI.outcomeSpan = el.dataset.span; render(); },
  'act-week'(el) { const w = el.dataset.week; UI.actWeek = UI.actWeek === w ? null : w; render(); },
  'act-kind'(el) { UI.actKind = el.dataset.kind === 'applied' ? 'applied' : 'all'; render(); },
  'join-board'() { return saveSettings({publicBoard: true}, () => `You’re on the boards as ${S.nick}.`); },
  cat(el) { UI.cat = el.dataset.cat; render(); },
  'feed-sort'(el) {
    const was = UI.sort;
    UI.sort = el.dataset.sort === 'top' && !S.calm ? 'top' : 'new';
    render();
    if (UI.sort !== was) focusKey('sort-' + UI.sort);
  },
  'my-posts'() { UI.cat = MINE; go('feed'); },
  'feed-retry'() { loadFeed(true); render(); },
  'search-clear'() {
    UI.q = '';
    const i = $('#feed-q');
    if (i) i.value = '';
    render();
    focusKey('feed-q');
  },
  'search-again'(el) {
    const q = recentSearches()[Number(el.dataset.i)];
    if (q) runSearch(q);
  },
  'recent-clear'() {
    forgetRecentSearches();
    render();
    focusKey('feed-q');
    toast('Recent searches cleared from this device.');
  },
  'more-posts'() {
    const f = DATA.feed;
    if (!f || !f.posts || !f.more || f.loadingMore || !f.posts.length) return;
    f.loadingMore = true; render();
    const q = new URLSearchParams({...feedQuery(f.cat, f.q, f.sort), before: String(f.posts[f.posts.length - 1].id)});
    const data = DATA;
    return api('/posts?' + q).then(r => {
      f.posts = f.posts.concat(r.posts.filter(p => !f.posts.some(x => x.id === p.id))); f.more = r.more;
      if (data === DATA && S && f.cat === MINE) markMineSeen(r.posts);
    })
      .finally(() => { f.loadingMore = false; if (UI.tab === 'feed') render(); });
  },
  'open-keys'() { openOv('ov-keys'); },
  'open-compose'(el) {
    formError($('#compose-form'), '');
    // start in the category being browsed (or the one an empty state asked for)
    // a saved draft keeps its own category unless a Post in button asks for one
    const asked = el && el.dataset && el.dataset.cat;
    const draft = loadDraft();
    const want = asked || (draft ? '' : UI.tab === 'feed' ? UI.cat : '');
    const pick = CATS.includes(want) && !(S.calm && want === 'Memes');
    if (pick) $('#composer-cat').value = want;
    composeHint(pick || !!draft);
    if (draft && pick && draft.cat !== want) saveDraft();
    else draftNote(draft);
    openOv('ov-compose');
  },
  react(el) {
    const id = Number(el.dataset.post), r = el.dataset.r;
    const p = findPost(id);
    if (!p) return;
    const paint = () => {
      const b = $(`#view-feed [data-k="react-${id}-${r}"]`);
      if (b) { b.setAttribute('aria-pressed', String(!!p.my[r])); b.querySelector('span').textContent = fmt(p.r[r] || 0); }
    };
    const was = {on: !!p.my[r], n: p.r[r] || 0};
    const on = !was.on;
    p.my[r] = on; p.r[r] = Math.max(0, was.n + (on ? 1 : -1)); paint();
    return queued(async () => {
      try { const res = await api(`/posts/${id}/react`, 'POST', {r, on}); p.my[r] = res.on; p.r[r] = res.count; }
      catch (err) { p.my[r] = was.on; p.r[r] = was.n; toast(err.message); }
      paint();
    });
  },
  report(el) {
    const id = Number(el.dataset.post), key = 'report-' + id;
    if (UI.armed !== key) return arm(key);
    UI.armed = null;
    return queued(async () => {
      await api(`/posts/${id}/report`, 'POST');
      dropPost(id);
      toast('Thanks for telling us. A post reported by several members is hidden automatically.');
      render();
    });
  },
  'del-post'(el) {
    const id = Number(el.dataset.post), key = 'del-post-' + id;
    if (UI.armed !== key) return arm(key);
    UI.armed = null;
    return queued(async () => {
      await api(`/posts/${id}`, 'DELETE');
      dropPost(id);
      toast('Post deleted.');
      render();
    });
  },
  vote(el) {
    const ad = Number(el.dataset.ad);
    return queued(async () => {
      const names = await withBadges(async () => {
        const data = await api('/unicorn', 'POST', {ad});
        DATA.unicorn = {data, at: Date.now()};
        S.unicornVote = data.mine;
        S.unicornEver = true;
      });
      toast('Vote counted. The winner goes out on Friday.' + unlockedMsg(names)); render();
    });
  },
  'unicorn-retry'() { loadUnicorn(true); render(); },
  decode(el) {
    const pick = Number(el.dataset.pick);
    return queued(async () => {
      let data;
      const names = await withBadges(async () => {
        data = await api('/decoder', 'POST', {pick});
        DATA.decoder = {data, at: Date.now()};
        S.decoderBest = Math.max(S.decoderBest || 0, data.best || 0);
      });
      const d = DECODER[((Number(data.phrase) || 0) % DECODER.length + DECODER.length) % DECODER.length];
      toast(`${data.mine === d.real ? 'Decoded!' : 'Not quite, but it counts.'} Decoder streak: ${dayCount(data.streak)}.${unlockedMsg(names)}`);
      render();
      const result = $('[data-k="decoder-result"]');
      if (result && UI.tab === 'fun') result.focus({preventScroll: true});
    });
  },
  'open-decoder-share'() { if (!S.calm && renderDecoderCard()) openOv('ov-decoder-share'); },
  'open-goal-share'() { if (renderGoalCard()) openOv('ov-goal-share'); },
  'copy-goal'() { const c = goalCaption(); if (c) copyText(c); },
  'copy-decoder'() { const c = decoderCaption(); if (c) copyText(c); },
  'decoder-retry'() { loadDecoder(true); render(); },
  'decoder-all'() { UI.decoderAll = !UI.decoderAll; render(); },
  'catchup-pick'(el) {
    const box = DATA.decoder, day = el.dataset.day, pick = Number(el.dataset.pick);
    if (S.calm || !box || !box.data || !Number.isInteger(pick) || pick < 0 || pick > 2) return;
    const x = catchupDays(box.data).find(c => c.day === day);
    if (!x || x.pick !== null) return;
    const picks = catchupPicks(), keep = {};
    // Keep only the days still inside the window, so the stored list stays tiny.
    for (const c of catchupDays(box.data)) if (Number.isInteger(picks[c.day])) keep[c.day] = picks[c.day];
    keep[day] = pick;
    try { localStorage.setItem(catchupKey(), JSON.stringify(keep)); } catch (e) { /* storage unavailable */ }
    UI.catchupShow = day;
    const d = decoderAt(x.phrase);
    toast(pick === d.real ? 'Decoded! Practice round, streak untouched.' : 'Not quite. Practice round, no harm done.');
    render();
    const result = $('[data-k="catchup-result"]');
    if (result && UI.tab === 'fun') result.focus({preventScroll: true});
  },
  'catchup-next'() {
    UI.catchupShow = null;
    render();
    const first = $('[data-k="catchup-0"]') || $('[data-k="catchup-done"]');
    if (first && UI.tab === 'fun') first.focus({preventScroll: true});
  },
  cell(el) {
    const i = Number(el.dataset.cell), m = S.bingo.marks;
    const before = winningLines().length, closeBefore = bingoReach().closest;
    const at = m.indexOf(i);
    if (at >= 0) m.splice(at, 1); else m.push(i);
    const after = winningLines().length, closeAfter = bingoReach().closest;
    const firstWin = after > 0 && !S.bingo.won;
    if (after > 0) S.bingo.won = true;
    if (after > before) toast('BINGO! A full line of corporate nonsense.' + (firstWin ? unlockedMsg(['Bingo!']) : ''));
    else if (at < 0 && closeAfter === 1 && closeBefore > 1) toast('One square from BINGO. The process never lets you down.');
    render();
    saveBingo();
  },
  'copy-bingo'() { if (winningLines().length) copyText(bingoCaption()); },
  'open-bingo-share'() { if (renderBingoCard()) openOv('ov-bingo-share'); },
  'bingo-new'() { S.bingo.order = bingoOrder(true); S.bingo.marks = [FREE_AT]; toast('Fresh card. Good luck out there.'); render(); saveBingo(); },
  claim(el) {
    const b = BADGES.find(x => x.id === el.dataset.badge);
    if (!b) return;
    return queued(async () => {
      setMe((await api('/me/game', 'PUT', {claimed: {[b.id]: true}})).me);
      toast(`Badge unlocked: ${b.name}. Sorry that happened.`); render();
    });
  },
  'calm-off'() { return saveSettings({calm: false}, () => 'Calm mode off.'); },
  logout() {
    return queued(async () => {
      await api('/auth/logout', 'POST');
      forget();
      fillComposer();
      closeAll();
      showPane('ob-login', '#li-nick');
      toast('Logged out. See you soon.');
    });
  },
  'open-delete'() { $('#del-nick').value = ''; formError($('#delete-form'), ''); openOv('ov-delete'); },
  'ob-next'() { startSignup(); },
  'ob-have'() { showPane('ob-login', '#li-nick'); },
  'ob-forgot'() { $('#rs-nick').value = $('#li-nick').value; showPane('ob-reset', $('#rs-nick').value ? '#rs-code' : '#rs-nick'); },
  'ob-suggest'() { $('#ob-nick').value = NICKS[Math.floor(Math.random() * NICKS.length)] + (10 + Math.floor(Math.random() * 90)); },
  peek(el) {
    const input = $('#' + el.dataset.for);
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    el.textContent = show ? 'Hide' : 'Show';
    el.setAttribute('aria-pressed', String(show));
  },
  'copy-code'() { copyText(UI.code, 'Recovery code copied. Keep it somewhere safe.'); },
  'ob-share'() { UI.joke = 0; renderShare(); openOv('ov-share'); },
  'ob-done'() {
    const isNew = UI.codeIsNew;
    $('#scr-onboard').hidden = true;
    $('#ob-3').innerHTML = '';
    UI.code = null;
    go('home');
    toast(isNew ? 'Welcome to the queue. Log your first move.' : 'Password changed.');
  },
  'copy-escape'() { copyText(escapeCaption()); },
  'cer-done'() { $('#scr-ceremony').hidden = true; go('home'); },
  // two taps, so a stray one cannot throw away a long post
  'draft-discard'(el) {
    if (!el.classList.contains('armed')) {
      el.classList.add('armed');
      el.textContent = 'Tap again to discard';
      clearTimeout(draftTimer);
      draftTimer = setTimeout(disarmDraft, 3500);
      return;
    }
    $('#composer-text').value = '';
    $('#composer-anon').checked = false;
    forgetDraft();
    draftNote(null);
    composeHint();
    $('#composer-text').focus();
    toast('Draft discarded.');
  },
  'crisis-edit'() { closeOv($('#ov-crisis')); $('#composer-text').focus(); },
  'crisis-post'() { const p = UI.pending; UI.pending = null; closeOv($('#ov-crisis')); if (p) return publishPost(p, 'Posted. You’re not alone in this.'); },
  retry() { return boot(); }
};

/* events */
const report = err => toast((err && err.message) || 'Something went wrong. Please try again.');
document.addEventListener('click', e => {
  const t = e.target;
  if (!(t instanceof Element)) return;
  if (t.classList.contains('overlay')) { closeOv(t); return; }
  const el = t.closest('[data-action]');
  if (!el || el.disabled) return;
  const fn = A[el.dataset.action];
  if (fn) Promise.resolve().then(() => fn(el, e)).catch(report);
});
document.addEventListener('change', e => {
  const t = e.target;
  if (!S) return;
  if (t.id === 'set-public') saveSettings({publicBoard: t.checked}, () => (S.publicBoard ? `You’re on the boards as ${S.nick}.` : 'You’re private. Only you see your row.'));
  else if (t.id === 'set-calm') saveSettings({calm: t.checked}, () => (S.calm ? 'Calm mode on. Take it easy today.' : 'Calm mode off.'));
  else if (t.id === 'set-country') saveSettings({country: t.value}, () => `Helplines updated for ${countryName(S.country)}.`);
  else if (t.id === 'composer-cat') { composeHint(); saveDraft(); }
  else if (t.id === 'composer-anon') saveDraft();
  else if (t.id === 'set-mentor') saveSettings({mentor: t.checked}, () => (S.mentor ? 'You’re listed as a mentor. Thank you.' : 'Mentor mode off.'));
});
document.addEventListener('input', e => {
  const form = e.target instanceof Element ? e.target.closest('form') : null;
  const box = form && $('.err', form);
  if (box && !box.hidden) box.hidden = true;
  if (S && e.target.id === 'composer-text') saveDraft();
});
const FORMS = {'feed-search': onSearch, 'goal-form': onGoal, 'compose-form': onCompose, 'escape-form': onEscape, 'hire-form': onHire, 'ob-form': onSignup, 'ob-login': onLogin, 'ob-reset': onReset, 'delete-form': onDelete};
document.addEventListener('submit', e => {
  e.preventDefault();
  const run = FORMS[e.target.id];
  if (run) Promise.resolve().then(() => run(e.target)).catch(report);
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const open = $$('.overlay').filter(o => !o.hidden);
  if (open.length) closeOv(open[open.length - 1]);
});
// Desktop shortcuts: 1-5 switch tabs, N starts a post, J/K step through Feed posts, M jumps to logging a move,
// / searches the Feed, R toggles the focused post's first reaction (Same, Congrats or Useful), U undoes the move just logged while its toast shows, ? lists them. Off while typing or when a sheet is open.
const KEY_TABS = ['home', 'boards', 'feed', 'fun', 'me'];
function stepPost(dir) {
  const posts = $$('#view-feed .post');
  if (!posts.length) return toast(UI.cat === 'All' ? 'No posts to move through yet.' : 'No posts here yet. Try the All chip.');
  const a = document.activeElement;
  const cur = a instanceof Element ? posts.indexOf(a.closest('.post')) : -1;
  const next = cur < 0 ? (dir > 0 ? 0 : posts.length - 1) : cur + dir;
  if (next < 0) return toast('That’s the newest post.');
  if (next >= posts.length) {
    const more = $('#view-feed [data-k="more-posts"]');
    if (more && !more.disabled) { more.focus(); return toast('That’s the last post loaded. Press Enter for older ones.'); }
    return toast('That’s the oldest post.');
  }
  posts[next].focus({preventScroll: true});
  posts[next].scrollIntoView({block: 'nearest'});
}
function reactFocused() {
  const a = document.activeElement;
  const post = a instanceof Element ? a.closest('#view-feed .post') : null;
  if (!post) return toast('Press J to pick a post first, then R to react.');
  const btn = $('.react', post);
  if (!btn) return;
  A.react(btn);
  const on = btn.getAttribute('aria-pressed') === 'true';
  toast(`${REACT_LABEL[btn.dataset.r]} ${on ? 'added' : 'taken back'}.`);
}
function jumpToMoves() {
  if (S.escaped) return toast('You escaped! Moves are for members still in the queue.');
  if (UI.tab !== 'home') go('home');
  const chip = $('#view-home [data-k="move-applied"]');
  if (!chip) return;
  chip.focus({preventScroll: true});
  chip.scrollIntoView({block: 'center'});
}
document.addEventListener('keydown', e => {
  if (!S || e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const t = e.target;
  if (t instanceof Element && t.closest('input, textarea, select, [contenteditable]')) return;
  if ($$('.overlay, .screen').some(o => !o.hidden)) return;
  if (/^[1-5]$/.test(e.key)) {
    e.preventDefault();
    const n = KEY_TABS[Number(e.key) - 1];
    go(n);
    const tab = $$('.tab').find(b => b.dataset.tab === n);
    if (tab) tab.focus({preventScroll: true});
  } else if (e.key === 'n' || e.key === 'N') {
    e.preventDefault();
    A['open-compose']();
  } else if ((e.key === 'j' || e.key === 'J' || e.key === 'k' || e.key === 'K') && UI.tab === 'feed') {
    e.preventDefault();
    stepPost(e.key.toLowerCase() === 'j' ? 1 : -1);
  } else if (e.key === '/' && UI.tab === 'feed') {
    e.preventDefault();
    const i = $('#feed-q');
    if (i) { i.focus(); i.select(); }
  } else if ((e.key === 'r' || e.key === 'R') && UI.tab === 'feed') {
    e.preventDefault();
    reactFocused();
  } else if ((e.key === 'u' || e.key === 'U') && toastUndo && !$('#toast').hidden) {
    e.preventDefault();
    A['toast-undo']();
  } else if (e.key === 'm' || e.key === 'M') {
    e.preventDefault();
    jumpToMoves();
  } else if (e.key === '?') {
    e.preventDefault();
    openOv('ov-keys');
  }
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && S && Date.now() - meAt > 60000) refreshMe();
});

/* start */
$('#composer-cat').innerHTML = CATS.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
$('#ob-industry').innerHTML = INDUSTRIES.map(c => `<option value="${c}">${c}</option>`).join('');
$('#ob-country').innerHTML = COUNTRIES.map(([c, n]) => `<option value="${c}">${n}</option>`).join('');
loadTab();
boot();
})();
