// A small library of drawings for habits, routines and steps. They are SVG, so they are small and work offline.
// words are parts of names that match a drawing, for example 'salah' or 'squat'. A longer word wins over a shorter one.
const FIG = '#5f8a70'
const FIG2 = '#8fae9a'
const MAT = '#d9c296'
const W = '#fffdf9'

const svg = (body, bg) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260"><rect width="400" height="260" fill="${bg}"/>${body}</svg>`

const limb = (d, color = FIG, width = 12) =>
  `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
const head = (x, y, r = 17, color = FIG) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`
const prayerMat = `<rect x="95" y="212" width="210" height="12" rx="6" fill="${MAT}"/><path d="M110 218 H290" stroke="${W}" stroke-width="2" stroke-dasharray="6 6"/>`
const floor = (x1 = 90, x2 = 310) => `<rect x="${x1}" y="212" width="${x2 - x1}" height="8" rx="4" fill="${MAT}"/>`

export const ILLUSTRATIONS = [
  {
    key: 'qiyam',
    title: 'Prayer: standing',
    words: ['qiyam', 'qiyaam', 'stand', 'takbir'],
    svg: svg(
      `${prayerMat}${head(200, 58)}${limb('M200 78 V148')}${limb('M200 148 L190 210')}${limb('M200 148 L210 210')}
       ${limb('M190 98 L182 124 L214 118', FIG2, 10)}${limb('M210 98 L218 124 L186 120', FIG, 10)}`,
      '#eef1ea',
    ),
  },
  {
    key: 'ruku',
    title: 'Prayer: ruku',
    words: ['ruku', "ruku'", 'bow'],
    svg: svg(
      `${prayerMat}${limb('M180 140 L176 210')}${limb('M180 140 L190 210', FIG2)}${limb('M180 140 H258')}
       ${head(280, 138)}${limb('M252 142 L188 176', FIG2)}${limb('M246 144 L184 178')}`,
      '#eef1ea',
    ),
  },
  {
    key: 'sujud',
    title: 'Prayer: sujud',
    words: ['sujud', 'sajda', 'sajdah', 'salah', 'salat', 'salaah', 'namaz', 'namaaz', 'prayer', 'pray', 'fajr', 'dhuhr', 'zuhr', 'asr', 'maghrib', 'isha', 'tahajjud', 'witr', 'jumuah'],
    svg: svg(
      `${prayerMat}${limb('M128 208 L180 208', FIG2)}${limb('M180 208 L166 150')}${limb('M166 150 L236 190')}
       ${head(254, 196, 15)}${limb('M230 188 L246 210', FIG2)}${limb('M224 186 L236 210')}`,
      '#eef1ea',
    ),
  },
  {
    key: 'quran',
    title: 'Reading the Quran',
    words: ['quran', "qur'an", 'koran', 'tilawah', 'recite', 'surah', 'dua', 'dhikr', 'zikr', 'adhkar'],
    svg: svg(
      `<path d="M136 120 L264 222 M264 120 L136 222" stroke="#a87b4f" stroke-width="16" stroke-linecap="round"/>
       <path d="M200 96 Q160 82 114 90 L124 176 Q164 168 200 182Z" fill="${W}" stroke="#d4a94a" stroke-width="4" stroke-linejoin="round"/>
       <path d="M200 96 Q240 82 286 90 L276 176 Q236 168 200 182Z" fill="${W}" stroke="#d4a94a" stroke-width="4" stroke-linejoin="round"/>
       <path d="M200 96 V182" stroke="#d4a94a" stroke-width="3"/>
       <rect x="134" y="100" width="56" height="14" rx="7" fill="#5f8a70" stroke="#d4a94a" stroke-width="2"/>
       <rect x="210" y="100" width="56" height="14" rx="7" fill="#5f8a70" stroke="#d4a94a" stroke-width="2"/>
       <circle cx="162" cy="107" r="3" fill="#d4a94a"/><circle cx="238" cy="107" r="3" fill="#d4a94a"/>
       <g stroke="#3a413d" stroke-width="2.5" fill="none" stroke-linecap="round"><path d="M132 128 q6 -7 12 0 t12 0 t12 0 t12 0 t12 0"/><path d="M132 142 q6 -7 12 0 t12 0 t12 0 t12 0 t12 0"/><path d="M132 156 q6 -7 12 0 t12 0 t12 0 t12 0 t12 0"/><path d="M208 128 q6 -7 12 0 t12 0 t12 0 t12 0 t12 0"/><path d="M208 142 q6 -7 12 0 t12 0 t12 0 t12 0 t12 0"/><path d="M208 156 q6 -7 12 0 t12 0 t12 0 t12 0 t12 0"/></g>
       <g fill="#d4a94a"><circle cx="190" cy="128" r="2.5"/><circle cx="266" cy="142" r="2.5"/><circle cx="190" cy="156" r="2.5"/></g>
       <path d="M200 40 L205 52 L218 52 L208 60 L212 72 L200 65 L188 72 L192 60 L182 52 L195 52Z" fill="#d4a94a"/>`,
      '#e4eee6',
    ),
  },
  {
    key: 'weights',
    title: 'Lifting weights',
    words: ['exercise', 'workout', 'gym', 'weight', 'lift', 'strength', 'dumbbell', 'barbell', 'upper body', 'arms', 'fitness', 'train'],
    svg: svg(
      `${floor()}${head(200, 78)}${limb('M200 98 V158')}${limb('M200 158 L178 210')}${limb('M200 158 L222 210')}
       ${limb('M200 108 L166 104 L164 52')}${limb('M200 108 L234 104 L236 52')}
       <path d="M128 46 H272" stroke="#3a413d" stroke-width="7" stroke-linecap="round"/>
       <rect x="120" y="28" width="14" height="36" rx="4" fill="#3a413d"/><rect x="266" y="28" width="14" height="36" rx="4" fill="#3a413d"/>
       <rect x="106" y="34" width="12" height="24" rx="4" fill="#5c6560"/><rect x="282" y="34" width="12" height="24" rx="4" fill="#5c6560"/>`,
      '#eef1ea',
    ),
  },
  {
    key: 'squat',
    title: 'Squat',
    words: ['squat', 'leg day', 'legs'],
    svg: svg(
      `${floor(110, 290)}${head(200, 62, 20)}${limb('M200 84 L200 140 L160 150 L170 205', FIG, 14)}
       ${limb('M200 140 L240 150 L230 205', FIG2, 14)}${limb('M200 100 L255 105')}`,
      '#eef1ea',
    ),
  },
  {
    key: 'lunge',
    title: 'Lunge',
    words: ['lunge'],
    svg: svg(
      `${floor(90, 320)}${head(190, 58, 20)}${limb('M190 80 L195 140 L140 160 L130 205', FIG, 14)}
       ${limb('M195 140 L260 180 L290 205', FIG2, 14)}`,
      '#eef1ea',
    ),
  },
  {
    key: 'pushup',
    title: 'Push-up',
    words: ['push-up', 'pushup', 'push up', 'press-up', 'plank', 'chest'],
    svg: svg(
      `${floor(70, 330)}${head(300, 120, 18)}${limb('M285 132 L120 170', FIG, 14)}
       ${limb('M260 138 L262 200', FIG2)}${limb('M120 170 L95 200')}`,
      '#eef1ea',
    ),
  },
  {
    key: 'stretch',
    title: 'Stretching',
    words: ['stretch', 'yoga', 'physio', 'physio exercise', 'physiotherapy', 'mobility', 'flexib', 'warm up', 'cool down', 'neck', 'shoulder', 'back pain'],
    svg: svg(
      `${floor()}${limb('M200 150 L170 210')}${limb('M200 150 L232 210')}${limb('M200 150 Q206 116 222 92')}
       ${head(236, 74)}${limb('M214 100 C178 60 206 18 268 38', FIG2)}${limb('M220 104 L244 142')}`,
      '#eef1ea',
    ),
  },
  {
    key: 'walk',
    title: 'Walking outside',
    words: ['walk', 'hike', 'outside', 'go out', 'outdoor', 'steps', 'nature', 'park', 'run', 'jog'],
    svg: svg(
      `<path d="M0 214 Q200 196 400 214 V260 H0Z" fill="#c9dccb"/>
       <rect x="66" y="140" width="10" height="70" fill="#b5a07a"/><circle cx="71" cy="126" r="34" fill="${FIG2}"/>
       <rect x="324" y="150" width="10" height="60" fill="#b5a07a"/><circle cx="329" cy="138" r="28" fill="${FIG2}"/>
       <circle cx="300" cy="52" r="22" fill="#e8c77a"/>
       ${head(190, 62)}${limb('M190 82 L196 146')}${limb('M196 146 L170 208')}${limb('M196 146 L226 204', FIG2)}
       ${limb('M192 98 L170 132', FIG2)}${limb('M192 98 L218 124')}`,
      '#dcebf0',
    ),
  },
  {
    key: 'water',
    title: 'Glass of water',
    words: ['water', 'drink', 'hydrat', 'glass'],
    svg: svg(
      `<path d="M150 60 H250 L236 214 H164 Z" fill="${W}" stroke="#9bc1d3" stroke-width="5" stroke-linejoin="round"/>
       <path d="M157 112 H243 L236 214 H164 Z" fill="#9bc1d3" opacity="0.7"/>
       <path d="M184 140 Q178 160 190 170" stroke="${W}" stroke-width="5" fill="none" stroke-linecap="round"/>
       <path d="M292 92 Q302 108 292 116 Q282 108 292 92Z" fill="#9bc1d3"/><path d="M110 128 Q118 140 110 146 Q102 140 110 128Z" fill="#9bc1d3"/>`,
      '#e6f0f3',
    ),
  },
  {
    key: 'book',
    title: 'Reading a book',
    words: ['read', 'book', 'study', 'learn', 'page'],
    svg: svg(
      `<path d="M200 80 Q150 60 90 70 V200 Q150 190 200 210Z" fill="${W}"/><path d="M200 80 Q250 60 310 70 V200 Q250 190 200 210Z" fill="#f6f3ee"/>
       <path d="M200 80 V210" stroke="${MAT}" stroke-width="3"/><g stroke="${MAT}" stroke-width="3" stroke-linecap="round">
       <path d="M110 100 H180"/><path d="M110 120 H180"/><path d="M110 140 H170"/><path d="M220 100 H290"/><path d="M220 120 H290"/></g>`,
      '#e9dcc2',
    ),
  },
  {
    key: 'meditate',
    title: 'Meditation',
    words: ['meditat', 'mindful', 'breath', 'calm', 'relax', 'mental', 'gratitude'],
    svg: svg(
      `<circle cx="200" cy="130" r="98" fill="#e4e0f1"/><circle cx="200" cy="130" r="72" fill="#d6d0ea"/>
       ${head(200, 80)}${limb('M200 100 V156')}${limb('M154 176 Q200 150 246 176')}${limb('M158 182 Q200 204 242 182', FIG2)}
       ${limb('M196 112 L174 140 L162 170', FIG2, 10)}${limb('M204 112 L226 140 L238 170', FIG, 10)}`,
      '#f3f1f8',
    ),
  },
  {
    key: 'teeth',
    title: 'Brushing teeth',
    words: ['teeth', 'tooth', 'brush', 'floss', 'dental', 'mouth'],
    svg: svg(
      `<path d="M150 80 Q150 56 176 58 Q190 60 200 68 Q210 60 224 58 Q250 56 250 80 Q250 110 238 140 Q230 190 218 196 Q206 196 204 160 Q200 150 196 160 Q194 196 182 196 Q170 190 162 140 Q150 110 150 80Z" fill="${W}" stroke="#d7dfe2" stroke-width="3"/>
       <g transform="translate(300 178) rotate(-35)">
         <rect x="-56" y="-7" width="110" height="14" rx="7" fill="#9bc1d3"/>
         <rect x="-92" y="-9" width="38" height="18" rx="4" fill="${W}" stroke="#9bc1d3" stroke-width="3"/>
         <g stroke="#9bc1d3" stroke-width="3" stroke-linecap="round"><path d="M-86 -10 V-22"/><path d="M-78 -10 V-22"/><path d="M-70 -10 V-22"/><path d="M-62 -10 V-22"/></g>
       </g>
       <path d="M120 70 L126 82 L138 84 L126 88 L120 100 L114 88 L102 84 L114 82Z" fill="#e8c77a"/>`,
      '#e6f0f3',
    ),
  },
  {
    key: 'skincare',
    title: 'Skin care',
    words: ['skin', 'face', 'wash', 'shower', 'hygiene', 'moistur', 'sunscreen', 'cleanser'],
    svg: svg(
      `<rect x="95" y="90" width="60" height="120" rx="14" fill="${W}"/><rect x="110" y="70" width="30" height="24" rx="6" fill="#ddb2a4"/>
       <rect x="175" y="120" width="70" height="90" rx="18" fill="#b3a8d4"/><rect x="195" y="104" width="30" height="18" rx="5" fill="${W}"/>
       <rect x="265" y="100" width="44" height="110" rx="12" fill="#9bc1d3"/><circle cx="287" cy="88" r="12" fill="${W}"/>
       <rect x="60" y="208" width="280" height="10" rx="5" fill="${MAT}"/>`,
      '#f3e7e1',
    ),
  },
  {
    key: 'sleep',
    title: 'Sleep',
    words: ['sleep', 'bed', 'wind', 'night', 'rest', 'nap'],
    svg: svg(
      `<circle cx="300" cy="80" r="38" fill="#f6f3ee"/><circle cx="318" cy="68" r="36" fill="#3a4250"/>
       <circle cx="80" cy="60" r="3" fill="#f6f3ee"/><circle cx="140" cy="100" r="2" fill="#f6f3ee"/><circle cx="210" cy="50" r="2.5" fill="#f6f3ee"/>
       <rect x="60" y="170" width="280" height="50" rx="16" fill="#b3a8d4"/><rect x="80" y="150" width="90" height="34" rx="14" fill="${W}"/>`,
      '#3a4250',
    ),
  },
  {
    key: 'food',
    title: 'Healthy food',
    words: ['eat', 'food', 'meal', 'vegetable', 'fruit', 'diet', 'nutrition', 'cook', 'breakfast', 'lunch', 'dinner', 'protein'],
    svg: svg(
      `<ellipse cx="200" cy="150" rx="130" ry="72" fill="${W}"/><ellipse cx="200" cy="150" rx="100" ry="52" fill="#f6f3ee"/>
       <circle cx="166" cy="140" r="22" fill="#ddb2a4"/><circle cx="214" cy="128" r="18" fill="${FIG2}"/><circle cx="236" cy="150" r="14" fill="${FIG2}"/>
       <path d="M180 170 L250 166 L246 178 Z" fill="#e8a76a"/><circle cx="200" cy="158" r="10" fill="#e8c77a"/>`,
      '#eef1ea',
    ),
  },
  {
    key: 'journal',
    title: 'Journal',
    words: ['journal', 'write', 'diary', 'plan', 'note', 'list', 'review', 'tomorrow'],
    svg: svg(
      `<rect x="120" y="50" width="160" height="170" rx="10" fill="${W}"/><rect x="120" y="50" width="20" height="170" rx="6" fill="#b3a8d4"/>
       <g stroke="#d7dfe2" stroke-width="3" stroke-linecap="round"><path d="M156 92 H260"/><path d="M156 116 H260"/><path d="M156 140 H240"/><path d="M156 164 H250"/></g>
       <rect x="250" y="80" width="14" height="110" rx="6" fill="#e8c77a" transform="rotate(30 257 135)"/>`,
      '#f3f1f8',
    ),
  },
  {
    key: 'supplements',
    title: 'Supplements',
    words: ['supplement', 'vitamin', 'pill', 'meds', 'medication', 'medicine', 'capsule', 'tablet', 'omega', 'iron', 'magnesium', 'probiotic'],
    svg: svg(
      `<rect x="120" y="86" width="92" height="124" rx="16" fill="${W}" stroke="#d7dfe2" stroke-width="3"/>
       <rect x="128" y="62" width="76" height="30" rx="8" fill="#9bc1d3"/>
       <rect x="132" y="126" width="68" height="44" rx="6" fill="#dfeade"/><path d="M146 148 H186" stroke="${FIG2}" stroke-width="4" stroke-linecap="round"/>
       <g transform="translate(262 120) rotate(-30)"><rect x="-34" y="-13" width="68" height="26" rx="13" fill="#ddb2a4"/><path d="M0 -13 H34 A13 13 0 0 1 34 13 H0Z" fill="#f3e7e1"/></g>
       <g transform="translate(286 182) rotate(20)"><rect x="-30" y="-12" width="60" height="24" rx="12" fill="#b3a8d4"/><path d="M0 -12 H30 A12 12 0 0 1 30 12 H0Z" fill="#e4e0f1"/></g>
       <circle cx="236" cy="200" r="11" fill="#e8c77a"/><circle cx="330" cy="140" r="9" fill="#e8c77a"/>`,
      '#eef1ea',
    ),
  },
  {
    key: 'noscroll',
    title: 'No scrolling',
    words: ['no scroll', 'scroll', 'doomscroll', 'phone', 'screen', 'social media', 'instagram', 'tiktok', 'youtube', 'reels', 'no phone'],
    svg: svg(
      `<rect x="160" y="40" width="80" height="160" rx="16" fill="#3a413d"/><rect x="168" y="56" width="64" height="124" rx="6" fill="${W}"/>
       <g fill="#d7dfe2"><rect x="176" y="66" width="48" height="26" rx="4"/><rect x="176" y="100" width="48" height="26" rx="4"/><rect x="176" y="134" width="48" height="26" rx="4"/></g>
       <circle cx="200" cy="190" r="4" fill="#5c6560"/>
       <path d="M262 92 V150 M252 104 L262 92 L272 104 M252 138 L262 150 L272 138" stroke="${FIG2}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
       <circle cx="200" cy="120" r="92" fill="none" stroke="#c07a6b" stroke-width="12"/><path d="M135 55 L265 185" stroke="#c07a6b" stroke-width="12" stroke-linecap="round"/>`,
      '#f3e7e1',
    ),
  },
  {
    key: 'nosugar',
    title: 'No sugar',
    words: ['no sugar', 'sugar', 'sweet', 'candy', 'dessert', 'chocolate', 'soda', 'cake', 'cookie', 'junk food'],
    svg: svg(
      `<g transform="translate(176 118)"><circle r="30" fill="#ddb2a4"/><path d="M-30 0 L-56 -16 L-56 16Z M30 0 L56 -16 L56 16Z" fill="#ddb2a4"/>
       <path d="M-14 -20 Q0 0 -14 20 M2 -26 Q16 0 2 26" stroke="#f3e7e1" stroke-width="5" fill="none"/></g>
       <rect x="208" y="140" width="40" height="40" rx="6" fill="${W}" stroke="#d7dfe2" stroke-width="3"/>
       <rect x="236" y="104" width="34" height="34" rx="6" fill="${W}" stroke="#d7dfe2" stroke-width="3"/>
       <circle cx="200" cy="130" r="92" fill="none" stroke="#c07a6b" stroke-width="12"/><path d="M135 65 L265 195" stroke="#c07a6b" stroke-width="12" stroke-linecap="round"/>`,
      '#f6f3ee',
    ),
  },
  {
    key: 'fasting',
    title: 'Fasting',
    words: ['fasting', 'fast', 'sawm', 'roza', 'rozah', 'ramadan', 'ramazan', 'iftar', 'suhoor', 'suhur', 'sehri', 'intermittent'],
    svg: svg(
      `<ellipse cx="200" cy="160" rx="96" ry="54" fill="${W}"/><ellipse cx="200" cy="160" rx="68" ry="36" fill="#f6f3ee"/>
       <rect x="82" y="110" width="8" height="100" rx="4" fill="#b5a07a"/><path d="M76 110 V140 M86 110 V140 M96 110 V140" stroke="#b5a07a" stroke-width="4" stroke-linecap="round"/>
       <path d="M314 110 Q328 140 316 160 V210" stroke="#b5a07a" stroke-width="8" fill="none" stroke-linecap="round"/>
       <circle cx="290" cy="58" r="26" fill="#e8c77a"/><circle cx="302" cy="50" r="24" fill="#3a4250"/>
       <path d="M110 46 L113 54 L121 55 L115 60 L117 68 L110 64 L103 68 L105 60 L99 55 L107 54Z" fill="#e8c77a"/>`,
      '#3a4250',
    ),
  },
]

// The best drawing for a name, or null. A longer matching word wins, so that 'leg day' wins over 'day'.
export function matchIllustration(name) {
  const text = (name ?? '').toLowerCase()
  let best = null
  let bestLength = 0
  for (const item of ILLUSTRATIONS) {
    for (const word of item.words) {
      if (word.length > bestLength && text.includes(word)) {
        best = item
        bestLength = word.length
      }
    }
  }
  return best
}

export function illustrationBlob(item) {
  return new Blob([item.svg], { type: 'image/svg+xml' })
}

export function illustrationUrl(item) {
  return `data:image/svg+xml;utf8,${encodeURIComponent(item.svg)}`
}
