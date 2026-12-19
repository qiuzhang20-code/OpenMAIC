import type { Metadata } from 'next';
import { ExamPrepStudio } from '@/components/exam-prep/ExamPrepStudio';

export const metadata: Metadata = {
  title: '建工考证智能备考中心 | OpenMAIC',
  description:
    '面向一级造价工程师、监理工程师与一级建造师的多智能体互动备考平台，支持电子教材库管理、同步课纲一键开课与实务案例踩分点智能批改。',
};

export default function ExamPrepPage() {
  return <ExamPrepStudio />;
}
