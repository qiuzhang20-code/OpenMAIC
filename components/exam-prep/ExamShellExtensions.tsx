'use client';

import type { ReactNode } from 'react';
import { GraduationCap } from 'lucide-react';
import { WorkbenchShellExtensionsProvider } from '@/lib/workbench/shell-extensions';
import { ExamPrepStudio } from './ExamPrepStudio';

/**
 * 通过 OpenMAIC 官方扩展槽将「建工考证中心」无缝挂载到 Workspace 侧边栏，
 * 同时保持上游 Workspace Shell 零侵入。
 */
export function ExamShellExtensions({ children }: { children: ReactNode }) {
  return (
    <WorkbenchShellExtensionsProvider
      value={{
        navItems: [
          {
            id: 'exam-prep',
            label: '建工考证中心',
            icon: GraduationCap,
            tag: '造价/监理',
            render: () => <ExamPrepStudio embedded />,
          },
        ],
      }}
    >
      {children}
    </WorkbenchShellExtensionsProvider>
  );
}
