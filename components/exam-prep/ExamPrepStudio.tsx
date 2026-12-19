'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  BookOpen,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  GraduationCap,
  Layers,
  Loader2,
  Play,
  Sparkles,
  Trash2,
  Upload,
  AlertTriangle,
  XCircle,
  Link2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  EXAM_TRACKS,
  FORMULA_CARDS,
  DAY_COMPARISON_ITEMS,
  CASE_PRACTICE_PRESETS,
  LESSON_MODES,
  buildExamLessonRequirement,
  getExamTrack,
  type ExamChapter,
  type ExamTrackId,
  type LessonModeId,
} from '@/lib/exam-prep/catalog';
import type { ExamMaterialCategory, ExamMaterialRecord } from '@/lib/exam-prep/materials-store';
import type { CaseGradeResponse } from '@/app/api/exam-prep/grade-case/route';
import { requireModelCapabilities } from '@/lib/model-settings/capabilities';
import { startClassicRun } from '@/lib/generation-run-client/start';

type StudioTab = 'syllabus' | 'materials' | 'case-grade' | 'formulas';

const CATEGORY_LABELS: Record<ExamMaterialCategory, string> = {
  textbook: '官方教材',
  standard: '国家规范/法规',
  'past-exam': '历年真题',
  notes: '浓缩讲义/笔记',
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ExamPrepStudio({ embedded = false }: { embedded?: boolean }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<StudioTab>('syllabus');
  const [selectedTrackId, setSelectedTrackId] = useState<ExamTrackId>('cost-engineer');

  const currentTrack = useMemo(() => getExamTrack(selectedTrackId), [selectedTrackId]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    currentTrack.subjects[0].id,
  );

  useEffect(() => {
    if (!currentTrack.subjects.some((s) => s.id === selectedSubjectId)) {
      setSelectedSubjectId(currentTrack.subjects[0].id);
    }
  }, [currentTrack, selectedSubjectId]);

  const currentSubject = useMemo(
    () =>
      currentTrack.subjects.find((s) => s.id === selectedSubjectId) ?? currentTrack.subjects[0],
    [currentTrack, selectedSubjectId],
  );

  const [selectedChapterId, setSelectedChapterId] = useState<string>(
    currentSubject.chapters[0].id,
  );
  useEffect(() => {
    if (!currentSubject.chapters.some((c) => c.id === selectedChapterId)) {
      setSelectedChapterId(currentSubject.chapters[0].id);
    }
  }, [currentSubject, selectedChapterId]);

  const currentChapter: ExamChapter = useMemo(
    () =>
      currentSubject.chapters.find((c) => c.id === selectedChapterId) ??
      currentSubject.chapters[0],
    [currentSubject, selectedChapterId],
  );

  const [lessonMode, setLessonMode] = useState<LessonModeId>('systematic');
  const [customFocus, setCustomFocus] = useState('');
  const [generating, setGenerating] = useState(false);

  const [materials, setMaterials] = useState<ExamMaterialRecord[]>([]);
  const [loadingMaterials, setLoadingMaterials] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadYear, setUploadYear] = useState(String(new Date().getFullYear()));
  const [uploadCategory, setUploadCategory] = useState<ExamMaterialCategory>('textbook');
  const [uploadTitle, setUploadTitle] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchMaterials = useCallback(async () => {
    setLoadingMaterials(true);
    try {
      const res = await fetch('/api/exam-prep/materials', { cache: 'no-store' });
      const data = await res.json();
      if (data?.success && Array.isArray(data.materials)) {
        setMaterials(data.materials);
      }
    } catch {
      // ignore initial error
    } finally {
      setLoadingMaterials(false);
    }
  }, []);

  useEffect(() => {
    void fetchMaterials();
  }, [fetchMaterials]);

  const activeSubjectMaterials = useMemo(
    () =>
      materials.filter(
        (m) => m.active && m.examId === currentTrack.id && m.subjectId === currentSubject.id,
      ),
    [materials, currentTrack.id, currentSubject.id],
  );

  const handleUploadMaterial = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('examId', currentTrack.id);
      fd.append('subjectId', currentSubject.id);
      fd.append('year', uploadYear.trim() || String(new Date().getFullYear()));
      fd.append('category', uploadCategory);
      if (uploadTitle.trim()) fd.append('title', uploadTitle.trim());

      const res = await fetch('/api/exam-prep/materials', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || '上传失败');
      }
      toast.success(`已入库：${data.material.title}（${data.material.year}版）`);
      setUploadTitle('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      await fetchMaterials();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '教材上传失败');
    } finally {
      setUploading(false);
    }
  };

  const handleToggleMaterialActive = async (item: ExamMaterialRecord) => {
    try {
      const res = await fetch('/api/exam-prep/materials', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id, active: !item.active }),
      });
      if (!res.ok) throw new Error('更新状态失败');
      setMaterials((prev) =>
        prev.map((m) => (m.id === item.id ? { ...m, active: !item.active } : m)),
      );
      toast.success(!item.active ? '已设为当前生效版本' : '已停用该版本教材');
    } catch {
      toast.error('更新教材状态失败');
    }
  };

  const handleDeleteMaterial = async (id: string) => {
    try {
      const res = await fetch(`/api/exam-prep/materials?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('删除失败');
      setMaterials((prev) => prev.filter((m) => m.id !== id));
      toast.success('已删除该教材记录');
    } catch {
      toast.error('删除失败');
    }
  };

  const startLesson = async (requirementText: string, interactive: boolean) => {
    setGenerating(true);
    try {
      const capabilities = await requireModelCapabilities();
      if (!capabilities) {
        throw new Error('请先在首页右上角「设置」中配置大模型 API Key');
      }
      const openmaicMaterialIds = activeSubjectMaterials
        .map((m) => m.openmaicMaterialId)
        .filter((id): id is string => Boolean(id));

      const run = await startClassicRun({
        requirement: requirementText,
        materialIds: openmaicMaterialIds,
        interactive,
        taskEngine: false,
        capabilities,
      });
      toast.success('已启动建工多智能体备考课堂生成！');
      router.push(`/generation-preview?run=${encodeURIComponent(run.id)}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '启动课堂生成失败';
      toast.error(msg);
    } finally {
      setGenerating(false);
    }
  };

  const handleStartChapterLesson = async () => {
    const modeMeta = LESSON_MODES.find((m) => m.id === lessonMode) ?? LESSON_MODES[0];
    const combinedExcerpt = activeSubjectMaterials
      .map((m) => (m.excerpt ? `【${m.year}版 ${m.title}】${m.excerpt}` : ''))
      .filter(Boolean)
      .join('\n');

    const requirement = buildExamLessonRequirement({
      track: currentTrack,
      subject: currentSubject,
      chapter: currentChapter,
      mode: lessonMode,
      activeMaterialNames: activeSubjectMaterials.map((m) => `${m.year}版《${m.title}》`),
      activeMaterialYear: activeSubjectMaterials[0]?.year,
      materialExcerpt: combinedExcerpt,
      customFocus,
    });

    await startLesson(requirement, modeMeta.interactive);
  };

  const [selectedPresetId, setSelectedPresetId] = useState<string>(CASE_PRACTICE_PRESETS[0].id);
  const [customCaseMode, setCustomCaseMode] = useState(false);
  const [caseBackground, setCaseBackground] = useState(CASE_PRACTICE_PRESETS[0].background);
  const [caseQuestion, setCaseQuestion] = useState(CASE_PRACTICE_PRESETS[0].question);
  const [caseScoringPointsText, setCaseScoringPointsText] = useState(
    CASE_PRACTICE_PRESETS[0].scoringPoints.join('\n'),
  );
  const [casePoints, setCasePoints] = useState(CASE_PRACTICE_PRESETS[0].points);
  const [userCaseAnswer, setUserCaseAnswer] = useState('');
  const [gradingCase, setGradingCase] = useState(false);
  const [gradeResult, setGradeResult] = useState<CaseGradeResponse | null>(null);

  const handleSelectCasePreset = (presetId: string) => {
    const preset = CASE_PRACTICE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setCustomCaseMode(false);
    setSelectedPresetId(preset.id);
    setCaseBackground(preset.background);
    setCaseQuestion(preset.question);
    setCaseScoringPointsText(preset.scoringPoints.join('\n'));
    setCasePoints(preset.points);
    setGradeResult(null);
  };

  const handleGradeCase = async () => {
    if (!caseQuestion.trim() || !userCaseAnswer.trim()) {
      toast.error('请先填写题目和你的作答内容');
      return;
    }
    setGradingCase(true);
    setGradeResult(null);
    try {
      const scoringPoints = caseScoringPointsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      const excerpt = activeSubjectMaterials
        .map((m) => m.excerpt)
        .filter(Boolean)
        .join('\n');

      const res = await fetch('/api/exam-prep/grade-case', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examName: currentTrack.name,
          subjectName: currentSubject.name,
          background: caseBackground,
          question: caseQuestion,
          scoringPoints,
          userAnswer: userCaseAnswer,
          points: casePoints,
          materialExcerpt: excerpt,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || '批改失败，请检查模型配置');
      }
      setGradeResult(json.data as CaseGradeResponse);
      toast.success('已完成踩分点智能批改！');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '批改失败');
    } finally {
      setGradingCase(false);
    }
  };

  return (
    <div className={cn('min-h-screen bg-background text-foreground', embedded && 'min-h-full')}>
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            {!embedded && (
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-lg border border-border/60 px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition hover:bg-accent hover:text-foreground"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                返回 OpenMAIC
              </Link>
            )}
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
                <GraduationCap className="h-4 w-4" />
              </div>
              <div>
                <h1 className="text-sm font-semibold sm:text-base">
                  建工执业资格智能备考中心
                </h1>
                <p className="text-[11px] text-muted-foreground">
                  一级造价工程师 · 监理工程师 · 一级建造师（多智能体互动课堂 + 电子教材库 + 案例踩分批改）
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {EXAM_TRACKS.map((track) => {
              const active = track.id === selectedTrackId;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => setSelectedTrackId(track.id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition',
                    active
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'border border-border/60 bg-card text-muted-foreground hover:bg-accent hover:text-foreground',
                  )}
                >
                  <span>{track.name}</span>
                  {track.primary && (
                    <span
                      className={cn(
                        'rounded px-1 py-0.2 text-[10px]',
                        active
                          ? 'bg-primary-foreground/20 text-primary-foreground'
                          : 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
                      )}
                    >
                      主推
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 pb-2 sm:px-6">
          {[
            { id: 'syllabus' as const, label: '同步课纲与一键开课', icon: BookOpen },
            {
              id: 'materials' as const,
              label: `电子教材与规范库 (${materials.filter((m) => m.active).length})`,
              icon: Upload,
            },
            { id: 'case-grade' as const, label: '案例踩分点智能批改', icon: ClipboardCheck },
            { id: 'formulas' as const, label: '高频公式与易混天数口诀', icon: Calculator },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition',
                  active
                    ? 'bg-accent text-foreground shadow-xs'
                    : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground',
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {activeTab === 'syllabus' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div className="rounded-2xl border border-border/60 bg-card p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold">{currentTrack.name} · 科目选择</h2>
                    <p className="text-xs text-muted-foreground">{currentTrack.subtitle}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {currentTrack.subjects.map((subject) => {
                    const active = subject.id === currentSubject.id;
                    return (
                      <button
                        key={subject.id}
                        type="button"
                        onClick={() => setSelectedSubjectId(subject.id)}
                        className={cn(
                          'flex flex-col items-start rounded-xl border p-3 text-left transition',
                          active
                            ? 'border-primary bg-primary/5 shadow-xs'
                            : 'border-border/60 bg-background hover:border-border hover:bg-accent/40',
                        )}
                      >
                        <span className="text-xs font-semibold">{subject.shortName}</span>
                        <span className="mt-1 text-[11px] text-muted-foreground">
                          满分 {subject.fullScore} · 及格 {subject.passScore}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-3 text-xs text-muted-foreground">{currentSubject.description}</p>
              </div>

              <div className="space-y-3">
                {currentSubject.chapters.map((chapter) => {
                  const selected = chapter.id === currentChapter.id;
                  return (
                    <div
                      key={chapter.id}
                      onClick={() => setSelectedChapterId(chapter.id)}
                      className={cn(
                        'cursor-pointer rounded-2xl border p-4 transition',
                        selected
                          ? 'border-primary bg-primary/[0.03] shadow-sm'
                          : 'border-border/60 bg-card hover:border-border',
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium">
                            {chapter.code}
                          </span>
                          <h3 className="text-sm font-semibold">{chapter.title}</h3>
                        </div>
                        <span
                          className={cn(
                            'rounded-full px-2.5 py-0.5 text-[11px] font-medium',
                            chapter.weight === '高频核心'
                              ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                              : chapter.weight === '重点掌握'
                                ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                : 'bg-slate-500/10 text-slate-600 dark:text-slate-400',
                          )}
                        >
                          {chapter.weight}
                        </span>
                      </div>

                      <div className="mt-3 space-y-2 text-xs">
                        <div>
                          <span className="font-medium text-foreground">核心考点：</span>
                          <span className="text-muted-foreground">
                            {chapter.keyPoints.join('；')}
                          </span>
                        </div>
                        <div className="rounded-lg bg-amber-500/5 px-2.5 py-1.5 text-amber-800 dark:text-amber-300">
                          <span className="font-medium">易错陷阱：</span>
                          {chapter.commonTraps.join('；')}
                        </div>
                        {chapter.crossExamLinks && chapter.crossExamLinks.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px] text-blue-600 dark:text-blue-400">
                            <Link2 className="h-3 w-3" />
                            <span>跨证互通：</span>
                            {chapter.crossExamLinks.map((link) => (
                              <span
                                key={link}
                                className="rounded bg-blue-500/10 px-1.5 py-0.5 font-medium"
                              >
                                {link}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-4 lg:col-span-5">
              <div className="sticky top-28 rounded-2xl border border-border/60 bg-card p-5 shadow-sm">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  <h2 className="text-sm font-semibold">一键生成多智能体互动备考课</h2>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  当前已选：{currentTrack.name} · {currentSubject.shortName} · {currentChapter.code}{' '}
                  {currentChapter.title}
                </p>

                <div className="mt-4 space-y-2">
                  <label className="text-xs font-medium">选择授课模式</label>
                  <div className="space-y-2">
                    {LESSON_MODES.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setLessonMode(m.id)}
                        className={cn(
                          'flex w-full flex-col items-start rounded-xl border p-3 text-left transition',
                          lessonMode === m.id
                            ? 'border-primary bg-primary/5'
                            : 'border-border/60 bg-background hover:bg-accent/40',
                        )}
                      >
                        <span className="text-xs font-semibold">{m.label}</span>
                        <span className="mt-0.5 text-[11px] text-muted-foreground">
                          {m.description}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-4 rounded-xl border border-border/60 bg-muted/30 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium">已关联本科目生效教材</span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('materials')}
                      className="text-[11px] font-medium text-primary hover:underline"
                    >
                      去上传/更新 →
                    </button>
                  </div>
                  {activeSubjectMaterials.length > 0 ? (
                    <ul className="mt-2 space-y-1">
                      {activeSubjectMaterials.map((m) => (
                        <li
                          key={m.id}
                          className="flex items-center gap-1.5 text-[11px] text-foreground"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                          <span className="truncate">
                            [{m.year}版] {m.title}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1.5 text-[11px] text-muted-foreground">
                      暂未上传本科目电子教材，将按内置考试大纲与现行通用规范生成课程；建议后续上传当年新版 PDF 教材以精准锁定原文考点。
                    </p>
                  )}
                </div>

                <div className="mt-4 space-y-1.5">
                  <label className="text-xs font-medium">补充个人薄弱点（可选）</label>
                  <textarea
                    rows={3}
                    value={customFocus}
                    onChange={(e) => setCustomFocus(e.target.value)}
                    placeholder="例如：我对双代号网络图总时差与索赔工期叠加总是算错，请重点画图并多出两道变式题..."
                    className="w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-xs outline-none focus:border-primary"
                  />
                </div>

                <Button
                  className="mt-4 w-full gap-2"
                  disabled={generating}
                  onClick={handleStartChapterLesson}
                >
                  {generating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      正在启动多智能体课堂...
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      开始生成本节互动备考课
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'materials' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-2xl border border-border/60 bg-card p-5">
                <h2 className="text-sm font-semibold">上传新版电子教材 / 国家规范 / 历年真题</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  已接入云端 PostgreSQL 自动持久化（配置 DATABASE_URL 后容器休眠也不会丢失教材索引），支持 PDF / TXT / Markdown。每年换新版教材只需上传新版本并停用旧版本。
                </p>

                <div className="mt-4 space-y-3">
                  <div>
                    <label className="text-xs font-medium">归属考试与科目</label>
                    <div className="mt-1 rounded-xl border border-border/60 bg-muted/30 px-3 py-2 text-xs">
                      {currentTrack.name} ·{' '}
                      <select
                        value={currentSubject.id}
                        onChange={(e) => setSelectedSubjectId(e.target.value)}
                        className="bg-transparent font-semibold text-primary outline-none"
                      >
                        {currentTrack.subjects.map((s) => (
                          <option key={s.id} value={s.id} className="bg-background text-foreground">
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium">教材年份版本</label>
                      <input
                        type="text"
                        value={uploadYear}
                        onChange={(e) => setUploadYear(e.target.value)}
                        placeholder="如 2026"
                        className="mt-1 w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-xs outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium">资料类型</label>
                      <select
                        value={uploadCategory}
                        onChange={(e) =>
                          setUploadCategory(e.target.value as ExamMaterialCategory)
                        }
                        className="mt-1 w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-xs outline-none focus:border-primary"
                      >
                        {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                          <option key={k} value={k}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium">自定义资料名称（可选）</label>
                    <input
                      type="text"
                      value={uploadTitle}
                      onChange={(e) => setUploadTitle(e.target.value)}
                      placeholder="例如：2026版建设工程计价官方教材（第5章结算）"
                      className="mt-1 w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-xs outline-none focus:border-primary"
                    />
                  </div>

                  <div className="pt-1">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.txt,.md,.markdown,.doc,.docx"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleUploadMaterial(f);
                      }}
                    />
                    <Button
                      className="w-full gap-2"
                      disabled={uploading}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      {uploading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          正在上传并提取文本索引...
                        </>
                      ) : (
                        <>
                          <Upload className="h-4 w-4" />
                          选择电子教材 / 真题文件上传
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-3 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">
                  已入库电子教材与规范（共 {materials.length} 份）
                </h2>
                <Button variant="outline" size="sm" onClick={() => void fetchMaterials()}>
                  刷新列表
                </Button>
              </div>

              {loadingMaterials ? (
                <div className="flex items-center justify-center rounded-2xl border border-border/60 bg-card py-12 text-xs text-muted-foreground">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  正在加载教材库...
                </div>
              ) : materials.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border/80 bg-card/50 p-10 text-center">
                  <FileText className="mx-auto h-8 w-8 text-muted-foreground/50" />
                  <p className="mt-2 text-sm font-medium">尚未上传电子版教材</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    你可以先直接使用「同步课纲」开课，待获取到 2026 版造价/监理电子教材或真题 PDF 后随时在此上传更新。
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {materials.map((item) => {
                    const trackObj = getExamTrack(item.examId);
                    const subObj = trackObj.subjects.find((s) => s.id === item.subjectId);
                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-border/60 bg-card p-4 transition"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                                {item.year}版
                              </span>
                              <span className="rounded bg-muted px-2 py-0.5 text-[11px]">
                                {CATEGORY_LABELS[item.category]}
                              </span>
                              <span className="text-[11px] text-muted-foreground">
                                {trackObj.name} · {subObj?.shortName || item.subjectId}
                              </span>
                            </div>
                            <h3 className="mt-1.5 text-sm font-semibold">{item.title}</h3>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              文件：{item.fileName} · {formatBytes(item.sizeBytes)} ·{' '}
                              {item.excerpt ? '已自动提取文本摘录' : '原件已归档（扫描件）'}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant={item.active ? 'default' : 'outline'}
                              onClick={() => void handleToggleMaterialActive(item)}
                            >
                              {item.active ? '生效中' : '已停用'}
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-muted-foreground hover:text-destructive"
                              onClick={() => void handleDeleteMaterial(item.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                        {item.excerpt && (
                          <p className="mt-2 line-clamp-2 rounded-lg bg-muted/40 px-2.5 py-1.5 text-[11px] text-muted-foreground">
                            {item.excerpt}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'case-grade' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div className="rounded-2xl border border-border/60 bg-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold">建工案例题实战作答与“踩分点”批改</h2>
                  <div className="flex flex-wrap gap-1.5">
                    {CASE_PRACTICE_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleSelectCasePreset(preset.id)}
                        className={cn(
                          'rounded-lg px-2.5 py-1 text-[11px] font-medium transition',
                          !customCaseMode && selectedPresetId === preset.id
                            ? 'bg-primary text-primary-foreground'
                            : 'border border-border/60 bg-background text-muted-foreground hover:bg-accent',
                        )}
                      >
                        {preset.subjectName}示例
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setCustomCaseMode(true);
                        setCaseBackground('');
                        setCaseQuestion('');
                        setCaseScoringPointsText('');
                        setGradeResult(null);
                      }}
                      className={cn(
                        'rounded-lg px-2.5 py-1 text-[11px] font-medium transition',
                        customCaseMode
                          ? 'bg-primary text-primary-foreground'
                          : 'border border-border/60 bg-background text-muted-foreground hover:bg-accent',
                      )}
                    >
                      自定义粘贴真题
                    </button>
                  </div>
                </div>

                <div className="mt-4 space-y-3">
                  <div>
                    <label className="text-xs font-medium">案例背景</label>
                    <textarea
                      rows={4}
                      value={caseBackground}
                      onChange={(e) => setCaseBackground(e.target.value)}
                      placeholder="粘贴工程案例背景..."
                      className="mt-1 w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-xs outline-none focus:border-primary"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                    <div className="sm:col-span-3">
                      <label className="text-xs font-medium">问题</label>
                      <input
                        type="text"
                        value={caseQuestion}
                        onChange={(e) => setCaseQuestion(e.target.value)}
                        placeholder="粘贴具体设问..."
                        className="mt-1 w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-xs outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium">满分分值</label>
                      <input
                        type="number"
                        min={1}
                        max={120}
                        value={casePoints}
                        onChange={(e) => setCasePoints(Number(e.target.value) || 20)}
                        className="mt-1 w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-xs outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium">
                      参考踩分点（可选，留空则由 AI 依据现行规范自动拆解）
                    </label>
                    <textarea
                      rows={3}
                      value={caseScoringPointsText}
                      onChange={(e) => setCaseScoringPointsText(e.target.value)}
                      placeholder="每行一条踩分点..."
                      className="mt-1 w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-xs outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-primary">你的作答（支持分条作答与列计算式）</label>
                    <textarea
                      rows={6}
                      value={userCaseAnswer}
                      onChange={(e) => setUserCaseAnswer(e.target.value)}
                      placeholder="请按实战标准分条作答，例如：&#10;1. 事件①不妥之处：... 正确做法：...&#10;2. 费用计算：..."
                      className="mt-1 w-full rounded-xl border border-primary/40 bg-background px-3 py-2 text-xs outline-none focus:border-primary"
                    />
                  </div>
                  <Button className="w-full gap-2" disabled={gradingCase} onClick={handleGradeCase}>
                    {gradingCase ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        阅卷专家正在逐条核对踩分点...
                      </>
                    ) : (
                      <>
                        <ClipboardCheck className="h-4 w-4" />
                        提交并按“踩分点”智能批改
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>

            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-2xl border border-border/60 bg-card p-5">
                <h2 className="text-sm font-semibold">阅卷报告与提分诊断</h2>
                {!gradeResult ? (
                  <p className="mt-3 text-xs text-muted-foreground">
                    在左侧作答并提交后，这里将按国家造价/监理主观题阅卷规则给出得分、逐条踩分点命中状态、漏答关键词和高分示范。
                  </p>
                ) : (
                  <div className="mt-4 space-y-4 text-xs">
                    <div className="flex items-end justify-between rounded-xl bg-primary/5 p-4">
                      <div>
                        <span className="text-muted-foreground">预估得分</span>
                        <div className="mt-0.5 text-2xl font-bold text-primary">
                          {gradeResult.score}{' '}
                          <span className="text-xs font-normal text-muted-foreground">
                            / {gradeResult.fullMarks} 分
                          </span>
                        </div>
                      </div>
                      <span className="rounded-full bg-background px-3 py-1 font-medium">
                        得分率 {Math.round((gradeResult.score / gradeResult.fullMarks) * 100)}%
                      </span>
                    </div>

                    <div className="rounded-xl border border-border/60 p-3">
                      <div className="font-semibold">总体点评</div>
                      <p className="mt-1 text-muted-foreground">{gradeResult.summary}</p>
                    </div>

                    {gradeResult.missingKeywords.length > 0 && (
                      <div>
                        <div className="mb-1.5 font-semibold text-rose-600 dark:text-rose-400">
                          漏答关键采分词 / 步骤
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {gradeResult.missingKeywords.map((kw, i) => (
                            <span
                              key={i}
                              className="rounded-md bg-rose-500/10 px-2 py-0.5 text-[11px] text-rose-700 dark:text-rose-300"
                            >
                              {kw}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {gradeResult.pointEvaluations.length > 0 && (
                      <div className="space-y-2">
                        <div className="font-semibold">逐条踩分点核对</div>
                        {gradeResult.pointEvaluations.map((ev, idx) => (
                          <div
                            key={idx}
                            className="rounded-xl border border-border/60 bg-background p-3"
                          >
                            <div className="flex items-start gap-2">
                              {ev.status === 'matched' ? (
                                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                              ) : ev.status === 'partial' ? (
                                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                              ) : (
                                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                              )}
                              <div>
                                <div className="font-medium">{ev.point}</div>
                                <p className="mt-1 text-muted-foreground">{ev.feedback}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {gradeResult.modelAnswer && (
                      <div className="rounded-xl bg-emerald-500/5 p-3">
                        <div className="font-semibold text-emerald-700 dark:text-emerald-400">
                          高分标准答题示范
                        </div>
                        <pre className="mt-1.5 whitespace-pre-wrap font-sans text-xs text-foreground">
                          {gradeResult.modelAnswer}
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'formulas' && (
          <div className="space-y-6">
            <div>
              <div className="mb-3 flex items-center gap-2">
                <Calculator className="h-4 w-4 text-primary" />
                <h2 className="text-sm font-semibold">造价 & 监理必背核心计算公式与记忆口诀</h2>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {FORMULA_CARDS.map((card) => (
                  <div
                    key={card.id}
                    className="flex flex-col justify-between rounded-2xl border border-border/60 bg-card p-4"
                  >
                    <div>
                      <span className="rounded bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                        {card.subjectName}
                      </span>
                      <h3 className="mt-2 text-sm font-semibold">{card.title}</h3>
                      <div className="mt-2 rounded-xl bg-muted/60 px-3 py-2 font-mono text-xs font-semibold">
                        {card.formula}
                      </div>
                      <p className="mt-2.5 text-xs text-foreground">{card.mnemonic}</p>
                      <p className="mt-1.5 text-[11px] text-amber-700 dark:text-amber-300">
                        {card.trap}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-4 w-full gap-1.5 text-xs"
                      disabled={generating}
                      onClick={() =>
                        void startLesson(
                          `请围绕【${card.subjectName} - ${card.title}】生成一节 10 分钟专题计算推导课。核心公式：${card.formula}。请用白板一步步演示 2 道贴近一级造价/监理真题的例题计算，并重点拆解易错点：${card.trap}`,
                          true,
                        )
                      }
                    >
                      <Layers className="h-3.5 w-3.5" />
                      生成本公式白板推导微课
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-border/60 bg-card p-5">
              <div className="mb-3 flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary" />
                <h2 className="text-sm font-semibold">建工法规与合同高频易混“天数”速查对比表</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-border/60 text-muted-foreground">
                      <th className="py-2 pr-4 font-medium">时间节点</th>
                      <th className="py-2 pr-4 font-medium">适用高频场景</th>
                      <th className="py-2 pr-4 font-medium">涉及科目</th>
                      <th className="py-2 font-medium">记忆提示</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/40">
                    {DAY_COMPARISON_ITEMS.map((item) => (
                      <tr key={item.id}>
                        <td className="py-3 pr-4 font-semibold text-primary whitespace-nowrap">
                          {item.days}
                        </td>
                        <td className="py-3 pr-4 text-foreground">{item.scenario}</td>
                        <td className="py-3 pr-4 text-muted-foreground whitespace-nowrap">
                          {item.examScope}
                        </td>
                        <td className="py-3 text-muted-foreground">{item.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
