/**
 * Local tutor: no AI service and no network. It detects the request, finds the topic with the site
 * search, and composes the answer from the verified course content only.
 */
import type { CourseId, Lesson, Question, QType, Source } from '../data/types'
import { COURSES, courseById } from '../data/courses'
import { LESSONS, lessonById } from '../data/lessons'
import { termById } from '../data/glossary'
import { COMPARISONS } from '../data/comparisons'
import { ASSIGNMENTS } from '../data/assignments'
import { formulaById } from '../data/formulas'
import { QUESTIONS, TYPE_LABEL, isEssay, lessonOfQuestion } from '../data/questions'
import {
  FREQ_UNITS,
  LEN_UNITS,
  TIME_UNITS,
  airtimeUs,
  autoUnit,
  fmt,
  mwToDbm,
  dbmToMw,
  snr,
  tuToMs,
  wavelength,
} from './calc'
import { SLIDES, norm, search, tokens } from './search'
import { topicStats } from './exam'
import type { ChatMsg, State } from './store'

export type Mode =
  | 'auto'
  | 'zero'
  | 'academic'
  | 'translate'
  | 'example'
  | 'compare'
  | 'solve'
  | 'exam'
  | 'quiz'
  | 'frame'
  | 'summary'
  | 'draw'
export const MODES: { id: Mode; label: string; hint: string }[] = [
  { id: 'auto', label: 'تلقائي', hint: 'اكتب سؤالك أو أمرًا مثل «اشرح الشريحة 13 من Principles»' },
  { id: 'zero', label: 'اشرح من الصفر', hint: 'اكتب المفهوم، مثل: SNR' },
  { id: 'academic', label: 'شرح أكاديمي', hint: 'اكتب المفهوم، مثل: CSMA/CA' },
  { id: 'translate', label: 'ترجم واشرح', hint: 'اكتب المصطلح أو رقم الشريحة' },
  { id: 'example', label: 'مثال واقعي', hint: 'اكتب المفهوم، مثل: Mesh' },
  { id: 'compare', label: 'قارن', hint: 'مثل: ACI وCCI' },
  { id: 'solve', label: 'حل مسألة', hint: 'مثل: RSSI = -54 والضوضاء = -90' },
  { id: 'exam', label: 'إجابة امتحانية', hint: 'اكتب المفهوم المطلوب تعريفه' },
  { id: 'quiz', label: 'اختبرني', hint: 'اكتب الموضوع، أو أرسل «اختبرني»' },
  { id: 'frame', label: 'حلل الإطار', hint: 'مثل: Beacon' },
  { id: 'summary', label: 'لخص للمراجعة', hint: 'اكتب الموضوع أو المحاضرة' },
  { id: 'draw', label: 'ارسم العلاقة', hint: 'اكتب المفهوم، مثل: ESS' },
]
type Reply = Omit<ChatMsg, 'role' | 't'>
const plain = (s: string) => s.replace(/[*$]/g, '')
const has = (q: string, ...w: string[]) => w.some(x => norm(q).includes(norm(x)))
const STOP = new Set(
  tokens(
    'اشرح لي من الصفر عن ما هو هي معنى المقصود عرف تعريف ترجم اعطني أعطني مثال مثالا واقعي واقعيا قارن بين الفرق فرق و حل المسألة احسب اختبرني في لخص للمراجعة ارسم العلاقة حلل الإطار إطار إجابة امتحانية كيف لماذا هل ملف فقط شرح أكاديمي اكاديمي المحاضرة الشريحة رقم درس موضوع يعمل تعمل متى أين the what is are of explain define compare between and',
  ),
)
const ALIAS: Record<string, string> = { العتبه: 'sensitivity', راوتر: 'ap', مكرر: 'repeater', وصول: 'ap' }

function courseOf(q: string): CourseId | null {
  const n = norm(q)
  if (/principles|الاولي|مبادي/.test(n)) return 'principles'
  if (/concepts|الثانيه|مفاهيم/.test(n)) return 'concepts'
  if (/frames|الثالثه|اطارات/.test(n)) return 'frames'
  return null
}
export function topicOf(q: string, ctx?: string): { lesson: Lesson; term?: string } | null {
  const t = tokens(q)
    .map(x => ALIAS[x] ?? x)
    .filter(x => !STOP.has(x) && !/^\d+$/.test(x))
  if (t.length) {
    const r = search(t.join(' '), { kinds: ['term', 'lesson'], any: true, limit: 5 })[0]
    if (r && r.score >= 3)
      return r.doc.kind === 'term'
        ? { lesson: lessonById[termById[r.doc.id].lesson], term: r.doc.id }
        : { lesson: lessonById[r.doc.id] }
    return null
  }
  return ctx && lessonById[ctx] ? { lesson: lessonById[ctx] } : null
}
const L = (l: Lesson) => ({ to: `/lesson/${l.id}`, label: `الدرس: ${l.titleAr}` })
const num = '([-−–]?\\d+(?:[.,]\\d+)?)'
const val = (s: string) => Number(s.replace(/[−–]/, '-').replace(',', '.'))

/** Reads quantities with units out of the message and solves what they determine. */
export function solve(q0: string): Reply | null {
  const q = q0.replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/μ/g, 'µ'),
    g = (re: string) => {
      const m = q.match(new RegExp(re, 'i'))
      return m ? val(m[1]) : null
    }
  const rssi = g(`(?:rssi|الإشارة|الاشارة|signal)[^\\d−–-]*${num}`),
    noise = g(`(?:noise|الضوضاء|ضوضاء|الضجيج)[^\\d−–-]*${num}`)
  if (rssi !== null && noise !== null)
    return {
      text: `**المعطيات:** RSSI = ${fmt(rssi)} dBm، Noise = ${fmt(noise)} dBm\n**القانون:** SNR = RSSI − Noise\n**التعويض:** ${fmt(rssi)} − (${fmt(noise)})\n**الناتج:** SNR = ${fmt(snr(rssi, noise))} dB\n${snr(rssi, noise) >= 20 ? 'فرق كبير: جودة جيدة.' : snr(rssi, noise) > 0 ? 'فرق محدود: توقع معدل بيانات أقل.' : 'الضوضاء ليست أقل من الإشارة: لا وصلة صالحة.'}`,
      lesson: 'p-snr',
      src: formulaById.snr.src && [formulaById.snr.src],
      links: [{ to: '/formulas?f=snr', label: 'حاسبة SNR' }],
    }
  const tu = g(`${num}\\s*TU\\b`)
  if (tu !== null && tu > 0)
    return {
      text: `**القانون:** 1 TU = 1024 µs\n**التعويض:** ${fmt(tu)} × 1024 = ${fmt(tu * 1024)} µs\n**الناتج:** ${fmt(tuToMs(tu))} ms`,
      lesson: 'f-beacon',
      links: [{ to: '/formulas?f=tu', label: 'حاسبة TU' }],
    }
  const by = g(`${num}\\s*(?:bytes?|بايت)`),
    mb = g(`${num}\\s*(?:mbps|mbit\\/s)`)
  if (by !== null && mb && by > 0 && mb > 0)
    return {
      text: `**القانون:** Time = bits / rate\n**التعويض:** ${fmt(by)} × 8 = ${fmt(by * 8)} bit، ثم ÷ ${fmt(mb)} Mbps\n**الناتج:** ${fmt(airtimeUs(by, mb))} µs\nهذا زمن البتات وحده دون Overhead.`,
      lesson: 'c-airtime',
      links: [{ to: '/formulas?f=airtime', label: 'حاسبة Airtime' }],
    }
  const fm = q.match(new RegExp(`${num}\\s*(GHz|MHz|kHz|Hz)\\b`, 'i'))
  if (fm && val(fm[1]) > 0) {
    const u = Object.keys(FREQ_UNITS).find(x => x.toLowerCase() === fm[2].toLowerCase())!,
      f = val(fm[1]) * FREQ_UNITS[u]
    return {
      text: `**المعطيات:** f = ${fm[1]} ${u} = ${fmt(f)} Hz\n**الزمن الدوري:** T = 1/f = ${autoUnit(1 / f, TIME_UNITS)}\n**الطول الموجي في الهواء:** λ = v/f = 3×10⁸ / ${fmt(f)} = ${autoUnit(wavelength(3e8, f), LEN_UNITS)}\nالسرعة 3×10⁸ m/s افتراض معلن للهواء.`,
      lesson: 'p-wavelength',
      src: [formulaById.wavelength.src!, formulaById.freq.src!],
      links: [{ to: '/formulas?f=wavelength', label: 'حاسبة الطول الموجي' }],
    }
  }
  const tm =
    q.match(new RegExp(`${num}\\s*(µs|us|ns|ms)\\b`)) ??
    q.match(new RegExp(`${num}\\s*(ميكروثانية|نانوثانية|ملي ثانية)`))
  if (tm && val(tm[1]) > 0) {
    const u =
        ({ us: 'µs', ميكروثانية: 'µs', نانوثانية: 'ns', 'ملي ثانية': 'ms' } as Record<string, string>)[tm[2]] ?? tm[2],
      T = val(tm[1]) * TIME_UNITS[u]
    return {
      text: `**المعطيات:** T = ${tm[1]} ${u} = ${fmt(T)} s\n**القانون:** f = 1/T\n**الناتج:** f = ${autoUnit(1 / T, FREQ_UNITS)}`,
      lesson: 'p-signal',
      src: [formulaById.freq.src!],
      links: [{ to: '/formulas?f=freq', label: 'حاسبة التردد' }],
    }
  }
  const dbm = g(`${num}\\s*dBm`)
  if (dbm !== null)
    return {
      text: `**القانون:** P = 10^(dBm/10) mW\n**التعويض:** 10^(${fmt(dbm / 10)})\n**الناتج:** ${fmt(dbmToMw(dbm))} mW`,
      lesson: 'p-decibel',
      src: [formulaById.dbm.src!],
      links: [{ to: '/formulas?f=dbm', label: 'محوّل dBm' }],
    }
  const mw = g(`${num}\\s*mW`)
  if (mw !== null && mw > 0)
    return {
      text: `**القانون:** dBm = 10 log₁₀(P / 1 mW)\n**التعويض:** 10 × log₁₀(${fmt(mw)})\n**الناتج:** ${fmt(mwToDbm(mw))} dBm`,
      lesson: 'p-decibel',
      src: [formulaById.dbm.src!],
      links: [{ to: '/formulas?f=dbm', label: 'محوّل dBm' }],
    }
  return null
}
const QT: [string[], QType[]][] = [
  [['مقالي'], ['define', 'list', 'explain', 'compare', 'why']],
  [['اختيار من متعدد', 'اختيارات', 'mcq'], ['mcq']],
  [['صح وخط', 'صح او خط', 'صح أو خط'], ['tf']],
  [['تصحيح المصطلح', 'مصطلح خاط'], ['wrong']],
  [['عمليا', 'سيناريو', 'عملي'], ['scenario']],
  [['قوانين', 'حساب', 'مسائل'], ['calc']],
  [['wireshark', 'الإطارات'], ['frame']],
]
function quiz(q: string, s: State, ctx?: string): Reply {
  const types = QT.find(([w]) => has(q, ...w))?.[1],
    c = courseOf(q),
    rest = q.replace(
      /اختبرني|اختبارا?ً?|في|مقاليًا|مقاليا|عمليًا|عمليا|صح|وخط.|القوانين|اختيار من متعدد|تصحيح المصطلح|wireshark/gi,
      ' ',
    ),
    t = c ? null : topicOf(rest, types ? undefined : ctx)
  const asked = new Set(s.chat.map(m => m.q).filter(Boolean)),
    pool = (f: (x: Question) => boolean) => QUESTIONS.filter(x => !asked.has(x.id) && f(x))
  const ok = (x: Question) =>
    (types ? types.includes(x.type) : !isEssay(x.type)) &&
    (!c || x.course === c) &&
    (!t || lessonOfQuestion[x.id] === t.lesson.id)
  let p = pool(ok)
  if (!p.length && t) p = pool(x => x.course === t.lesson.course && (types ? types.includes(x.type) : !isEssay(x.type)))
  if (!p.length)
    return {
      text: 'أجبت في هذه المحادثة عن كل الأسئلة المتاحة بهذا الوصف. جرّب موضوعًا آخر أو ابدأ اختبارًا كاملًا.',
      links: [{ to: '/exams', label: 'الاختبارات' }],
    }
  const x = p[Math.floor(Math.random() * p.length)]
  return {
    text: `سؤال ${TYPE_LABEL[x.type]} من ${courseById[x.course].titleEn}، ${x.points} درجة. أرسل «أكمل» لسؤال آخر.`,
    q: x.id,
    lesson: lessonOfQuestion[x.id],
    links: [{ to: '/exams', label: 'اختبار كامل بدرجات' }],
  }
}
function compare(q: string): Reply | null {
  const t = tokens(q)
    .filter(x => !STOP.has(x))
    .map(x => x.replace(/^و(?=[a-z])/, ''))
  if (!t.length) return null
  const ar: Record<string, string> = Object.fromEntries(
    t.flatMap(x => {
      const r = search(x, { kinds: ['term'], limit: 1 })[0]
      return r ? [[x, norm(r.doc.key)]] : []
    }),
  )
  const sc = COMPARISONS.map(c => {
    const items = c.items.map(i => tokens(i)),
      title = new Set([...tokens(c.title), ...items.flat()])
    const hit = t.filter(
      x => title.has(x) || (ar[x] && items.some(i => i.length > 0 && i.every(k => ar[x].includes(k)))),
    ).length
    return { c, s: hit * 10 - c.items.length }
  }).sort((a, b) => b.s - a.s)
  const need = Math.min(2, t.length) * 10 - sc[0].c.items.length
  if (sc[0].s < need) return null
  const c = sc[0].c
  return {
    text: `**${c.title}**\nللاختبار: ${c.exam}`,
    cmp: c.id,
    src: c.src,
    lesson: c.lesson,
    links: [{ to: `/compare?c=${c.id}`, label: 'افتح المقارنة' }],
  }
}
function slide(q: string): Reply | null {
  const m = norm(q).match(/(?:شريحه|slide)[^\d]*(\d+)/)
  if (!m) return null
  const n = Number(m[1]),
    c = courseOf(q)
  if (!c)
    return {
      text: `في أي محاضرة الشريحة ${n}؟ اكتب مثلًا «اشرح الشريحة ${n} من Principles»، أو افتحها من الروابط.`,
      links: COURSES.filter(x => SLIDES.some(s => s.course === x.id && s.n === n)).map(x => ({
        to: `/slides/${x.id}/${n}`,
        label: `${x.titleEn} ${n}`,
      })),
    }
  const s = SLIDES.find(x => x.course === c && x.n === n)
  if (!s)
    return {
      text: `لا توجد شريحة ${n} في ${courseById[c].titleEn}. عدد شرائحها ${SLIDES.filter(x => x.course === c).length}.`,
    }
  const ls = LESSONS.filter(l => l.src.some(x => x.course === c && x.slides.includes(n)))
  return {
    text: s.blank
      ? 'هذه الشريحة فارغة في الملف الأصلي.'
      : `**${s.title || `شريحة ${n}`}**${s.hidden ? ' (مخفية في الملف الأصلي)' : ''}\n**نص الشريحة:** ${s.text.slice(0, 12).join(' / ') || 'الشريحة صورة بلا نص قابل للاستخراج.'}\n${ls.map(l => `**${l.titleAr}:** ${l.simple}`).join('\n') || 'شريحة عنوان أو فهرس، ولم يرد فيها شرح.'}`,
    src: [{ course: c, slides: [n] }],
    lesson: ls[0]?.id,
    links: [{ to: `/slides/${c}/${n}`, label: 'افتح الشريحة' }, ...ls.slice(0, 2).map(L)],
  }
}
const FRAMES: [RegExp, string, string][] = [
  [/hidden|مخفي/, 'beacon-hidden', 'f-ies'],
  [/beacon/, 'beacon', 'f-beacon'],
  [/probe resp/, 'probe-resp', 'f-scanning'],
  [/probe/, 'probe-req', 'f-scanning'],
  [/auth|مصادقه/, 'auth', 'f-auth'],
  [/assoc.*resp/, 'assoc-resp', 'f-auth'],
  [/assoc|ارتباط/, 'assoc-req', 'f-auth'],
  [/\brts\b/, 'rts', 'f-rts'],
  [/\bcts\b/, 'cts', 'f-rts'],
  [/\back\b/, 'ack', 'f-rts'],
  [/data|بيانات/, 'data', 'f-control'],
]
function level(s: State): Reply {
  const st = topicStats(s.attempts, s.practice).filter(t => t.n >= 2)
  if (!st.length)
    return {
      text: 'لا توجد إجابات كافية لتحليل مستواك. أجب عن بعض أسئلة البنك أو خذ اختبارًا سريعًا ثم أعد الطلب.',
      links: [{ to: '/exams', label: 'اختبار سريع' }],
    }
  const w = st.filter(t => t.pct < 70).slice(0, 5),
    g = st.filter(t => t.pct >= 80).slice(-5)
  return {
    text: `**تحتاج إلى مراجعة:** ${w.map(t => `${t.topic} (${t.pct}%)`).join('، ') || 'لا شيء دون 70%'}\n**متقن:** ${g.map(t => `${t.topic} (${t.pct}%)`).join('، ') || 'لا شيء بعد'}\nأكملت ${LESSONS.filter(l => s.done[l.id]).length} من ${LESSONS.length} درسًا. الأرقام من إجاباتك المسجلة فقط.`,
    links: [
      { to: '/progress', label: 'تقدمي' },
      ...w.slice(0, 2).map(t => ({ to: `/bank?topic=${encodeURIComponent(t.topic)}`, label: `تدرّب: ${t.topic}` })),
    ],
  }
}
const lecture = (c: CourseId, sum = false): Reply => {
  const x = courseById[c]
  return {
    text:
      `**${x.titleEn}**: ${x.desc}\n` +
      x.chapters
        .map(
          ch =>
            `**${ch.title}**\n${ch.lessons.map(l => (sum ? `• ${lessonById[l].titleAr}: ${lessonById[l].summary}` : `• ${lessonById[l].titleAr}`)).join('\n')}`,
        )
        .join('\n') +
      (sum ? '' : '\nأرسل «أكمل» لنبدأ بالدرس الأول، ثم الذي يليه.'),
    lesson: sum ? undefined : `before:${x.chapters[0].lessons[0]}`,
    links: [
      { to: `/path?c=${c}`, label: 'مسار المحاضرة' },
      { to: `/slides/${c}/1`, label: 'الشرائح الأصلية' },
    ],
  }
}

function explain(l: Lesson, mode: Mode, term?: string, only = false): Reply {
  const t = term ? termById[term] : null,
    d = l.definitions[0],
    src: Source[] = l.src,
    base = { lesson: l.id, src, links: [L(l), ...(l.sim ? [l.sim] : [])] }
  const def = t
    ? `**${t.abbr ? `${t.abbr}، ` : ''}${t.en}** (${t.ar})${t.extra ? ' [إضافة توضيحية]' : ''}\n${t.def}`
    : `**${l.titleAr}** (${l.titleEn})\n${d.en}`
  if (only)
    return {
      ...base,
      text: `**نص المحاضرة فقط:**\n${l.definitions.map(x => `${x.en}\n${x.ar}`).join('\n')}${l.extra?.length ? '\nما عدا ذلك في الدرس شرح مضاف من المنصة.' : ''}`,
    }
  switch (mode) {
    case 'academic':
      return {
        ...base,
        text: `${def}\n**الشرح الأكاديمي**\n${l.academic.map(x => `• ${x}`).join('\n')}\n**آلية العمل**\n${l.how.map((x, i) => `${i + 1}. ${x}`).join('\n')}${l.warnings?.length ? `\n**ملاحظة علمية:** ${l.warnings[0]}` : ''}`,
      }
    case 'translate':
      return {
        ...base,
        text: t
          ? `**النص:** ${t.def}\n**المعنى:** ${t.ar}. ${t.simple}`
          : l.definitions.map(x => `**النص:** ${x.en}\n**الترجمة:** ${x.ar}`).join('\n') + `\n**الشرح:** ${l.simple}`,
      }
    case 'example':
      return {
        ...base,
        text: `**${t ? (t.abbr ?? t.en) : l.titleAr}**\n${t ? `**مثال:** ${t.example}\n` : ''}**من الحياة:** ${l.daily}\n**تقني:** ${l.technical}`,
      }
    case 'exam':
      return {
        ...base,
        text: t
          ? `**${t.en}${t.abbr ? ` (${t.abbr})` : ''}**\n${t.def}\n**تذكر للاختبار:** ${l.examPoints[0]}`
          : `**${l.model.q}**\n${l.model.a}`,
      }
    case 'summary':
      return {
        ...base,
        text: `**${l.titleAr}**\n${l.summary}\n**نقاط الاختبار**\n${l.examPoints.map(x => `• ${x}`).join('\n')}\n**احذر**\n${l.mistakes.map(x => `• ${x}`).join('\n')}${l.formulas?.length ? `\n**القوانين:** ${l.formulas.map(f => formulaById[f].tex.map(x => `$${x}$`).join(' ، ')).join(' ، ')}` : ''}`,
      }
    case 'draw':
      return l.diagram
        ? { ...base, text: `**${l.titleAr}**\n${l.summary}`, dia: l.diagram }
        : {
            ...base,
            text: `**${l.titleAr}**\n${l.how.map(plain).join(' ← ')}`,
            links: [...base.links, { to: '/mindmaps', label: 'الخرائط الذهنية' }],
          }
    case 'zero':
      return {
        ...base,
        text: `${def}\n**ببساطة:** ${t && t.lesson === l.id ? `${t.simple} ` : ''}${l.simple}\n**مثال من الحياة:** ${l.daily}\n**كيف يعمل؟**\n${l.how.map((x, i) => `${i + 1}. ${x}`).join('\n')}\n**الخلاصة:** ${l.summary}`,
        dia: l.diagram,
      }
    default:
      return {
        ...base,
        text: `${def}\n**ببساطة:** ${t ? t.simple : l.simple}\n**مثال:** ${t ? t.example : l.daily}\n**تذكر:** ${l.summary}`,
      }
  }
}
export function answer(q: string, mode: Mode, s: State): Reply {
  const lastBot = [...s.chat].reverse().find(m => m.role === 'wifi'),
    ctxRaw = [...s.chat].reverse().find(m => m.role === 'wifi' && m.lesson)?.lesson,
    ctx = ctxRaw?.replace('before:', '')
  const n = norm(q).trim()
  if (/^(اكمل|التالي|تابع|next|continue)/.test(n)) {
    if (lastBot?.q) return quiz('', s, ctx)
    if (ctxRaw?.startsWith('before:') && ctx) return explain(lessonById[ctx], 'zero')
    const i = LESSONS.findIndex(l => l.id === ctx)
    return i < 0
      ? { text: 'لا توجد نقطة سابقة في هذه المحادثة. اكتب موضوعًا أو «اشرح المحاضرة الأولى».' }
      : LESSONS[i + 1]
        ? explain(LESSONS[i + 1], 'zero')
        : { text: 'وصلت إلى آخر درس في المقرر.', links: [{ to: '/final', label: 'الاختبار النهائي' }] }
  }
  if (has(q, 'راجع مستواي', 'نقاط ضعفي', 'مستواي')) return level(s)
  if (has(q, 'اختبارا نهائيا', 'اختبار نهائي', 'الاختبار النهائي'))
    return {
      text: 'النموذج الشامل موزع على المحاضرات الثلاث بدرجات واضحة ومؤقت.',
      links: [{ to: '/final', label: 'الاختبار النهائي' }],
    }
  if (has(q, 'بنك اسئلة', 'أسئلة مع الحلول'))
    return {
      text: `في البنك ${QUESTIONS.length} سؤالًا مرتبة بحسب المحاضرة والموضوع، ولكل سؤال إجابة نموذجية ومصدر.`,
      links: [{ to: '/bank', label: 'بنك الأسئلة' }],
    }
  if (has(q, 'خريطة ذهنية', 'خريطه ذهنيه'))
    return {
      text: 'خريطة المقرر تربط المحاضرات الثلاث بدروسها ومصطلحاتها.',
      links: [{ to: '/mindmaps', label: 'الخرائط الذهنية' }],
    }
  if (has(q, 'صحح اجاباتي')) {
    const a = s.attempts.at(-1)
    return a
      ? {
          text: 'التصحيح التفصيلي لآخر اختبار جاهز: الدرجة والمصدر والإجابة النموذجية لكل سؤال.',
          links: [{ to: `/exams/result/${a.id}`, label: a.config.title }],
        }
      : {
          text: 'لا يوجد اختبار مسلّم بعد. تصحح المنصة إجاباتك فور التسليم.',
          links: [{ to: '/exams', label: 'ابدأ اختبارًا' }],
        }
  }
  if (has(q, 'تكليف'))
    return {
      text: `**التكليفات الواردة في الشرائح**\n${ASSIGNMENTS.map(a => `• ${a.q}`).join('\n')}\nحاول أولًا ثم افتح الحل. الحلول مضافة من المنصة وليست من الدكتور.`,
      links: [{ to: '/assignments', label: 'التكليفات' }],
    }
  const sl = slide(q)
  if (sl && mode !== 'quiz') return sl
  if (mode === 'quiz' || has(q, 'اختبرني', 'quiz me')) return quiz(q, s, ctx)
  const only = has(q, 'من الملف فقط', 'الملف فقط')
  const c = courseOf(q)
  if (c && has(q, 'المحاضرة', 'محاضرة', 'lecture', 'wifi principles', 'wifi concepts', 'wifi frames'))
    return lecture(c, mode === 'summary' || has(q, 'لخص'))
  if (mode === 'solve' || has(q, 'احسب', 'حل المسألة') || (mode === 'auto' && /\d/.test(q))) {
    const r = solve(q)
    if (r) return r
    if (mode === 'solve' || has(q, 'احسب', 'حل المسألة'))
      return {
        text: 'لم أجد معطيات كافية. اكتب القيم بوحداتها، مثل: «RSSI = -54 والضوضاء = -90» أو «f = 2.4 GHz» أو «100 TU» أو «1024 byte على 54 Mbps».',
        links: [{ to: '/formulas', label: 'كل الحاسبات' }],
      }
  }
  if (mode === 'compare' || has(q, 'قارن', 'الفرق بين', 'compare', 'difference', ' vs ')) {
    const r = compare(q)
    if (r) return r
    if (mode === 'compare')
      return {
        text: 'لم أجد مقارنة بهذين المصطلحين. جرّب مثل «ACI وCCI» أو «SSID وBSSID».',
        links: [{ to: '/compare', label: 'كل المقارنات' }],
      }
  }
  if (mode === 'frame' || has(q, 'حلل الاطار', 'حلل إطار')) {
    const f = FRAMES.find(([re]) => re.test(n))
    return f
      ? {
          ...explain(lessonById[f[2]], 'academic'),
          links: [{ to: `/analyzer?f=${f[1]}`, label: 'افتح الإطار بايتًا ببايت' }, L(lessonById[f[2]])],
        }
      : {
          text: 'أي إطار؟ المتاح: Beacon وProbe Request وProbe Response وAuthentication وAssociation وRTS وCTS وACK وData. ويمكنك لصق Hex من إطارك في المحلل.',
          links: [{ to: '/analyzer', label: 'محلل الإطارات' }],
        }
  }
  const t = topicOf(q, ctx)
  if (!t)
    return {
      text: `لم أجد «${q.trim().slice(0, 60)}» في محتوى المقرر. أجيب من المحاضرات الثلاث وشروحها فقط. جرّب المصطلح الإنجليزي أو كلمة أدق.`,
      links: [{ to: '/library', label: 'المكتبة والمصطلحات' }],
    }
  const m: Mode =
    mode !== 'auto'
      ? mode
      : has(q, 'من الصفر')
        ? 'zero'
        : has(q, 'ترجم')
          ? 'translate'
          : has(q, 'مثال')
            ? 'example'
            : has(q, 'امتحاني')
              ? 'exam'
              : has(q, 'لخص')
                ? 'summary'
                : has(q, 'ارسم')
                  ? 'draw'
                  : has(q, 'اكاديمي', 'بالتفصيل')
                    ? 'academic'
                    : 'auto'
  return explain(t.lesson, m, m === 'summary' || m === 'draw' ? undefined : t.term, only)
}
