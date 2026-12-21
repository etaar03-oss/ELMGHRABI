import React from 'react';
import { AddonsCommerceHrCrmPage } from './AddonsCommerceHrCrmPage';
import { AddonsOpsTechPage } from './AddonsOpsTechPage';
import { DigitalMenuPage } from './DigitalMenuPage';
import { BookingsPage } from './BookingsPage';
import { HrPayrollPage } from './HrPayrollPage';
import { HotelsTourismPage } from './HotelsTourismPage';
import { TasksAndProjectsPage } from './TasksAndProjectsPage';
import { RepairMaintenancePage } from './RepairMaintenancePage';
import { StoreDashboardPage } from './StoreDashboardPage';
import { ManufacturingPage } from './ManufacturingPage';
import { GymPage } from './GymPage';
import { RealEstatePage } from './RealEstatePage';
import { SolarEnergyPage } from './SolarEnergyPage';
import { SalonBeautyPage } from './SalonBeautyPage';
import { AssetsManagementModule } from '../components/AssetsManagementModule';

const COMMERCE_HR_CRM = new Set(['multi-currency', 'crm']);

export function AddonModulesPage({ moduleId, onSelectTab }) {
  if (moduleId === 'ecommerce') return <StoreDashboardPage onSelectTab={onSelectTab} />;
  if (moduleId === 'emenu') return <DigitalMenuPage />;
  if (moduleId === 'bookings') return <BookingsPage />;
  if (moduleId === 'hr') return <HrPayrollPage />;
  if (moduleId === 'hotels') return <HotelsTourismPage />;
  if (moduleId === 'tasks') return <TasksAndProjectsPage mode="tasks" />;
  if (moduleId === 'projects') return <TasksAndProjectsPage mode="projects" />;
  if (moduleId === 'maintenance') return <RepairMaintenancePage onSelectTab={onSelectTab} />;
  if (moduleId === 'manufacturing') return <ManufacturingPage />;
  if (moduleId === 'gym') return <GymPage />;
  if (moduleId === 'realestate') return <RealEstatePage initialView="realestate-dashboard" onSelectTab={onSelectTab} />;
  if (moduleId === 'solar') return <SolarEnergyPage initialView="solar-dashboard" onSelectTab={onSelectTab} />;
  if (moduleId === 'salons') return <SalonBeautyPage initialView="salon-dashboard" onSelectTab={onSelectTab} />;
  if (moduleId === 'assets') return <AssetsManagementModule />;
  if (COMMERCE_HR_CRM.has(moduleId)) {
    return <AddonsCommerceHrCrmPage moduleId={moduleId} />;
  }
  return <AddonsOpsTechPage moduleId={moduleId} />;
}
