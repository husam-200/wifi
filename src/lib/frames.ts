/**
 * IEEE 802.11 frame encoder + dissector.
 * Every byte shown in the analyzer goes through `dissect`, so the tree, the visual structure
 * and the hex view can never disagree with each other.
 */
export type Presence = 'mandatory' | 'conditional' | 'optional'
export interface Field {
  key: string
  label: string
  value: string
  start: number
  len: number
  bits?: string
  presence?: Presence
  children?: Field[]
  info?: string
}
export interface Frame {
  bytes: Uint8Array
  type: number
  subtype: number
  typeName: string
  name: string
  ra?: string
  ta?: string
  da?: string
  sa?: string
  bssid?: string
  seq?: number
  fields: Field[]
  fcs: 'good' | 'bad' | 'absent'
  info: string
  protectedFrame: boolean
}

let table: Uint32Array | null = null
export function crc32(b: Uint8Array): number {
  if (!table) {
    table = new Uint32Array(256)
    for (let i = 0; i < 256; i++) {
      let c = i
      for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1
      table[i] = c >>> 0
    }
  }
  let c = 0xffffffff
  for (const x of b) c = table[(c ^ x) & 255] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

const hex = (n: number, w = 2) => n.toString(16).padStart(w, '0')
export const TYPE_NAMES = ['Management', 'Control', 'Data', 'Extension']
export const MGMT: Record<number, string> = {
  0: 'Association Request',
  1: 'Association Response',
  2: 'Reassociation Request',
  3: 'Reassociation Response',
  4: 'Probe Request',
  5: 'Probe Response',
  6: 'Timing Advertisement',
  7: 'Reserved',
  8: 'Beacon',
  10: 'Disassociation',
  11: 'Authentication',
  12: 'Deauthentication',
  13: 'Action',
  14: 'Action No Ack (المحاضرة: Action)',
}
export const CTRL: Record<number, string> = {
  8: 'Block Ack Request',
  9: 'Block Ack',
  10: 'PS-Poll',
  11: 'RTS',
  12: 'CTS',
  13: 'ACK',
  14: 'CF-End',
}
export const DATA: Record<number, string> = {
  0: 'Data',
  1: 'Data+CF-Ack',
  2: 'Data+CF-Poll',
  3: 'Data+CF-Ack+CF-Poll',
  4: 'Null',
  5: 'CF-Ack',
  6: 'CF-Poll',
  7: 'CF-Ack+CF-Poll',
  8: 'QoS Data',
  12: 'QoS Null',
}
const nameOf = (t: number, s: number) => [MGMT, CTRL, DATA][t]?.[s] ?? 'Reserved / Unknown'

const TAGS: Record<number, string> = {
  0: 'SSID parameter set',
  1: 'Supported Rates',
  3: 'DS Parameter set',
  5: 'Traffic Indication Map (TIM)',
  7: 'Country Information',
  11: 'QBSS Load Element',
  32: 'Power Constraint',
  42: 'ERP Information',
  45: 'HT Capabilities',
  48: 'RSN Information',
  50: 'Extended Supported Rates',
  54: 'Mobility Domain',
  61: 'HT Information',
  70: 'RM Enabled Capabilities',
  127: 'Extended Capabilities',
  191: 'VHT Capabilities',
  192: 'VHT Operation',
  195: 'VHT Tx Power Envelope',
  221: 'Vendor Specific',
}
const CIPHERS: Record<number, string> = {
  1: 'WEP-40',
  2: 'TKIP',
  4: 'AES (CCM)',
  5: 'WEP-104',
  8: 'GCMP-128',
  9: 'GCMP-256',
}
const AKMS: Record<number, string> = {
  1: '802.1X (WPA)',
  2: 'PSK',
  3: 'FT over 802.1X',
  4: 'FT using PSK',
  5: '802.1X (SHA256)',
  6: 'PSK (SHA256)',
  8: 'SAE',
}
const CAPS: [number, string, string, string][] = [
  [0, 'ESS capabilities', 'Transmitter is an AP', 'Transmitter is a STA'],
  [1, 'IBSS status', 'Transmitter belongs to an IBSS', 'Transmitter belongs to a BSS'],
  [4, 'Privacy', 'Data confidentiality required (Wireshark: “AP/STA can support WEP”)', 'Not required'],
  [5, 'Short Preamble', 'Allowed', 'Not Allowed'],
  [6, 'PBCC', 'Allowed', 'Not Allowed'],
  [7, 'Channel Agility', 'In use', 'Not in use'],
  [8, 'Spectrum Management', 'Implemented', 'Not Implemented'],
  [10, 'Short Slot Time', 'In use', 'Not in use'],
  [11, 'Automatic Power Save Delivery', 'Implemented', 'Not Implemented'],
  [12, 'Radio Measurement', 'Implemented', 'Not Implemented'],
  [13, 'DSSS-OFDM', 'Allowed', 'Not Allowed'],
  [14, 'Delayed Block Ack', 'Implemented', 'Not Implemented'],
  [15, 'Immediate Block Ack', 'Implemented', 'Not Implemented'],
]
const AC = ['Best Effort', 'Background', 'Video', 'Voice']

export function dissect(bytes: Uint8Array, fcsMode: 'auto' | 'present' | 'absent' = 'auto'): Frame {
  if (bytes.length < 10) throw new Error('الإطار أقصر من الحد الأدنى (10 بايت).')
  const u8 = (o: number) => {
    if (o >= end) throw new Error('الإطار مبتور: انتهت البايتات قبل اكتمال الحقول.')
    return bytes[o]
  }
  const u16 = (o: number) => u8(o) | (u8(o + 1) << 8)
  const mac = (o: number) => {
    u8(o + 5)
    return Array.from(bytes.subarray(o, o + 6), b => hex(b)).join(':')
  }
  const oui = (o: number) => {
    u8(o + 2)
    return Array.from(bytes.subarray(o, o + 3), b => hex(b)).join(':')
  }

  let fcs: Frame['fcs'] = 'absent',
    end = bytes.length,
    fcsVal = 0
  if (fcsMode !== 'absent' && bytes.length >= 14) {
    const e = bytes.length - 4
    fcsVal = new DataView(bytes.buffer, bytes.byteOffset).getUint32(e, true)
    const ok = crc32(bytes.subarray(0, e)) === fcsVal
    if (ok || fcsMode === 'present') {
      fcs = ok ? 'good' : 'bad'
      end = e
    }
  }

  const b0 = u8(0),
    b1 = u8(1),
    version = b0 & 3,
    type = (b0 >> 2) & 3,
    subtype = b0 >> 4
  const f = (i: number) => (b1 >> i) & 1
  const toDs = f(0),
    fromDs = f(1),
    name = nameOf(type, subtype),
    typeName = TYPE_NAMES[type]
  const bit = (key: string, label: string, i: number, on: string, off: string): Field => ({
    key,
    label,
    value: `${f(i)} — ${f(i) ? on : off}`,
    start: 1,
    len: 1,
    bits: '. . . . . . . .'
      .split(' ')
      .map((d, k) => (k === 7 - i ? f(i) : d))
      .join('')
      .replace(/(.{4})/, '$1 '),
    presence: 'mandatory',
  })
  const bin = (n: number, w: number) => n.toString(2).padStart(w, '0')
  const dsText = [
    'Not leaving DS / IBSS (To DS: 0, From DS: 0)',
    'STA → AP (To DS: 1, From DS: 0)',
    'AP → STA (To DS: 0, From DS: 1)',
    'WDS (To DS: 1, From DS: 1)',
  ][toDs | (fromDs << 1)]
  const fc: Field = {
    key: 'fc',
    label: 'Frame Control',
    value: `0x${hex(b0)}${hex(b1)}`,
    start: 0,
    len: 2,
    presence: 'mandatory',
    children: [
      {
        key: 'version',
        label: 'Protocol Version',
        value: String(version),
        start: 0,
        len: 1,
        bits: `.... ..${bin(version, 2)}`,
        presence: 'mandatory',
      },
      {
        key: 'type',
        label: 'Type',
        value: `${typeName} frame (${type})`,
        start: 0,
        len: 1,
        bits: `.... ${bin(type, 2)}..`,
        presence: 'mandatory',
      },
      {
        key: 'subtype',
        label: 'Subtype',
        value: `${name} (${subtype})`,
        start: 0,
        len: 1,
        bits: `${bin(subtype, 4)} ....`,
        presence: 'mandatory',
      },
      { ...bit('tods', 'To DS', 0, 'إلى نظام التوزيع', 'ليس متجهًا إلى DS'), info: dsText },
      { ...bit('fromds', 'From DS', 1, 'خارج من نظام التوزيع', 'ليس خارجًا من DS'), info: dsText },
      bit('morefrag', 'More Fragments', 2, 'توجد أجزاء لاحقة', 'هذا آخر جزء'),
      bit('retry', 'Retry', 3, 'إعادة إرسال', 'ليس إعادة إرسال'),
      bit('pwr', 'Power Management', 4, 'STA ستدخل وضع توفير الطاقة', 'STA ستبقى مستيقظة'),
      bit('moredata', 'More Data', 5, 'توجد بيانات مخزنة لدى AP', 'لا بيانات مخزنة'),
      bit('protected', 'Protected Frame', 6, 'جسم الإطار محمي', 'غير محمي'),
      bit('order', '+HTC/Order', 7, 'يوجد HT Control / ترتيب صارم', 'غير مستخدم'),
    ],
  }
  const dur = u16(2)
  const header: Field[] = [
    fc,
    {
      key: 'duration',
      label: 'Duration/ID',
      value: dur & 0x8000 ? `ID/CFP 0x${hex(dur, 4)}` : `${dur} µs`,
      start: 2,
      len: 2,
      presence: 'mandatory',
    },
  ]
  const out: Partial<Frame> = {}
  const addr = (i: number, role: string, start: number, presence: Presence): Field => ({
    key: `addr${i}`,
    label: `Address ${i}`,
    value: `${mac(start)}${mac(start) === 'ff:ff:ff:ff:ff:ff' ? ' (Broadcast)' : ''}`,
    info: role,
    start,
    len: 6,
    presence,
  })
  let o = 4
  const body: Field[] = []

  const seqField = () => {
    const s = u16(o)
    out.seq = s >> 4
    header.push({
      key: 'seq',
      label: 'Sequence Control',
      value: `0x${hex(s, 4)}`,
      start: o,
      len: 2,
      presence: 'conditional',
      children: [
        {
          key: 'fragno',
          label: 'Fragment Number',
          value: String(s & 15),
          start: o,
          len: 1,
          bits: `.... ${bin(s & 15, 4)}`,
        },
        { key: 'seqno', label: 'Sequence Number', value: String(s >> 4), start: o, len: 2, bits: '12 bits' },
      ],
    })
    o += 2
  }

  if (type === 1) {
    header.push(addr(1, 'Receiver Address (RA)', 4, 'conditional'))
    out.ra = mac(4)
    o = 10
    if ([8, 9, 10, 11, 14].includes(subtype)) {
      header.push(addr(2, 'Transmitter Address (TA)', 10, 'conditional'))
      out.ta = mac(10)
      o = 16
    }
  } else {
    const roles =
      type === 0
        ? ['Receiver / Destination (RA = DA)', 'Transmitter / Source (TA = SA)', 'BSSID']
        : [
            ['RA = DA', 'TA = SA', 'BSSID'],
            ['RA = BSSID', 'TA = SA', 'DA'],
            ['RA = DA', 'TA = BSSID', 'SA'],
            ['RA', 'TA', 'DA'],
          ][toDs | (fromDs << 1)]
    ;[4, 10, 16].forEach((s, i) => header.push(addr(i + 1, roles[i], s, 'conditional')))
    const [a1, a2, a3] = [mac(4), mac(10), mac(16)]
    out.ra = a1
    out.ta = a2
    o = 22
    seqField()
    if (type === 0) {
      out.da = a1
      out.sa = a2
      out.bssid = a3
    } else {
      const m = toDs | (fromDs << 1)
      if (m === 0) {
        out.da = a1
        out.sa = a2
        out.bssid = a3
      } else if (m === 1) {
        out.bssid = a1
        out.sa = a2
        out.da = a3
      } else if (m === 2) {
        out.da = a1
        out.bssid = a2
        out.sa = a3
      } else {
        header.push(addr(4, 'SA', o, 'optional'))
        out.da = a3
        out.sa = mac(o)
        o += 6
      }
      if (subtype & 8) {
        const q = u16(o)
        header.push({
          key: 'qos',
          label: 'QoS Control',
          value: `0x${hex(q, 4)}`,
          start: o,
          len: 2,
          presence: 'conditional',
          children: [
            {
              key: 'tid',
              label: 'TID (User Priority)',
              value: `${q & 15}`,
              start: o,
              len: 1,
              bits: `.... ${bin(q & 15, 4)}`,
            },
            {
              key: 'ackpolicy',
              label: 'Ack Policy',
              value: ['Normal Ack', 'No Ack', 'No explicit Ack', 'Block Ack'][(q >> 5) & 3],
              start: o,
              len: 1,
              bits: `.${bin((q >> 5) & 3, 2)}. ....`,
            },
          ],
        })
        o += 2
      }
    }
    if (f(7) && (type === 0 || subtype & 8)) {
      header.push({
        key: 'ht',
        label: 'HT Control',
        value: `0x${hex(u16(o + 2), 4)}${hex(u16(o), 4)}`,
        start: o,
        len: 4,
        presence: 'optional',
      })
      o += 4
    }
  }
  const headerLen = o
  const prot = !!f(6)
  let info = ''

  const tags = () => {
    const kids: Field[] = [],
      s0 = o
    while (o < end) {
      const id = u8(o),
        len = u8(o + 1),
        d = o + 2
      if (d + len > end) throw new Error(`عنصر المعلومات (Tag ${id}) يتجاوز نهاية الإطار.`)
      const t = tag(id, d, len)
      kids.push({ ...t, start: o, len: len + 2 })
      o = d + len
    }
    if (kids.length)
      body.push({
        key: 'tagged',
        label: 'Tagged Parameters',
        value: `${o - s0} bytes`,
        start: s0,
        len: o - s0,
        children: kids,
      })
  }
  const rates = (d: number, len: number) =>
    Array.from(bytes.subarray(d, d + len), r => `${(r & 127) / 2}${r & 128 ? '(B)' : ''}`).join(', ') + ' [Mbit/s]'
  function tag(id: number, d: number, len: number): Field {
    const base: Field = {
      key: `tag${id}`,
      label: TAGS[id] ?? `Tag ${id}`,
      value: `${len} bytes`,
      start: 0,
      len: 0,
      children: [
        { key: 'tagnum', label: 'Tag Number', value: String(id), start: d - 2, len: 1 },
        { key: 'taglen', label: 'Tag Length', value: String(len), start: d - 1, len: 1 },
      ],
    }
    const add = (key: string, label: string, value: string, start: number, l: number, info?: string) =>
      base.children!.push({ key, label, value, start, len: l, info })
    if (id === 0) {
      const s = new TextDecoder().decode(bytes.subarray(d, d + len))
      base.value = len ? s : 'Wildcard SSID (length 0)'
      if (len) add('ssid', 'SSID', s, d, len)
      if (!info || info.startsWith('SSID')) info = `SSID=${len ? s : 'Wildcard (Broadcast)'}`
    } else if (id === 1 || id === 50) {
      base.value = rates(d, len)
      if (len) add('rates', 'Rates', base.value, d, len, '(B) = Basic Rate إلزامي للانضمام')
    } else if (id === 3 && len >= 1) {
      base.value = `Current Channel: ${u8(d)}`
      add('channel', 'Current Channel', String(u8(d)), d, 1)
    } else if (id === 5 && len >= 4) {
      base.value = `DTIM ${u8(d)} of ${u8(d + 1)}`
      add('dtimcount', 'DTIM Count', String(u8(d)), d, 1)
      add('dtimperiod', 'DTIM Period', String(u8(d + 1)), d + 1, 1)
      add('bmpctl', 'Bitmap Control', `0x${hex(u8(d + 2))}`, d + 2, 1)
      add(
        'pvb',
        'Partial Virtual Bitmap',
        Array.from(bytes.subarray(d + 3, d + len), x => hex(x)).join(' '),
        d + 3,
        len - 3,
      )
    } else if (id === 7 && len >= 3) {
      const cc = String.fromCharCode(u8(d), u8(d + 1)),
        env = u8(d + 2)
      base.value = `Country Code ${cc}, Environment ${env === 0x20 ? 'Any' : String.fromCharCode(env)}`
      add('cc', 'Country Code', cc, d, 2)
      add('env', 'Environment', env === 0x20 ? 'Any' : String.fromCharCode(env), d + 2, 1)
      for (let i = d + 3; i + 2 < d + len; i += 3)
        add('triplet', 'Channel triplet', `First ${u8(i)}, Count ${u8(i + 1)}, Max Tx ${u8(i + 2)} dBm`, i, 3)
    } else if (id === 11 && len >= 5) {
      base.value = `Stations ${u16(d)}`
      add('stacount', 'Station Count', String(u16(d)), d, 2)
      add('util', 'Channel Utilization', `${u8(d + 2)} (${Math.round(u8(d + 2) / 2.55)}%)`, d + 2, 1)
      add('aac', 'Available Admission Capacity', String(u16(d + 3)), d + 3, 2)
    } else if (id === 45 && len >= 2) {
      const c = u16(d)
      base.value = `Info 0x${hex(c, 4)}`
      add(
        'htcapinfo',
        'HT Capabilities Info',
        `0x${hex(c, 4)}`,
        d,
        2,
        c & 2 ? 'Supports 20 and 40 MHz' : 'Supports 20 MHz only',
      )
      if (len > 2) add('htrest', 'A-MPDU / MCS Set / Extended', `${len - 2} bytes`, d + 2, len - 2)
    } else if (id === 48 && len >= 2) {
      let p = d
      add('rsnver', 'RSN Version', String(u16(p)), p, 2)
      p += 2
      const suite = (k: string, l: string, map: Record<number, string>) => {
        add(k, l, `${oui(p)} ${map[u8(p + 3)] ?? u8(p + 3)}`, p, 4)
        p += 4
      }
      suite('group', 'Group Cipher Suite', CIPHERS)
      let n = u16(p)
      add('pwcount', 'Pairwise Cipher Suite Count', String(n), p, 2)
      p += 2
      while (n-- > 0) suite('pairwise', 'Pairwise Cipher Suite', CIPHERS)
      n = u16(p)
      add('akmcount', 'AKM Suite Count', String(n), p, 2)
      p += 2
      while (n-- > 0) suite('akm', 'Auth Key Management (AKM)', AKMS)
      if (p + 2 <= d + len) add('rsncap', 'RSN Capabilities', `0x${hex(u16(p), 4)}`, p, 2)
      base.value = base
        .children!.filter(c => ['group', 'pairwise', 'akm'].includes(c.key))
        .map(c => c.value.slice(9))
        .join(' / ')
    } else if (id === 61 && len >= 2) {
      const s = u8(d + 1)
      base.value = `Primary Channel ${u8(d)}`
      add('primary', 'Primary Channel', String(u8(d)), d, 1)
      add('offset', 'Secondary Channel Offset', ['No secondary channel', 'Above', 'Reserved', 'Below'][s & 3], d + 1, 1)
      add('width', 'Supported Channel Width', s & 4 ? 'Any width (20/40 MHz)' : '20 MHz only', d + 1, 1)
      if (len > 2) add('htinforest', 'HT Info subsets 2–3 / Basic MCS', `${len - 2} bytes`, d + 2, len - 2)
    } else if (id === 192 && len >= 3) {
      const w = u8(d)
      base.value = ['20/40 MHz', '80 MHz', '160 MHz', '80+80 MHz'][w] ?? String(w)
      add('vhtwidth', 'Channel Width', base.value, d, 1)
      add('seg0', 'Center Channel Segment 0', String(u8(d + 1)), d + 1, 1)
      add('seg1', 'Center Channel Segment 1', String(u8(d + 2)), d + 2, 1)
      if (len > 3) add('vhtmcs', 'Basic VHT-MCS', `0x${hex(u16(d + 3), 4)}`, d + 3, 2)
    } else if (id === 221 && len >= 4) {
      const q = oui(d),
        t = u8(d + 3)
      base.value = q
      add('oui', 'OUI', q === '00:50:f2' ? `${q} (Microsoft Corp.)` : q, d, 3)
      add('ouitype', 'OUI Type', String(t), d + 3, 1)
      if (q === '00:50:f2' && t === 2 && len >= 24 && u8(d + 4) === 1) {
        base.key = 'wmm'
        base.label = 'Vendor Specific: WMM/WME'
        base.value = 'Parameter Element'
        add('wmesub', 'WME Subtype / Version', `${u8(d + 4)} / ${u8(d + 5)}`, d + 4, 2)
        add('wmeqos', 'WME QoS Info', `0x${hex(u8(d + 6))}`, d + 6, 1)
        add('wmeres', 'Reserved', hex(u8(d + 7)), d + 7, 1)
        for (let i = 0; i < 4; i++) {
          const p = d + 8 + 4 * i,
            a = u8(p),
            e = u8(p + 1)
          add(
            'ac',
            `ACI ${(a >> 5) & 3} (${AC[(a >> 5) & 3]})`,
            `ACM ${a & 16 ? 'yes' : 'no'}, AIFSN ${a & 15}, ECWmin/max ${e & 15}/${e >> 4} (CW ${2 ** (e & 15) - 1}/${2 ** (e >> 4) - 1}), TXOP ${u16(p + 2)}`,
            p,
            4,
          )
        }
      }
    } else if (len)
      add(
        'tagdata',
        'Data',
        Array.from(bytes.subarray(d, d + Math.min(len, 16)), x => hex(x)).join(' ') + (len > 16 ? ' …' : ''),
        d,
        len,
      )
    return base
  }
  const fixed = (kids: Field[], start: number) => {
    body.push({
      key: 'fixed',
      label: 'Fixed Parameters',
      value: `${o - start} bytes`,
      start,
      len: o - start,
      children: kids,
    })
  }
  const cap = (s: number): Field => {
    const c = u16(s)
    return {
      key: 'cap',
      label: 'Capability Information',
      value: `0x${hex(c, 4)}`,
      start: s,
      len: 2,
      children: CAPS.map(([i, l, on, off]) => ({
        key: `cap${i}`,
        label: l,
        value: (c >> i) & 1 ? on : off,
        start: s + (i >> 3),
        len: 1,
        bits: `bit ${i} = ${(c >> i) & 1}`,
      })),
    }
  }
  const status = (s: number): Field => ({
    key: 'status',
    label: 'Status Code',
    value: u16(s) ? `0x${hex(u16(s), 4)}` : 'Successful (0x0000)',
    start: s,
    len: 2,
  })

  if (prot && o < end) {
    body.push({ key: 'encrypted', label: 'Protected Data', value: `${end - o} bytes`, start: o, len: end - o })
    info = 'Protected payload'
    o = end
  } else if (type === 0) {
    const s = o
    if (subtype === 8 || subtype === 5) {
      const ts = new DataView(bytes.buffer, bytes.byteOffset).getBigUint64((u8(o + 7), o), true),
        bi = u16(o + 8)
      const k: Field[] = [
        { key: 'timestamp', label: 'Timestamp', value: `${ts} µs`, start: o, len: 8 },
        {
          key: 'interval',
          label: 'Beacon Interval',
          value: `${bi} TU = ${((bi * 1024) / 1000).toFixed(3).replace(/0+$/, '')} ms`,
          start: o + 8,
          len: 2,
        },
        cap(o + 10),
      ]
      o += 12
      fixed(k, s)
      tags()
    } else if (subtype === 4) tags()
    else if (subtype === 0 || subtype === 2) {
      const k: Field[] = [
        cap(o),
        { key: 'listen', label: 'Listen Interval', value: `0x${hex(u16(o + 2), 4)}`, start: o + 2, len: 2 },
      ]
      o += 4
      if (subtype === 2) {
        k.push({ key: 'currentap', label: 'Current AP', value: mac(o), start: o, len: 6 })
        o += 6
      }
      fixed(k, s)
      tags()
    } else if (subtype === 1 || subtype === 3) {
      const k: Field[] = [
        cap(o),
        status(o + 2),
        { key: 'aid', label: 'Association ID', value: String(u16(o + 4) & 0x3fff), start: o + 4, len: 2 },
      ]
      o += 6
      fixed(k, s)
      tags()
      info = k[1].value + ', AID=' + k[2].value
    } else if (subtype === 11) {
      const alg = u16(o)
      const k: Field[] = [
        {
          key: 'authalg',
          label: 'Authentication Algorithm Number',
          value:
            (
              { 0: 'Open System (0)', 1: 'Shared Key (1)', 2: 'Fast BSS Transition (2)', 3: 'SAE (3)' } as Record<
                number,
                string
              >
            )[alg] ?? String(alg),
          start: o,
          len: 2,
        },
        {
          key: 'authseq',
          label: 'Authentication Transaction Seq. No.',
          value: `0x${hex(u16(o + 2), 4)}`,
          start: o + 2,
          len: 2,
        },
        status(o + 4),
      ]
      o += 6
      info = `${k[0].value}, SEQ=${u16(s + 2)}, ${k[2].value}`
      fixed(k, s)
      if (alg !== 3) tags()
    } else if (subtype === 10 || subtype === 12) {
      const k: Field[] = [{ key: 'reason', label: 'Reason Code', value: String(u16(o)), start: o, len: 2 }]
      info = `Reason=${u16(o)}`
      o += 2
      fixed(k, s)
      tags()
    }
  } else if (type === 2 && !(subtype & 4) && o < end) {
    if (end - o >= 8 && u8(o) === 0xaa && u8(o + 1) === 0xaa) {
      const et = (u8(o + 6) << 8) | u8(o + 7),
        en =
          ({ 0x800: 'IPv4', 0x806: 'ARP', 0x86dd: 'IPv6', 0x888e: 'EAPOL' } as Record<number, string>)[et] ??
          `0x${hex(et, 4)}`
      body.push({
        key: 'msdu',
        label: 'MSDU',
        value: `${end - o} bytes`,
        start: o,
        len: end - o,
        children: [
          { key: 'llc', label: 'LLC/SNAP', value: `EtherType ${en}`, start: o, len: 8 },
          ...(end - o > 8
            ? [
                {
                  key: 'payload',
                  label: `${en} Payload`,
                  value: `${end - o - 8} bytes`,
                  start: o + 8,
                  len: end - o - 8,
                },
              ]
            : []),
        ],
      })
      info = `MSDU ${end - o} bytes (${en})`
    } else {
      body.push({ key: 'msdu', label: 'MSDU', value: `${end - o} bytes`, start: o, len: end - o })
      info = `MSDU ${end - o} bytes`
    }
    o = end
  }
  if (o < end)
    body.push({ key: 'undecoded', label: 'بيانات غير مفسرة', value: `${end - o} bytes`, start: o, len: end - o })

  const fields: Field[] = [
    { key: 'header', label: 'MAC Header', value: `${headerLen} bytes`, start: 0, len: headerLen, children: header },
  ]
  if (body.length)
    fields.push({
      key: 'body',
      label: 'Frame Body',
      value: `${end - headerLen} bytes`,
      start: headerLen,
      len: end - headerLen,
      children: body,
      presence: 'conditional',
    })
  if (fcs !== 'absent')
    fields.push({
      key: 'fcs',
      label: 'FCS',
      value: `0x${hex(fcsVal, 8)} [${fcs === 'good' ? 'Good' : 'Bad'}]`,
      start: end,
      len: 4,
      presence: 'mandatory',
    })
  return {
    ...out,
    bytes,
    type,
    subtype,
    typeName,
    name,
    fields,
    fcs,
    protectedFrame: prot,
    info: info || (dur & 0x8000 ? '' : `Duration=${dur} µs`),
  }
}

/* ---------- encoder ---------- */
const m = (s: string) => s.split(':').map(x => parseInt(x, 16))
const le = (n: number, w: number) => Array.from({ length: w }, (_, i) => Number((BigInt(n) >> BigInt(8 * i)) & 255n))
const str = (s: string) => Array.from(new TextEncoder().encode(s))
export const ie = (id: number, d: number[]) => [id, d.length, ...d]
export const seal = (b: number[]) => new Uint8Array([...b, ...le(crc32(new Uint8Array(b)), 4)])
const mgmt = (sub: number, dur: number, a1: string, a2: string, a3: string, seq: number) => [
  sub << 4,
  0,
  ...le(dur, 2),
  ...m(a1),
  ...m(a2),
  ...m(a3),
  ...le(seq << 4, 2),
]
const r = (list: string) => list.split(' ').map(x => parseFloat(x) * 2 + (x.endsWith('B') ? 128 : 0))
const BC = 'ff:ff:ff:ff:ff:ff'
const HTCAP = [0xe7, 0x09, 0x17, 0xff, 0xff, ...Array(21).fill(0)]
const RSN = [1, 0, 0, 0x0f, 0xac, 4, 1, 0, 0, 0x0f, 0xac, 4, 1, 0, 0, 0x0f, 0xac, 2, 0, 0]
const WMM = [
  0x00, 0x50, 0xf2, 2, 1, 1, 0x80, 0, 0x03, 0xa4, 0, 0, 0x27, 0xa4, 0, 0, 0x42, 0x43, 94, 0, 0x62, 0x32, 47, 0,
]

export interface FrameSample {
  id: string
  title: string
  origin: 'lecture' | 'synthetic'
  slide?: number
  note: string
  bytes: Uint8Array
}
const G = '1c:f2:9a:be:38:12'
const STA = '48:89:e7:ac:7e:48',
  CISCO = '2c:d0:2d:ee:2b:ef'
const E_AP = '02:11:22:33:44:01',
  E_STA = '02:11:22:33:44:aa',
  E_SRV = '02:11:22:33:44:fe'
export const SAMPLES: FrameSample[] = [
  {
    id: 'beacon',
    title: 'Beacon',
    origin: 'lecture',
    slide: 11,
    note: 'أُعيد بناؤه من القيم الظاهرة في لقطة الشريحة 11 (SSID والقناة والمعدلات وTimestamp وCapability). محتوى الـ Tags المطوية في اللقطة غير ظاهر، فأُكمل بقيم تعليمية، لذلك يختلف الطول الكلي وFCS عن الالتقاط الأصلي.',
    bytes: seal([
      ...mgmt(8, 0, BC, G, G, 3632),
      ...le(316618342401, 8),
      ...le(100, 2),
      ...le(0x1431, 2),
      ...ie(0, str('Taynouse')),
      ...ie(1, r('1B 2B 5.5B 11B 6 9 12 18')),
      ...ie(3, [1]),
      ...ie(5, [0, 1, 0, 0]),
      ...ie(7, [...str('us'), 0x20, 1, 11, 30]),
      ...ie(42, [0]),
      ...ie(50, r('24 36 48 54')),
      ...ie(48, RSN),
      ...ie(45, HTCAP),
      ...ie(61, [1, 0, ...Array(20).fill(0)]),
      ...ie(221, WMM),
    ]),
  },
  {
    id: 'beacon-hidden',
    title: 'Beacon (Hidden SSID)',
    origin: 'lecture',
    slide: 13,
    note: 'أُعيد بناؤه من لقطة الشريحة 13: SSID بطول 0، القناة 149، RSN = AES (CCM) + PSK، وإعدادات WMM كاملة كما تظهر. عناصر VHT وHT Capabilities مطوية في اللقطة وأُكملت بقيم تعليمية.',
    bytes: seal([
      ...mgmt(8, 0, BC, '16:8d:cb:c4:77:68', '16:8d:cb:c4:77:68', 1658),
      ...le(2471788032597, 8),
      ...le(100, 2),
      ...le(0x1111, 2),
      ...ie(0, []),
      ...ie(1, r('12B 18 24B 36 48 54')),
      ...ie(3, [149]),
      ...ie(5, [0, 1, 0, 0]),
      ...ie(7, [...str('US'), 0x20, 36, 4, 23, 149, 5, 30]),
      ...ie(11, [1, 0, 0, 0, 0]),
      ...ie(45, HTCAP),
      ...ie(48, RSN),
      ...ie(61, [149, 0, 4, 0, ...Array(18).fill(0)]),
      ...ie(191, [0xb2, 0x01, 0x80, 0x33, 0xea, 0xff, 0, 0, 0xea, 0xff, 0, 0]),
      ...ie(192, [0, 0, 0, 0xfc, 0xff]),
      ...ie(221, WMM),
    ]),
  },
  {
    id: 'probe-req',
    title: 'Probe Request (Wildcard)',
    origin: 'lecture',
    slide: 9,
    note: 'مطابق للقيم الظاهرة في لقطة الشريحة 9: جميع العناوين المستقبِلة Broadcast، وSSID بطول 0، وSequence = 836.',
    bytes: seal([
      ...mgmt(4, 0, BC, STA, BC, 836),
      ...ie(0, []),
      ...ie(1, r('1 2 5.5 11 6 9 12 18')),
      ...ie(50, r('24 36 48 54')),
      ...ie(45, HTCAP),
    ]),
  },
  {
    id: 'probe-resp',
    title: 'Probe Response',
    origin: 'lecture',
    slide: 9,
    note: 'أُعيد بناؤه من لقطة الشريحة 9 (SSID = Survey_CDW، القناة 161، Duration = 60 µs، Sequence = 1047). الـ Tags المطوية أُكملت بقيم تعليمية.',
    bytes: seal([
      ...mgmt(5, 60, STA, CISCO, CISCO, 1047),
      ...le(3011473874, 8),
      ...le(100, 2),
      ...le(0x1011, 2),
      ...ie(0, str('Survey_CDW')),
      ...ie(1, r('6B 9 12B 18 24B 36 48 54')),
      ...ie(3, [161]),
      ...ie(7, [...str('US'), 0x20, 149, 5, 30]),
      ...ie(48, RSN),
      ...ie(45, HTCAP),
      ...ie(61, [161, 0, ...Array(20).fill(0)]),
      ...ie(192, [0, 0, 0, 0xfc, 0xff]),
      ...ie(221, WMM),
    ]),
  },
  {
    id: 'auth',
    title: 'Authentication',
    origin: 'lecture',
    slide: 17,
    note: 'أُعيد بناؤه بايتًا ببايت من لقطة الشريحة 17: Open System (0)، SEQ = 0x0002، Status = Successful، Duration = 44 µs، Sequence = 945. قيمة FCS المحسوبة من هذه البايتات (0x144184ca) تطابق القيمة المطبوعة في الشريحة نفسها.',
    bytes: seal([
      ...mgmt(11, 44, '40:4d:7f:e0:30:c0', 'ea:55:2d:c0:75:e0', 'ea:55:2d:c0:75:e0', 945),
      ...le(0, 2),
      ...le(2, 2),
      ...le(0, 2),
    ]),
  },
  {
    id: 'assoc-req',
    title: 'Association Request',
    origin: 'synthetic',
    note: 'عينة تعليمية مصطنعة: لا توجد لقطة لهذا الإطار في المحاضرة (ذُكر في جدول الشريحة 7 فقط).',
    bytes: seal([
      ...mgmt(0, 44, E_AP, E_STA, E_AP, 12),
      ...le(0x0431, 2),
      ...le(10, 2),
      ...ie(0, str('MyNetwork')),
      ...ie(1, r('1B 2B 5.5B 11B 6 9 12 18')),
      ...ie(50, r('24 36 48 54')),
      ...ie(48, RSN),
      ...ie(45, HTCAP),
    ]),
  },
  {
    id: 'assoc-resp',
    title: 'Association Response',
    origin: 'synthetic',
    note: 'عينة تعليمية مصطنعة: الإطار مذكور في جدول الشريحة 7 دون لقطة.',
    bytes: seal([
      ...mgmt(1, 44, E_STA, E_AP, E_AP, 501),
      ...le(0x0431, 2),
      ...le(0, 2),
      ...le(0xc001, 2),
      ...ie(1, r('1B 2B 5.5B 11B 6 9 12 18')),
      ...ie(50, r('24 36 48 54')),
      ...ie(45, HTCAP),
    ]),
  },
  {
    id: 'rts',
    title: 'RTS',
    origin: 'synthetic',
    note: 'عينة تعليمية مصطنعة. Duration محسوبة وفق الشريحة 21 بأزمنة مفترضة: SIFS=10، CTS=30، Data=200، ACK=30 ⇒ 30+3×10+200+30 = 290 µs.',
    bytes: seal([0xb4, 0, ...le(290, 2), ...m(E_AP), ...m(E_STA)]),
  },
  {
    id: 'cts',
    title: 'CTS',
    origin: 'synthetic',
    note: 'عينة تعليمية مصطنعة مرتبطة بعينة RTS: 290 − 30 − 10 = 250 µs. يحمل عنوان المستقبل فقط.',
    bytes: seal([0xc4, 0, ...le(250, 2), ...m(E_STA)]),
  },
  {
    id: 'data',
    title: 'QoS Data (STA → AP)',
    origin: 'synthetic',
    note: 'عينة تعليمية مصطنعة. To DS=1 لأن الإطار متجه إلى نظام التوزيع، وDuration = SIFS + ACK = 40 µs. تحمل MSDU يبدأ بـ LLC/SNAP.',
    bytes: seal([
      0x88,
      0x01,
      ...le(40, 2),
      ...m(E_AP),
      ...m(E_STA),
      ...m(E_SRV),
      ...le(77 << 4, 2),
      0,
      0,
      0xaa,
      0xaa,
      3,
      0,
      0,
      0,
      0x08,
      0x00,
      ...ipv4Udp(),
    ]),
  },
  {
    id: 'ack',
    title: 'ACK',
    origin: 'synthetic',
    note: 'عينة تعليمية مصطنعة. Duration = 0 لأنه آخر إطار في التبادل.',
    bytes: seal([0xd4, 0, 0, 0, ...m(E_STA)]),
  },
  {
    id: 'data-prot',
    title: 'QoS Data (AP → STA, Protected)',
    origin: 'synthetic',
    note: 'عينة تعليمية مصطنعة: From DS=1 وProtected=1. الحمولة تبدأ بترويسة CCMP، والباقي بايتات تمثل نصًا مشفرًا لا يمكن تفسيره دون المفتاح.',
    bytes: seal([
      0x88,
      0x42,
      ...le(40, 2),
      ...m(E_STA),
      ...m(E_AP),
      ...m(E_SRV),
      ...le(1201 << 4, 2),
      0,
      0,
      1,
      0,
      0,
      0x20,
      0,
      0,
      0,
      0,
      ...Array.from({ length: 32 }, (_, i) => (i * 73 + 41) & 255),
    ]),
  },
]
function ipv4Udp(): number[] {
  const msg = str('WIFI Academy'),
    udp = [0x13, 0x88, 0x13, 0x89, 0, 8 + msg.length, 0, 0, ...msg],
    ip = [0x45, 0, 0, 20 + udp.length, 0, 1, 0, 0, 64, 17, 0, 0, 192, 168, 0, 20, 192, 168, 0, 1]
  let s = 0
  for (let i = 0; i < 20; i += 2) s += (ip[i] << 8) | ip[i + 1]
  while (s >> 16) s = (s & 0xffff) + (s >> 16)
  s = ~s & 0xffff
  ip[10] = s >> 8
  ip[11] = s & 255
  return [...ip, ...udp]
}

export function parseHex(s: string): Uint8Array {
  const t = s.replace(/0x/gi, '').replace(/[\s:,-]/g, '')
  if (!t || t.length % 2 || /[^0-9a-f]/i.test(t))
    throw new Error('صيغة Hex غير صالحة: استخدم أزواجًا من الرموز 0-9 وA-F.')
  return new Uint8Array(t.match(/../g)!.map(x => parseInt(x, 16)))
}

/** Reads classic pcap and pcapng files with link types 105 (802.11) and 127 (radiotap). */
export function parseCapture(buf: ArrayBuffer, limit = 2000): { frames: Frame[]; skipped: number; total: number } {
  const v = new DataView(buf),
    raw: { d: Uint8Array; link: number }[] = []
  if (buf.byteLength < 24) throw new Error('الملف صغير جدًا وليس ملف التقاط صالحًا.')
  const magic = v.getUint32(0, true)
  if (magic === 0x0a0d0d0a) {
    let o = 0,
      L = true
    const links: number[] = []
    while (o + 12 <= buf.byteLength) {
      const isSHB = v.getUint32(o, true) === 0x0a0d0d0a
      if (isSHB) {
        L = v.getUint32(o + 8, true) === 0x1a2b3c4d
        links.length = 0
      }
      const bt = v.getUint32(o, L),
        len = v.getUint32(o + 4, L)
      if (len < 12 || o + len > buf.byteLength) break
      if (bt === 1) links.push(v.getUint16(o + 8, L))
      if (bt === 6) {
        const c = v.getUint32(o + 20, L)
        if (28 + c <= len)
          raw.push({ d: new Uint8Array(buf.slice(o + 28, o + 28 + c)), link: links[v.getUint32(o + 8, L)] ?? -1 })
      }
      o += len
    }
  } else {
    const L = [0xa1b2c3d4, 0xa1b23c4d].includes(magic)
    if (!L && ![0xa1b2c3d4, 0xa1b23c4d].includes(v.getUint32(0, false)))
      throw new Error('صيغة غير مدعومة. الصيغ المقبولة: pcap وpcapng.')
    const link = v.getUint32(20, L) & 0xffff
    for (let o = 24; o + 16 <= buf.byteLength;) {
      const c = v.getUint32(o + 8, L)
      if (o + 16 + c > buf.byteLength) break
      raw.push({ d: new Uint8Array(buf.slice(o + 16, o + 16 + c)), link })
      o += 16 + c
    }
  }
  if (!raw.length) throw new Error('لا توجد حزم قابلة للقراءة في الملف.')
  if (raw.every(p => p.link !== 105 && p.link !== 127))
    throw new Error(
      'الملف لا يحتوي على إطارات 802.11 خام (Link type 105 أو 127). الالتقاط العادي يعرض رؤوس Ethernet فقط؛ يلزم Monitor Mode.',
    )
  const frames: Frame[] = []
  let skipped = 0
  for (const p of raw.slice(0, limit))
    try {
      if (p.link === 105) frames.push(dissect(p.d))
      else if (p.link === 127) {
        const rt = new DataView(p.d.buffer),
          hl = rt.getUint16(2, true)
        let off = 4,
          more = true
        const present = rt.getUint32(4, true)
        while (more) {
          more = !!(rt.getUint32(off, true) & 0x80000000)
          off += 4
        }
        if (present & 1) {
          off = Math.ceil(off / 8) * 8 + 8
        }
        const hasFcs = !!(present & 2) && !!(p.d[off] & 0x10)
        frames.push(dissect(p.d.slice(hl), hasFcs ? 'present' : 'absent'))
      } else skipped++
    } catch {
      skipped++
    }
  return { frames, skipped, total: raw.length }
}
