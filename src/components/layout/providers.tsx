'use client';

import React from 'react';
import { ActiveThemeProvider } from '../themes/active-theme';
import { AuthProvider } from './auth-provider';
import QueryProvider from './query-provider';

/**
 * App providers. Auth is shared so dashboard chrome only hits /api/auth/me once.
 */
export default function Providers({
  activeThemeValue,
  children
}: {
  activeThemeValue: string;
  children: React.ReactNode;
}) {
  return (
    <ActiveThemeProvider initialTheme={activeThemeValue}>
      <QueryProvider>
        <AuthProvider>{children}</AuthProvider>
      </QueryProvider>
    </ActiveThemeProvider>
  );
}
