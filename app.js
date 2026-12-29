// 공인중개사 공부. 해시 주소로 화면을 바꿔요: #/ #/plan #/problems #/p/ID #/concepts #/c/ID #/exams #/exam/ID #/notes #/feed #/feedback
const { subjects: SUBJECTS, concepts: CONCEPTS, problems: PROBLEMS, details: DETAILS } = window.REALTOR
;(function () {
  const $app = document.getElementById('app')
  const P = (id) => PROBLEMS.find((p) => p.id === id)
  const C = (id) => CONCEPTS[id]
  const S = (id) => SUBJECTS.find((s) => s.id === id) || { name: id, color: 'var(--pink)', units: [] }
  const unitName = (s, u) => (S(s).units.find((x) => x.id === u) || {}).name || u
  const pUnit = (p) => unitName(p.subject, p.unit)
  const usedBy = (cid) => PROBLEMS.filter((p) => p.concepts.includes(cid))
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  // 만든 날: 2026-11-02 → 11.02
  const madeLabel = (p) => (p.made ? p.made.slice(5).replace('-', '.') : '')
  const strip = (h) => h.replace(/<br>|<\/?(div|tr|td|th)\b[^>]*>/g, ' ').replace(/<[^>]+>/g, '')
  const day = (ts) => {
    const d = new Date(ts)
    return `${d.getMonth() + 1}/${d.getDate()}`
  }
  const dayKey = (ts) => new Date(ts).toDateString()
  const ICON = {
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
    sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    moon: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/></svg>',
    up: '<svg viewBox="0 0 48 48"><path d="M8 38h10V28h10V18h10V8"/><path d="M32 8h6v6"/></svg>',
    down: '<svg viewBox="0 0 48 48"><circle cx="24" cy="10" r="5"/><circle cx="12" cy="36" r="5"/><circle cx="36" cy="36" r="5"/><path d="M21 14l-6 17M27 14l6 17"/></svg>',
  }

  const live = {} // 문제마다 이번 화면에서의 상태
  const ui = {
    ugroup: 'all',
    unit: 'all',
    usubj: 'all',
    subj: 'all',
    sort: 'default',
    kind: 'real',
    noteSort: 'due',
    csubj: 'all',
    q: '',
  }
  let keyHandler = null

  const LB = '공인중개사'

  // ───────── 테마
  const themeBtn = document.getElementById('theme')
  const isDark = () => {
    const t = document.documentElement.dataset.theme
    return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
  }
  const paintTheme = () => {
    themeBtn.innerHTML = isDark() ? ICON.sun : ICON.moon
  }
  themeBtn.onclick = () => {
    const t = isDark() ? 'light' : 'dark'
    document.documentElement.dataset.theme = t
    try {
      localStorage.setItem('realtor-theme', t)
    } catch (e) {
      /* 저장소를 못 쓰는 브라우저면 넘어감 */
    }
    paintTheme()
  }
  try {
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paintTheme)
  } catch (e) {
    /* 저장소를 못 쓰는 브라우저면 넘어감 */
  }
  paintTheme()

  // ───────── 길잡이
  function parseHash() {
    const [path, qs] = location.hash.slice(2).split('?')
    const parts = path.split('/')
    return { r: parts[0] || '', id: parts[1], q: new URLSearchParams(qs || '') }
  }
  function render() {
    const { r, id, q } = parseHash()
    const u = Store.user()
    clearInterval(examTimer)
    document.body.classList.remove('ink-open')
    if (keyHandler) {
      document.removeEventListener('keydown', keyHandler)
      keyHandler = null
    }
    document.getElementById('who').innerHTML = u ? `<span class="dot"></span>${esc(u.name)}` : '로그인'
    document.querySelectorAll('#nav a').forEach((a) => {
      const on =
        a.dataset.r === r ||
        (a.dataset.r === 'problems' && (r === 'p' || r === 'exams' || r === 'exam')) ||
        (a.dataset.r === 'concepts' && r === 'c')
      a.classList.toggle('on', on)
    })
    document.body.classList.toggle('out', !u)
    if (!u) {
      buildToc()
      return loginView()
    }
    const views = { '': realtorHome, plan: planPage, problems, p: problem, concepts, c: concept, notes, feedback, feed, exams, exam }
    ;(views[r] || views[''])(id, q)
    window.scrollTo(0, 0)
    buildToc()
  }

  // ───────── 긴 화면 길잡이: 옆 목차(가로 화면) + 떠 있는 버튼(목차 · 맨 위로)
  // 아이폰 사파리는 sticky 머리 안의 고정 메뉴를 잘라 그린다. 세로 화면에서는 메뉴를 body로 옮긴다
  {
    const nav = document.getElementById('nav'),
      home = nav.parentNode,
      next = nav.nextSibling,
      tall = matchMedia('(orientation: portrait)'),
      put = () => (tall.matches ? document.body.appendChild(nav) : home.insertBefore(nav, next))
    put()
    tall.addEventListener('change', put)
  }
  let tocObs = null
  document.addEventListener('click', (e) => {
    const m = document.getElementById('fabMenu')
    if (m && !m.contains(e.target)) m.classList.remove('open')
  })
  function buildToc() {
    if (tocObs) tocObs.disconnect()
    document.getElementById('toc')?.remove()
    document.getElementById('fab')?.remove()
    document.getElementById('fabMenu')?.remove()
    const secs = [...$app.querySelectorAll('[data-toc]')]
    if (secs.length < 3) return
    const rail = document.createElement('nav')
    rail.id = 'toc'
    rail.setAttribute('aria-label', '이 화면 목차')
    rail.innerHTML = secs
      .map((el, i) => `<button type="button" data-t="${i}"><span class="lab">${el.dataset.toc}</span><i></i></button>`)
      .join('')
    const fab = document.createElement('button')
    fab.id = 'fab'
    fab.type = 'button'
    fab.setAttribute('aria-label', '목차 열기')
    fab.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 6h16M4 12h10M4 18h13"/></svg>'
    const menu = document.createElement('div')
    menu.id = 'fabMenu'
    menu.innerHTML = `<div class="fm-h">이 화면에 있는 것</div>${secs.map((el, i) => `<button type="button" data-t="${i}"><span class="n mono">${i + 1}</span>${el.dataset.toc}</button>`).join('')}<button type="button" class="top" data-t="top">↑ 맨 위로</button>`
    document.body.append(rail, fab, menu)
    const go = (t) => {
      menu.classList.remove('open')
      if (t === 'top') return window.scrollTo({ top: 0, behavior: 'smooth' })
      const el = secs[Number(t)]
      const y = el.getBoundingClientRect().top + window.scrollY - 84
      window.scrollTo({ top: y, behavior: 'smooth' })
    }
    rail.querySelectorAll('button').forEach((b) => (b.onclick = () => go(b.dataset.t)))
    menu.querySelectorAll('button').forEach((b) => (b.onclick = () => go(b.dataset.t)))
    fab.onclick = (e) => {
      e.stopPropagation()
      menu.classList.toggle('open')
    }
    const setOn = (i) => {
      rail.querySelectorAll('button').forEach((b) => b.classList.toggle('on', Number(b.dataset.t) === i))
      menu.querySelectorAll('button[data-t]').forEach((b) => b.classList.toggle('on', Number(b.dataset.t) === i))
    }
    setOn(0)
    tocObs = new IntersectionObserver(
      (ents) => {
        ents.forEach((en) => {
          if (en.isIntersecting) setOn(secs.indexOf(en.target))
        })
      },
      { rootMargin: '-35% 0px -60% 0px' },
    )
    secs.forEach((el) => tocObs.observe(el))
  }

  // ───────── 로그인
  function loginView() {
    $app.innerHTML = `<div class="login">
      <span class="logo"><svg viewBox="0 0 64 64"><path d="M10 31 32 12l22 19v21H38V38H26v14H10Z"/></svg></span>
      <h1>공인중개사</h1>
      <p class="muted">개념 보고, 문제 풀고, 한 번에 합격까지</p>
      <form id="lf" class="card" autocomplete="on">
        <label for="ln">이름 (별명)</label>
        <input id="ln" class="field" autocomplete="username" placeholder="처음이면 정해서 넣기">
        <label for="lp">비밀번호 4자리</label>
        <input id="lp" class="field pin" type="password" inputmode="numeric" maxlength="4" autocomplete="current-password" placeholder="····">
        <div class="err" id="le"></div>
        <button class="btn main" id="lb" style="width:100%">들어가기</button>
      </form></div>`
    document.getElementById('lf').onsubmit = async (ev) => {
      ev.preventDefault()
      const b = document.getElementById('lb')
      b.disabled = true
      b.textContent = '들어가는 중…'
      const e = await Store.login(document.getElementById('ln').value, document.getElementById('lp').value)
      if (e) {
        document.getElementById('le').textContent = e
        b.disabled = false
        b.textContent = '들어가기'
      } else {
        location.hash = '#/'
        render()
      }
    }
  }

  // ───────── 기록 숫자
  function myStats() {
    const u = Store.user()
    const last = {}
    const tries = u.attempts.filter((a) => P(a.pid))
    for (const a of tries) last[a.pid] = a
    const solved = Object.keys(last).length
    const right = Object.values(last).filter((a) => a.correct).length
    const days = new Set(tries.map((a) => dayKey(a.ts)))
    let streak = 0
    for (let d = new Date(); days.has(d.toDateString()); d.setDate(d.getDate() - 1)) streak++
    const due = Object.entries(u.notes).filter(([pid, n]) => n.due <= Date.now() && P(pid)).length
    return {
      solved,
      rate: solved ? Math.round((right / solved) * 100) : 0,
      notes: Object.keys(u.notes).filter((k) => P(k)).length,
      due,
      streak,
      last,
    }
  }

  function todayLabel() {
    const d = new Date()
    return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}. ${'일월화수목금토'[d.getDay()]}요일`
  }

  // ───────── 기출: 법이 바뀐 문제는 (변형)으로 고치고, 풀이 아래에 바뀌기 전 법과 바뀐 뒤 법을 나란히
  const KIND = { real: '실전', easy: '기초', past: '기출' }
  const kindLabel = (p) => (p.kind === 'past' ? `제${p.slot} 기출` : `${KIND[p.kind]} · ${p.slot}`)
  const fixedChip = (p) => (p.fixed ? '<span class="chip fixed">(변형)</span>' : '')
  function pastHtml(p) {
    if (p.kind !== 'past') return ''
    const f = p.fixed
    const rows = f && (f.rows || [])
    return `${
      f
        ? `<div class="past-box"><b>(변형) ${f.why ? '답이 하나가 되게 고친 문제예요' : '지금 법에 맞게 고친 문제예요'}</b>${f.why ? `<p>${f.why}</p>` : `<p>${f.law} · ${f.when}</p>`}
        ${rows.length ? `<div class="law-ba"><div class="law-h"><span></span><span>바뀌기 전 법</span><span>바뀐 뒤 법</span></div>${rows.map(([a, b, c]) => `<div class="law-r"><b>${a}</b><span data-l="바뀌기 전 법">${b}</span><span data-l="바뀐 뒤 법">${c}</span></div>`).join('')}</div>` : ''}
        <p>${f.ans}</p>${f.was ? `<details><summary>시험에 나온 원래 문제 보기</summary><div class="was">${f.was.body}<ol>${f.was.choices.map((c) => `<li>${c}</li>`).join('')}</ol><p class="small muted">그때 정답: ${f.official}</p></div></details>` : ''}</div>`
        : ''
    }<p class="small muted">${p.fixed ? '제' + p.round + '회 시험문제를 고친 것이라 공단의 공식 문제와 정답이 아니에요. ' : ''}문제 출처: 한국산업인력공단, 제${p.round}회 공인중개사 시험 (공공누리 제1유형). 풀이는 이 사이트에서 썼어요.</p>`
  }

  // ───────── 모의고사: 정해진 구성대로 문제를 뽑아 시간 안에 풀고, 다 낸 뒤에 채점
  const isReal = (p) => p.kind === 'real'

  // 공인중개사 출제 비율(한 과목 40문항). 1차: 학개론 85 : 감정평가 15, 민법 85 : 민사특별법 15
  // 2차: 중개사법 · 거래신고 70 : 실무 30, 국토계획 30 : 도시개발 · 정비 30 : 주택 · 건축 · 농지 40, 지적 30 : 등기 30 : 세법 40
  const LB_PLAN = {
    'lb-econ': [
      ['lb-e1', 4],
      ['lb-e2', 5],
      ['lb-e3', 5],
      ['lb-e4', 6],
      ['lb-e5', 6],
      ['lb-e6', 5],
      ['lb-e7', 3],
      ['lb-e8', 6],
    ],
    'lb-civil': [
      ['lb-c1', 3],
      ['lb-c2', 3],
      ['lb-c3', 4],
      ['lb-c4', 5],
      ['lb-c5', 4],
      ['lb-c6', 5],
      ['lb-c7', 4],
      ['lb-c8', 3],
      ['lb-c9', 3],
      ['lb-c10', 6],
    ],
    'lb-broker': [
      ['lb-a1', 3],
      ['lb-a2', 4],
      ['lb-a3', 4],
      ['lb-a4', 5],
      ['lb-a5', 3],
      ['lb-a6', 3],
      ['lb-a7', 6],
      ['lb-a8', 12],
    ],
    'lb-public': [
      ['lb-p1', 5],
      ['lb-p2', 4],
      ['lb-p3', 3],
      ['lb-p4', 6],
      ['lb-p5', 6],
      ['lb-p6', 7],
      ['lb-p7', 7],
      ['lb-p8', 2],
    ],
    'lb-registry': [
      ['lb-r1', 6],
      ['lb-r2', 6],
      ['lb-r3', 6],
      ['lb-r4', 6],
      ['lb-r5', 6],
      ['lb-r6', 4],
      ['lb-r7', 6],
    ],
  }
  const EXAMS = [
    ...[
      ['g-lb-econ', '부동산학개론 모의고사', 50, ['lb-econ']],
      ['g-lb-civil', '민법 및 민사특별법 모의고사', 50, ['lb-civil']],
      ['g-lb-first', '1차 전체 모의고사', 100, ['lb-econ', 'lb-civil']],
      ['g-lb-broker', '공인중개사법령 모의고사', 50, ['lb-broker']],
      ['g-lb-public', '부동산공법 모의고사', 50, ['lb-public']],
      ['g-lb-registry', '공시법 및 세법 모의고사', 50, ['lb-registry']],
      ['g-lb-second', '2차 전체 모의고사', 150, ['lb-broker', 'lb-public', 'lb-registry']],
    ].map(([id, name, min, subs]) => ({
      id,
      name,
      grade: LB,
      min,
      desc:
        subs.length > 1
          ? `시험 날처럼 ${subs.length > 2 ? '세' : '두'} 과목을 이어서 풀어요.`
          : '시험과 같은 단원 비율로 한 과목만 풀어요.',
      pool: (p) => subs.includes(p.subject) && isReal(p),
      plan: subs.flatMap((k) => LB_PLAN[k]).map(([u, n]) => [u, 2.5, n]),
    })),
  ]
  // 기출: 회차마다 과목별 40문제를 시험지 순서 그대로
  const PAST_ROUNDS = [...new Set(PROBLEMS.filter((p) => p.kind === 'past').map((p) => p.round))].sort((a, b) => b - a)
  for (const n of PAST_ROUNDS)
    for (const [k, name, min, subs] of [
      ['first', '1차 전체', 100, ['lb-econ', 'lb-civil']],
      ...SUBJECTS.map((x) => [x.id.slice(3), x.name, 50, [x.id]]),
      ['second', '2차 전체', 150, ['lb-broker', 'lb-public', 'lb-registry']],
    ]) {
      const have = subs.every((x) => PROBLEMS.some((p) => p.round === n && p.subject === x))
      if (have)
        EXAMS.push({
          id: `past-${n}-${k}`,
          round: n,
          label: name,
          name: `제${n}회 기출 · ${name}`,
          grade: '기출',
          min,
          count: 40 * subs.length,
          desc: '시험지 순서 그대로 풀어요. 법이 바뀐 문제는 지금 법에 맞게 고쳤어요.',
          pool: (p) => p.round === n && subs.includes(p.subject),
        })
    }
  function pastRounds(log) {
    if (!PAST_ROUNDS.length) return ''
    return `<div class="sec" data-toc="기출"><div class="sec-h"><h2>기출문제</h2></div><p class="small muted">시간을 재고 풀어요. 한 문제씩 보려면 <a href="#/problems" data-past>문제 목록</a>에서 기출을 고르세요.</p>
      ${PAST_ROUNDS.map((n) => {
        const list = EXAMS.filter((E) => E.round === n)
        const fixed = PROBLEMS.filter((p) => p.round === n && p.fixed).length
        return `<div class="card past-round"><div><b>제${n}회</b><span class="small muted">${window.REALTOR.pastDays[n].replace(/-0?/g, '. ')} 시험${fixed ? ` · (변형) ${fixed}문제` : ''}</span></div><div class="past-links">${list
          .map((E) => {
            const last = log.filter((x) => x.eid === E.id).pop()
            return `<a href="#/exam/${E.id}">${E.label}${last ? ` <span class="mono">${last.score}점</span>` : ''}</a>`
          })
          .join('')}</div></div>`
      }).join('')}</div>`
  }
  const unitOk = (u) => (p) => p.unit === u
  const shuffle = (a) => {
    const b = a.slice()
    for (let i = b.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[b[i], b[j]] = [b[j], b[i]]
    }
    return b
  }
  // 문제 고르기: 같은 지문 문제(set)는 함께, 점수 낮은 것부터
  function buildExam(E) {
    const pool = PROBLEMS.filter(E.pool)
    const out = []
    const take = (list, n) => {
      let got = 0
      for (const p of list) {
        if (got >= n) break
        if (out.includes(p)) continue
        const grp = p.set ? pool.filter((x) => x.set === p.set) : [p]
        if (got + grp.length > n && got > 0) continue
        grp.forEach((x) => out.includes(x) || out.push(x))
        got += grp.length
      }
    }
    // 공인중개사는 덜 풀어 본 문제부터 뽑아요
    const mix = (list) => shuffle(list).sort((a, b) => Store.stat(a.id).tries - Store.stat(b.id).tries)
    if (E.plan) E.plan.forEach(([u, pt, n]) => take(mix(pool.filter((p) => unitOk(u)(p) && p.points === pt)), n))
    else take(E.round ? pool : shuffle(pool), E.count)
    return out.sort((a, b) => pool.indexOf(a) - pool.indexOf(b)).map((p) => p.id)
  }
  const examPlanSize = (E) => (E.plan ? E.plan.reduce((a, x) => a + x[2], 0) : E.count)
  const examReady = (E) =>
    PROBLEMS.filter(E.pool).length >= examPlanSize(E) &&
    (!E.plan || E.plan.every(([u, pt, n]) => PROBLEMS.filter(E.pool).filter((p) => unitOk(u)(p) && p.points === pt).length >= n))
  const examKey = () => `realtor-exam:${myName()}`
  const examLogKey = () => `realtor-examlog:${myName()}`
  const readJson = (k, d) => {
    try {
      return JSON.parse(lsGet(k) || 'null') || d
    } catch (e) {
      return d
    }
  }
  let examTimer = null
  const mmss = (ms) => {
    const t = Math.max(0, Math.round(ms / 1000))
    return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`
  }
  // 숫자 패드: 소수와 큰 수도 넣을 수 있게 소수점 키 · 10자리
  const padHtml = () =>
    `<div class="pad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '−', '0', '.', '⌫'].map((k) => `<button data-k="${k}"${k === '⌫' ? ' class="wide"' : ''}>${k}</button>`).join('')}</div>`
  function padKey(v, k) {
    if (k === '⌫') return v.slice(0, -1)
    if (k === '−') return v.startsWith('-') ? v.slice(1) : '-' + v
    if (k === '.') return v.includes('.') ? v : v.replace(/^(-?)$/, '$10') + '.'
    return v.replace('-', '').length < 10 ? v + k : v
  }
  const isRight = (p, a) => a !== undefined && a !== '' && a !== '-' && Number(a) === p.answer

  function exams() {
    const log = readJson(examLogKey(), [])
    const cur = readJson(examKey(), null)
    const list = EXAMS.filter((E) => !E.round)
    $app.innerHTML = `<a class="crumb" href="#/problems">← 문제</a><h1>모의고사 · 기출</h1>
      <p class="lead">시간을 재고 한 번에 풀어요. 다 낼 때까지 정답은 안 보여요. 틀린 문제는 오답노트로 들어가요.</p>
            ${cur && EXAMS.find((E) => E.id === cur.eid) ? `<a class="card path-card" href="#/exam/${cur.eid}"><div><b>보던 시험이 있어요: ${EXAMS.find((E) => E.id === cur.eid).name}</b><div class="small muted">남은 시간 ${mmss(cur.end - Date.now())}</div></div><span class="btn main sm">이어서 풀기 →</span></a>` : ''}
      <div class="exam-grid">${
        list
          .map((E) => {
            const mine = log.filter((x) => x.eid === E.id)
            const last = mine[mine.length - 1]
            const ok = examReady(E)
            return `<a class="card exam-card ${ok ? '' : 'off'}" href="${ok ? `#/exam/${E.id}` : 'javascript:void 0'}">
              <div class="filters" style="margin:0"><span class="chip">${E.grade}</span>${last ? `<span class="chip pink mono">지난 점수 ${last.score}/${last.total}</span>` : ''}</div>
              <b>${E.name}</b><div class="small muted">${E.desc}</div>
              <div class="exam-meta"><span>${examPlanSize(E)}문항</span><span>${E.min}분</span>${mine.length ? `<span>${mine.length}번 봄</span>` : ''}</div>
              ${ok ? '' : '<div class="small" style="color:var(--red-pen)">문제를 더 채우는 중이에요</div>'}</a>`
          })
          .join('') || '<div class="empty">모의고사는 아직 준비 중이에요.</div>'
      }</div>
      ${pastRounds(log)}
      ${
        log.length
          ? `<div class="sec"><div class="sec-h"><h2>지난 시험</h2></div><div class="exam-log">${log
              .slice(-8)
              .reverse()
              .map((x) => {
                const E = EXAMS.find((e) => e.id === x.eid)
                return `<a class="exam-row" href="#/exam/${x.eid}?r=${x.ts}"><span>${E ? E.name : x.eid}</span><span class="small muted">${new Date(x.ts).toLocaleDateString('ko-KR')}</span><b class="mono">${x.score}/${x.total}</b></a>`
              })
              .join('')}</div></div>`
          : ''
      }`
    $app.querySelectorAll('[data-past]').forEach((a) => (a.onclick = () => (ui.kind = 'past')))
  }

  function exam(eid, q) {
    const E = EXAMS.find((x) => x.id === eid)
    if (!E) return exams()
    if (q.get('r')) return examResult(E, Number(q.get('r')))
    let cur = readJson(examKey(), null)
    if (cur && cur.eid !== eid) {
      $app.innerHTML = `<a class="crumb" href="#/exams">← 모의고사</a><div class="card"><b>다른 시험을 보는 중이에요.</b><p class="muted">「${(EXAMS.find((x) => x.id === cur.eid) || {}).name}」를 먼저 마치거나 그만둬야 새 시험을 볼 수 있어요.</p>
        <div class="filters"><a class="btn main sm" href="#/exam/${cur.eid}">그 시험으로 →</a><button class="btn ghost sm" id="quit">그 시험 그만두기</button></div></div>`
      document.getElementById('quit').onclick = async () => {
        if (await Ask('그 시험을 그만둘까요?', { desc: '쓴 답은 지워지고 기록에 남지 않아요.', ok: '그만두기', danger: true })) {
          lsSet(examKey(), 'null')
          exam(eid, q)
        }
      }
      return
    }
    if (!cur) {
      const ok = examReady(E)
      $app.innerHTML = `<a class="crumb" href="#/exams">← 모의고사</a>
        <div class="card exam-start"><span class="hand" style="color:var(--marker-ink)">${E.grade}</span><h1>${E.name}</h1><p class="lead">${E.desc}</p>
          <div class="exam-meta big"><span><b>${examPlanSize(E)}</b>문항</span><span><b>${E.min}</b>분</span></div>
          <ul class="rules"><li>시작하면 시간이 흘러요. 시간이 다 되면 자동으로 내요.</li><li>다 낼 때까지 정답과 풀이는 안 보여요.</li><li>다른 화면에 갔다 와도 이어서 풀 수 있어요.</li><li>틀린 문제는 오답노트로 들어가요.</li></ul>
          ${ok ? '<button class="btn main" id="go" style="width:100%">시작하기</button>' : '<div class="result bad">이 시험은 문제를 더 채우는 중이에요.</div>'}</div>`
      const go = document.getElementById('go')
      if (go)
        go.onclick = () => {
          cur = { eid, pids: buildExam(E), ans: {}, at: 0, start: Date.now(), end: Date.now() + E.min * 60000 }
          lsSet(examKey(), JSON.stringify(cur))
          exam(eid, q)
        }
      return
    }
    const save = () => lsSet(examKey(), JSON.stringify(cur))
    const pids = cur.pids.filter((x) => P(x))
    const N = pids.length
    const answered = () => pids.filter((x) => cur.ans[x] !== undefined && cur.ans[x] !== '' && cur.ans[x] !== '-').length
    function draw() {
      const i = Math.min(cur.at, N - 1)
      const p = P(pids[i])
      const a = cur.ans[p.id] ?? ''
      const sub = S(p.subject)
      $app.innerHTML = `<div class="exam-bar"><b>${E.name}</b><span class="exam-time mono" id="etime">${mmss(cur.end - Date.now())}</span>
          <span class="small muted" id="ecount">답 ${answered()}/${N}</span><button class="btn main sm" id="submit">내기</button></div>
        <div class="omr">${pids
          .map(
            (x, k) =>
              `<button data-go="${k}" class="${k === i ? 'now' : ''} ${cur.ans[x] !== undefined && cur.ans[x] !== '' && cur.ans[x] !== '-' ? 'done' : ''}">${k + 1}</button>`,
          )
          .join('')}</div>
        <div class="solve" style="--c:${sub.color}">
          <div class="card qcard"><div class="head"><span class="chip pink mono">${i + 1}번</span><span class="chip subj">${sub.name} · ${pUnit(p)}</span>${fixedChip(p)}<span class="chip mono">${p.points}점</span></div>
            <div class="qbox">${p.body}</div>
            ${p.type === 'choice' ? `<div class="choices">${p.choices.map((c, k) => `<button data-i="${k + 1}" class="${Number(a) === k + 1 ? 'on' : ''}"><span class="n">${k + 1}</span><span>${c}</span></button>`).join('')}</div>` : ''}
          </div>
          <div class="card answer">
            ${
              p.type === 'choice'
                ? `<div class="lab">고른 답</div><div class="display ${a ? '' : 'empty-v'}">${a ? '①②③④⑤'[a - 1] : '보기를 골라요'}</div>`
                : `<div class="lab">내 답</div><div class="display ${a === '' ? 'empty-v' : ''}">${a === '' ? '숫자를 눌러요' : esc(a)}</div>
                 ${padHtml()}`
            }
            <div class="acts" style="margin-top:12px"><button class="btn ghost" id="prev" ${i === 0 ? 'disabled' : ''}>← 이전</button><button class="btn main" id="next">${i === N - 1 ? '다 풀었으면 내기' : '다음 →'}</button></div>
          </div>
        </div>`
      const set = (v) => {
        cur.ans[p.id] = v
        save()
        draw()
      }
      $app
        .querySelectorAll('.choices button')
        .forEach((b) => (b.onclick = () => set(Number(cur.ans[p.id]) === Number(b.dataset.i) ? '' : Number(b.dataset.i))))
      $app.querySelectorAll('.pad button').forEach(
        (b) =>
          (b.onclick = () => {
            let v = String(cur.ans[p.id] ?? '')
            const k = b.dataset.k
            set(padKey(v, k))
          }),
      )
      $app.querySelectorAll('.omr button').forEach(
        (b) =>
          (b.onclick = () => {
            cur.at = Number(b.dataset.go)
            save()
            draw()
            window.scrollTo(0, 0)
          }),
      )
      document.getElementById('prev').onclick = () => {
        cur.at = Math.max(0, i - 1)
        save()
        draw()
        window.scrollTo(0, 0)
      }
      document.getElementById('next').onclick = () => {
        if (i === N - 1) return submit(false)
        cur.at = i + 1
        save()
        draw()
        window.scrollTo(0, 0)
      }
      document.getElementById('submit').onclick = () => submit(false)
    }
    let sent = false
    async function submit(timeUp) {
      if (sent) return
      const left = N - answered()
      if (
        !timeUp &&
        !(await Ask(left ? `${left}문제를 안 풀었어요. 낼까요?` : '답안지를 낼까요?', {
          desc: '내면 바로 채점하고, 답은 더 못 바꿔요.',
          ok: '내기',
        }))
      )
        return
      if (sent) return
      sent = true
      clearInterval(examTimer)
      const now = Date.now()
      let score = 0
      let total = 0
      pids.forEach((x) => {
        const p = P(x)
        total += p.points
        const a = cur.ans[x]
        const ans = a !== undefined && a !== '' && a !== '-'
        if (isRight(p, a)) score += p.points
        if (ans) Store.record(x, isRight(p, a), [])
      })
      const log = readJson(examLogKey(), [])
      log.push({ eid, pids, ans: cur.ans, score, total, used: Math.min(now, cur.end) - cur.start, ts: now, timeUp: !!timeUp })
      lsSet(examLogKey(), JSON.stringify(log.slice(-30)))
      lsSet(examKey(), 'null')
      location.hash = `#/exam/${eid}?r=${now}`
    }
    draw()
    examTimer = setInterval(() => {
      const el = document.getElementById('etime')
      if (!el) return clearInterval(examTimer)
      const left = cur.end - Date.now()
      el.textContent = mmss(left)
      el.classList.toggle('low', left < 5 * 60000)
      if (left <= 0) submit(true)
    }, 1000)
  }

  // 공인중개사 합격 기준: 과목마다 40점 이상, 평균 60점 이상
  function passHtml(ps, r) {
    const rows = SUBJECTS.filter((x) => ps.some((p) => p.subject === x.id)).map((x) => {
      const mine = ps.filter((p) => p.subject === x.id)
      return { x, score: mine.reduce((a, p) => a + (isRight(p, r.ans[p.id]) ? p.points : 0), 0) }
    })
    const avg = rows.reduce((a, b) => a + b.score, 0) / rows.length
    const low = rows.filter((b) => b.score < 40)
    const msg = low.length
      ? `${low.map((b) => b.x.name).join(' · ')} 점수가 40점보다 낮아 과락이에요. 이 과목부터 올리세요.`
      : avg < 60
        ? `과락은 없어요. ${rows.length > 1 ? '평균을' : '점수를'} ${+(60 - avg).toFixed(2)}점 더 올리면 60점이에요.`
        : `${rows.length > 1 ? `${rows.length > 2 ? '2차' : '1차'} 합격 점수예요.` : '이 과목은 60점을 넘었어요.'} 시험 날까지 이 점수를 지키세요.`
    return `<div class="card lb-pass"><div class="lb-pass-h"><b>${low.length || avg < 60 ? '아직 합격 점수가 아니에요' : '합격 점수를 넘었어요'}</b><span class="mono">시험까지 ${ddayText()}</span></div>
      <div class="lb-bars">${rows
        .map(
          (b) =>
            `<div class="lb-bar" style="--c:${b.x.color}"><span>${b.x.name}</span><div class="bar"><i style="width:${b.score}%"></i><em style="left:40%"></em><em style="left:60%"></em></div><b class="mono">${b.score}점</b></div>`,
        )
        .join('')}</div>
      <p class="small">${msg}</p><p class="small muted">막대의 세로줄은 과락 40점과 평균 60점이에요.</p></div>`
  }

  function examResult(E, ts) {
    const r = readJson(examLogKey(), []).find((x) => x.ts === ts)
    if (!r) return exams()
    const ps = r.pids.map(P).filter(Boolean)
    const byUnit = {}
    ps.forEach((p) => {
      const k = `${S(p.subject).name} · ${pUnit(p)}`
      byUnit[k] = byUnit[k] || { ok: 0, n: 0, c: S(p.subject).color }
      byUnit[k].n++
      if (isRight(p, r.ans[p.id])) byUnit[k].ok++
    })
    const okN = ps.filter((p) => isRight(p, r.ans[p.id])).length
    $app.innerHTML = `<a class="crumb" href="#/exams">← 모의고사</a>
      <div class="card exam-score"><div><span class="hand" style="color:var(--marker-ink)">${r.timeUp ? '시간이 다 돼서 냈어요' : '수고했어요!'}</span><h1>${E.name}</h1>
        <div class="small muted">${new Date(r.ts).toLocaleString('ko-KR')} · 걸린 시간 ${mmss(r.used)} / ${E.min}:00</div></div>
        <div class="big-score"><b class="mono">${r.score}</b><span>/ ${r.total}점</span><div class="small muted">${okN} / ${ps.length}문항 맞힘</div></div></div>
      ${passHtml(ps, r)}
      <div class="sec"><div class="sec-h"><h2>단원별</h2></div><div class="unit-bars">${Object.entries(byUnit)
        .sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n)
        .map(
          ([k, v]) =>
            `<div class="unit-bar" style="--c:${v.c}"><span>${k}</span><div class="bar"><i style="width:${(v.ok / v.n) * 100}%"></i></div><b class="mono">${v.ok}/${v.n}</b></div>`,
        )
        .join('')}</div></div>
      <div class="sec"><div class="sec-h"><h2>문항별</h2><span class="small muted">눌러서 풀이 보기</span></div><div class="exam-log">${ps
        .map((p, k) => {
          const a = r.ans[p.id]
          const has = a !== undefined && a !== '' && a !== '-'
          const ok = isRight(p, a)
          const show = (v) => (p.type === 'choice' ? `${v}번` : String(v).replace('-', '−'))
          return `<a class="exam-row ${ok ? 'ok' : 'bad'}" href="#/p/${p.id}"><span class="mark">${ok ? '○' : has ? '✕' : '–'}</span><span><b>${k + 1}번</b> <span class="small muted">${pUnit(p)} · ${p.points}점</span></span>
            <span class="small">내 답 <b>${has ? show(a) : '안 풂'}</b>${ok ? '' : ` · 정답 <b>${show(p.answer)}</b>`}</span></a>`
        })
        .join('')}</div></div>
      <div class="filters" style="margin-top:18px"><a class="btn main" href="#/exam/${E.id}">한 번 더 보기</a><a class="btn ghost" href="#/notes">오답노트 →</a></div>`
  }

  // ───────── 넘겨 보기: 짧은 문제와 자주 틀리는 점을 내려 보며 확인. 명언은 출처가 확실한 것만
  const SAYINGS = [
    ['배우고 때때로 익히면 또한 기쁘지 아니한가.', '『논어』 학이편'],
    ['아는 것을 안다 하고, 모르는 것을 모른다 하는 것, 이것이 아는 것이다.', '『논어』 위정편'],
    ['천 리 길도 발밑에서 시작된다.', '『도덕경』 64장'],
  ]
  const feedState = { subj: 'all', n: 12, seed: Math.random() }
  const lsLikes = () => readJson(`realtor-likes:${myName()}`, {})
  function seeded(arr, seed) {
    let x = Math.floor(seed * 2147483647) || 1
    const r = () => (x = (x * 48271) % 2147483647) / 2147483647
    const b = arr.slice()
    for (let i = b.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1))
      ;[b[i], b[j]] = [b[j], b[i]]
    }
    return b
  }
  function feedPosts() {
    const okSubj = (sj) => feedState.subj === 'all' || feedState.subj === sj
    const cids = Object.keys(CONCEPTS).filter((id) => okSubj(C(id).subject))
    const traps = cids.filter((id) => DETAILS[id]?.trap).map((id) => ({ t: 'trap', id, key: 't:' + id, sj: C(id).subject }))
    const quiz = PROBLEMS.filter(
      (p) =>
        (p.type === 'choice' || p.type === 'num') &&
        okSubj(p.subject) &&
        !p.set &&
        !/<table/.test(p.body) &&
        strip(p.choices.join('')).length < 130 &&
        // 짧은 문제 + 지문이 있는 객관식(지문 450자 아래, 카드 안에서 스크롤)
        (/class="passage"/.test(p.body) ? p.type === 'choice' && strip(p.body).length < 450 : strip(p.body).length < 90),
    ).map((p) => ({
      t: 'quiz',
      id: p.id,
      key: 'q:' + p.id,
      sj: p.subject,
    }))
    const say = SAYINGS.map((x, i) => ({ t: 'say', i, key: 's:' + i, sj: 'all', x }))
    const pools = [seeded(quiz, feedState.seed + 0.1), seeded(traps, feedState.seed + 0.2)]
    const out = []
    const sayQ = seeded(say, feedState.seed + 0.4)
    let k = 0
    while (out.length < 400 && pools.some((p) => p.length)) {
      const p = pools[k % pools.length]
      if (p.length) out.push(p.shift())
      k++
      if (out.length % 6 === 5 && sayQ.length) out.push(sayQ.shift())
    }
    return out
  }
  const tag = (s) => '#' + String(s).replace(/[·\s()]+/g, '')
  function postHtml(po) {
    const likes = lsLikes()
    const liked = !!likes[po.key]
    const sj = po.sj === 'all' ? null : S(po.sj)
    const who = sj ? sj.name : '한마디'
    let media = ''
    let cap = ''
    let link = ''
    if (po.t === 'quiz') {
      const p = P(po.id)
      const read = /class="passage"/.test(p.body)
      media =
        p.type === 'choice'
          ? `<div class="ig-quiz${read ? ' read' : ''}"><div class="ig-q">${p.body}</div><div class="ig-ch">${p.choices
              .map((ch, i) => `<button type="button" data-a="${i + 1}" data-ok="${p.answer}">${'①②③④⑤'[i]} ${ch}</button>`)
              .join('')}</div><div class="ig-res"></div></div>`
          : `<div class="ig-quiz"><div class="ig-q">${p.body}</div><button type="button" class="ig-reveal" data-ans="${String(p.answer).replace('-', '−')}">머릿속으로 풀고, 정답 보기</button><div class="ig-res"></div></div>`
      cap = `<b>${read ? '지문 퀴즈' : '오늘의 퀴즈'}</b> ${read ? '짧은 글을 읽고 보기를 눌러 확인해요.' : p.type === 'choice' ? '보기를 눌러 바로 확인해요.' : '연습장에 풀어 보고 정답을 확인해요.'} ${tag(pUnit(p))} #퀴즈`
      link = `<a href="#/p/${p.id}">풀이까지 보기 →</a>`
    } else if (po.t === 'trap') {
      const c = C(po.id)
      media = `<div class="ig-card trap" style="--c:${S(c.subject).color}"><span class="ig-label">자주 틀리는 점</span><div class="ig-big">${DETAILS[po.id].trap}</div></div>`
      cap = `<b>${c.name}</b>에서 시험에 자주 틀리는 점이에요. ${tag(c.name.split(' (')[0])}`
      link = `<a href="#/c/${po.id}">개념 보기 →</a>`
    } else {
      const [q, src] = po.x
      media = `<div class="ig-card say"><div class="ig-quote">“${q}”</div><div class="ig-src">${src}</div></div>`
      cap = `오늘도 한 문제만 더 풀어 보세요.`
    }
    return `<article class="ig-post" data-key="${po.key}">
      <header class="ig-head"><span class="ig-ava" style="--c:${sj ? sj.color : 'var(--marker)'}"><svg viewBox="0 0 64 64"><path d="M10 31 32 12l22 19v21H38V38H26v14H10Z"/></svg></span><b>${who}</b></header>
      <div class="ig-media">${media}</div>
      <div class="ig-acts"><button type="button" class="ig-like ${liked ? 'on' : ''}" aria-label="좋아요"><svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-9.3-9A5 5 0 0 1 12 6a5 5 0 0 1 9.3 5C19 15.6 12 20 12 20Z"/></svg></button>${link ? `<span class="ig-link">${link}</span>` : ''}</div>
      <div class="ig-cap">${cap}</div>
    </article>`
  }
  function feed() {
    const posts = feedPosts()
    const stories = [['all', '전체', 'var(--marker)'], ...SUBJECTS.map((s) => [s.id, s.name, s.color])]
    $app.innerHTML = `<div class="ig">
      <div class="ig-stories">${stories.map(([v, n, col]) => `<button type="button" data-s="${v}" class="${feedState.subj === v ? 'on' : ''}" style="--c:${col}"><span class="ig-ring"><span>${{ sci: '과학', soc: '사회', his: '역사', 'lb-econ': '개론', 'lb-civil': '민법' }[v] || n.slice(0, 2)}</span></span><small>${n}</small></button>`).join('')}</div>
            <div class="ig-list">${posts.slice(0, feedState.n).map(postHtml).join('')}</div>
      ${posts.length > feedState.n ? '<div class="ig-more"><span>아래로 내리면 더 나와요</span></div>' : '<div class="ig-more"><span>다 봤어요! 새로 섞으려면 위의 과목을 다시 눌러요.</span></div>'}
    </div>`
    $app.querySelectorAll('.ig-stories button').forEach((b) => {
      b.onclick = () => {
        // 스토리 줄 가로 위치를 그대로 두고, 고른 과목이 화면 안에 보이게
        const sx = $app.querySelector('.ig-stories').scrollLeft
        feedState.subj = b.dataset.s
        feedState.n = 12
        feedState.seed = Math.random()
        feed()
        const row = $app.querySelector('.ig-stories')
        row.scrollLeft = sx
        row.querySelector('button.on')?.scrollIntoView({ inline: 'nearest', block: 'nearest' })
      }
    })

    bindFeed($app)
    const more = $app.querySelector('.ig-more')
    if (more && posts.length > feedState.n) {
      const io = new IntersectionObserver((es) => {
        if (!es.some((e) => e.isIntersecting)) return
        io.disconnect()
        const add = posts.slice(feedState.n, feedState.n + 10)
        feedState.n += add.length
        const box = document.createElement('div')
        box.innerHTML = add.map(postHtml).join('')
        bindFeed(box)
        $app.querySelector('.ig-list').append(...box.children)
        if (feedState.n >= posts.length) more.innerHTML = '<span>다 봤어요! 새로 섞으려면 위의 과목을 다시 눌러요.</span>'
        else io.observe(more)
      })
      io.observe(more)
    }
  }
  function bindFeed(root) {
    root.querySelectorAll('.ig-like').forEach((b) => {
      b.onclick = () => {
        const key = b.closest('.ig-post').dataset.key
        const likes = lsLikes()
        if (likes[key]) delete likes[key]
        else likes[key] = Date.now()
        lsSet(`realtor-likes:${myName()}`, JSON.stringify(likes))
        b.classList.toggle('on', !!likes[key])
        b.classList.remove('pop')
        void b.offsetWidth
        if (likes[key]) b.classList.add('pop')
      }
    })
    // 사진 두 번 톡 = 좋아요
    root.querySelectorAll('.ig-media').forEach((m) => {
      m.ondblclick = () => {
        const b = m.closest('.ig-post').querySelector('.ig-like')
        if (!b.classList.contains('on')) b.click()
      }
    })
    root.querySelectorAll('.ig-ch button').forEach((b) => {
      b.onclick = () => {
        const box = b.closest('.ig-quiz')
        if (box.dataset.done) return
        box.dataset.done = '1'
        const ok = b.dataset.a === b.dataset.ok
        box.querySelectorAll('.ig-ch button').forEach((x) => {
          if (x.dataset.a === x.dataset.ok) x.classList.add('right')
          else if (x === b) x.classList.add('wrong')
        })
        box.querySelector('.ig-res').innerHTML = ok
          ? '<b class="ok">정답!</b> 대단해요.'
          : '<b class="bad">아쉬워요.</b> 초록색이 정답이에요. 아래에서 풀이를 볼 수 있어요.'
      }
    })
    root.querySelectorAll('.ig-reveal').forEach((b) => {
      b.onclick = () => {
        b.closest('.ig-quiz').querySelector('.ig-res').innerHTML =
          `정답은 <b class="ok">${b.dataset.ans}</b>! 풀이가 궁금하면 아래 '풀이까지 보기'를 눌러요.`
        b.remove()
      }
    })
  }

  // ───────── 오늘의 랜덤 미션: 과정을 고르면 그 과정 문제 3개를 뽑아 줌 (오늘 하루는 그대로)

  const myName = () => (Store.user() || {}).name || ''
  const lsGet = (k) => {
    try {
      return localStorage.getItem(k)
    } catch (e) {
      return null
    }
  }
  const lsSet = (k, v) => {
    try {
      localStorage.setItem(k, v)
    } catch (e) {
      /* 저장 못 해도 이번 화면에서는 보임 */
    }
  }
  const missionCourse = () => LB
  function missionPick(course, reroll) {
    const key = `realtor-mission:${myName()}:${dayKey(Date.now())}:${course}`
    if (!reroll) {
      try {
        const ids = JSON.parse(lsGet(key) || 'null')
        if (Array.isArray(ids) && ids.length && ids.every((x) => P(x))) return ids
      } catch (e) {
        /* 깨졌으면 새로 뽑기 */
      }
    }
    // 계획에서 지금까지 배운 단원에서만 뽑아요
    const seen = new Set(window.REALTOR.weeks.slice(0, weekNow() + 1).flatMap((w) => w.units))
    const pool = PROBLEMS.filter((p) => seen.has(p.unit))
    const fresh = pool.filter((p) => !lastCorrect(p.id))
    const src = (fresh.length >= 3 ? fresh : pool).slice()
    for (let i = src.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[src[i], src[j]] = [src[j], src[i]]
    }
    const ids = src.slice(0, 3).map((p) => p.id)
    lsSet(key, JSON.stringify(ids))
    return ids
  }
  // 오늘 푼 기록이 있으면 그 마지막 기록
  const doneToday = (pid) => {
    const l = Store.stat(pid).last
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    return l && l.ts >= d.getTime() ? l : null
  }
  function missionHtml() {
    const course = missionCourse()
    const ids = missionPick(course)
    const res = ids.map(doneToday)
    const n = res.filter(Boolean).length
    const items = ids
      .map((id, i) => {
        const p = P(id),
          sub = S(p.subject),
          r = res[i]
        return `<a class="m-item ${r ? (r.correct ? 'ok' : 'bad') : ''}" style="--c:${sub.color}" href="#/p/${id}?mission=${encodeURIComponent(course)}&i=${i}">
          <span class="m-n">${r ? (r.correct ? '○' : '✕') : i + 1}</span>
          <div class="m-b"><span class="small muted">${sub.name} · ${pUnit(p)}</span><div class="m-q">${esc(strip(p.body))}</div></div></a>`
      })
      .join('')
    return `<div class="sec-h"><h2>오늘의 랜덤 미션</h2><span class="m-count hand">${n} / ${ids.length}</span></div>
      <div class="m-list">${items}</div>
      ${n === ids.length ? '<div class="result ok">오늘 미션 완료! 내일 또 새로 뽑아 줄게요.</div>' : ''}
      <div class="m-foot"><span class="small muted">${n ? '푼 문제는 다시 풀 수 있어요.' : '마음에 안 들면 다시 뽑아도 돼요.'}</span><button type="button" class="btn ghost sm" id="reroll">다시 뽑기</button></div>`
  }
  function bindMission() {
    const box = document.getElementById('mission')
    if (!box) return
    const rr = document.getElementById('reroll')
    if (rr)
      rr.onclick = () => {
        missionPick(missionCourse(), true)
        box.innerHTML = missionHtml()
        bindMission()
      }
  }
  // 문제 화면에서: 다음 미션 문제 또는 완료
  function missionNext(course, i) {
    const ids = missionPick(course)
    for (let k = 1; k <= ids.length; k++) {
      const j = (i + k) % ids.length
      if (!doneToday(ids[j]))
        return `<a class="btn main sm" style="margin-top:10px;width:100%" href="#/p/${ids[j]}?mission=${encodeURIComponent(course)}&i=${j}">다음 미션 문제 →</a>`
    }
    return '<a class="btn main sm" style="margin-top:10px;width:100%" href="#/">오늘 미션 완료! 홈으로 →</a>'
  }

  // ───────── 공인중개사 홈과 공부 계획
  const toDay = (iso) => new Date(iso + 'T00:00:00')
  const today0 = () => new Date(new Date().setHours(0, 0, 0, 0))
  const daysTo = (iso) => Math.round((toDay(iso) - today0()) / 864e5)
  const ddayText = () => {
    const n = daysTo(window.REALTOR.exam.day)
    return n > 0 ? `${n}일` : n === 0 ? '오늘' : '끝'
  }
  const md = (iso) => `${+iso.slice(5, 7)}월 ${+iso.slice(8)}일`
  const wd = (iso) => '일월화수목금토'[toDay(iso).getDay()]
  const span = (d) => (d.from === d.to ? `${md(d.from)}(${wd(d.from)})` : `${md(d.from)}(${wd(d.from)}) ~ ${md(d.to)}(${wd(d.to)})`)
  function weekNow() {
    const W = window.REALTOR.weeks
    let k = 0
    W.forEach((w, i) => {
      if (daysTo(w.from) <= 0) k = i
    })
    return k
  }
  const unitLink = (uid, last) => {
    const sub = SUBJECTS.find((x) => x.units.some((u) => u.id === uid))
    const all = PROBLEMS.filter((p) => p.unit === uid)
    const done = all.filter((p) => last[p.id]).length
    const first = Object.keys(CONCEPTS).find((k) => C(k).unit === uid)
    return `<div class="lb-unit" style="--c:${sub.color}"><div class="lb-unit-t"><span class="small muted">${sub.name}</span><b>${unitName(sub.id, uid)}</b></div>
      <div class="bar"><i style="width:${(done / all.length) * 100}%"></i></div><span class="mono small">${done}/${all.length}</span>
      <div class="lb-unit-b"><a class="btn ghost sm" href="#/c/${first}">개념 보기</a><a class="btn main sm" href="#/problems" data-lbu="${uid}">문제 풀기</a></div></div>`
  }
  function bindUnitLinks() {
    $app.querySelectorAll('[data-lbu]').forEach((a) => {
      a.onclick = () => {
        const p = PROBLEMS.find((x) => x.unit === a.dataset.lbu)
        Object.assign(ui, {
          subj: p.subject,
          usubj: p.subject,
          ugroup: unitGroup(unitObj(p)),
          unit: p.unit,
          kind: 'all',
          q: '',
          sort: 'default',
        })
      }
    })
  }
  function weekHtml(st) {
    const k = weekNow()
    const w = window.REALTOR.weeks[k]
    return `<div class="sec" data-toc="이번 주"><div class="sec-h"><h2>${daysTo(w.from) > 0 ? '첫 주' : '이번 주'}</h2><a class="more" href="#/plan">전체 계획 →</a></div>
      <div class="card lb-week"><div class="small muted">${k + 1}주차 · ${md(w.from)}부터 · ${w.phase}</div><h3>${w.title}</h3><p>${w.todo}</p>
      ${w.units.map((u) => unitLink(u, st.last)).join('')}${/모의고사/.test(w.title) ? '<a class="btn main sm" href="#/exams">모의고사 보기</a>' : ''}${/기출/.test(w.title) ? `<a class="btn main sm" href="#/exams">기출 풀기</a>` : ''}</div></div>`
  }
  function realtorHome() {
    const u = Store.user()
    const st = myStats()
    const X = window.REALTOR.exam
    const due = Object.entries(u.notes)
      .filter(([, n]) => n.due <= Date.now())
      .map(([pid]) => P(pid))
      .filter(Boolean)
    const weak = Object.entries(Store.weakConcepts())
      .filter(([k]) => C(k))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
    // 이번 주 단원의 안 푼 문제부터
    const units = window.REALTOR.weeks[weekNow()].units
    const left = PROBLEMS.filter((p) => !st.last[p.id])
    const next = units.map((x) => left.find((p) => p.unit === x)).find(Boolean) || left[0] || PROBLEMS[0]
    const coming = X.dates.find((d) => daysTo(d.to) >= 0)
    $app.innerHTML = `      <div class="hero" data-toc="오늘">
        <div class="card today">
          <div class="date">${todayLabel()}</div>
          ${st.streak > 1 ? `<span class="note hand">${st.streak}일째!</span>` : ''}
          <h1>시험까지 <span class="hl">${ddayText()}</span></h1>
          <p>${due.length ? `다시 풀 문제가 ${due.length}개 있어요. 복습부터 하세요.` : '이번 주 단원부터 풀어 보세요.'}</p>
          <a class="btn main" href="#/p/${(due[0] || next).id}">${due.length ? '복습 시작' : '다음 문제 풀기'}</a>
        </div>
        <div class="stats">
          <div class="stat"><div class="k">푼 문제</div><div class="v">${st.solved}<small>/${PROBLEMS.length}</small></div></div>
          <div class="stat"><div class="k">정답률</div><div class="v">${st.rate}<small>%</small></div></div>
          <div class="stat"><div class="k">오답노트</div><div class="v">${st.notes}</div></div>
          <div class="stat ${st.due ? 'hot' : ''}"><div class="k">오늘 복습</div><div class="v">${st.due}</div></div>
        </div>
      </div>
      ${coming ? `<a class="card path-card" href="#/plan"><div><b>${coming.name} ${span(coming)}</b><div class="small muted">${X.round} · ${X.planned ? '예정' : '확정'} · ${coming.note}</div></div><span class="btn main sm">시험 일정 보기 →</span></a>` : ''}
      ${weekHtml(st)}
      <a class="card path-card exam-entry" href="#/exams" data-toc="모의고사"><div><b>모의고사</b><div class="small muted">과목마다 40문제, 50분. 과락인지 합격 점수인지 바로 알려 줘요.</div></div><span class="btn main sm">시험 보러 가기 →</span></a>
      <div class="card mission-card" id="mission" data-toc="랜덤 미션">${missionHtml()}</div>
      <div class="sec" data-toc="과목별 진도"><div class="sec-h"><h2>과목별 진도</h2><a class="more" href="#/concepts">개념 지도 →</a></div>
        <div class="lb-subs">${SUBJECTS.map((s) => `<div class="card">${s.units.map((x) => unitRow(s, x, st.last)).join('')}</div>`).join('')}</div></div>
      <div class="sec" data-toc="막히는 개념"><div class="sec-h"><h2>자주 막히는 개념</h2></div>
        ${weak.length ? `<div class="chain">${weak.map(([k, n]) => cNode(k, n)).join('')}</div>` : '<div class="empty">문제를 풀면 자주 틀리는 개념이 여기에 모여요.</div>'}</div>`

    bindMission()
    bindUnitLinks()
  }
  function unitRow(s, x, last) {
    const all = PROBLEMS.filter((p) => p.unit === x.id)
    const tried = all.filter((p) => last[p.id])
    const ok = tried.filter((p) => last[p.id].correct).length
    return `${x === s.units[0] ? `<h3 class="lb-sub-h">${s.name}</h3>` : ''}<a class="lb-row" style="--c:${s.color}" href="#/problems" data-lbu="${x.id}"><span>${x.name}</span><div class="bar"><i style="width:${(tried.length / all.length) * 100}%"></i></div><span class="mono small">${tried.length ? `${Math.round((ok / tried.length) * 100)}%` : '–'}</span></a>`
  }
  function planPage() {
    const { exam: X, weeks } = window.REALTOR
    const now = weekNow()
    const begun = daysTo(weeks[0].from) <= 0
    const phases = [...new Set(weeks.map((w) => w.phase))]
    $app.innerHTML = `<a class="crumb" href="#/">← 홈</a><h1>합격 계획</h1>
      <p class="lead">${X.round} 시험까지 ${ddayText()}. 1차와 2차를 같은 날 함께 봐요.</p>
      <div class="sec" data-toc="시험 일정"><div class="sec-h"><h2>시험 일정</h2><span class="chip ${X.planned ? 'warn' : 'ok'}">${X.planned ? '예정' : '확정'}</span></div>
        <div class="card lb-dates">${X.dates
          .map((d) => {
            const n = daysTo(d.from)
            return `<div class="lb-date ${daysTo(d.to) < 0 ? 'past' : ''}"><b>${d.name}</b><div><strong>${span(d)}</strong><div class="small muted">${d.note}</div></div><span class="mono small">${n > 0 ? `${n}일 뒤` : daysTo(d.to) >= 0 ? '지금' : '지남'}</span></div>`
          })
          .join('')}
        <p class="small muted">${X.checked.replace(/-/g, '. ')} 큐넷 안내 기준이에요. 정식 공고가 나오면 다시 확인하세요. <a href="${X.url}" target="_blank" rel="noopener">큐넷 열기</a></p></div></div>
      <div class="sec" data-toc="합격 기준"><div class="sec-h"><h2>합격 기준</h2></div>
        <div class="card"><ul class="rules" style="margin:0"><li>과목마다 40점 이상, 평균 60점 이상이면 합격이에요.</li><li>1차에 떨어지면 같은 날 본 2차는 무효예요. 그래서 1차를 먼저 끝내요.</li><li>1차만 붙으면 다음 해 시험에서 1차가 면제돼요. 그래서 2차도 함께 접수해요.</li><li>시험 날 시행 중인 법으로 채점해요. 9월에 바뀐 법을 한 번 더 확인해요.</li></ul></div></div>
      ${phases
        .map(
          (ph) =>
            `<div class="sec" data-toc="${ph}"><div class="sec-h"><h2>${ph}</h2></div><div class="card lb-weeks">${weeks
              .map((w, i) =>
                w.phase !== ph
                  ? ''
                  : `<div class="lb-w ${begun && i === now ? 'now' : ''} ${begun && i < now ? 'past' : ''}"><span class="mono small">${+w.from.slice(5, 7)}.${+w.from.slice(8)}</span><div><b>${w.title}</b><div class="small muted">${w.todo}</div></div>${begun && i === now ? '<span class="chip pink">이번 주</span>' : ''}</div>`,
              )
              .join('')}</div></div>`,
        )
        .join('')}`
  }

  // ───────── 문제 목록
  const SORTS = {
    default: ['기본 순서', () => 0],
    level: ['쉬운 순', (a, b) => a.level - b.level],
    levelDesc: ['어려운 순', (a, b) => b.level - a.level],
    points: ['배점 높은 순', (a, b) => b.points - a.points],
    wrong: ['많이 틀린 순', (a, b) => Store.stat(b.id).wrong - Store.stat(a.id).wrong],
    unsolved: ['안 푼 것 먼저', (a, b) => (Store.stat(a.id).tries > 0) - (Store.stat(b.id).tries > 0)],
    made: ['새로 만든 순', (a, b) => (b.made || '').localeCompare(a.made || '')],
    recent: ['최근 푼 순', (a, b) => ((Store.stat(b.id).last || {}).ts || 0) - ((Store.stat(a.id).last || {}).ts || 0)],
  }
  function subjSeg(key, pool) {
    const subs = SUBJECTS.filter((s) => !pool || ui[key] === s.id || pool.some((p) => p.subject === s.id))
    return `<div class="seg" data-k="${key}">${[['all', '전체', ''], ...subs.map((s) => [s.id, s.name, s.color])]
      .map(
        ([v, n, c]) =>
          `<button data-v="${v}" class="${ui[key] === v ? 'on' : ''}" style="--c:${c}">${c ? '<span class="sw"></span>' : ''}${n}</button>`,
      )
      .join('')}</div>`
  }
  function bindSeg(cb) {
    $app.querySelectorAll('.seg[data-k]').forEach((seg) =>
      seg.querySelectorAll('button').forEach((b) => {
        b.onclick = () => {
          ui[seg.dataset.k] = b.dataset.v
          cb()
        }
      }),
    )
  }
  // 단원 이름: '물권 · 용익물권' → 묶음 '물권', 단원 '용익물권'
  const unitObj = (p) => S(p.subject).units.find((u) => u.id === p.unit) || { name: p.unit }
  const unitGroup = (u) => u.name.split(' · ')[0]
  const unitShort = (u) => u.name.split(' · ').slice(1).join(' · ') || u.name
  function unitSeg(base) {
    if (ui.subj === 'all') return ''
    const units = S(ui.subj).units.filter((u) => base.some((p) => p.unit === u.id))
    if (units.length < 2) return ''
    const groups = [...new Set(units.map(unitGroup))]
    const n = (f) => base.filter(f).length
    const btn = (v, label, on, cnt) =>
      `<button data-v="${esc(v)}" class="${on ? 'on' : ''}">${label}${cnt != null ? ` <small class="cnt">${cnt}</small>` : ''}</button>`
    let h = `<div class="filters useg-row"><div class="seg useg" data-k="ugroup"><span class="seg-label">단원</span>${btn('all', '전체', ui.ugroup === 'all')}${groups
      .map((g) =>
        btn(
          g,
          g,
          ui.ugroup === g,
          n((p) => unitGroup(unitObj(p)) === g),
        ),
      )
      .join('')}</div>`
    const sub = units.filter((u) => unitGroup(u) === ui.ugroup)
    if (ui.ugroup !== 'all' && sub.length > 1)
      h += `<div class="seg useg" data-k="unit">${btn('all', `${ui.ugroup} 전체`, ui.unit === 'all')}${sub
        .map((u) =>
          btn(
            u.id,
            unitShort(u),
            ui.unit === u.id,
            n((p) => p.unit === u.id),
          ),
        )
        .join('')}</div>`
    return h + '</div>'
  }
  function problems() {
    // 과목이 바뀌면 단원 고르기는 처음부터
    if (ui.usubj !== ui.subj) {
      ui.usubj = ui.subj
      ui.ugroup = 'all'
      ui.unit = 'all'
    }
    const base = PROBLEMS.filter((p) => (ui.subj === 'all' || p.subject === ui.subj) && (ui.kind === 'all' || p.kind === ui.kind))
    if (ui.ugroup !== 'all' && !base.some((p) => unitGroup(unitObj(p)) === ui.ugroup)) ui.ugroup = 'all'
    // 고른 단원이 지금 영역에 없으면 단원 선택을 풀어요
    if (ui.unit !== 'all' && !base.some((p) => p.unit === ui.unit && unitGroup(unitObj(p)) === ui.ugroup)) ui.unit = 'all'
    $app.innerHTML = `<div class="sec-h" style="margin:0"><h1>문제</h1><a class="btn ghost sm" href="#/exams">모의고사 · 기출 →</a></div><p class="lead">과목과 단원을 고르세요. 막히면 문제 안에서 개념을 볼 수 있어요.</p>
      <div class="filters">
        <label class="search">${ICON.search}<input id="q" placeholder="문제·개념 찾기 (예: 유치권, 탄력성)" value="${esc(ui.q)}"></label>
        <select id="sort">${Object.entries(SORTS)
          .map(([k, [n]]) => `<option value="${k}" ${ui.sort === k ? 'selected' : ''}>${n}</option>`)
          .join('')}</select>
      </div>
            <div class="filters">${subjSeg('subj', PROBLEMS)}
        <div class="seg" data-k="kind">${[
          ['real', '실전'],
          ['past', '기출'],
          ['easy', '기초'],
          ['all', '모두'],
        ]
          .map(([v, n]) => `<button data-v="${v}" class="${ui.kind === v ? 'on' : ''}">${n}</button>`)
          .join('')}</div>
      </div>
      ${unitSeg(base)}
      <div id="plist"></div>`
    const PAGE = 30
    let pio = null
    const paint = () => {
      const q = ui.q.trim().toLowerCase()
      let list = base.filter(
        (p) => (ui.ugroup === 'all' || unitGroup(unitObj(p)) === ui.ugroup) && (ui.unit === 'all' || p.unit === ui.unit),
      )
      if (q)
        list = list.filter((p) =>
          (strip(p.body) + ' ' + p.concepts.map((k) => C(k).name).join(' ') + ' ' + pUnit(p)).toLowerCase().includes(q),
        )
      list = list
        .map((p, i) => [p, i])
        .sort((a, b) => SORTS[ui.sort][1](a[0], b[0]) || a[1] - b[1])
        .map((x) => x[0])
      // 문제를 한 번에 그리면 휴대폰에서 몇 초씩 멈춰서 30장씩 나눠 그려요. 내리면 이어서 붙어요
      if (pio) pio.disconnect()
      const box = document.getElementById('plist')
      if (!list.length) {
        box.innerHTML = '<div class="empty">맞는 문제가 없어요.</div>'
        return
      }
      let shown = Math.min(PAGE, list.length)
      box.innerHTML = `<div class="pcount small muted">${list.length}문제</div><div class="pgrid">${list
        .slice(0, shown)
        .map((p) => pCard(p))
        .join('')}</div>${shown < list.length ? '<button type="button" class="btn ghost pmore"></button>' : ''}`
      const more = box.querySelector('.pmore')
      if (!more) return
      const label = () => (more.textContent = `더 보기 · ${list.length - shown}문제 남음`)
      const add = () => {
        const n = Math.min(shown + PAGE, list.length)
        box.querySelector('.pgrid').insertAdjacentHTML(
          'beforeend',
          list
            .slice(shown, n)
            .map((p) => pCard(p))
            .join(''),
        )
        shown = n
        if (shown >= list.length) {
          pio.disconnect()
          more.remove()
          return
        }
        label()
        // 붙인 뒤에도 버튼이 화면 근처면 다시 알려 주도록 다시 걸어요
        pio.unobserve(more)
        pio.observe(more)
      }
      label()
      more.onclick = add
      pio = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && add(), { rootMargin: '800px 0px' })
      pio.observe(more)
    }
    // 카드 위 과목 · 단원 칩을 누르면 그 단원만 보기
    document.getElementById('plist').onclick = (e) => {
      const t = e.target.closest('[data-fu]')
      if (!t) return
      e.preventDefault()
      const p = P(t.dataset.fu)
      ui.subj = ui.usubj = p.subject
      ui.ugroup = unitGroup(unitObj(p))
      ui.unit = p.unit
      problems()
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
    paint()
    bindSeg(problems)

    document.getElementById('sort').onchange = (e) => {
      ui.sort = e.target.value
      paint()
    }
    document.getElementById('q').oninput = (e) => {
      ui.q = e.target.value
      paint()
    }
  }
  function pCard(p, from) {
    const s = Store.stat(p.id),
      sub = S(p.subject)
    const mark = !s.tries ? '' : s.last.correct ? '<span class="chip ok">맞힘</span>' : '<span class="chip bad">틀림</span>'
    return `<a class="pcard" style="--c:${sub.color}" href="#/p/${p.id}${from ? `?from=${from}` : ''}">
      <div class="top"><span class="chip subj" data-fu="${p.id}" title="이 단원만 보기">${sub.name} · ${pUnit(p)}</span><span class="pts">${p.points}점</span></div>
      <div class="q">${p.fixed ? '(변형) ' : ''}${strip(p.body)}</div>
      <div class="bot"><span class="kind">${kindLabel(p)}</span>${fixedChip(p)}${p.made ? `<span class="made mono" title="만든 날">${madeLabel(p)}</span>` : ''}${mark}${s.wrong ? `<span class="chip warn">${s.wrong}번 틀림</span>` : ''}
        <span class="dots" title="난이도">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= p.level ? 'on' : ''}"></i>`).join('')}</span></div></a>`
  }

  const lastCorrect = (pid) => {
    const l = Store.stat(pid).last
    return !!(l && l.correct)
  }
  // ───────── 문제 하나: 풀기 → 막힌 곳 → 기초 → 쉬운 문제 → 힌트·풀이
  function problem(id, q) {
    const p = P(id)
    if (!p) return realtorHome()
    const sub = S(p.subject)
    const st = (live[id] = live[id] || { pick: '', graded: null, stuck: [], open: false, hint: false, sol: false })
    const from = q.get('from')

    const misC = q.get('mission') && q.get('mission') === LB ? q.get('mission') : null
    const misI = misC ? Number(q.get('i')) || 0 : -1

    const stage = st.sol ? 5 : st.hint ? 4 : st.stuck.length ? 3 : st.open || st.graded !== null ? 2 : 1
    $app.innerHTML = `
      
      ${misC ? `<div class="test-banner">오늘의 랜덤 미션 · ${misI + 1} / 3</div>` : ''}
      ${misC ? '<a class="crumb" href="#/">← 오늘의 미션</a>' : from && C(from) ? `<a class="crumb" href="#/c/${from}">← ${C(from).name}</a>` : `<a class="crumb" href="#/problems">← 문제 목록</a>`}
      <div class="stepper">${['풀기', '막힌 곳', '기초 보기', '힌트', '풀이'].map((n, i) => `<span class="${i < stage ? 'done' : ''}">${n}</span>`).join('')}</div>
      <div class="solve" style="--c:${sub.color}">
        <div class="card qcard ${st.ink ? 'inking' : ''}">
          <div class="head"><span class="chip subj">${sub.name} · ${pUnit(p)}</span>
            <span class="chip">${kindLabel(p)}</span>${fixedChip(p)}<span class="chip pink mono">${p.points}점</span>${p.made ? `<span class="chip" title="만든 날">${madeLabel(p)} 만듦</span>` : ''}
            
            <button type="button" class="ink-toggle" id="inkBtn">${st.ink ? '연습장 닫기' : Ink.has(inkKey(p.id)) ? '연습장 (쓴 것 있음)' : '연습장'}</button>${gradeMark(st.graded)}</div>
          <div class="qbox">${p.body}</div>
          ${
            p.type === 'choice'
              ? `<div class="choices">${p.choices
                  .map((c, i) => {
                    const n = i + 1
                    const cls = st.graded === null ? (st.pick === n ? 'on' : '') : st.pick === n ? (st.graded ? 'right' : 'wrong') : ''
                    return `<button data-i="${n}" class="${cls}"><span class="n">${n}</span><span>${c}</span></button>`
                  })
                  .join('')}</div>`
              : ''
          }
        </div>
        <div class="card answer">
          ${
            p.type === 'choice'
              ? `<div class="lab">고른 답</div><div class="display ${st.pick ? '' : 'empty-v'}">${st.pick ? '①②③④⑤'[st.pick - 1] : '보기를 골라요'}</div>`
              : `<div class="lab">내 답</div><div class="display ${st.pick === '' ? 'empty-v' : ''}">${st.pick === '' ? '숫자를 눌러요' : esc(st.pick)}</div>
               ${padHtml()}`
          }
          <div class="acts" style="${p.type === 'choice' ? 'margin-top:12px' : ''}">
            <button class="btn main" id="grade">채점하기</button>
            <button class="btn ghost" id="stuckBtn">막혔어요</button>
          </div>
          ${
            st.graded === null
              ? ''
              : st.graded
                ? `<div class="result ok">정답이에요. 풀이도 한 번 보고 가요.</div>${misC ? missionNext(misC, misI) : ''}`
                : `<div class="result bad">틀렸어요. 아래에서 막힌 곳을 골라 봐요.</div>${misC ? missionNext(misC, misI) : ''}`
          }
          ${reportBox('문제 ' + p.id, p.subject, p.id)}
        </div>
      </div>
      <div class="steps">${st.open || st.graded !== null ? stepsHtml(p, st) : ''}</div>
      <p class="small muted" style="margin-top:22px">비슷한 문제가 더 필요하면 → <a style="color:var(--marker-ink);font-weight:700" href="#/feedback?pid=${p.id}">요청 남기기</a></p>`

    const again = () => {
      const y = scrollY
      problem(id, q)
      scrollTo(0, y)
    }
    document.getElementById('inkBtn').onclick = () => {
      st.ink = !st.ink
      again()
    }
    // 연습장: 문제 위에 겹치지 않게 화면 아래쪽에 따로 펼치는 빈 종이
    document.body.classList.toggle('ink-open', !!st.ink)
    if (st.ink) {
      $app.insertAdjacentHTML(
        'beforeend',
        `<div class="ink-sheet"><div class="ink-sheet-head">${Ink.toolbarHtml()}<button type="button" class="ink-close" id="inkClose">닫기</button></div><div class="ink-pad"><span class="hand">연습장</span></div></div>`,
      )
      const sheet = $app.querySelector('.ink-sheet')
      Ink.attach(sheet.querySelector('.ink-pad'), inkKey(p.id), sheet)
      document.getElementById('inkClose').onclick = () => {
        st.ink = false
        again()
      }
    }
    bindReports()
    $app.querySelectorAll('.choices button').forEach(
      (b) =>
        (b.onclick = () => {
          if (st.graded === null || !st.graded) {
            st.graded = null
            st.pick = +b.dataset.i
            again()
          }
        }),
    )
    const press = (k) => {
      if (st.graded) return
      st.graded = null
      st.pick = padKey(st.pick, k)
      again()
    }
    $app.querySelectorAll('.pad button').forEach((b) => (b.onclick = () => press(b.dataset.k)))
    if (p.type !== 'choice') {
      keyHandler = (e) => {
        if (e.target.closest && e.target.closest('input,textarea,select')) return
        if (/^\d$/.test(e.key)) press(e.key)
        else if (e.key === 'Backspace') press('⌫')
        else if (e.key === '-') press('−')
        else if (e.key === '.') press('.')
        else if (e.key === 'Enter') document.getElementById('grade').click()
      }
      document.addEventListener('keydown', keyHandler)
    }
    document.getElementById('grade').onclick = () => {
      if (st.pick === '' || st.pick === '-' || st.graded !== null) return
      st.graded = Number(st.pick) === p.answer

      Store.record(p.id, st.graded, st.stuck)
      if (!st.graded) st.open = true
      again()
    }
    document.getElementById('stuckBtn').onclick = () => {
      st.open = true
      again()
      document.querySelector('.steps').scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    $app.querySelectorAll('.stuck button').forEach(
      (b) =>
        (b.onclick = () => {
          const k = b.dataset.c
          st.stuck = st.stuck.includes(k) ? st.stuck.filter((x) => x !== k) : [...st.stuck, k]
          if (st.graded !== null) Store.setStuck(p.id, st.stuck)
          again()
        }),
    )
    const h = document.getElementById('hintBtn')
    if (h)
      h.onclick = () => {
        st.hint = true
        again()
      }
    const s = document.getElementById('solBtn')
    if (s)
      s.onclick = () => {
        st.sol = true
        again()
      }
  }

  const inkKey = (pid) => `${Store.user().name}:${pid}`

  // 채점 펜: 맞으면 동그라미, 틀리면 빗금
  function gradeMark(graded) {
    if (graded === null) return ''
    return graded
      ? '<svg class="mark" viewBox="0 0 64 64"><circle cx="32" cy="32" r="24"/></svg>'
      : '<svg class="mark" viewBox="0 0 64 64"><path d="M14 50 50 14"/></svg>'
  }
  // 근거 조문과 확인한 날
  const lawHtml = (x) =>
    (x.law ? `<p class="lb-law"><b>근거</b> ${x.law} <span class="muted">· ${x.checked.replace(/-/g, '. ')} 확인</span></p>` : '') +
    (x.todo ? `<p class="lb-law"><b>아직 원문을 보지 못한 것</b> ${x.todo}</p>` : '')
  function stepsHtml(p, st) {
    const easy = (p.similar || []).map(P).filter(Boolean)
    const stuckC = st.stuck.map((k) => [k, C(k)]).filter((x) => x[1])
    let n = 0
    return `
      <div class="step"><div class="h"><span class="no">${++n}</span>어디서 막혔나요? <span class="muted small">여러 개 골라도 돼요</span></div>
        <div class="b stuck">${p.concepts.map((k) => `<button data-c="${k}" class="${st.stuck.includes(k) ? 'on' : ''}">${C(k).name}</button>`).join('')}</div></div>
      <div class="step"><div class="h"><span class="no">${++n}</span>막힌 개념 기초 보기</div>
        <div class="b">${
          stuckC.length
            ? `<div class="links">${stuckC.map(([k, c]) => `<a href="#/c/${k}?from=${p.id}"><span>${c.name}</span><span class="go">설명 보기 →</span></a>`).join('')}</div>`
            : '<span class="muted small">위에서 막힌 개념을 고르면 여기에 나와요.</span>'
        }</div></div>
      ${
        easy.length
          ? `<div class="step"><div class="h"><span class="no">${++n}</span>비슷한 쉬운 문제로 연습</div>
        <div class="b links">${easy.map((e) => `<a href="#/p/${e.id}"><span>${strip(e.body).slice(0, 56)}…</span><span class="go mono">${e.points}점 →</span></a>`).join('')}</div></div>`
          : ''
      }
      <div class="step"><div class="h"><span class="no">${++n}</span>원래 문제로 돌아와서</div>
        <div class="b">
          ${!p.hint ? '' : st.hint ? `<div class="sol"><span class="tag hand">힌트</span>${p.hint}</div>` : '<button class="btn sm" id="hintBtn">힌트 보기</button>'}
          ${
            st.hint || !p.hint
              ? st.sol
                ? `<div class="sol"><span class="tag hand">풀이</span><br>${p.solution}</div>
              
              ${p.mistakes.length ? `<div style="margin-top:14px"><b>흔한 실수</b>${p.mistakes.map((m) => `<div class="mist">${m}</div>`).join('')}</div>` : ''}
              ${lawHtml(p)}${probWhyHtml(p)}${pastHtml(p)}`
                : '<div style="margin-top:10px"><button class="btn sm" id="solBtn">풀이 보기</button></div>'
              : ''
          }
        </div></div>`
  }

  // ───────── 개념 지도
  function concepts() {
    const subs = SUBJECTS.filter((s) => ui.csubj === 'all' || s.id === ui.csubj)
    const weak = Store.weakConcepts()
    $app.innerHTML = `<h1>개념 지도</h1><p class="lead">위에서 아래로 순서대로 보면 돼요. 각 개념에서 그 개념을 쓰는 실전 문제로 올라가요.</p>
            <div class="filters">${subjSeg('csubj', Object.keys(CONCEPTS).map(C))}</div>
      ${subs
        .map((s) =>
          s.units
            .map((u) => {
              const cs = Object.entries(CONCEPTS)
                .filter(([k, c]) => c.subject === s.id && c.unit === u.id)
                .sort((a, b) => a[1].order - b[1].order)
              return `<div class="unit" style="--c:${s.color}"><div class="unit-h"><i></i><h2>${s.name} · ${u.name}</h2></div>
          <div class="chain">${cs.map(([k], i) => cNode(k, weak[k], i + 1)).join('')}</div></div>`
            })
            .join(''),
        )
        .join('')}`
    bindSeg(concepts)
  }
  // n: 지금 보이는 사슬 안의 순서
  function cNode(k, stuckN, n) {
    const c = C(k),
      real = usedBy(k).filter((p) => p.kind === 'real').length,
      past = usedBy(k).filter((p) => p.kind === 'past').length,
      easy = usedBy(k).length - real - past
    return `<a class="cnode" style="--c:${S(c.subject).color}" href="#/c/${k}"><span class="ord">${String(n || c.order).padStart(2, '0')}</span>
      <div class="t"><b>${c.name}</b><div>${real ? `실전 ${real}문제` : `기초 ${easy}문제`}${past ? ` · 기출 ${past}문제` : ''}에 쓰여요</div></div>
      ${stuckN ? `<span class="chip bad">${stuckN}번 막힘</span>` : ''}</a>`
  }
  // 개념 자세히 알기: 기준 · 표 · 예제 풀이 · 헷갈리는 점
  function detailHtml(id) {
    const d = DETAILS[id]
    if (!d) return ''
    const block = (b) => {
      if (b.table)
        return `<div class="cd-block"><h3>${b.h}</h3><div class="cd-table"><table><thead><tr>${b.table.head.map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody>${b.table.rows
          .map((r) => `<tr>${r.map((x) => `<td>${x}</td>`).join('')}</tr>`)
          .join('')}</tbody></table></div></div>`
      if (b.steps)
        return `<div class="cd-block cd-ex"><h3>${b.h}</h3>${b.q ? `<div class="cd-q">${b.q}</div>` : ''}<ol>${b.steps.map((x) => `<li>${x}</li>`).join('')}</ol>${b.a ? `<div class="cd-a"><span class="hand">답</span> ${b.a}</div>` : ''}</div>`
      return `<div class="cd-block"><h3>${b.h}</h3><ul>${(b.items || []).map((x) => `<li>${x}</li>`).join('')}</ul></div>`
    }
    return (
      `<div class="sec" data-toc="자세히 알기"><div class="sec-h"><h2>자세히 알기</h2></div>
      <div class="card cd-card">${d.blocks.map(block).join('')}
      ${d.trap ? `<div class="ev-trap"><span class="hand">자주 틀리는 점</span>${d.trap}</div>` : ''}</div></div>` + whyHtml(d.why)
    )
  }
  // 왜 나누는지, 그 구별이 어느 개념에서 다시 쓰이는지
  function whyHtml(y) {
    if (!y) return ''
    return `<div class="sec" data-toc="이유와 연결"><div class="sec-h"><h2>${y.q ? '왜 그럴까요?' : '왜 나눌까요?'}</h2></div>
      <div class="card cd-card"><div class="why-w">${y.w.map((x) => `<p>${x}</p>`).join('')}${y.law ? '' : '<p class="why-note">조문에 적힌 이유가 아니라, 규정을 견주어 풀어 쓴 설명이에요.</p>'}</div>
      <div class="cd-block"><h3>여기에 쓰여요</h3><div class="why-u">${y.u.map(([t, to]) => `<a href="#/c/${to}"><span>${t}</span><b>${C(to).name} →</b></a>`).join('')}</div></div></div></div>`
  }
  // 문제 풀이 아래: 이 문제에 쓰인 개념의 이유와 이어지는 개념
  function probWhyHtml(p) {
    const W = (k) => (DETAILS[k] || {}).why
    const own = p.concepts.filter(W)
    if (!own.length) return ''
    const seen = new Set(p.concepts)
    const more = own
      .flatMap((k) => W(k).u)
      .filter(([, to]) => !seen.has(to) && seen.add(to))
      .slice(0, 4)
    return `<div class="pw why-w"><h3>왜 그럴까요?</h3>
      ${own
        .map(
          (k) =>
            `<div class="pw-c"><a class="pw-n" href="#/c/${k}?from=${p.id}">${C(k).name} →</a>${W(k)
              .w.map((x) => `<p>${x}</p>`)
              .join('')}</div>`,
        )
        .join('')}
      ${own.every((k) => W(k).law) ? '' : '<p class="why-note">조문에 적힌 이유가 아니라, 규정을 견주어 풀어 쓴 설명이에요.</p>'}
      ${more.length ? `<div class="why-u"><h3>여기에 쓰여요</h3>${more.map(([t, to]) => `<a href="#/c/${to}?from=${p.id}"><span>${t}</span><b>${C(to).name} →</b></a>`).join('')}</div>` : ''}</div>`
  }
  function nextConceptHtml(id) {
    const ids = Object.keys(CONCEPTS)
    const n = ids[ids.indexOf(id) + 1]
    return n && C(n).subject === C(id).subject
      ? `<div class="sec"><a class="btn main" href="#/c/${n}">다음 개념: ${C(n).name} →</a></div>`
      : ''
  }
  function concept(id, q) {
    const c = C(id)
    if (!c) return concepts()
    const from = q.get('from'),
      sub = S(c.subject)
    const easy = usedBy(id).filter((p) => p.kind === 'easy'),
      real = usedBy(id).filter((p) => p.kind === 'real'),
      past = usedBy(id).filter((p) => p.kind === 'past')
    $app.innerHTML = `
      ${from && P(from) ? `<a class="crumb" href="#/p/${from}">← 원래 문제로</a>` : `<a class="crumb" href="#/concepts">← 개념 지도</a>`}
      <div style="--c:${sub.color}"><span class="chip subj">${sub.name} · ${pUnit(c)}</span></div>
      <h1 style="margin-top:10px">${c.name}</h1>
      <div class="concept-grid">
        
        <div class="concept-side">
        ${c.easy ? `<div class="card easy-card"><span class="hand">쉬운 말로</span><div>${c.easy}</div></div>` : ''}
        <div class="card concept-card"><div class="qbox" style="font-size:19px">${c.summary}</div>${lawHtml(c)}
          </div>
        
        ${reportBox('개념 ' + id + ' ' + c.name, c.subject)}
        </div>
      </div>
      ${detailHtml(id)}
      ${easy.length ? `<div class="sec"><div class="sec-h"><h2>먼저 쉬운 문제로</h2></div><div class="pgrid">${easy.map((p) => pCard(p, id)).join('')}</div></div>` : ''}
      ${real.length ? `<div class="sec"><div class="sec-h"><h2>이 개념을 쓰는 실전 문제</h2></div><div class="pgrid">${real.map((p) => pCard(p, id)).join('')}</div></div>` : ''}
      ${past.length ? `<div class="sec"><div class="sec-h"><h2>시험에 나온 문제</h2></div><div class="pgrid">${past.map((p) => pCard(p, id)).join('')}</div></div>` : ''}
      ${from && P(from) ? `<div class="sec"><a class="btn main" href="#/p/${from}">원래 문제로 돌아가기 →</a></div>` : ''}
      ${!from ? nextConceptHtml(id) : ''}`

    bindReports()
  }

  // ───────── 오답노트
  const NSORTS = {
    due: ['복습할 날 순', (a, b) => a.n.due - b.n.due],
    wrong: ['많이 틀린 순', (a, b) => Store.stat(b.p.id).wrong - Store.stat(a.p.id).wrong],
    recent: ['최근 추가 순', (a, b) => b.n.added - a.n.added],
    subject: ['과목 순', (a, b) => SUBJECTS.findIndex((s) => s.id === a.p.subject) - SUBJECTS.findIndex((s) => s.id === b.p.subject)],
    points: ['배점 높은 순', (a, b) => b.p.points - a.p.points],
  }
  function notes() {
    const u = Store.user()
    const items = Object.entries(u.notes)
      .map(([pid, n]) => ({ p: P(pid), n }))
      .filter((x) => x.p)
      .filter((x) => ui.subj === 'all' || x.p.subject === ui.subj)
      .sort(NSORTS[ui.noteSort][1])
    $app.innerHTML = `<h1>나만의 오답노트</h1>
      <p class="lead">틀린 문제가 자동으로 모여요. 다시 맞히면 복습 간격이 1 → 3 → 7 → 14 → 30일로 늘어나요.</p>
      <div class="filters">${subjSeg('subj')}<select id="nsort">${Object.entries(NSORTS)
        .map(([k, [n]]) => `<option value="${k}" ${ui.noteSort === k ? 'selected' : ''}>${n}</option>`)
        .join('')}</select></div>
      ${
        items.length
          ? `<div class="ngrid">${items
              .map(({ p, n }) => {
                const s = Store.stat(p.id),
                  due = n.due <= Date.now()
                return `<div class="card ncard">${pCard(p)}
          <div class="meta"><span class="chip ${due ? 'pink' : ''}">${due ? '오늘 복습' : `${day(n.due)} 복습`}</span>
            <span class="muted">시도 ${s.tries} · 틀림 ${s.wrong}</span>
            ${s.last && s.last.stuck.length ? `<span class="muted">· 막힌 곳 ${s.last.stuck.map((k) => (C(k) ? C(k).name : k)).join(', ')}</span>` : ''}</div>
          <textarea data-memo="${p.id}" placeholder="왜 틀렸는지 한 줄 메모">${esc(n.memo || '')}</textarea>
          <div class="act"><a class="btn sm main" href="#/p/${p.id}">다시 풀기</a><button class="btn sm ghost" data-del="${p.id}">노트에서 빼기</button></div></div>`
              })
              .join('')}</div>`
          : '<div class="empty">아직 틀린 문제가 없어요.</div>'
      }`
    bindSeg(notes)
    document.getElementById('nsort').onchange = (e) => {
      ui.noteSort = e.target.value
      notes()
    }
    $app.querySelectorAll('textarea[data-memo]').forEach((t) => (t.onchange = () => Store.setMemo(t.dataset.memo, t.value)))
    $app.querySelectorAll('[data-del]').forEach(
      (b) =>
        (b.onclick = async () => {
          if (await Ask('오답노트에서 뺄까요?', { desc: '푼 기록은 그대로 남고, 오답노트 목록에서만 빠져요.', ok: '빼기', danger: true })) {
            Store.removeNote(b.dataset.del)
            notes()
          }
        }),
    )
  }

  // ───────── 이상한 곳 알려 주기: 문제·개념 어디서든 같은 쪽지
  const REPORT_REASONS = ['답이 틀린 것 같아요', '풀이·설명이 틀린 것 같아요', '문제가 이해 안 돼요', '글자·그림이 이상해요']
  const reportBox = (tag, subject, pid) =>
    `<div class="report" data-tag="${esc(tag)}" data-subject="${subject}" data-pid="${pid || ''}"><button type="button" class="report-open">이상한 곳 알려 주기</button></div>`
  function bindReports() {
    $app.querySelectorAll('.report').forEach((box) => {
      const open = box.querySelector('.report-open')
      if (open) open.onclick = () => openReport(box)
    })
  }
  function openReport(box) {
    box.innerHTML = `<div class="report-panel">
      <div class="small" style="font-weight:800">무엇이 이상해요?</div>
      <div class="stuck report-reasons">${REPORT_REASONS.map((r, i) => `<button type="button" data-i="${i}">${r}</button>`).join('')}</div>
      <textarea maxlength="200" placeholder="어디가 이상한지 한 줄 (안 써도 돼요)"></textarea>
      <div class="filters" style="margin:10px 0 0"><button type="button" class="btn sm main report-send" disabled>보내기</button><button type="button" class="btn sm ghost report-cancel">취소</button></div>
    </div>`
    let pick = null
    const send = box.querySelector('.report-send')
    box.querySelectorAll('.report-reasons button').forEach((b) => {
      b.onclick = () => {
        pick = +b.dataset.i
        box.querySelectorAll('.report-reasons button').forEach((x) => x.classList.toggle('on', x === b))
        send.disabled = false
      }
    })
    box.querySelector('.report-cancel').onclick = () => {
      box.innerHTML = '<button type="button" class="report-open">이상한 곳 알려 주기</button>'
      bindReports()
    }
    send.onclick = () => {
      const memo = box.querySelector('textarea').value.trim()
      const text = `[${box.dataset.tag}] ${REPORT_REASONS[pick]}${memo ? ' · ' + memo : ''}`.slice(0, 300)
      Store.sendFeedback({ kind: 'error', subject: box.dataset.subject, pid: box.dataset.pid, text })
      box.innerHTML = '<div class="report-done">고마워요! 확인하고 고칠게요. 요청 화면에서 처리 상황을 볼 수 있어요.</div>'
    }
  }

  // ───────── 요청
  const FB_KINDS = [
    ['more', '이런 문제 더 내 주세요'],
    ['explain', '풀이가 이해 안 돼요'],
    ['concept', '개념 설명이 필요해요'],
    ['error', '문제·답이 이상해요'],
  ]
  function feedback(_, q) {
    const pid = q.get('pid'),
      p = pid && P(pid)
    const mine = Store.myFeedback().reverse()
    $app.innerHTML = `<h1>요청</h1><p class="lead">더 필요한 문제나 설명을 적어 주세요. 확인해서 만들어 올려요.</p>
      <div class="card">
        <div class="small muted" style="font-weight:800;margin-bottom:8px">무엇이 필요해요?</div>
        <div class="seg" id="fk" style="margin-bottom:14px">${FB_KINDS.map(([v, n], i) => `<button data-v="${v}" class="${i === 0 ? 'on' : ''}">${n}</button>`).join('')}</div>
        <div class="filters" style="margin-bottom:12px"><select id="fs">${SUBJECTS.map((s) => `<option value="${s.id}" ${p && p.subject === s.id ? 'selected' : ''}>${s.name}</option>`).join('')}</select>
          ${p ? `<span class="chip">문제: ${strip(p.body).slice(0, 26)}…</span>` : ''}</div>
        <textarea id="ft" maxlength="300" placeholder="예: 유치권 문제 3개 더 / 투자론 계산 순서를 모르겠어요"></textarea>
        <div class="filters" style="margin:12px 0 0"><button class="btn main" id="fb">보내기</button><span class="err" id="fe"></span></div>
      </div>
      <div class="sec"><div class="sec-h"><h2>내가 보낸 것</h2></div>
      ${
        mine.length
          ? `<div class="links">${mine
              .map(
                (f) => `<div class="card fcard">
        <div class="filters" style="margin-bottom:8px"><span class="chip">${(FB_KINDS.find((k) => k[0] === f.kind) || [null, ''])[1]}</span>
          <span class="chip subj" style="--c:${S(f.subject).color}">${S(f.subject).name}</span>
          <span class="chip ${f.status === '반영' ? 'ok' : f.status === '보류' ? '' : 'warn'}">${f.status}</span><span class="muted small mono" style="margin-left:auto">${day(f.ts)}</span></div>
        <div>${esc(f.text)}</div>${f.reply ? `<div class="sol" style="font-size:15px">↳ ${esc(f.reply)}</div>` : ''}</div>`,
              )
              .join('')}</div>`
          : '<div class="empty">아직 보낸 요청이 없어요.</div>'
      }</div>`
    let kind = 'more'
    $app.querySelectorAll('#fk button').forEach(
      (b) =>
        (b.onclick = () => {
          kind = b.dataset.v
          $app.querySelectorAll('#fk button').forEach((x) => x.classList.toggle('on', x === b))
        }),
    )
    document.getElementById('fb').onclick = () => {
      const text = document.getElementById('ft').value.trim()
      if (text.length < 4) {
        document.getElementById('fe').textContent = '조금 더 자세히 써 주세요.'
        return
      }
      Store.sendFeedback({ kind, subject: document.getElementById('fs').value, pid: pid, text })
      location.hash = '#/feedback'
      render()
    }
  }

  document.getElementById('who').onclick = async () => {
    if (Store.user() && (await Ask('나갈까요?', { desc: '푼 기록은 저장돼 있어서 다시 들어오면 그대로예요.', ok: '나가기' }))) {
      Store.logout()
      location.hash = '#/'
      render()
    }
  }
  window.addEventListener('hashchange', render)
  render()
})()
