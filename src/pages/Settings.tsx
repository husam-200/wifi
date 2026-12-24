import { useState } from 'react'
import { Download, FileUp, Trash2 } from 'lucide-react'
import { Card, Modal, Note, Page, Seg, download } from '../components/ui'
import { dayKey, getState, initial, sanitize, setSettings, setState, useStore, type State } from '../lib/store'

export default function Settings() {
  const s = useStore(x => x.settings),
    [msg, setMsg] = useState<{ t: string; bad?: boolean } | null>(null),
    [ask, setAsk] = useState<State | null>(null),
    [reset, setReset] = useState(false)
  const imp = async (f?: File) => {
    if (!f) return
    try {
      setAsk(sanitize(JSON.parse(await f.text())))
      setMsg(null)
    } catch (e) {
      setMsg({ bad: true, t: e instanceof SyntaxError ? 'الملف ليس JSON صالحًا.' : (e as Error).message })
    }
  }
  return (
    <Page title="الإعدادات">
      <div className="max-w-2xl space-y-5">
        {msg && <Note tone={msg.bad ? 'err' : 'ok'}>{msg.t}</Note>}
        <Card className="space-y-5">
          <h2>العرض</h2>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold">اسمك (اختياري)</span>
            <input
              className="inp max-w-sm"
              value={s.name}
              maxLength={60}
              onChange={e => setSettings({ name: e.target.value })}
            />
          </label>
          <div>
            <p className="mb-1.5 text-sm font-semibold">المظهر</p>
            <Seg
              label="المظهر"
              value={s.theme}
              onChange={theme => setSettings({ theme })}
              items={[
                { id: 'dark', label: 'داكن' },
                { id: 'light', label: 'فاتح' },
              ]}
            />
          </div>
          <div>
            <p className="mb-1.5 text-sm font-semibold">حجم الخط</p>
            <Seg
              label="حجم الخط"
              value={String(s.fontScale)}
              onChange={v => setSettings({ fontScale: Number(v) })}
              items={[
                { id: '0.9', label: 'صغير' },
                { id: '1', label: 'عادي' },
                { id: '1.15', label: 'كبير' },
                { id: '1.3', label: 'كبير جدًا' },
              ]}
            />
          </div>
          <label className="flex items-center gap-3">
            <input type="checkbox" checked={s.motion} onChange={e => setSettings({ motion: e.target.checked })} />
            تفعيل الحركة في الواجهة والمحاكيات
          </label>
        </Card>
        <Card className="space-y-4">
          <h2>بياناتك</h2>
          <p className="text-muted">
            تُحفظ في هذا المتصفح فقط. صدّر نسخة احتياطية قبل مسح بيانات المتصفح أو للانتقال إلى جهاز آخر.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              className="btn btn-p"
              onClick={() => {
                download(`wifi-academy-${dayKey()}.json`, JSON.stringify(getState(), null, 2), 'application/json')
                setMsg({ t: 'صُدّرت النسخة الاحتياطية.' })
              }}
            >
              <Download size={17} />
              تصدير
            </button>
            <label className="btn cursor-pointer">
              <FileUp size={17} />
              استيراد
              <input
                type="file"
                accept="application/json,.json"
                className="sr-only"
                onChange={e => {
                  void imp(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
            </label>
            <button className="btn !text-errt" onClick={() => setReset(true)}>
              <Trash2 size={17} />
              مسح كل البيانات
            </button>
          </div>
        </Card>
        <Card className="space-y-2">
          <h2>عن المحتوى</h2>
          <p>
            أُعد المحتوى من ثلاثة ملفات للدكتور عدنان حيدر: <bdi>WiFi Principles</bdi> و<bdi>WiFi Concepts</bdi> و
            <bdi>WiFi Frames</bdi>. كل معلومة عليها وسم يبيّن هل هي من المحاضرة أم شرح أم إضافة.
          </p>
          <p>
            الأسئلة والحلول والعينات المصطنعة من إعداد المنصة. المحاكيات تعليمية ومبسطة، ومسافات التغطية تقديرية.
            القنوات والقدرات المسموحة تختلف بحسب الدولة.
          </p>
        </Card>
      </div>
      {ask && (
        <Modal title="استيراد النسخة" onClose={() => setAsk(null)}>
          <p>
            تحتوي على {Object.keys(ask.done).length} درسًا مكتملًا و{ask.attempts.length} محاولة اختبار و
            {ask.notes.length} ملاحظة. ستحل محل بياناتك الحالية.
          </p>
          <div className="mt-4 flex gap-2">
            <button
              className="btn btn-p"
              onClick={() => {
                const v = ask
                setState(() => v)
                setAsk(null)
                setMsg({ t: 'تم الاستيراد.' })
              }}
            >
              استبدل بياناتي
            </button>
            <button className="btn" onClick={() => setAsk(null)}>
              إلغاء
            </button>
          </div>
        </Modal>
      )}
      {reset && (
        <Modal title="مسح كل البيانات" onClose={() => setReset(false)}>
          <p>يحذف هذا تقدمك وملاحظاتك ودرجاتك من هذا المتصفح نهائيًا. صدّر نسخة أولًا إن أردت الاحتفاظ بها.</p>
          <div className="mt-4 flex gap-2">
            <button
              className="btn !bg-err/20 !text-errt"
              onClick={() => {
                setState(() => initial())
                setReset(false)
                setMsg({ t: 'مُسحت البيانات.' })
              }}
            >
              احذف نهائيًا
            </button>
            <button className="btn" onClick={() => setReset(false)}>
              إلغاء
            </button>
          </div>
        </Modal>
      )}
    </Page>
  )
}
