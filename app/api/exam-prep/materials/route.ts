import { NextRequest, NextResponse } from 'next/server';
import type { ExamTrackId } from '@/lib/exam-prep/catalog';
import {
  deleteExamMaterial,
  listExamMaterials,
  saveExamMaterial,
  setExamMaterialActive,
  type ExamMaterialCategory,
} from '@/lib/exam-prep/materials-store';

export const runtime = 'nodejs';

const ALLOWED_EXAMS = new Set<ExamTrackId>([
  'cost-engineer',
  'supervision-engineer',
  'first-constructor',
]);

const ALLOWED_CATEGORIES = new Set<ExamMaterialCategory>([
  'textbook',
  'standard',
  'past-exam',
  'notes',
]);

const MAX_UPLOAD_BYTES = 100 * 1024 * 1024;

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const examIdParam = searchParams.get('examId') as ExamTrackId | null;
    const subjectId = searchParams.get('subjectId') || undefined;

    const examId = examIdParam && ALLOWED_EXAMS.has(examIdParam) ? examIdParam : undefined;
    const materials = await listExamMaterials({ examId, subjectId });
    return NextResponse.json({ success: true, materials });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '读取教材列表失败',
      },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file');
    const examId = String(formData.get('examId') || '') as ExamTrackId;
    const subjectId = String(formData.get('subjectId') || '').trim();
    const year = String(formData.get('year') || new Date().getFullYear()).trim();
    const category = String(formData.get('category') || 'textbook') as ExamMaterialCategory;
    const title = String(formData.get('title') || '').trim();
    const openmaicMaterialId = String(formData.get('openmaicMaterialId') || '').trim() || undefined;

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ success: false, error: '请选择要上传的电子教材或规范文件' }, { status: 400 });
    }
    if (!ALLOWED_EXAMS.has(examId)) {
      return NextResponse.json({ success: false, error: '无效的考试类别' }, { status: 400 });
    }
    if (!subjectId) {
      return NextResponse.json({ success: false, error: '请选择所属科目' }, { status: 400 });
    }
    if (!ALLOWED_CATEGORIES.has(category)) {
      return NextResponse.json({ success: false, error: '无效的资料类型' }, { status: 400 });
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { success: false, error: '单个文件不能超过 100MB，请按章节拆分后上传' },
        { status: 413 },
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const record = await saveExamMaterial({
      examId,
      subjectId,
      year,
      category,
      title: title || undefined,
      fileName: file.name,
      mimeType: file.type,
      buffer,
      openmaicMaterialId,
    });

    return NextResponse.json({ success: true, material: record }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '上传教材失败',
      },
      { status: 500 },
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as { id?: string; active?: boolean };
    if (!body.id || typeof body.active !== 'boolean') {
      return NextResponse.json({ success: false, error: '缺少 id 或 active 参数' }, { status: 400 });
    }
    const updated = await setExamMaterialActive(body.id, body.active);
    if (!updated) {
      return NextResponse.json({ success: false, error: '未找到对应教材记录' }, { status: 404 });
    }
    return NextResponse.json({ success: true, material: updated });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '更新教材状态失败',
      },
      { status: 500 },
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, error: '缺少教材 id' }, { status: 400 });
    }
    const ok = await deleteExamMaterial(id);
    if (!ok) {
      return NextResponse.json({ success: false, error: '未找到对应教材记录' }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '删除教材失败',
      },
      { status: 500 },
    );
  }
}
