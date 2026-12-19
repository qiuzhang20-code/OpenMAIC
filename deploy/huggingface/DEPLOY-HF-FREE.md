# 0 元云端部署指南：Hugging Face Spaces + Neon 免费 PostgreSQL

> 目标：**0 元服务器费**，电脑关机后手机、平板、电脑浏览器随时访问你的专属「一级造价 + 监理工程师」OpenMAIC 学习平台；电子教材索引与课程记录永久保存在云端免费数据库，容器休眠重启也不会丢失。

---

## 第 1 步：免费创建云端 PostgreSQL 数据库（约 2 分钟）

推荐使用 **Neon**（永久免费档 0.5GB PostgreSQL，足够个人存几百节课和几十本教材文本索引）或 **Supabase**：

1. 打开 https://neon.tech ，直接用你的 **GitHub 账号（`qiuzhang20-code`）** 一键登录。
2. 点击 **Create Project**，项目名填 `openmaic-exam`，区域选离自己近的（如 Singapore），点击创建。
3. 创建完成后，在 Dashboard 复制 **Connection string**（形如）：
   ```text
   postgres://neondb_owner:xxxx@ep-xxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require
   ```
   先记下来，后面作为 `DATABASE_URL` 填进 Hugging Face。

---

## 第 2 步：免费创建 Hugging Face Docker Space（约 3 分钟）

1. 打开 https://huggingface.co/new-space 登录或注册账号。
2. 填写 Space 信息：
   * **Space name**：例如 `exam-prep-studio`
   * **SDK**：选择 **Docker** → **Blank**
   * **Hardware**：选择 **CPU basic · 2 vCPU · 16 GB RAM · Free**（永久免费）
   * **Visibility**：建议选 **Public**（方便手机浏览器直接打开，无需在手机反复登录 HF 账号；我们下面会配 `ACCESS_CODE` 个人访问口令，陌生人进不来）
3. 点击 **Create Space**。
4. 在新建的 Space 页面里，将你的 GitHub 仓库 `https://github.com/qiuzhang20-code/OpenMAIC` 同步过来（或者在 Space 的 `README.md` 顶部确保包含以下配置）：

```yaml
---
title: 建工考证智能学习平台
emoji: 🎓
colorFrom: blue
colorTo: indigo
sdk: docker
app_port: 3000
pinned: false
---
```

> **最省事的同步方式**：在 Hugging Face Space 的 `Settings` 中关联 GitHub，或本地/GitHub Actions 推送到 HF Space 仓库。

---

## 第 3 步：在 Hugging Face 后台填入 3 个环境变量（Secrets）

进入 Space 的 **Settings → Variables and secrets → New secret**，添加以下 3 项（只需填这 3 个，系统启动时会自动生成 `openmaic.yml`）：

| Secret 名称 | 填写内容 | 作用 |
| :--- | :--- | :--- |
| `DATABASE_URL` | 第 1 步从 Neon 复制的 PostgreSQL 连接串 | 永久保存课程记录与已上传的电子教材文本库（休眠不丢） |
| `ACCESS_CODE` | 你自己设定的个人访问密码（例如 `my-exam-2026`） | 保护你的专属平台，别人打开需要输密码，防止被刷 API 费用 |
| `DEEPSEEK_API_KEY`（或 `GEMINI_API_KEY` / `OPENAI_API_KEY`） | 你的大模型 API Key | 驱动多智能体名师讲课、案例题“踩分点”批改 |

*(可选：`OPENMAIC_SECRET_KEY` 填任意 32 位随机字符串，用于加密服务端会话。)*

---

## 第 4 步：等待自动构建完成，手机直接开用！

1. 保存 Secrets 后，Hugging Face 会自动执行 `Dockerfile` 构建镜像（首次约 8~15 分钟，之后启动很快）。
2. 状态变为 **Running** 后，点击页面右上角菜单 → **Embed this Space / Direct URL**（形如 `https://你的用户名-exam-prep-studio.hf.space`）。
3. **手机端使用方法**：
   * 手机浏览器打开这个网址，输入你设定的 `ACCESS_CODE`；
   * 点击浏览器的 **“添加到主屏幕”**，桌面就会出现一个图标，像独立 App 一样随时打开；
   * 点击首页的 **「进入建工考证中心」**（或直接访问 `/exam-prep`），即可开始造价/监理同步听课、上传电子教材 PDF、练习案例踩分点批改！

---

## 常见问题

* **Q：超过 48 小时没打开，Space 休眠了怎么办？**
  A：手机打开网址后点击“Restart / Wake up”，等待约 30~60 秒即可恢复运行；你的所有课程和教材索引都在 Neon 云端数据库里，**完全不会丢失**。
* **Q：如何把以后整理好的 2026 版造价/监理电子教材更新进去？**
  A：手机或电脑打开 `/exam-prep` → 切换到 **「电子教材与规范库」** → 选择科目与年份（如 `2026`）→ 上传 PDF/TXT 即可，系统会自动提取文本并存入云端 PostgreSQL。
