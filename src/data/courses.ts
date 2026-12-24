import type { Course, CourseId } from './types'

export const COURSES: Course[] = [
  {
    id: 'principles',
    order: 1,
    titleEn: 'WiFi Principles',
    titleAr: 'مبادئ الشبكات اللاسلكية',
    file: 'WiFi Principles.pptx',
    desc: 'الإشارات والترددات، قياس القدرة بالديسيبل، RSSI وSNR، انتشار الموجات، ثم الطيف والتنظيم والمعايير.',
    chapters: [
      {
        id: 'p1',
        title: 'الإشارات والموجات',
        titleEn: 'Signals & Waves',
        lessons: ['p-signal', 'p-domains', 'p-channels', 'p-wavelength', 'p-interference'],
      },
      {
        id: 'p2',
        title: 'قوة الإشارة وجودتها',
        titleEn: 'Strength & Quality',
        lessons: ['p-decibel', 'p-rssi', 'p-sensitivity', 'p-snr'],
      },
      {
        id: 'p3',
        title: 'انتشار الموجات',
        titleEn: 'RF Propagation',
        lessons: ['p-pathloss', 'p-obstacles', 'p-multipath', 'p-modulation'],
      },
      {
        id: 'p4',
        title: 'الطيف والتنظيم والمعايير',
        titleEn: 'Regulation & Standards',
        lessons: ['p-spectrum', 'p-regulatory', 'p-ism', 'p-ieee', 'p-generations'],
      },
    ],
  },
  {
    id: 'concepts',
    order: 2,
    titleEn: 'WiFi Concepts',
    titleAr: 'مفاهيم شبكات Wi-Fi',
    file: 'WiFi Concepts.01.pptx',
    desc: 'التغطية ومعدل البيانات، تخطيط القنوات وDFS، بنية BSS وESS، وأوضاع تشغيل نقاط الوصول حتى Mesh.',
    chapters: [
      {
        id: 'c1',
        title: 'التغطية ومعدل البيانات',
        titleEn: 'Coverage & Data Rate',
        lessons: ['c-rates', 'c-coverage', 'c-24vs5', 'c-airtime'],
      },
      {
        id: 'c2',
        title: 'القنوات والتخطيط',
        titleEn: 'Channels & Planning',
        lessons: ['c-aci', 'c-cci', 'c-planning', 'c-5ghz', 'c-dfs'],
      },
      {
        id: 'c3',
        title: 'أنواع الشبكات والوسط المشترك',
        titleEn: 'Network Types & Medium',
        lessons: ['c-types', 'c-duplex'],
      },
      {
        id: 'c4',
        title: 'بنية الشبكة ومعرفاتها',
        titleEn: 'Service Sets',
        lessons: ['c-bss', 'c-ids', 'c-ds', 'c-ess', 'c-ibss'],
      },
      {
        id: 'c5',
        title: 'أوضاع التشغيل',
        titleEn: 'Operating Modes',
        lessons: ['c-ap-client', 'c-client-bridged', 'c-repeater', 'c-wds', 'c-mesh'],
      },
    ],
  },
  {
    id: 'frames',
    order: 3,
    titleEn: 'WiFi Frames',
    titleAr: 'إطارات IEEE 802.11',
    file: 'WiFi Frames (1).pptx',
    desc: 'بنية الإطار وحقوله، المسح وBeacon والمصادقة، ثم CSMA/CA وRTS/CTS وNAV وأنواع إطارات البيانات.',
    chapters: [
      {
        id: 'f1',
        title: 'بنية الإطار',
        titleEn: 'Frame Structure',
        lessons: ['f-types', 'f-msdu', 'f-header', 'f-control', 'f-fcs'],
      },
      {
        id: 'f2',
        title: 'إطارات الإدارة',
        titleEn: 'Management Frames',
        lessons: ['f-mgmt', 'f-scanning', 'f-beacon', 'f-ies', 'f-capability', 'f-auth'],
      },
      {
        id: 'f3',
        title: 'التحكم بالوسط والبيانات',
        titleEn: 'Medium Access & Data',
        lessons: ['f-csma', 'f-rts', 'f-nav', 'f-fragment', 'f-data'],
      },
    ],
  },
]
export const courseById = Object.fromEntries(COURSES.map(c => [c.id, c])) as Record<CourseId, Course>
