/**
 * 建工执业资格考试结构化大纲与考点配置
 * 首批重点覆盖：一级造价工程师、监理工程师（同时预留一级建造师扩展）
 */

export type ExamTrackId = 'cost-engineer' | 'supervision-engineer' | 'first-constructor';

export type LessonModeId = 'systematic' | 'case-drill' | 'sprint-review';

export interface ExamChapter {
  readonly id: string;
  readonly code: string;
  readonly title: string;
  readonly weight: '高频核心' | '重点掌握' | '常规了解';
  readonly keyPoints: readonly string[];
  readonly commonTraps: readonly string[];
  readonly crossExamLinks?: readonly string[];
  readonly focusType: 'concept' | 'calculation' | 'case' | 'regulation';
}

export interface ExamSubject {
  readonly id: string;
  readonly name: string;
  readonly shortName: string;
  readonly examDurationMinutes: number;
  readonly fullScore: number;
  readonly passScore: number;
  readonly description: string;
  readonly chapters: readonly ExamChapter[];
}

export interface ExamTrack {
  readonly id: ExamTrackId;
  readonly name: string;
  readonly badge: string;
  readonly subtitle: string;
  readonly primary: boolean;
  readonly subjects: readonly ExamSubject[];
}

export interface FormulaCard {
  readonly id: string;
  readonly examId: ExamTrackId;
  readonly subjectName: string;
  readonly title: string;
  readonly formula: string;
  readonly mnemonic: string;
  readonly trap: string;
}

export interface DayComparisonItem {
  readonly id: string;
  readonly days: string;
  readonly scenario: string;
  readonly examScope: string;
  readonly note: string;
}

export interface CasePracticePreset {
  readonly id: string;
  readonly examId: ExamTrackId;
  readonly subjectName: string;
  readonly title: string;
  readonly points: number;
  readonly background: string;
  readonly question: string;
  readonly scoringPoints: readonly string[];
}

export const EXAM_TRACKS: readonly ExamTrack[] = [
  {
    id: 'cost-engineer',
    name: '一级造价工程师',
    badge: '核心主推',
    subtitle: '管理 · 计价 · 计量 · 案例分析（强化清单计价与现金流/索赔计算）',
    primary: true,
    subjects: [
      {
        id: 'cost-management',
        name: '建设工程造价管理',
        shortName: '造价管理',
        examDurationMinutes: 150,
        fullScore: 100,
        passScore: 60,
        description: '覆盖工程造价管理制度、相关法律法规、工程项目管理、工程经济、投融资与全过程造价管理。',
        chapters: [
          {
            id: 'cm-1',
            code: '第一章',
            title: '工程造价管理及其基本制度',
            weight: '常规了解',
            focusType: 'regulation',
            keyPoints: ['工程造价基本内容与静态/动态投资区分', '造价工程师执业资格与注册管理规定', '造价咨询企业资质与法律责任'],
            commonTraps: ['静态投资不含建设期利息和涨价预备费', '注册有效期与变更注册时限易混'],
            crossExamLinks: ['监理概论-注册管理', '一建法规-执业资格'],
          },
          {
            id: 'cm-2',
            code: '第二章',
            title: '相关法律法规',
            weight: '重点掌握',
            focusType: 'regulation',
            keyPoints: ['建筑法与施工许可、发包承包规定', '招标投标法及实施条例（开标/评标/中标/异议）', '民法典合同编（要约承诺、无效合同、违约责任）', '价格法与政府采购法核心条文'],
            commonTraps: ['招标文件发售期不得少于5日，提交投标文件截止前15日澄清修改', '投标有效期与履约保证金上限（10%）'],
            crossExamLinks: ['监理合同管理', '一建工程法规'],
          },
          {
            id: 'cm-3',
            code: '第三章',
            title: '工程项目管理与网络计划技术',
            weight: '高频核心',
            focusType: 'calculation',
            keyPoints: ['项目管理组织模式（直线/职能/矩阵/强弱矩阵）', '流水施工参数与节奏流水工期计算', '双代号网络图六时参数、关键线路与时差判定', '双代号时标网络图与前锋线进度偏差分析'],
            commonTraps: ['非节奏流水施工“累加数列错位相减取大差”步骤出错', '总时差与自由时差的关系及对总工期的影响'],
            crossExamLinks: ['监理目标控制-进度控制', '一建项目管理-进度网络图'],
          },
          {
            id: 'cm-4',
            code: '第四章',
            title: '工程经济（资金时间价值与方案比选）',
            weight: '高频核心',
            focusType: 'calculation',
            keyPoints: ['名义利率与有效利率换算', '现值(P)、终值(F)、年金(A)等值计算', 'NPV、IRR、Pt 等经济效果评价指标', '价值工程（V=F/C）功能评价与对象选择'],
            commonTraps: ['计息周期与收付周期不一致时的有效利率换算', '互斥方案比选（增量内部收益率/最小公倍数法）'],
            crossExamLinks: ['造价案例-财务评价', '一建工程经济'],
          },
          {
            id: 'cm-5',
            code: '第五/六章',
            title: '工程项目投融资与全过程造价管理',
            weight: '高频核心',
            focusType: 'calculation',
            keyPoints: ['资本金比例与债务融资资金成本计算', 'PPP/BOT/TOT 等项目融资模式区分', '设计概算/施工图预算审查方法', '挣值法（BCWP/BCWS/ACWP）偏差分析'],
            commonTraps: ['银行贷款与债券资金成本率均需考虑所得税抵税效应，普通股不抵税', 'CV/SV 大于 0 表示节支/提前'],
            crossExamLinks: ['监理目标控制-投资控制', '造价案例-偏差分析'],
          },
        ],
      },
      {
        id: 'cost-valuation',
        name: '建设工程计价',
        shortName: '工程计价',
        examDurationMinutes: 150,
        fullScore: 100,
        passScore: 60,
        description: '聚焦建设工程造价构成、工程量清单计价原理、招标控制价与投标报价、合同价款调整与竣工结算。',
        chapters: [
          {
            id: 'cv-1',
            code: '第一章',
            title: '建设工程造价构成',
            weight: '高频核心',
            focusType: 'calculation',
            keyPoints: ['进口设备抵岸价（FOB/CIF/关税/消费税/增值税）计算', '建筑安装工程费按费用构成要素与造价形成划分', '预备费（基本预备费、价差预备费）与建设期利息计算'],
            commonTraps: ['消费税是价内税，分母为 (1-消费税率)', '建设期利息当年借款按半年计息，以前年度本利和按全年计息'],
            crossExamLinks: ['造价案例-第一章投资估算'],
          },
          {
            id: 'cv-2',
            code: '第二章',
            title: '建设工程计价原理、方法及计价依据',
            weight: '高频核心',
            focusType: 'calculation',
            keyPoints: ['工程量清单五要素（编码/名称/特征/单位/工程量）', '施工机械台班单价与人工日工资单价构成', '定额消耗量测定与材料预算单价计算'],
            commonTraps: ['暂列金额、暂估价、计日工、总承包服务费的归属与计价规则', '项目编码 12 位各段含义'],
            crossExamLinks: ['造价案例-清单组价'],
          },
          {
            id: 'cv-3',
            code: '第三/四章',
            title: '决策设计阶段造价预测与发承包合同价款约定',
            weight: '重点掌握',
            focusType: 'concept',
            keyPoints: ['生产能力指数法、系数估算法', '最高投标限价编制原则与投诉处理（开标前5天）', '不平衡报价策略与清标复核'],
            commonTraps: ['最高投标限价误差超过±3%时应责成招标人改正', '安全文明施工费、规费和税金不得作为竞争性费用'],
            crossExamLinks: ['监理投资控制', '一建经济'],
          },
          {
            id: 'cv-4',
            code: '第五章',
            title: '施工阶段合同价款调整与结算',
            weight: '高频核心',
            focusType: 'calculation',
            keyPoints: ['工程量偏差超过±15%的综合单价调整规则', '价格调值公式（权重法）与造价信息差额调整法', '不可抗力事件损失分担原则与工期/费用索赔', '预付款起扣点、进度款支付比例与质保金扣留'],
            commonTraps: ['±15% 调价时需先对比报价与招标控制价×(1-L)×(1-15%)', '不可抗力下承包人机械停置费和人员伤亡由承包人自负，工程本身及第三方由发包人承担'],
            crossExamLinks: ['造价案例-第五章结算', '监理合同与投资控制'],
          },
        ],
      },
      {
        id: 'cost-measurement',
        name: '建设工程技术与计量（土建/安装通用核心）',
        shortName: '技术与计量',
        examDurationMinutes: 150,
        fullScore: 100,
        passScore: 60,
        description: '覆盖工程地质、工程构造、工程材料、施工技术及工程量计算规范（建筑面积与清单算量规则）。',
        chapters: [
          {
            id: 'cme-1',
            code: '基础篇',
            title: '工程地质、构造与工程材料',
            weight: '重点掌握',
            focusType: 'concept',
            keyPoints: ['岩体结构、地下水对工程影响与边坡稳定措施', '民用/工业建筑构造（基础/墙体/楼板/屋面/变形缝）', '钢筋、水泥、混凝土配合比及外加剂性能'],
            commonTraps: ['伸缩缝不断基础，沉降缝基础必须断开', '不同品种水泥的适用环境（如火山灰/矿渣/粉煤灰水泥）'],
          },
          {
            id: 'cme-2',
            code: '核心篇',
            title: '建筑面积计算规范与清单工程量计算规则',
            weight: '高频核心',
            focusType: 'calculation',
            keyPoints: ['建筑面积全面积/1/2面积/不计算面积的界限（2.20m / 2.10m / 1.20m）', '土石方、桩基、砌筑、混凝土及钢筋工程清单算量规则', '屋面防水、保温隔热及措施项目（脚手架/模板）计算'],
            commonTraps: ['结构层高 vs 结构净高（坡屋顶/看台）的判定标准不同', '现浇混凝土柱/梁/板扣减关系与钢筋锚固搭接长度'],
            crossExamLinks: ['造价案例-第六章识图算量'],
          },
        ],
      },
      {
        id: 'cost-case',
        name: '建设工程造价案例分析',
        shortName: '造价案例',
        examDurationMinutes: 240,
        fullScore: 120,
        passScore: 72,
        description: '六大核心案例题型全覆盖：财务评价、方案比选、招投标、索赔与网络图、价款结算、识图算量与组价。',
        chapters: [
          {
            id: 'cc-1',
            code: '题型一',
            title: '建设项目投资估算与财务评价',
            weight: '高频核心',
            focusType: 'case',
            keyPoints: ['建设期利息、折旧摊销、总成本费用计算', '增值税、附加税、利润总额与所得税（含弥补亏损）', '资本金现金流量表与偿债备付率/利息备付率'],
            commonTraps: ['进项税额抵扣顺序（先抵扣固定资产可抵扣进项税）', '维持运营投资是否资本化及对现金流的影响'],
          },
          {
            id: 'cc-2',
            code: '题型二/三',
            title: '方案比选、价值工程与招投标案例',
            weight: '高频核心',
            focusType: 'case',
            keyPoints: ['决策树法、费用年值/现值比选与价值工程优化', '招投标程序合规性挑错（时间节点、评标委员会组成、废标条件）', '不平衡报价与资金时间价值综合评标'],
            commonTraps: ['挑错题必须先写“不妥之处”，再写“正确做法及规范依据”才能拿满踩分点'],
            crossExamLinks: ['监理案例-招投标与合同管理'],
          },
          {
            id: 'cc-3',
            code: '题型四/五',
            title: '双代号网络图索赔与工程价款结算',
            weight: '高频核心',
            focusType: 'case',
            keyPoints: ['结合双代号网络图判定工期索赔（看总时差）与费用索赔（人材机+规费+税金）', '窝工降效费率与管理费利润是否计取规则', '按月结算进度款、预付款扣回、调价、质保金与竣工结算尾款'],
            commonTraps: ['发包人原因窝工通常不计利润，新增工作才计管利规税', '安全文明施工费提前支付比例与扣回规则'],
            crossExamLinks: ['监理案例-进度与投资索赔'],
          },
        ],
      },
    ],
  },
  {
    id: 'supervision-engineer',
    name: '监理工程师',
    badge: '核心主推',
    subtitle: '概论法规 · 合同管理 · 目标控制 · 监理案例（强化监理职责、三控两管与案例踩分）',
    primary: true,
    subjects: [
      {
        id: 'sup-theory',
        name: '建设工程监理基本理论和相关法规',
        shortName: '监理概论',
        examDurationMinutes: 120,
        fullScore: 110,
        passScore: 66,
        description: '掌握监理性质、法律法规、监理组织机构、总监/专监/监理员职责、监理规划与实施细则、监理文件资料管理。',
        chapters: [
          {
            id: 'st-1',
            code: '第一/二章',
            title: '建设工程监理制度与相关法律法规',
            weight: '高频核心',
            focusType: 'regulation',
            keyPoints: ['强制实行监理的工程范围（3000万/5万㎡/学校影剧院等）', '建设工程质量管理条例与安全生产管理条例中监理单位法律责任', '生产安全事故等级划分与报告时限'],
            commonTraps: ['民用建筑 5 万㎡ 以上必须监理；成片开发住宅小区 5 万㎡ 以上', '安全事故监理单位应先要求整改，拒不整改向主管部门报告，严重时要求暂停施工并报告建设单位'],
            crossExamLinks: ['一建法规-质量与安全责任'],
          },
          {
            id: 'st-2',
            code: '第五/六/七章',
            title: '监理组织、职责分工与监理规划/细则',
            weight: '高频核心',
            focusType: 'case',
            keyPoints: ['总监理工程师不得委托给总监代表的 7 项核心职责', '监理规划（总监组织编写、监理单位技术负责人审批）与监理实施细则（专监编写、总监审批）', '危大工程专项施工方案审查与巡视/旁站/平行检验'],
            commonTraps: ['签发工程开工令、暂停令和复工令，审批监理实施细则等绝对不能委托给总监代表', '监理规划应在签订监理合同及收到设计文件后编制，第一次工地会议前报建设单位'],
            crossExamLinks: ['监理案例-监理职责必考题'],
          },
        ],
      },
      {
        id: 'sup-contract',
        name: '建设工程合同管理',
        shortName: '合同管理',
        examDurationMinutes: 120,
        fullScore: 110,
        passScore: 66,
        description: '覆盖标准招标文件、勘察设计/施工/总承包/材料设备采购合同示范文本及 FIDIC 合同条件。',
        chapters: [
          {
            id: 'sc-1',
            code: '第一至四章',
            title: '合同法律制度与工程招投标管理',
            weight: '重点掌握',
            focusType: 'regulation',
            keyPoints: ['代理关系、担保方式（保证/抵押/质押/留置/定金）', '资格预审与资格后审程序、经评审的最低投标价法 vs 综合评估法', '工程设计招标与材料设备采购招标评标细则'],
            commonTraps: ['定金不得超过主合同标的额的 20%，履约保证金不超过中标合同额 10%', '建筑工程一切险的责任范围与除外责任'],
            crossExamLinks: ['造价管理-招投标与合同法', '一建法规'],
          },
          {
            id: 'sc-2',
            code: '第六至九章',
            title: '标准施工合同、设计施工总承包合同与索赔管理',
            weight: '高频核心',
            focusType: 'case',
            keyPoints: ['施工合同文件解释优先顺序', '发包人/承包人/监理人在开工、隐蔽工程验收、变更、暂停施工中的时间节点', '索赔意向通知书（28天）与正式索赔报告流程', 'FIDIC 红皮书/黄皮书/银皮书适用范围'],
            commonTraps: ['隐蔽工程覆盖前通知监理人检查，监理人未按时检查后又要求重新检验的费用和工期归属', '设计施工总承包合同下发包人要求错误的处理（有条件/无条件条款）'],
            crossExamLinks: ['监理案例-合同索赔', '造价计价-合同价款调整'],
          },
        ],
      },
      {
        id: 'sup-control',
        name: '建设工程目标控制（质量 / 投资 / 进度）',
        shortName: '目标控制',
        examDurationMinutes: 180,
        fullScore: 160,
        passScore: 96,
        description: '三本教材合一，重点掌握质量检验与验收、质量统计分析方法、投资构成与结算、流水施工与网络计划控制。',
        chapters: [
          {
            id: 'sco-1',
            code: '质量控制',
            title: '工程施工质量控制、统计分析与验收',
            weight: '高频核心',
            focusType: 'concept',
            keyPoints: ['排列图（ABC分类）、因果分析图、直方图（折齿/孤岛/双峰/绝壁型原因）、控制图', '检验批、分项、分部、单位工程质量验收组织者与合格条件', '工程质量缺陷与质量事故处理程序（调查报告/处理方案/验收）'],
            commonTraps: ['分部工程由总监组织施工单位项目负责人和技术负责人等验收，地基基础和主体结构还需勘察/设计单位项目负责人参加', '质量事故技术处理方案由施工单位提出、经原设计单位同意签认'],
            crossExamLinks: ['监理案例-质量事故与验收'],
          },
          {
            id: 'sco-2',
            code: '投资控制',
            title: '投资构成、招标控制价、偏差分析与价款结算',
            weight: '高频核心',
            focusType: 'calculation',
            keyPoints: ['建筑安装工程费组成与资金时间价值计算', '工程计量原则与合同价款调整（变更/物价波动/索赔）', '赢得值法（投资偏差 CV、进度偏差 SV、绩效指数 CPI/SPI）'],
            commonTraps: ['赢得值法三条曲线（已完预算、计划预算、已完实际）的识别与纠偏措施'],
            crossExamLinks: ['造价计价-全章互通', '造价管理-挣值法'],
          },
          {
            id: 'sco-3',
            code: '进度控制',
            title: '流水施工、双代号网络计划与进度调整',
            weight: '高频核心',
            focusType: 'calculation',
            keyPoints: ['等节奏/成倍节拍/非节奏流水施工工期计算', '双代号网络图、单代号网络图与双代号时标网络图参数计算', '工期优化（压缩关键工作优选费率最小）与前锋线比较法'],
            commonTraps: ['多条关键线路压缩工期必须同时压缩各条关键线路上的工作', '前锋线中某工作拖延时间超过总时差才影响总工期，超过自由时差影响紧后工作最早开始'],
            crossExamLinks: ['造价管理-第三章', '监理案例-网络图大题'],
          },
        ],
      },
      {
        id: 'sup-case',
        name: '建设工程监理案例分析',
        shortName: '监理案例',
        examDurationMinutes: 240,
        fullScore: 120,
        passScore: 72,
        description: '6 道综合主观大题，重点考查监理职责挑错、招投标与合同索赔、质量安全事故处理、网络图进度控制与投资结算。',
        chapters: [
          {
            id: 'sca-1',
            code: '模块一',
            title: '监理组织职责、规划细则与危大工程挑错',
            weight: '高频核心',
            focusType: 'case',
            keyPoints: ['识别总监违规委托、监理规划/细则审批主体错误', '危大工程及超规模危大工程专家论证与签字审查程序', '工程暂停令签发条件与复工程序'],
            commonTraps: ['答挑错题必须逐条写明“不妥之处”+“理由/正确做法”，不要合并笼统作答'],
          },
          {
            id: 'sca-2',
            code: '模块二',
            title: '网络计划、工期/费用索赔与工程价款结算综合',
            weight: '高频核心',
            focusType: 'case',
            keyPoints: ['先画/审双代号网络图找关键线路与总时差', '逐事件判断责任归属（发包人/承包人/不可抗力）→ 是否给工期 → 是否给费用', '结合合同条款计算预付款、月进度款及竣工结算价'],
            commonTraps: ['事件叠加导致的关键线路转移必须重新计算剩余工期，切忌孤立相加'],
            crossExamLinks: ['造价案例-索赔与结算完全互通'],
          },
        ],
      },
    ],
  },
  {
    id: 'first-constructor',
    name: '一级建造师（扩展）',
    badge: '扩展支持',
    subtitle: '经济 · 法规 · 项目管理 · 专业实务（与造价/监理公共课考点联动）',
    primary: false,
    subjects: [
      {
        id: 'fc-common',
        name: '公共课核心联动（经济 / 法规 / 管理）',
        shortName: '一建公共课',
        examDurationMinutes: 180,
        fullScore: 130,
        passScore: 78,
        description: '聚焦与造价、监理高度重叠的招投标法、合同管理、资金时间价值、网络计划与成本控制。',
        chapters: [
          {
            id: 'fc-1',
            code: '高频联动',
            title: '工程经济、法规与进度成本管理核心考点',
            weight: '高频核心',
            focusType: 'calculation',
            keyPoints: ['资金等值计算与工程量清单计价', '招投标、施工许可、安全生产与质量保修期', '双代号网络图与赢得值法成本进度控制'],
            commonTraps: ['保修期最低年限：地基主体合理使用年限、防水 5 年、供热供冷 2 个采暖/供冷期、管线设备装修 2 年'],
            crossExamLinks: ['造价管理/计价', '监理概论/合同/目标控制'],
          },
        ],
      },
    ],
  },
];

export const FORMULA_CARDS: readonly FormulaCard[] = [
  {
    id: 'f-cost-npv',
    examId: 'cost-engineer',
    subjectName: '造价管理 / 案例',
    title: '名义利率与有效利率换算',
    formula: 'i_eff = (1 + r / m)^m - 1',
    mnemonic: '口诀：年名义除以计息次，加1的m次方再减1；收付周期不一致，先换算到收付周期有效利率。',
    trap: '易错点：按季计息、按半年支付时，需先算出半年有效利率 (1 + r/4)^2 - 1。',
  },
  {
    id: 'f-cost-interest',
    examId: 'cost-engineer',
    subjectName: '工程计价 / 造价案例',
    title: '建设期贷款利息计算',
    formula: 'q_j = (P_{j-1} + 1/2 * A_j) * i',
    mnemonic: '口诀：当年借款算半年，以前本利算全年；建设期只计息不还本。',
    trap: '易错点：若题目给出的是名义利率且按季/半年计息，必须先转为年有效利率 i 再代入。',
  },
  {
    id: 'f-cost-adjust',
    examId: 'cost-engineer',
    subjectName: '工程计价 / 监理投资',
    title: '工程量偏差超 ±15% 综合单价调整',
    formula: 'P_2 = P_0 * (1 - L) * (1 - 0.15)；P_3 = P_0 * (1 + 0.15)',
    mnemonic: '口诀：增超15%只调超出部分（且报价高于上限才调低）；减超15%调剩余全部（且报价低于下限才调高）。',
    trap: '易错点：报价下浮率 L = (1 - 中标价 / 招标控制价) × 100%，注意扣除暂列金额后再算 L。',
  },
  {
    id: 'f-sup-network',
    examId: 'supervision-engineer',
    subjectName: '监理目标控制 / 造价管理',
    title: '双代号网络图六时参数与总时差',
    formula: 'TF = LS - ES = LF - EF；FF = min(ES_紧后) - EF',
    mnemonic: '口诀：早开早完顺着加，取大定早开；迟完迟开逆着减，取小定迟完；总差迟减早，自差紧后早开减本早完。',
    trap: '易错点：判定工期索赔看总时差 TF，只有延误时间 Δ > TF 时才可索赔工期 Δ - TF。',
  },
  {
    id: 'f-sup-earned-value',
    examId: 'supervision-engineer',
    subjectName: '监理投资控制 / 造价管理',
    title: '赢得值法（挣值法）偏差与绩效指数',
    formula: 'CV = BCWP - ACWP；SV = BCWP - BCWS；CPI = BCWP / ACWP；SPI = BCWP / BCWS',
    mnemonic: '口诀：已完预算永远站前面（减实际是费用偏差，减计划是进度偏差）；大于0/大于1都是好事（省钱/提前）。',
    trap: '易错点：ACWP 和 BCWS 顺序写反会导致正负号完全相反。',
  },
  {
    id: 'f-sup-prepay',
    examId: 'cost-engineer',
    subjectName: '造价案例 / 监理案例',
    title: '工程预付款起扣点公式',
    formula: 'T = P - M / N',
    mnemonic: '口诀：起扣点 = 承包工程合同总额(扣暂列金额) - 预付款 / 主材占比。',
    trap: '易错点：合同总额 P 必须先扣除暂列金额（和题目规定的单列安全文明施工费）再计算预付款与起扣点。',
  },
];

export const DAY_COMPARISON_ITEMS: readonly DayComparisonItem[] = [
  {
    id: 'd-5',
    days: '5 日',
    scenario: '招标文件发售期最少天数；对最高投标限价的投诉时限（开标前5天）',
    examScope: '造价计价 / 监理合同',
    note: '发售期“不得少于5日”，澄清修改若不足15日需顺延截止时间。',
  },
  {
    id: 'd-7',
    days: '7 天',
    scenario: '监理人收到承包人竣工验收申请后审查回复；预付款发包人收到支付申请后审查签发；一般进度款核实',
    examScope: '监理合同 / 造价计价',
    note: '口诀：紧急审核、开工通知（提前7天）、预付款审查多为 7 天。',
  },
  {
    id: 'd-14',
    days: '14 天',
    scenario: '标准施工合同中变更估价申请/审核、进度款支付证书签发与支付、不可抗力持续发生阶段报告',
    examScope: '造价计价 / 监理合同',
    note: '清单计价规范中工程计量、进度款核实、变更估价常见为 14 天。',
  },
  {
    id: 'd-15',
    days: '15 日',
    scenario: '招标文件澄清修改距投标截止最少天数；中标通知书发出后向主管部门提交招投标情况书面报告',
    examScope: '造价管理 / 监理合同 / 一建法规',
    note: '资格预审文件澄清修改为提交申请截止前 3 日，招标文件为 15 日。',
  },
  {
    id: 'd-28',
    days: '28 天',
    scenario: '索赔意向通知书提交、正式索赔报告提交、监理人答复索赔、竣工结算申请提交、发包人核对结算',
    examScope: '造价案例 / 监理案例',
    note: '口诀：索赔与竣工结算几乎全线 28 天（过期不提索赔意向则丧失索赔权）。',
  },
  {
    id: 'd-30',
    days: '30 日',
    scenario: '中标通知书发出后签订书面合同；质量事故/安全事故报告后补报（一般安全事故30日，火灾/道路交通7日）',
    examScope: '监理概论 / 造价管理 / 一建法规',
    note: '签合同 30 日内；退还投标保证金为签合同后 5 日内。',
  },
];

export const CASE_PRACTICE_PRESETS: readonly CasePracticePreset[] = [
  {
    id: 'case-sup-duty',
    examId: 'supervision-engineer',
    subjectName: '监理案例分析',
    title: '总监理工程师职责委托与危大工程审批挑错',
    points: 20,
    background:
      '某住宅工程建筑面积 6.8 万㎡，施工前发生如下事件：①总监理工程师书面授权总监理工程师代表负责审批《监理实施细则》、签发《工程开工令》并组织编写《监理规划》；②深基坑开挖深度 6.5m，施工单位编制专项施工方案后，由项目技术负责人签字即报送项目监理机构审查，专业监理工程师审查后直接签字同意实施。',
    question:
      '逐项指出事件①、事件②中的不妥之处，并写出正确做法及依据。',
    scoringPoints: [
      '事件①不妥之处1：总监授权总监代表审批《监理实施细则》不妥（2分）；正确做法：应由总监理工程师亲自审批《监理实施细则》（2分）。',
      '事件①不妥之处2：总监授权总监代表签发《工程开工令》不妥（2分）；正确做法：签发工程开工令属于总监不得委托的职责，应由总监签发（2分）。',
      '事件①不妥之处3：总监授权总监代表组织编写《监理规划》不妥（2分）；正确做法：应由总监理工程师组织编制《监理规划》，并报监理单位技术负责人审批（2分）。',
      '事件②不妥之处1：专项施工方案仅由项目技术负责人签字报审不妥（2分）；正确做法：应由施工单位技术负责人审核签字、加盖单位公章后报审（2分）。',
      '事件②不妥之处2：深基坑开挖深度 6.5m（超过 5m 属超规模危大工程）未经专家论证且由专业监理工程师直接签字同意不妥（2分）；正确做法：施工单位应组织召开专家论证会，方案修改完善并经施工单位技术负责人、总监理工程师审查签字加盖执业印章后方可实施（2分）。',
    ],
  },
  {
    id: 'case-cost-claim',
    examId: 'cost-engineer',
    subjectName: '造价案例分析',
    title: '发包人设计变更与不可抗力引起的工期和费用索赔',
    points: 20,
    background:
      '某工程合同工期 180 天，人工单价 200 元/工日（窝工费按 120 元/工日计），机械台班单价 1000 元/台班（折旧费 400 元/台班），管理费和利润按人材机之和的 15% 计，规费和税金合计费率 12%。施工中发生两起事件：①因发包人修改基础设计，导致关键工作 A 停工 5 天，窝工 40 工日，自有机械闲置 5 台班，并增加工程量直接费（人材机）30000 元；②随后遭遇罕见特大暴雨（不可抗力），导致关键工作 B 停工 4 天，已完工程受损修复费用 25000 元，承包人施工机械受损 8000 元，现场施工人员窝工 30 工日。',
    question:
      '分别判断事件①、②承包人可否提出工期索赔和费用索赔？若可以，列出详细计算步骤并求出可索赔总工期和总费用（结果保留两位小数）。',
    scoringPoints: [
      '事件①判定：因发包人修改设计造成且 A 为关键工作，工期与费用索赔均成立（2分）；可索赔工期 = 5 天（2分）。',
      '事件①窝工费用：窝工不计管理费和利润，只计规费和税金：(40×120 + 5×400) × (1 + 12%) = 6800 × 1.12 = 7616.00 元（4分）。',
      '事件①新增工程量费用：计取管理费、利润、规费和税金：30000 × (1 + 15%) × (1 + 12%) = 38640.00 元（4分）。',
      '事件②判定：不可抗力导致关键工作 B 停工，工期索赔成立，可索赔工期 = 4 天（2分）。',
      '事件②费用判定：已完工程修复费用 25000 元由发包人承担（若为含税/不含税需按题干口径计规税，此处 25000 × (1 + 12%) = 28000.00 元或按直接含税说明）；承包人机械受损 8000 元及窝工 30 工日由承包人自行承担，不得索赔（4分）。',
      '汇总：总可索赔工期 = 5 + 4 = 9 天；总可索赔费用 = 7616 + 38640 + 28000 = 74256.00 元（2分）。',
    ],
  },
];

export const LESSON_MODES: readonly {
  readonly id: LessonModeId;
  readonly label: string;
  readonly description: string;
  readonly interactive: boolean;
}[] = [
  {
    id: 'systematic',
    label: '系统精讲课',
    description: '按考点脉络精讲 + 易混对比表 + 随堂真题测验（适合打基础）',
    interactive: true,
  },
  {
    id: 'case-drill',
    label: '案例/计算实战课',
    description: '聚焦白板分步演算、网络图/造价公式推导与案例踩分点挑错',
    interactive: true,
  },
  {
    id: 'sprint-review',
    label: '考前冲刺口诀课',
    description: '浓缩高频考点、数字天数对比与记忆口诀，适合 10 分钟碎片化冲刺',
    interactive: false,
  },
];

export function getExamTrack(trackId: ExamTrackId): ExamTrack {
  return EXAM_TRACKS.find((t) => t.id === trackId) ?? EXAM_TRACKS[0];
}

export function buildExamLessonRequirement(params: {
  track: ExamTrack;
  subject: ExamSubject;
  chapter: ExamChapter;
  mode: LessonModeId;
  activeMaterialNames: readonly string[];
  activeMaterialYear?: string;
  materialExcerpt?: string;
  customFocus?: string;
}): string {
  const {
    track,
    subject,
    chapter,
    mode,
    activeMaterialNames,
    activeMaterialYear,
    materialExcerpt,
    customFocus,
  } = params;

  const modeInstruction =
    mode === 'case-drill'
      ? '本节课采用【案例/计算实战模式】：至少安排 2 道典型工程案例题或计算推导题，在白板上逐步列出计算公式与每一步数值，并明确标注阅卷“踩分点”与易扣分陷阱。'
      : mode === 'sprint-review'
        ? '本节课采用【考前冲刺口诀模式】：节奏紧凑，重点提炼高频数字、时间节点、责任主体对比表和朗朗上口的记忆口诀，最后附 3~5 道高频易错单选/多选题。'
        : '本节课采用【系统精讲模式】：先建立本章知识框架，再逐一拆解高频考点与易错陷阱，穿插 AI 考友提问互动和随堂检测题。';

  const materialSection =
    activeMaterialNames.length > 0
      ? `\n【已关联电子教材与规范（${activeMaterialYear || '当前生效版本'}）】：${activeMaterialNames.join('、')}。请优先以这些教材和最新国家规范口径为准，严禁使用过期旧规范。`
      : '\n【规范口径提示】：请基于中国住建部及国家现行最新工程建设法律法规、工程量清单计价标准与监理规范讲解，若涉及近年新旧规范差异请特别提醒考生以最新版官方教材为准。';

  const excerptSection = materialExcerpt?.trim()
    ? `\n【教材/讲义摘录参考】：\n${materialExcerpt.trim().slice(0, 2000)}`
    : '';

  const crossLinks =
    chapter.crossExamLinks && chapter.crossExamLinks.length > 0
      ? `\n【跨证联动提示】：本章内容与 ${chapter.crossExamLinks.join('、')} 高度互通，请在讲解时点出异同，帮助考生一举多得。`
      : '';

  return [
    `请为备考【${track.name} - ${subject.name}】的在职工程师考生生成一节高质量的多智能体互动备考课。`,
    `【授课章节】：${chapter.code} ${chapter.title}（考频：${chapter.weight}）`,
    `【核心考点】：${chapter.keyPoints.join('；')}`,
    `【高频易错陷阱】：${chapter.commonTraps.join('；')}`,
    `【教学模式要求】：${modeInstruction}`,
    `【角色分工要求】：AI 讲师扮演资深建工考证名师（语言干练、重实战、善用表格与口诀、明确指出阅卷采分关键词）；AI 考友扮演在职备考学员，专门针对易混天数、公式符号、责任归属提出实战疑问。`,
    materialSection,
    crossLinks,
    customFocus?.trim() ? `\n【考生补充要求】：${customFocus.trim()}` : '',
    excerptSection,
  ]
    .filter(Boolean)
    .join('\n');
}
