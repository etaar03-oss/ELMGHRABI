import React from 'react';
import { AddonsCommerceHrCrmPage } from './AddonsCommerceHrCrmPage';
import { AddonsOpsTechPage } from './AddonsOpsTechPage';
import { DigitalMenuPage } from './DigitalMenuPage';
import { BookingsPage } from './BookingsPage';
import { HrPayrollPage } from './HrPayrollPage';

const COMMERCE_HR_CRM = new Set(['ecommerce', 'multi-currency', 'crm']);

export function AddonModulesPage({ moduleId }) {
  if (moduleId === 'emenu') {
    return <DigitalMenuPage />;
  }
  if (moduleId === 'bookings') {
    return <BookingsPage />;
  }
  if (moduleId === 'hr') {
    return <HrPayrollPage />;
  }
  if (COMMERCE_HR_CRM.has(moduleId)) {
    return <AddonsCommerceHrCrmPage moduleId={moduleId} />;
  }
  return <AddonsOpsTechPage moduleId={moduleId} />;
}
