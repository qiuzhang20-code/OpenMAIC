import { promises as fs } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import type { ExamTrackId } from './catalog';

export type ExamMaterialCategory = 'textbook' | 'standard' | 'past-exam' | 'notes';

export interface ExamMaterialRecord {
  readonly id: string;
  readonly examId: ExamTrackId;
  readonly subjectId: string;
  readonly year: string;
  readonly category: ExamMaterialCategory;
  readonly title: string;
  readonly fileName: string;
  readonly storedFileName: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly active: boolean;
  readonly uploadedAt: string;
  /** 提取的教材核心文本摘要（云端模式下永久保存在 PostgreSQL，避免容器休眠丢失） */
  readonly excerpt: string;
  /** 若同步上传到了 OpenMAIC /api/materials，则记录其 ID */
  readonly openmaicMaterialId?: string;
}

interface RegistryFile {
  version: 1;
  materials: ExamMaterialRecord[];
}

const DATA_ROOT = path.join(process.cwd(), 'data', 'exam-materials');
const FILES_DIR = path.join(DATA_ROOT, 'files');
const REGISTRY_PATH = path.join(DATA_ROOT, 'registry.json');

let pgPool: Pool | null = null;
let pgSchemaReady: Promise<void> | null = null;

function hasDatabaseUrl(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

function getPgPool(): Pool {
  if (!pgPool) {
    pgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 5,
    });
  }
  return pgPool;
}

async function ensurePgSchema(): Promise<void> {
  if (!pgSchemaReady) {
    pgSchemaReady = getPgPool()
      .query(`
        CREATE TABLE IF NOT EXISTS exam_prep_materials (
          id TEXT PRIMARY KEY,
          exam_id TEXT NOT NULL,
          subject_id TEXT NOT NULL,
          year TEXT NOT NULL,
          category TEXT NOT NULL,
          title TEXT NOT NULL,
          file_name TEXT NOT NULL,
          stored_file_name TEXT NOT NULL,
          mime_type TEXT NOT NULL,
          size_bytes BIGINT NOT NULL,
          active BOOLEAN NOT NULL DEFAULT TRUE,
          uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          excerpt TEXT NOT NULL DEFAULT '',
          openmaic_material_id TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_exam_prep_materials_lookup
          ON exam_prep_materials (exam_id, subject_id, active);
      `)
      .then(() => undefined)
      .catch((err) => {
        pgSchemaReady = null;
        throw err;
      });
  }
  await pgSchemaReady;
}

interface DbMaterialRow {
  id: string;
  exam_id: ExamTrackId;
  subject_id: string;
  year: string;
  category: ExamMaterialCategory;
  title: string;
  file_name: string;
  stored_file_name: string;
  mime_type: string;
  size_bytes: string | number;
  active: boolean;
  uploaded_at: Date | string;
  excerpt: string;
  openmaic_material_id: string | null;
}

function rowToRecord(row: DbMaterialRow): ExamMaterialRecord {
  return {
    id: row.id,
    examId: row.exam_id,
    subjectId: row.subject_id,
    year: row.year,
    category: row.category,
    title: row.title,
    fileName: row.file_name,
    storedFileName: row.stored_file_name,
    mimeType: row.mime_type,
    sizeBytes: Number(row.size_bytes) || 0,
    active: Boolean(row.active),
    uploadedAt:
      row.uploaded_at instanceof Date ? row.uploaded_at.toISOString() : String(row.uploaded_at),
    excerpt: row.excerpt || '',
    ...(row.openmaic_material_id ? { openmaicMaterialId: row.openmaic_material_id } : {}),
  };
}

async function ensureDirs(): Promise<void> {
  await fs.mkdir(FILES_DIR, { recursive: true });
}

async function readRegistry(): Promise<RegistryFile> {
  await ensureDirs();
  try {
    const raw = await fs.readFile(REGISTRY_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<RegistryFile>;
    return {
      version: 1,
      materials: Array.isArray(parsed.materials) ? parsed.materials : [],
    };
  } catch {
    return { version: 1, materials: [] };
  }
}

async function writeRegistry(reg: RegistryFile): Promise<void> {
  await ensureDirs();
  const tmpPath = `${REGISTRY_PATH}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(reg, null, 2), 'utf8');
  await fs.rename(tmpPath, REGISTRY_PATH);
}

function sanitizeFileName(name: string): string {
  const base = path.basename(name).replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim();
  return base.slice(0, 160) || 'material.bin';
}

async function extractTextExcerpt(buffer: Buffer, fileName: string, mimeType: string): Promise<string> {
  const lower = fileName.toLowerCase();
  const maxChars = 12000;
  if (
    lower.endsWith('.txt') ||
    lower.endsWith('.md') ||
    lower.endsWith('.markdown') ||
    mimeType.startsWith('text/')
  ) {
    return buffer.toString('utf8').replace(/\s+/g, ' ').trim().slice(0, maxChars);
  }

  if (lower.endsWith('.pdf') || mimeType === 'application/pdf') {
    try {
      const { extractText, getDocumentProxy } = await import('unpdf');
      const pdf = await getDocumentProxy(new Uint8Array(buffer));
      const { text } = await extractText(pdf, { mergePages: true });
      if (typeof text === 'string') {
        return text.replace(/\s+/g, ' ').trim().slice(0, maxChars);
      }
    } catch {
      return '';
    }
  }

  return '';
}

export async function listExamMaterials(filter?: {
  examId?: ExamTrackId;
  subjectId?: string;
}): Promise<ExamMaterialRecord[]> {
  if (hasDatabaseUrl()) {
    await ensurePgSchema();
    const conditions: string[] = [];
    const values: unknown[] = [];
    if (filter?.examId) {
      values.push(filter.examId);
      conditions.push(`exam_id = $${values.length}`);
    }
    if (filter?.subjectId) {
      values.push(filter.subjectId);
      conditions.push(`subject_id = $${values.length}`);
    }
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const res = await getPgPool().query<DbMaterialRow>(
      `SELECT * FROM exam_prep_materials ${whereClause} ORDER BY uploaded_at DESC`,
      values,
    );
    return res.rows.map(rowToRecord);
  }

  const reg = await readRegistry();
  return reg.materials
    .filter((item) => {
      if (filter?.examId && item.examId !== filter.examId) return false;
      if (filter?.subjectId && item.subjectId !== filter.subjectId) return false;
      return true;
    })
    .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
}

export async function saveExamMaterial(input: {
  examId: ExamTrackId;
  subjectId: string;
  year: string;
  category: ExamMaterialCategory;
  title?: string;
  fileName: string;
  mimeType: string;
  buffer: Buffer;
  openmaicMaterialId?: string;
}): Promise<ExamMaterialRecord> {
  const id = randomUUID();
  const safeName = sanitizeFileName(input.fileName);
  const ext = path.extname(safeName) || '.bin';
  const storedFileName = `${id}${ext}`;
  const excerpt = await extractTextExcerpt(input.buffer, safeName, input.mimeType);

  try {
    await ensureDirs();
    await fs.writeFile(path.join(FILES_DIR, storedFileName), input.buffer);
  } catch {
    // 云端容器磁盘不可写时仅保留 PostgreSQL 中的文本摘录与元数据
  }

  const record: ExamMaterialRecord = {
    id,
    examId: input.examId,
    subjectId: input.subjectId,
    year: input.year.trim() || String(new Date().getFullYear()),
    category: input.category,
    title: (input.title || safeName.replace(/\.[^.]+$/, '')).trim(),
    fileName: safeName,
    storedFileName,
    mimeType: input.mimeType || 'application/octet-stream',
    sizeBytes: input.buffer.byteLength,
    active: true,
    uploadedAt: new Date().toISOString(),
    excerpt,
    ...(input.openmaicMaterialId ? { openmaicMaterialId: input.openmaicMaterialId } : {}),
  };

  if (hasDatabaseUrl()) {
    await ensurePgSchema();
    await getPgPool().query(
      `INSERT INTO exam_prep_materials (
        id, exam_id, subject_id, year, category, title, file_name, stored_file_name,
        mime_type, size_bytes, active, uploaded_at, excerpt, openmaic_material_id
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
      [
        record.id,
        record.examId,
        record.subjectId,
        record.year,
        record.category,
        record.title,
        record.fileName,
        record.storedFileName,
        record.mimeType,
        record.sizeBytes,
        record.active,
        record.uploadedAt,
        record.excerpt,
        record.openmaicMaterialId ?? null,
      ],
    );
    return record;
  }

  const reg = await readRegistry();
  reg.materials.unshift(record);
  await writeRegistry(reg);
  return record;
}

export async function setExamMaterialActive(id: string, active: boolean): Promise<ExamMaterialRecord | null> {
  if (hasDatabaseUrl()) {
    await ensurePgSchema();
    const res = await getPgPool().query<DbMaterialRow>(
      `UPDATE exam_prep_materials SET active = $2 WHERE id = $1 RETURNING *`,
      [id, active],
    );
    return res.rows[0] ? rowToRecord(res.rows[0]) : null;
  }

  const reg = await readRegistry();
  const idx = reg.materials.findIndex((m) => m.id === id);
  if (idx === -1) return null;
  const updated: ExamMaterialRecord = { ...reg.materials[idx], active };
  reg.materials[idx] = updated;
  await writeRegistry(reg);
  return updated;
}

export async function deleteExamMaterial(id: string): Promise<boolean> {
  if (hasDatabaseUrl()) {
    await ensurePgSchema();
    const res = await getPgPool().query<{ stored_file_name: string }>(
      `DELETE FROM exam_prep_materials WHERE id = $1 RETURNING stored_file_name`,
      [id],
    );
    const target = res.rows[0];
    if (!target) return false;
    try {
      await fs.unlink(path.join(FILES_DIR, target.stored_file_name));
    } catch {
      // 忽略
    }
    return true;
  }

  const reg = await readRegistry();
  const target = reg.materials.find((m) => m.id === id);
  if (!target) return false;

  reg.materials = reg.materials.filter((m) => m.id !== id);
  await writeRegistry(reg);

  try {
    await fs.unlink(path.join(FILES_DIR, target.storedFileName));
  } catch {
    // 忽略
  }
  return true;
}
