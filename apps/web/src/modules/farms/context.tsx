'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { Capability, FarmContext, Permission, PermissionModule } from '@kit/shared';

const Ctx = createContext<FarmContext | null>(null);

export function FarmProvider({ value, children }: { value: FarmContext; children: ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** The current farm workspace (only inside /farms/[farm]). */
export function useFarm(): FarmContext {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useFarm() must be used inside a farm workspace');
  return ctx;
}

/** The farm workspace, or null outside one (e.g. admin pages). */
export function useOptionalFarm(): FarmContext | null {
  return useContext(Ctx);
}

export function useCan(permission: Permission): boolean {
  return useFarm().membership.permissions.includes(permission);
}

/**
 * Is the module usable on this farm: in the plan, switched on, and the modules
 * it needs are on too. Optional links to a module that is off are hidden.
 */
export function useModuleOn(module: PermissionModule): boolean {
  return useFarm().modules[module] === 'enabled';
}

export function useHasCapability(capability: Capability): boolean {
  return useFarm().capabilities.includes(capability);
}
