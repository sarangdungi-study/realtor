// 올리기 전 검사 (npm run check): 자료와 모의고사 구성이 맞는지, 계산 문제 답이 맞는지
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import realtorChecks from './verify-realtor.mjs'

const ctx = { window: {} }
const near = (a, b, eps = 1e-6) => Math.abs(a - b) < eps
// 공인중개사 자료(data-realtor.js): 계산 검산 + 근거 조문 · 확인한 날 · 선택지 · 연결 · 모의고사 수량
vm.runInNewContext(readFileSync(new URL('./data-realtor.js', import.meta.url), 'utf8'), ctx)
vm.runInNewContext(readFileSync(new URL('./data-past.js', import.meta.url), 'utf8'), ctx)
const R = ctx.window.REALTOR
const oops = []
const flat = (s) => String(s).replace(/<[^>]+>/g, '')
const ids = new Set()
const units = new Map(R.subjects.flatMap((s) => s.units.map((u) => [u.id, s.id])))
const isDay = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !Number.isNaN(Date.parse(s))
for (const p of R.problems) {
  const no = (m) => oops.push(`${p.id}: ${m}`)
  if (!/^lb-/.test(p.id) || ids.has(p.id)) no('id가 겹치거나 lb-로 시작하지 않음')
  ids.add(p.id)
  if (units.get(p.unit) !== p.subject) no('단원이 없음')
  const past = p.kind === 'past'
  if ((!p.law && !past) || !isDay(p.checked)) no('근거나 확인한 날이 없음')
  if (p.choices.length !== 5 || new Set(p.choices.map(flat)).size !== 5) no('선택지가 5개가 아니거나 겹침')
  if (!(p.answer >= 1 && p.answer <= 5)) no('정답 번호가 이상함')
  if (!Array.isArray(p.mistakes) || !Array.isArray(p.similar)) no('흔한 실수나 비슷한 문제가 목록 꼴이 아님')
  if ((!p.hint && !past) || !p.solution) no('힌트나 풀이가 없음')
  if (!p.concepts.length || p.concepts.some((k) => !R.concepts[k])) no('개념 연결이 끊김')
}
// 기출은 회차 · 과목마다 정확히 40문제, (변형)은 바뀐 내용 설명이 있어야 해요
const papers = {}
for (const p of R.problems.filter((x) => x.kind === 'past')) {
  const k = `${p.round}회 ${p.subject}`
  papers[k] = (papers[k] || 0) + 1
  if (p.fixed && !p.fixed.ans) oops.push(`${p.id}: (변형) 설명이 없음`)
}
for (const [k, n] of Object.entries(papers)) if (n !== 40) oops.push(`${k}: 기출이 ${n}문제`)
for (const [k, c] of Object.entries(R.concepts)) {
  if (units.get(c.unit) !== c.subject || !c.law || !isDay(c.checked) || !R.details[k]) oops.push(`${k}: 개념 단원 · 근거 · 설명이 빠짐`)
  if (!R.problems.some((p) => p.concepts.includes(k))) oops.push(`${k}: 이 개념을 쓰는 문제가 없음`)
}
for (const [id, fn] of Object.entries(realtorChecks)) {
  const p = R.problems.find((x) => x.id === id)
  if (!p) {
    oops.push(`${id}: 검산만 있고 문제가 없음`)
    continue
  }
  const got = fn()
  const pick = flat(p.choices[p.answer - 1])
    .replace(/,/g, '')
    .replace(/−/g, '-')
  const same = typeof got === 'number' ? near(got, parseFloat(pick.replace(/^[^\d-]+/, '')), 1e-6) : pick === String(got).replace(/,/g, '')
  if (!same) oops.push(`${id}: 정답 「${pick}」, 검산 ${got}`)
}
// 모의고사 구성은 app.js의 LB_PLAN에서 그대로 읽어 문제 수가 되는지 봐요
const appSrc = readFileSync(new URL('./app.js', import.meta.url), 'utf8')
const lbPlan = [...appSrc.slice(appSrc.indexOf('const LB_PLAN'), appSrc.indexOf('const EXAMS')).matchAll(/\['(lb-[a-z]\d+)', (\d+)\]/g)]
for (const s of R.subjects) {
  const mine = lbPlan.filter((m) => units.get(m[1]) === s.id)
  if (mine.reduce((a, m) => a + Number(m[2]), 0) !== 40) oops.push(`${s.name}: 모의고사가 40문항이 아님`)
  for (const [, u, n] of mine)
    if (R.problems.filter((p) => p.unit === u && p.kind === 'real').length < Number(n)) oops.push(`${u}: 모의고사에 낼 문제가 모자람`)
}
R.weeks.forEach((w, i) => {
  if (new Date(w.from).getUTCDay() !== 1 || (i && Date.parse(w.from) - Date.parse(R.weeks[i - 1].from) !== 7 * 864e5))
    oops.push(`${w.from}: 주 시작이 이어지지 않음`)
  if (w.units.some((u) => !units.has(u))) oops.push(`${w.from}: 없는 단원`)
})
console.log(
  `공인중개사 ${R.problems.length}문제 · 개념 ${Object.keys(R.concepts).length}개 · 계산 검산 ${Object.keys(realtorChecks).length}개, 문제점 ${oops.length}개`,
)
oops.forEach((x) => console.log('  ' + x))
process.exit(oops.length ? 1 : 0)
