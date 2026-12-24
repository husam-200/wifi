import { NavLink, Navigate, useParams } from 'react-router-dom'
import { Page } from '../components/ui'
import { DomainsLab, InterferenceLab, SignalLab, SnrLab } from '../labs/Waves'
import { CoverageLab, PropagationLab } from '../labs/Propagation'
import ChannelsLab from '../labs/Channels'
import TopologyLab from '../labs/Topology'
import ProtocolsLab from '../labs/Protocols'

const T: [string, string, string, React.ComponentType][] = [
  ['signal', 'الموجة', 'غيّر التردد والسعة والطور وراقب الموجة والقيم المحسوبة.', SignalLab],
  ['domains', 'الزمن والتردد', 'ركّب إشارة من ثلاثة ترددات وشاهد طيفها.', DomainsLab],
  ['interference', 'التداخل', 'اجمع موجتين وغيّر فرق الطور بينهما.', InterferenceLab],
  ['snr', 'القوة والجودة', 'افصل بين قوة الإشارة RSSI وجودتها SNR.', SnrLab],
  ['propagation', 'انتشار الموجات', 'فقد المسار والحوائط والانعكاسات.', PropagationLab],
  ['coverage', 'التغطية', 'قارن مدى 2.4 GHz و5 GHz ومعدل البيانات مع البعد.', CoverageLab],
  ['channels', 'تخطيط القنوات', 'حرّك نقاط الوصول واختر قنواتها، ثم حل التحديات.', ChannelsLab],
  ['topology', 'الطوبولوجيا', 'تتبع مسار البيانات في BSS وESS وأوضاع التشغيل وMesh.', TopologyLab],
  ['protocols', 'البروتوكولات', 'شغّل تبادل الإطارات خطوة بخطوة.', ProtocolsLab],
]
export default function Lab() {
  const { tab = 'signal' } = useParams(),
    t = T.find(x => x[0] === tab)
  if (!t) return <Navigate to="/lab/signal" replace />
  const C = t[3]
  return (
    <Page title={t[1]} sub={t[2]}>
      <nav aria-label="محاكيات المختبر" className="mb-5 flex gap-1 overflow-x-auto border-b border-line">
        {T.map(([id, l]) => (
          <NavLink
            key={id}
            ref={el => {
              // Keep the current lab visible in the tab strip on phones.
              if (el && id === tab && el.parentElement!.scrollWidth > el.parentElement!.clientWidth) {
                const box = el.parentElement!.getBoundingClientRect()
                const r = el.getBoundingClientRect()
                if (r.left < box.left || r.right > box.right) el.parentElement!.scrollLeft += r.left - box.left - 60
              }
            }}
            to={`/lab/${id}`}
            className={`-mb-px shrink-0 border-b-2 px-3 py-2.5 text-sm font-semibold ${id === tab ? 'border-blue text-bluet' : 'border-transparent text-muted hover:text-text'}`}
          >
            {l}
          </NavLink>
        ))}
      </nav>
      <C key={tab} />
    </Page>
  )
}
