import React from 'react';
import { AddonsCommerceHrCrmPage } from './AddonsCommerceHrCrmPage';
import { AddonsOpsTechPage } from './AddonsOpsTechPage';

const COMMERCE_HR_CRM = new Set(['ecommerce', 'multi-currency', 'emenu', 'hr', 'crm']);

export function AddonModulesPage({ moduleId }) {
  if (COMMERCE_HR_CRM.has(moduleId)) {
    return <AddonsCommerceHrCrmPage moduleId={moduleId} />;
  }
  return <AddonsOpsTechPage moduleId={moduleId} />;
}
