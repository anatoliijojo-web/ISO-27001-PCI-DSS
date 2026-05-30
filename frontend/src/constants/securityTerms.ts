// ── Single source of truth for security/compliance terminology ────────────────
// Used by:
//   • translateSecurityTerms() in utils/translateTerms.ts  (in-text translation)
//   • GlossaryPage.tsx                                      (reference page)

export type GlossaryCategory =
  | 'PCI DSS'
  | 'ISO 27001'
  | 'Технічний'
  | 'Методологічний'
  | 'Загальний'

export interface GlossaryEntry {
  term: string           // English term / abbreviation / Ukrainian term
  full?: string          // Full English expansion (for abbreviations)
  uk: string             // Ukrainian translation or explanation
  category: GlossaryCategory
  translateInText?: boolean  // Automatically translate when rendering user-facing texts
  caseExact?: boolean        // true = case-sensitive match (safe for acronyms like PAN, MFA)
}

export const GLOSSARY: GlossaryEntry[] = [

  // ── Standards & organisations ─────────────────────────────────────────────
  {
    term: 'ISO/IEC 27001:2022',
    uk: 'Міжнародний стандарт, що встановлює вимоги до системи управління інформаційною безпекою (СУІБ)',
    category: 'ISO 27001',
  },
  {
    term: 'ISO/IEC 27002:2022',
    uk: 'Міжнародний стандарт, що містить каталог засобів контролю інформаційної безпеки та настанови щодо їх реалізації',
    category: 'ISO 27001',
  },
  {
    term: 'ISO/IEC 27005:2022',
    uk: 'Міжнародний стандарт, що визначає підходи до управління ризиками інформаційної безпеки',
    category: 'ISO 27001',
  },
  {
    term: 'PCI DSS',
    full: 'Payment Card Industry Data Security Standard',
    uk: 'Стандарт безпеки даних індустрії платіжних карток',
    category: 'PCI DSS',
  },
  {
    term: 'PCI DSS v4.0.1',
    uk: 'Актуальна версія стандарту PCI DSS, що встановлює вимоги до захисту даних платіжних карток',
    category: 'PCI DSS',
  },

  // ── Ukrainian acronyms (display only, no in-text translation) ────────────
  {
    term: 'СУІБ',
    uk: 'Система управління інформаційною безпекою',
    category: 'ISO 27001',
  },
  {
    term: 'ІБ',
    uk: 'Інформаційна безпека',
    category: 'Загальний',
  },
  {
    term: 'ІТ',
    uk: 'Інформаційні технології',
    category: 'Загальний',
  },
  {
    term: 'ПЗ',
    uk: 'Програмне забезпечення',
    category: 'Загальний',
  },

  // ── PCI DSS payment data acronyms (case-exact) ────────────────────────────
  {
    term: 'PAN',
    full: 'Primary Account Number',
    uk: 'основний номер рахунку платіжної картки',
    category: 'PCI DSS',
    translateInText: true,
    caseExact: true,
  },
  {
    term: 'CHD',
    full: 'Cardholder Data',
    uk: 'дані власника платіжної картки',
    category: 'PCI DSS',
    translateInText: true,
    caseExact: true,
  },
  {
    term: 'SAD',
    full: 'Sensitive Authentication Data',
    uk: 'чутливі автентифікаційні дані',
    category: 'PCI DSS',
    translateInText: true,
    caseExact: true,
  },
  {
    term: 'CDE',
    full: 'Cardholder Data Environment',
    uk: 'середовище даних власників платіжних карток',
    category: 'PCI DSS',
    translateInText: true,
    caseExact: true,
  },
  {
    term: 'PIN',
    full: 'Personal Identification Number',
    uk: 'персональний ідентифікаційний номер',
    category: 'PCI DSS',
    translateInText: true,
    caseExact: true,
  },
  {
    term: 'TPSP',
    full: 'Third-Party Service Provider',
    uk: 'сторонній постачальник послуг',
    category: 'PCI DSS',
    translateInText: true,
    caseExact: true,
  },

  // ── Security role / framework acronyms (case-exact) ──────────────────────
  {
    term: 'MFA',
    full: 'Multi-Factor Authentication',
    uk: 'багатофакторна автентифікація',
    category: 'Технічний',
    translateInText: true,
    caseExact: true,
  },
  {
    term: 'QSA',
    full: 'Qualified Security Assessor',
    uk: 'кваліфікований аудитор PCI DSS',
    category: 'PCI DSS',
    translateInText: true,
    caseExact: true,
  },
  {
    term: 'CISO',
    full: 'Chief Information Security Officer',
    uk: 'керівник або відповідальна особа з інформаційної безпеки',
    category: 'Загальний',
    translateInText: true,
    caseExact: true,
  },
  {
    term: 'SIEM',
    full: 'Security Information and Event Management',
    uk: 'система управління інформацією та подіями безпеки',
    category: 'Технічний',
    translateInText: true,
    caseExact: true,
  },
  {
    term: 'IAM',
    full: 'Identity and Access Management',
    uk: 'система управління ідентифікацією та доступом',
    category: 'Технічний',
    translateInText: true,
    caseExact: true,
  },
  {
    term: 'EDR',
    full: 'Endpoint Detection and Response',
    uk: 'система виявлення та реагування на загрози на кінцевих пристроях',
    category: 'Технічний',
    translateInText: true,
    caseExact: true,
  },
  {
    term: 'RACI',
    full: 'Responsible, Accountable, Consulted, Informed',
    uk: 'матриця розподілу відповідальності',
    category: 'Методологічний',
    translateInText: true,
    caseExact: true,
  },
  {
    term: 'TRA',
    full: 'Targeted Risk Analysis',
    uk: 'цільовий аналіз ризику',
    category: 'Методологічний',
    translateInText: true,
    caseExact: true,
  },

  // ── Multi-word phrases (case-insensitive, longest first) ─────────────────
  {
    term: 'internal/external penetration testing',
    uk: 'внутрішнє/зовнішнє тестування на проникнення',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'unauthorized payment page changes',
    uk: 'несанкціоновані зміни платіжної сторінки',
    category: 'PCI DSS',
    translateInText: true,
  },
  {
    term: 'Cardholder Data Environment',
    uk: 'середовище даних власників платіжних карток',
    category: 'PCI DSS',
    translateInText: true,
  },
  {
    term: 'sensitive authentication data',
    uk: 'чутливі автентифікаційні дані',
    category: 'PCI DSS',
    translateInText: true,
  },
  {
    term: 'Primary Account Number',
    uk: 'основний номер рахунку платіжної картки',
    category: 'PCI DSS',
    translateInText: true,
  },
  {
    term: 'network security controls',
    uk: 'контролі мережевої безпеки',
    category: 'PCI DSS',
    translateInText: true,
  },
  {
    term: 'end-user messaging technologies',
    uk: 'технології обміну повідомленнями кінцевих користувачів',
    category: 'PCI DSS',
    translateInText: true,
  },
  {
    term: 'Question-based assessment',
    uk: 'оцінювання на основі контрольних питань',
    category: 'Методологічний',
    translateInText: true,
  },
  {
    term: 'unexpected file changes',
    uk: 'неочікувані зміни файлів',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'compensating controls',
    uk: 'компенсуючі заходи контролю',
    category: 'Методологічний',
    translateInText: true,
  },
  {
    term: 'payment page changes',
    uk: 'зміни платіжної сторінки',
    category: 'PCI DSS',
    translateInText: true,
  },
  {
    term: 'vulnerability management',
    uk: 'управління вразливостями',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'open/public networks',
    uk: 'відкриті/публічні мережі',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'trusted keys/certificates',
    uk: 'довірені ключі/сертифікати',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'Defined Approach',
    uk: 'визначений підхід PCI DSS',
    category: 'PCI DSS',
    translateInText: true,
  },
  {
    term: 'Customized Approach',
    uk: 'індивідуальний підхід PCI DSS',
    category: 'PCI DSS',
    translateInText: true,
  },
  {
    term: 'risk-based approach',
    uk: 'ризик-орієнтований підхід',
    category: 'Методологічний',
    translateInText: true,
  },
  {
    term: 'exploitable vulnerabilities',
    uk: 'вразливості, що можна експлуатувати',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'network segmentation',
    uk: 'сегментація мережі',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'strong cryptography',
    uk: 'стійка криптографія',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'penetration testing',
    uk: 'тестування на проникнення',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'penetration tests',
    uk: 'тестування на проникнення',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'vulnerability scanning',
    uk: 'сканування вразливостей',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'vulnerability scans',
    uk: 'сканування вразливостей',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'network intrusions',
    uk: 'мережеві вторгнення',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'security testing',
    uk: 'тестування безпеки',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'service providers',
    uk: 'постачальники послуг',
    category: 'Загальний',
    translateInText: true,
  },
  {
    term: 'remediation steps',
    uk: 'кроки з усунення',
    category: 'Методологічний',
    translateInText: true,
  },
  {
    term: 'cardholder data',
    uk: 'дані власника платіжної картки',
    category: 'PCI DSS',
    translateInText: true,
  },
  {
    term: 'patch management',
    uk: 'управління оновленнями безпеки',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'secure configuration',
    uk: 'безпечна конфігурація',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'incident response',
    uk: 'реагування на інциденти',
    category: 'Методологічний',
    translateInText: true,
  },
  {
    term: 'service provider',
    uk: 'постачальник послуг',
    category: 'Загальний',
    translateInText: true,
  },
  {
    term: 'third parties',
    uk: 'треті сторони',
    category: 'Загальний',
    translateInText: true,
  },
  {
    term: 'payment scripts',
    uk: 'платіжні скрипти',
    category: 'PCI DSS',
    translateInText: true,
  },
  {
    term: 'payment pages',
    uk: 'платіжні сторінки',
    category: 'PCI DSS',
    translateInText: true,
  },
  {
    term: 'access control',
    uk: 'контроль доступу',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'key management',
    uk: 'управління ключами',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'risk treatment',
    uk: 'оброблення ризиків',
    category: 'Методологічний',
    translateInText: true,
  },
  {
    term: 'account data',
    uk: 'дані платіжного рахунку',
    category: 'PCI DSS',
    translateInText: true,
  },
  {
    term: 'residual risk',
    uk: 'залишковий ризик',
    category: 'Методологічний',
    translateInText: true,
  },
  {
    term: 'third-party',
    uk: 'третя сторона',
    category: 'Загальний',
    translateInText: true,
  },
  {
    term: 'payment page',
    uk: 'платіжна сторінка',
    category: 'PCI DSS',
    translateInText: true,
  },
  {
    term: 'audit logs',
    uk: 'журнали аудиту',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'audit log',
    uk: 'журнал аудиту',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'log review',
    uk: 'перегляд журналів',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'open networks',
    uk: 'відкриті мережі',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'public networks',
    uk: 'публічні мережі',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'trusted keys',
    uk: 'довірені ключі',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'trusted certificates',
    uk: 'довірені сертифікати',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'file changes',
    uk: 'зміни файлів',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'network intrusion',
    uk: 'мережеве вторгнення',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'penetration test',
    uk: 'тестування на проникнення',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'vulnerability scan',
    uk: 'сканування вразливостей',
    category: 'Технічний',
    translateInText: true,
  },

  // ── Single-word terms (case-insensitive, plurals before singulars) ─────────
  {
    term: 'Requirement',
    uk: 'вимога стандарту',
    category: 'Методологічний',
    translateInText: true,
  },
  {
    term: 'vulnerabilities',
    uk: 'вразливості',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'authentication',
    uk: 'автентифікація',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'monitoring',
    uk: 'моніторинг',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'encryption',
    uk: 'шифрування',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'inventory',
    uk: 'реєстр',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'endpoints',
    uk: 'кінцеві пристрої',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'endpoint',
    uk: 'кінцевий пристрій',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'logging',
    uk: 'журналювання',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'malware',
    uk: 'шкідливе програмне забезпечення',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'phishing',
    uk: 'фішинг',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'backups',
    uk: 'резервні копії',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'backup',
    uk: 'резервне копіювання',
    category: 'Технічний',
    translateInText: true,
  },
  {
    term: 'remediation',
    uk: 'усунення',
    category: 'Методологічний',
    translateInText: true,
  },
  {
    term: 'controls',
    uk: 'засоби контролю',
    category: 'Методологічний',
    translateInText: true,
  },
  {
    term: 'control',
    uk: 'засіб контролю',
    category: 'Методологічний',
    translateInText: true,
  },
  {
    term: 'gaps',
    uk: 'прогалини відповідності',
    category: 'Методологічний',
    translateInText: true,
  },
  {
    term: 'gap',
    uk: 'прогалина відповідності',
    category: 'Методологічний',
    translateInText: true,
  },
  {
    term: 'scope',
    uk: 'область застосування вимог стандарту або межі оцінювання',
    category: 'Методологічний',
    translateInText: true,
  },

  // ── Ukrainian concept descriptions (glossary-only, no in-text translation) ─
  {
    term: 'Контрольне питання',
    uk: 'Формалізоване питання з фіксованими варіантами відповідей, пов\'язане з конкретною вимогою або групою вимог стандартів',
    category: 'Методологічний',
  },
  {
    term: 'Засіб контролю',
    uk: 'Організаційний, процедурний або технічний захід, спрямований на зменшення ризику або забезпечення відповідності вимогам стандарту',
    category: 'Методологічний',
  },
  {
    term: 'Домен оцінювання',
    uk: 'Тематична область анкетного оцінювання, що об\'єднує пов\'язані вимоги одного або кількох стандартів',
    category: 'Методологічний',
  },
  {
    term: 'Прогалина відповідності',
    uk: 'Розбіжність між поточним станом засобу контролю та вимогами стандарту',
    category: 'Методологічний',
  },
  {
    term: 'Критична невідповідність',
    uk: 'Невідповідність, яка істотно впливає на виконання вимог стандарту або захист платіжних даних і потребує негайного усунення',
    category: 'Методологічний',
  },
  {
    term: 'Компенсуючі заходи',
    uk: 'Альтернативні або додаткові заходи контролю, що застосовуються, якщо виконання основної вимоги неможливе',
    category: 'Методологічний',
  },
  {
    term: 'Ризик-орієнтований підхід',
    uk: 'Підхід, за якого вибір і пріоритетність заходів безпеки визначаються з урахуванням оцінювання ризиків',
    category: 'Методологічний',
  },
  {
    term: 'Залишковий ризик',
    uk: 'Ризик, що залишається після впровадження або планування заходів оброблення ризику',
    category: 'Методологічний',
  },
]
