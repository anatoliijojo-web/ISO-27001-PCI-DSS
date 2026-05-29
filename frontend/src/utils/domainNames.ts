/**
 * Ukrainian translations for all 32 domain codes.
 * Keys = domain.code from DB (domain_key in seed JSON).
 * If a code is not found, domainDisplayName() falls back to the English name only.
 */
const DOMAIN_UA: Record<string, string> = {
  ACCESS_CONTROL:                               'Контроль доступу',
  ACCESS_CONTROL_AND_AUTHENTICATION:            'Контроль доступу та автентифікація',
  ACCOUNT_DATA_PROTECTION:                      'Захист даних рахунків',
  ASSET_AND_INFORMATION_MANAGEMENT:             'Управління активами та інформацією',
  AUTHENTICATION_AND_IDENTITY_MANAGEMENT:       'Автентифікація та управління ідентичностями',
  AWARENESS_ROLES_AND_RESPONSIBILITY:           'Обізнаність, ролі та відповідальність',
  BUSINESS_CONTINUITY_AND_RESILIENCE:           'Безперервність бізнесу та стійкість',
  DATA_PROTECTION_AND_CRYPTOGRAPHY:             'Захист даних і криптографія',
  DOCUMENTATION_AND_INTERNAL_AUDIT:             'Документація та внутрішній аудит',
  ENDPOINT_AND_DEVICE_SECURITY:                 'Безпека кінцевих пристроїв',
  GOVERNANCE_AND_ISMS:                          'Управління та СУІБ',
  HUMAN_RESOURCE_SECURITY:                      'Безпека персоналу',
  INCIDENT_RESPONSE_AND_CORRECTIVE_ACTIONS:     'Реагування на інциденти та коригувальні дії',
  LEGAL_COMPLIANCE_AND_PRIVACY:                 'Правова відповідність і конфіденційність',
  LOGGING_AND_MONITORING:                       'Журналювання та моніторинг',
  LOGGING_MONITORING_AND_RESILIENCE:            'Журналювання, моніторинг та стійкість',
  MALWARE_AND_SYSTEM_PROTECTION:                'Захист від шкідливого ПЗ та захист систем',
  NETWORK_AND_INFRASTRUCTURE_SECURITY:          'Безпека мережі та інфраструктури',
  NETWORK_SECURITY_CONTROLS:                    'Контролі мережевої безпеки',
  OPERATIONS_SECURITY:                          'Безпека операцій',
  PCI_GOVERNANCE_AND_RISK_MANAGEMENT:           'Управління PCI та ризиками',
  PHYSICAL_AND_ENVIRONMENTAL_SECURITY:          'Фізична та екологічна безпека',
  PHYSICAL_SECURITY_OF_CDE:                     'Фізична безпека CDE',
  RISK_MANAGEMENT:                              'Управління ризиками',
  SCOPE_AND_CONTEXT:                            'Сфера застосування та контекст',
  SECURE_CONFIGURATION_MANAGEMENT:              'Управління безпечною конфігурацією',
  SECURE_DEVELOPMENT_AND_CHANGE_MANAGEMENT:     'Безпечна розробка та управління змінами',
  SECURE_SOFTWARE_AND_CHANGE_MANAGEMENT:        'Безпечне ПЗ та управління змінами',
  SECURITY_TESTING_AND_VULNERABILITY_MANAGEMENT:'Тестування безпеки та управління вразливостями',
  SUPPLIER_AND_THIRD_PARTY_MANAGEMENT:          'Управління постачальниками та третіми сторонами',
  THIRD_PARTY_AND_SERVICE_PROVIDER_MANAGEMENT:  'Управління третіми сторонами та постачальниками послуг',
  TRANSMISSION_SECURITY:                        'Безпека передавання даних',
}

/**
 * Returns "English Name (Українська назва)" when translation is available,
 * or just "English Name" otherwise — never throws.
 */
export function domainDisplayName(code: string, name: string): string {
  const ua = DOMAIN_UA[code]
  return ua ? `${name} (${ua})` : name
}
