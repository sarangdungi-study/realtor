// 공인중개사 계산 문제 검산: 문제 조건으로 답을 다시 계산해요 (tools/gen.mjs가 만듦)
export default {
  'lb-e2-b02': () => 4 / 10,
  'lb-e2-q01': () => {
    const eq = (a) => {
      const P = (a - 300) / 3
      return [P, 300 + P]
    }
    const [p0, q0] = eq(900)
    const [p1, q1] = eq(1200)
    return '가격 ' + (p1 - p0) + ' 상승, 거래량 ' + (q1 - q0) + ' 증가'
  },
  'lb-e2-q02': () => {
    const v = -0.6 * 5 + 0.5 * 4 + 0.3 * 10
    return Math.round(v) + '% 증가'
  },
  'lb-e2-q07': () => {
    const d = 2,
      s = 4
    let dq = 1
    for (let i = 0; i < 20; i++) dq = (dq * d) / s
    return dq < 1e-3 ? '수렴형, 공급곡선 기울기의 절댓값이 더 커서' : '발산형'
  },
  'lb-e2-q10': () => {
    const s = 300,
      l = (600 - 200) / 2
    return `임대료 ${s - l} 하락, 균형량 ${600 - l - 300} 증가`
  },
  'lb-e2-q11': () => Math.round(110 * 95 - 100 * 100) + '만 원 증가',
  'lb-e2-q13': () => ((2 + 5 * 0.8) / 6).toFixed(1),
  'lb-e3-q04': () => (90 - 55) / 2.5,
  'lb-e3-q06': () => {
    const a = 64 / 8 ** 2,
      b = 16 / 2 ** 2
    const r = Math.round((a / (a + b)) * 100)
    return 'A ' + r + '%, B ' + (100 - r) + '%'
  },
  'lb-e3-q07': () => {
    const f = (s, d) => s / d ** 2
    const a = f(8000, 2)
    return (100000 * a) / (a + f(9000, 3) + f(16000, 4))
  },
  'lb-e3-q08': () => {
    for (let x = 0.5; x < 30; x += 0.5) if (Math.abs(40 / x ** 2 - 10 / (30 - x) ** 2) < 1e-9) return x
  },
  'lb-e3-q09': () => 300 / 1000 / (2000 / 10000),
  'lb-e3-q12': () => Math.round((8800 - (8800 + 6600) / 2) / 1.1).toLocaleString('en-US') + '만 원',
  'lb-e3-q13': () => 1000 - 700 + '만 원',
  'lb-e3-q14': () => (16 / 4) * 1 + '만 명',
  'lb-e3-q15': () => {
    const a = 5000 / 25,
      b = 3200 / 16,
      c = 10000 / 100
    return ((a / (a + b + c)) * 20000 * 10) / 10000 + '억 원'
  },
  'lb-e4-q13': () => `단기 ${200 - 80 - 80}, 장기 ${200 - 80 - (2 * 80 - 100)}`,
  'lb-e4-q15': () => `PIR ${60000 / 7500}, RIR ${(100 / 400) * 100}%`,
  'lb-e4-q17': () => {
    const p = (300 + 60) / 3 - 100
    return `임차인 ${p}, 임대인 ${30 - p}`
  },
  'lb-e5-b02': () => 6000 / 4000,
  'lb-e5-q01': () => ((8000 - 60000 * 0.05) / (100000 - 60000)) * 100,
  'lb-e5-q03': () => 0.3 * 15 + 0.5 * 8 + 0.2 * -5,
  'lb-e5-q05': () => {
    const egi = 10000 * 0.9
    const noi = egi - egi * 0.4
    return noi - 3000 - 500
  },
  'lb-e5-q06': () => {
    const pv = 660 / 1.1 + 605 / 1.1 ** 2
    return 'NPV ' + Math.round(pv - 1000) + '만 원, PI ' + Math.round((pv / 1000) * 100) / 100
  },
  'lb-e5-q08': () => {
    const noi = 12000 - 4000
    return '순소득승수는 ' + 100000 / noi + '이다.'
  },
  'lb-e5-q11': () => 0.6 * 10 + 0.4 * 5,
  'lb-e5-q12': () => (((4000 + 100000 * 0.03 - 50000 * 0.04) / 50000) * 100).toFixed(1) + '%',
  'lb-e5-q15': () => Math.round(5530 / 5.53).toLocaleString('en-US') + '만 원',
  'lb-e6-q01': () => 20000 * 0.087 - 20000 * 0.06,
  'lb-e6-q02': () => {
    let bal = 30000
    let pay = 0
    for (let k = 1; k <= 6; k++) {
      pay = 1000 + bal * 0.05
      bal -= 1000
    }
    return pay
  },
  'lb-e6-q04': () => {
    const v = Math.min(50000 * 0.6, (6000 * 0.4) / 0.1)
    return Math.floor(v / 10000) + '억 ' + (v % 10000).toLocaleString('en-US') + '만 원'
  },
  'lb-e6-q11': () => {
    const v = Math.min(80000 * 0.5 - 10000, Math.round((5000 * 0.4 - 800) / 0.08))
    return `${Math.floor(v / 10000)}억 ${(v % 10000).toLocaleString('en-US')}만 원`
  },
  'lb-e6-q12': () => 800 - (10000 - (800 - 500)) * 0.05 + '만 원',
  'lb-e6-q13': () => {
    let s = 0
    for (let i = 0; i < 10; i++) s += (12000 - 1200 * i) * 5
    return (s / 100).toLocaleString('en-US') + '만 원'
  },
  'lb-e7-q05': () => 500 * 6 + Math.max(0, 500 * 130 - 50000) * 0.1,
  'lb-e7-q09': () => (30000 + (2000 - 200 * 5) / 0.1) / 200 + '만 원',
  'lb-e8-b03': () => 5000 / 0.05 / 10000 + '억 원',
  'lb-e8-q03': () => {
    const c = 200 * 150
    const v = c - ((c * 0.9) / 50) * 10
    return Math.floor(v / 10000) + '억 ' + (v % 10000).toLocaleString('en-US') + '만 원'
  },
  'lb-e8-q04': () => {
    const v = Math.round(20000 * 1.05 * 0.9 * (120 / 100))
    return Math.floor(v / 10000) + '억 ' + (v % 10000).toLocaleString('en-US') + '만 원'
  },
  'lb-e8-q05': () => {
    const v = Math.round(2000000 * 1.05 * 1.1 * 1.2)
    return Math.floor(v / 10000) + '만 ' + (v % 10000).toLocaleString('en-US') + '원'
  },
  'lb-e8-q06': () => {
    const v = Math.round((8000 * 0.95 * 0.75) / 0.06)
    return Math.floor(v / 10000) + '억 ' + (v % 10000).toLocaleString('en-US') + '만 원'
  },
  'lb-e8-q07': () => 0.6 * 4 + 0.4 * 9,
  'lb-e8-q12': () => {
    const v = Math.round(24000 * 0.3 + 30000 * 0.5 + 28000 * 0.2)
    return `${Math.floor(v / 10000)}억 ${(v % 10000).toLocaleString('en-US')}만 원`
  },
  'lb-e8-q13': () => {
    const r = 20000 * 1.25,
      v = r - (r * 5) / 50
    return `${Math.floor(v / 10000)}억 ${(v % 10000).toLocaleString('en-US')}만 원`
  },
  'lb-e8-q14': () => Math.round(10000 * 0.9 * 0.9).toLocaleString('en-US') + '만 원',
  'lb-e8-q15': () => {
    const v = Math.round(50000 * 0.5 * (100 / 125) * 1.1 * 0.95)
    return `${Math.floor(v / 10000)}억 ${v % 10000}만 원`
  },
  'lb-e8-q16': () => Math.round(4800 / (0.6 * 0.08 + 0.4 * 0.12)) / 10000 + '억 원',
  'lb-e8-q17': () => (50000 * 0.04 + 500).toLocaleString('en-US') + '만 원',
  'lb-c6-q06': () => (5 * 6) / (6 + 4) + '억 원',
  'lb-c6-q12': () => '1억 ' + (10000 * 6) / 100 + '만 원',
  'lb-c6-q13': () => Math.min((3 * 2) / (4 + 2), 2 - 1) + '억 원',
  'lb-c10-q14': () => (40000 / 20).toLocaleString('en-US') + '만 원',
  'lb-a2-q02': () => Math.ceil(7 / 3) + '명',
  'lb-a3-q04': () => (1 + 2) * 5 + '명',
  'lb-a4-q10': () => 4 + 2 * 3 + '억원',
  'lb-a5-q02': () => {
    const a = 1000 + 30 * 100
    return (a < 5000 ? 1000 + 30 * 70 : a).toLocaleString('en-US') + '만원'
  },
  'lb-a5-q03': () => (((5000 + 100 * 100) * 9) / 1000) * 2 + '만원',
  'lb-a5-q04': () => (40000 * 4) / 1000 + '만원',
  'lb-a5-q06': () => 50 / 2 + '만원',
  'lb-a7-q11': () => (40000 * 7) / 100,
  'lb-a7-q17': () => {
    const v = 40000 * 0.3
    return Math.floor(v / 10000) + '억 ' + (v % 10000).toLocaleString('en-US') + '만원'
  },
  'lb-a8-q09': () => {
    const v = 30000 + 400 * 100
    return v <= 90000 ? `환산보증금은 ${v / 10000}억원으로 적용 기준 금액 이하이다.` : '초과'
  },
  'lb-a8-q13': () => {
    const v = 30000 - 24000 / 10
    return `${Math.floor(v / 10000)}억 ${(v % 10000).toLocaleString('en-US')}만원`
  },
  'lb-a8-q20': () => {
    const v = 50000 * 0.1 + 50000 * 0.2
    return Math.floor(v / 10000) + '억 ' + (v % 10000).toLocaleString('en-US') + '만원'
  },
  'lb-a8-q22': () => Math.min(5500, 9000 / 2).toLocaleString('en-US') + '만원',
  'lb-a8-q23': () => {
    const v = Math.round((60000000 * Math.min(0.1, 0.025 + 0.02)) / 12)
    return Math.floor(v / 10000) + '만 ' + (v % 10000).toLocaleString('en-US') + '원'
  },
  'lb-a8-q28': () => Math.min(5000, 4200).toLocaleString('en-US') + '만원',
  'lb-a8-q29': () => Math.round((48000000 * Math.min(0.12, 0.025 * 4.5)) / 12 / 10000) + '만원',
  'lb-a8-q30': () =>
    [
      ['ㄱ', 2000, 40],
      ['ㄴ', 3000, 40],
      ['ㄷ', 6500, 0],
      ['ㄹ', 500, 62],
    ]
      .filter((x) => x[1] + x[2] * 100 <= 6500)
      .map((x) => x[0])
      .join(', '),
  'lb-a8-q32': () => {
    const v = Math.min(18000, 20000 - 8000)
    return Math.floor(v / 10000) + '억 ' + (v % 10000).toLocaleString('en-US') + '만원'
  },
  'lb-p2-q06': () => (700 * 200 + 300 * 400) / 1000,
  'lb-p2-q07': () => (600 * 80 + 900 * 60) / 100,
  'lb-p3-q02': () => (100000000 - 30000000) / 10000,
  'lb-p3-q08': () => 800 - 500,
  'lb-p4-q08': () => `${(90000 * 2) / 3 / 10000}만㎡의 토지 소유와 ${100 / 2}명의 동의`,
  'lb-p5-q05': () => `토지등소유자 ${(200 * 3) / 4}명과 토지면적 ${40000 / 2 / 10000}만㎡ 이상의 토지소유자`,
  'lb-p5-q09': () => (300 * 2) / 3,
  'lb-p6-q09': () => (250 + 350 + 330) / 3,
  'lb-p6-q13': () => {
    const up = (f) => f + (f >= 15 ? 3 : 2)
    return `A동 ${up(15)}층, B동 ${up(12)}층`
  },
  'lb-p7-q11': () => 20 * (4 - 3),
  'lb-p7-q13': () => 500 * 2 - (400 + 300),
  'lb-r1-b03': () => {
    const n = 1245,
      q = Math.floor(n / 10),
      r = n % 10
    return q + (r > 5 || (r === 5 && q % 2 === 1) ? 1 : 0)
  },
  'lb-r1-q02': () => Math.min(...['8-3', '10-2', '15', '21'].filter((x) => !x.includes('-')).map(Number)),
  'lb-r1-q06': () => {
    const n = 32535,
      q = Math.floor(n / 10),
      r = n % 10
    return (q + (r > 5 || (r === 5 && q % 2 === 1) ? 1 : 0)) / 10
  },
  'lb-r2-b03': () => (20 * 3) / 4,
  'lb-r2-q12': () => {
    const add = 4 + (23 - 15) / 4
    return 5 + add + (4 + add)
  },
  'lb-r3-q03': () =>
    [
      ['ㄱ', 5200],
      ['ㄴ', 4300],
      ['ㄷ', 5900],
    ]
      .sort((a, b) => a[1] - b[1])
      .map((x) => x[0])
      .join(' - '),
  'lb-r5-q08': () => (((100000 / 10000) * (4000 + 2000) * 20) / 1000).toLocaleString('en-US') + '만원',
  'lb-r5-q11': () => ((20000 * 23) / 1000 + (30000 * 28) / 1000).toLocaleString('en-US') + '만원',
  'lb-r6-q09': () => {
    const v = ((200000 - 140000) * 70) / 100
    return Math.floor(v / 10000) + '억 ' + (v % 10000).toLocaleString('en-US') + '만원'
  },
  'lb-r6-q10': () => {
    const f = (v) => (v <= 250 ? 0 : v <= 500 ? v - 250 : (v * 50) / 100)
    return f(420) + f(900) + '만원'
  },
  'lb-r7-q07': () => {
    const v = 80000 - (50000 + 3000 + 500)
    return Math.floor(v / 10000) + '억 ' + (v % 10000).toLocaleString('en-US') + '만원'
  },
  'lb-r7-q08': () => (10000 - (10000 * 10) / 100 - 250).toLocaleString('en-US') + '만원',
  'lb-r7-q15': () => {
    const f = (x) => (x <= 1000 ? 0 : x <= 2000 ? x - 1000 : (x * 50) / 100)
    return (f(1700) + f(2600)).toLocaleString('en-US') + '만원'
  },
}
