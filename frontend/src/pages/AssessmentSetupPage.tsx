import { useState, FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import type { AssessmentType, OrganizationType, ProfileData } from '../types'
import { createSession } from '../api/client'
import { assessmentTypeLabel, organizationTypeLabel } from '../utils/formatters'

const ASSESSMENT_TYPES: AssessmentType[] = ['ISO27001', 'PCI_DSS', 'COMBINED']
const ORG_TYPES: OrganizationType[]      = [
  'small_business', 'medium_organization', 'ecommerce',
  'fintech', 'service_provider', 'educational_demo',
]

interface ProfileField {
  key: keyof ProfileData
  label: string
  hint: string
  type: 'yn' | 'ynu'
}

const PROFILE_FIELDS: ProfileField[] = [
  { key: 'stores_pan',          label: 'Зберігання PAN (номерів платіжних карток)',  hint: 'Чи зберігає організація повні номери платіжних карток?',     type: 'ynu' },
  { key: 'processes_chd',       label: 'Обробка CHD (даних утримувача картки)',       hint: 'Чи обробляє організація дані утримувача картки?',            type: 'ynu' },
  { key: 'has_cde',             label: 'Наявність CDE (середовища даних карток)',     hint: 'Чи є виділене середовище для обробки платіжних даних?',      type: 'ynu' },
  { key: 'uses_tpsp',           label: 'Використання сторонніх TPSP',                hint: 'Чи залучаються сторонні постачальники послуг безпеки?',       type: 'yn'  },
  { key: 'cloud_environment',   label: 'Хмарне середовище',                          hint: 'Чи використовуються хмарні сервіси (AWS, Azure, GCP тощо)?', type: 'yn'  },
  { key: 'software_development',label: 'Власна розробка ПЗ',                         hint: 'Чи займається організація розробкою або підтримкою ПЗ?',     type: 'yn'  },
  { key: 'ecommerce_payment',   label: 'Платежі через інтернет (e-commerce)',         hint: 'Чи приймаються онлайн-платежі через сайт/застосунок?',       type: 'yn'  },
  { key: 'physical_media',      label: 'Фізичні носії з даними карток',              hint: 'Чи використовуються паперові або фізичні носії для CHD?',    type: 'yn'  },
  { key: 'remote_admin_access', label: 'Віддалений адміністративний доступ',          hint: 'Чи є VPN/RDP/SSH-доступ до систем ззовні?',                 type: 'yn'  },
  { key: 'network_segmentation',label: 'Сегментація мережі',                          hint: 'Чи застосовується ізоляція CDE або сегментація мережі?',    type: 'ynu' },
]

const defaultProfile: ProfileData = {
  stores_pan: 'unknown', processes_chd: 'unknown', has_cde: 'unknown',
  uses_tpsp: 'no', cloud_environment: 'no', software_development: 'no',
  ecommerce_payment: 'no', physical_media: 'no', remote_admin_access: 'no',
  network_segmentation: 'unknown',
}

function RadioInline({
  name, options, value, onChange,
}: {
  name: string
  options: { v: string; l: string }[]
  value: string
  onChange: (v: string) => void
}) {
  return (
    <div className="radio-inline">
      {options.map(o => (
        <label key={o.v} className={value === o.v ? 'checked' : ''}>
          <input type="radio" name={name} value={o.v}
            checked={value === o.v} onChange={() => onChange(o.v)} />
          {o.l}
        </label>
      ))}
    </div>
  )
}

export default function AssessmentSetupPage() {
  const navigate = useNavigate()

  const [title, setTitle]           = useState('Оцінювання ' + new Date().toLocaleDateString('uk-UA'))
  const [aType, setAType]           = useState<AssessmentType>('COMBINED')
  const [orgType, setOrgType]       = useState<OrganizationType>('educational_demo')
  const [profile, setProfile]       = useState<ProfileData>(defaultProfile)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError]           = useState<string | null>(null)

  const setProfileField = (key: keyof ProfileData, value: string) =>
    setProfile(prev => ({ ...prev, [key]: value }))

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) { setError('Введіть назву оцінювання'); return }
    setSubmitting(true)
    setError(null)
    try {
      const session = await createSession({ title: title.trim(), assessment_type: aType, organization_type: orgType, profile })
      navigate(`/sessions/${session.id}/domains`)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Помилка при створенні сесії')
    } finally {
      setSubmitting(false)
    }
  }

  const ynOpts  = [{ v: 'yes', l: 'Так' }, { v: 'no', l: 'Ні' }]
  const ynuOpts = [{ v: 'yes', l: 'Так' }, { v: 'no', l: 'Ні' }, { v: 'unknown', l: 'Невідомо' }]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Нове оцінювання</h1>
        <p className="page-subtitle">
          Налаштуйте параметри та профіль організації для адаптації анкети
        </p>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <form className="setup-form" onSubmit={handleSubmit}>
        {/* Section 1: Basic info */}
        <div className="form-section card" style={{ marginBottom: 24 }}>
          <div className="form-section-title">1. Основні параметри</div>

          <div className="form-group">
            <label className="form-label">Назва оцінювання *</label>
            <input className="form-control" type="text" value={title}
              onChange={e => setTitle(e.target.value)} placeholder="Наприклад: Оцінка ТОВ «Компанія» 2025" />
          </div>

          <div className="form-group">
            <label className="form-label">Стандарт оцінювання</label>
            <RadioInline name="atype" value={aType} onChange={v => setAType(v as AssessmentType)}
              options={ASSESSMENT_TYPES.map(t => ({ v: t, l: assessmentTypeLabel(t) }))} />
            <p className="form-hint">
              ISO 27001 — лише ISO-питання · PCI DSS — лише PCI-питання · Комбінований — всі 98 питань
            </p>
          </div>

          <div className="form-group">
            <label className="form-label">Тип організації</label>
            <select className="form-control" value={orgType}
              onChange={e => setOrgType(e.target.value as OrganizationType)}>
              {ORG_TYPES.map(t => (
                <option key={t} value={t}>{organizationTypeLabel(t)}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Section 2: Profile */}
        <div className="form-section card" style={{ marginBottom: 24 }}>
          <div className="form-section-title">2. Профіль організації</div>
          <p className="text-sm text-muted" style={{ marginBottom: 20 }}>
            Відповіді визначають застосовність питань. Якщо точно невідомо — оберіть «Невідомо»,
            система позначить такі питання для перевірки.
          </p>

          <div className="profile-grid">
            {PROFILE_FIELDS.map(f => (
              <div className="form-group" key={f.key}>
                <label className="form-label">{f.label}</label>
                <p className="form-hint" style={{ marginBottom: 6 }}>{f.hint}</p>
                <RadioInline
                  name={f.key}
                  value={profile[f.key]}
                  onChange={v => setProfileField(f.key, v)}
                  options={f.type === 'yn' ? ynOpts : ynuOpts}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="action-bar">
          <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
            {submitting ? '⏳ Створення…' : '✅ Створити оцінювання'}
          </button>
          <span className="text-sm text-muted">
            Буде сформований перелік відповідних питань на основі профілю
          </span>
        </div>
      </form>
    </div>
  )
}
