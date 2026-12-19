/**
 * 建工执业资格考试（造价 / 监理 / 一建）实务案例题“踩分点”智能批改 API
 */
import { NextRequest } from 'next/server';
import { callLLM } from '@/lib/ai/llm';
import { createLogger } from '@/lib/logger';
import { apiError, apiSuccess, modelAuthorizationResponse } from '@/lib/server/api-response';
import { resolveModelFromRequest } from '@/lib/server/resolve-model';

const log = createLogger('Exam Case Grade');

export interface CaseGradeRequest {
  examName: string;
  subjectName: string;
  background?: string;
  question: string;
  scoringPoints?: readonly string[];
  userAnswer: string;
  points: number;
  materialExcerpt?: string;
}

export interface CasePointEvaluation {
  point: string;
  status: 'matched' | 'partial' | 'missed';
  feedback: string;
}

export interface CaseGradeResponse {
  score: number;
  fullMarks: number;
  summary: string;
  pointEvaluations: CasePointEvaluation[];
  missingKeywords: string[];
  modelAnswer: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as CaseGradeRequest;
    const {
      examName,
      subjectName,
      background,
      question,
      scoringPoints,
      userAnswer,
      points,
      materialExcerpt,
    } = body;

    if (!question?.trim() || !userAnswer?.trim()) {
      return apiError('MISSING_REQUIRED_FIELD', 400, '题目和作答内容不能为空');
    }

    const fullMarks = Number.isFinite(points) && points > 0 ? Math.round(points) : 20;

    const {
      model: languageModel,
      thinkingConfig,
      serverManaged,
    } = await resolveModelFromRequest(req, 'quiz-grade');

    const systemPrompt = `你是国家建设工程执业资格考试（一级造价工程师、监理工程师、一级建造师）资深主观题阅卷专家。
请严格按照国家建工案例题“踩分点给分、计算列式分步给分、挑错题必须写明不妥之处与正确做法”的阅卷标准进行批改。
你必须且仅返回如下 JSON（不要输出 Markdown 代码块以外的多余文字）：
{
  "score": <0到${fullMarks}之间的整数>,
  "summary": "<总体点评：指出得分优势与最主要的丢分原因>",
  "pointEvaluations": [
    {
      "point": "<对应的踩分点>",
      "status": "matched" | "partial" | "missed",
      "feedback": "<说明考生为何得分或扣分>"
    }
  ],
  "missingKeywords": ["<漏答的关键规范词/计算步骤1>", "<漏答的关键规范词/计算步骤2>"],
  "modelAnswer": "<规范、精炼的高分标准答题示范>"
}`;

    const userPrompt = [
      `【考试类别】：${examName || '建工执业资格考试'} - ${subjectName || '案例分析'}`,
      `【满分】：${fullMarks} 分`,
      background?.trim() ? `【案例背景】：\n${background.trim()}` : '',
      `【问题】：\n${question.trim()}`,
      scoringPoints && scoringPoints.length > 0
        ? `【参考踩分点】：\n${scoringPoints.map((p, idx) => `${idx + 1}. ${p}`).join('\n')}`
        : '【参考踩分点】：请依据现行国家建设工程法律法规、清单计价标准与监理规范自行拆解核心踩分点。',
      materialExcerpt?.trim()
        ? `【已上传最新教材/规范参考片段】：\n${materialExcerpt.trim().slice(0, 1500)}`
        : '',
      `【考生作答】：\n${userAnswer.trim()}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    const result = await callLLM(
      {
        model: languageModel,
        system: systemPrompt,
        prompt: userPrompt,
      },
      'quiz-grade',
      undefined,
      thinkingConfig,
      { serverManaged },
    );

    const text = result.text.trim();
    let parsedData: CaseGradeResponse;

    try {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON object found');
      const raw = JSON.parse(jsonMatch[0]) as Partial<CaseGradeResponse>;
      const score = Math.max(0, Math.min(fullMarks, Math.round(Number(raw.score ?? 0))));
      parsedData = {
        score,
        fullMarks,
        summary: String(raw.summary || '已完成踩分点批改，请对照逐项解析查漏补缺。'),
        pointEvaluations: Array.isArray(raw.pointEvaluations)
          ? raw.pointEvaluations.map((item) => ({
              point: String(item.point || ''),
              status:
                item.status === 'matched' || item.status === 'partial' || item.status === 'missed'
                  ? item.status
                  : 'partial',
              feedback: String(item.feedback || ''),
            }))
          : [],
        missingKeywords: Array.isArray(raw.missingKeywords)
          ? raw.missingKeywords.map((k) => String(k)).filter(Boolean)
          : [],
        modelAnswer: String(raw.modelAnswer || ''),
      };
    } catch {
      parsedData = {
        score: Math.round(fullMarks * 0.5),
        fullMarks,
        summary: text || '模型返回格式非标准 JSON，请结合以下参考意见复盘。',
        pointEvaluations: [],
        missingKeywords: [],
        modelAnswer: '',
      };
    }

    return apiSuccess({ data: parsedData });
  } catch (error) {
    const authorization = modelAuthorizationResponse(error);
    if (authorization) return authorization;
    log.error('Exam case grading failed:', error);
    return apiError('INTERNAL_ERROR', 500, '案例题批改失败，请检查模型配置后重试');
  }
}
