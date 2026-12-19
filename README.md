# 臻辉班 · 班级纪念册（2028）

单页静态站点 + Cloudflare Pages Functions + D1。班级照片、弹幕留言、照片评论、背景音乐都在这一页里。

```
.
├── index.html              页面本体（结构 / 样式 / 脚本内联，单文件）
├── 404.html                自定义 404
├── favicon.ico             站点图标（多尺寸）
├── _headers                Cloudflare Pages 响应头（缓存 + 安全头）
├── assets/
│   ├── fonts/              NotoSerifSC.woff2、MaShanZheng.woff2（子集化字体）
│   ├── img/                班级照片、班徽、favicon 与分享图
│   └── music/              背景音乐与封面
├── media/                  歌词 *.lrc
├── functions/api/          Pages Functions
│   ├── messages.js         留言墙接口
│   ├── photo-comments.js   照片评论接口
│   ├── gallery.js          相册动态清单
│   ├── quotes.js           黄氏语录动态清单
│   └── photo-image/        从 KV 读取相册图片
├── db/schema.sql           D1 建表脚本
├── db/content-seed.sql     相册/语录初始数据
└── tools/make-fonts.py     字体子集化脚本（改了页面文案后重跑）
```

## 部署

### 1. 建 D1 数据库

```bash
npx wrangler d1 create zhenhui
```

把返回的 `database_id` 记下来，然后执行建表脚本（面板 Console 粘贴执行也可以）：

```bash
npx wrangler d1 execute zhenhui --remote --file=db/schema.sql
```

### 2. 建 Pages 项目并绑定 D1

**函数只能靠 Git 集成或 Wrangler 部署。** 在面板里拖文件夹 / 传 zip（Direct Upload）**不会编译 `functions/` 目录**，只会上静态页面，留言和照片评论接口 404。

**方式 A：Git 集成（当前项目用的就是这个）**

推送到 GitHub，Cloudflare 自动构建。项目设置里：

| 设置 | 值 |
|---|---|
| Build command | 留空 |
| Build output directory | `/`（`index.html` 所在目录） |

`functions/` 必须和 `index.html` 并排放在仓库根目录，**不能塞进 `dist/` 之类的构建输出目录**，否则不会被编译。

**方式 B：Wrangler**

```bash
cd 2028-main                 # 必须在含 functions/ 的这一层执行
npx wrangler login
npx wrangler pages deploy .
```

`functions/` 是按"命令执行目录"查找的，所以一定要 `cd` 进来再 `deploy .`；在上一层执行 `deploy 2028-main` 会漏掉接口。

然后在 **Settings → Functions → D1 database bindings** 添加绑定：

| 项目 | 值 |
|---|---|
| Variable name | `DB`（必须是 `DB`，接口都读 `env.DB`） |
| D1 database | 主站使用的同一个数据库 |

再添加 **KV namespace binding**：

| 项目 | 值 |
|---|---|
| Variable name | `PHOTOS`（必须是 `PHOTOS`） |
| KV namespace | `zhenhui-photos`（后台照片存储） |

绑定是项目级的，之后重新部署不会丢；只有新建项目时要重新加。绑定改完需要重新部署一次才生效。

首次启用相册/语录管理时，执行：

```bash
npx wrangler d1 execute <数据库名> --remote --file=db/content-seed.sql
```

后台照片会写入 KV，主站通过 `/api/photo-image/gallery/...` 读取；不再直接依赖静态 `assets/img`。替换照片不会改变评论索引。

访问统计首次启用时执行：

```bash
npx wrangler d1 execute <数据库名> --remote --file=db/site-visits.sql
```

已有 `site_visits` 表要补访客画像用的经纬度 / ASN 字段，执行一次 `db/migrate-visitor-geo.sql`，旧记录再执行 `db/backfill-visitor-geo.sql` 按城市补坐标。新访问由 `functions/api/visit.js` 从 Cloudflare `request.cf` 写入经纬度、ASN 和运营商。

### 3. 本地预览

```bash
npx wrangler pages dev . --d1=DB=<database_id>
```

`index.html` 必须放在站点根目录，`functions/` 也必须叫这个名字，否则接口不会生效，留言墙会显示"留言暂时连不上"。

## 接口约定

两个接口都靠请求头 `X-Client-Id` 识别"是不是本机发的"：

- `client_id` 存在浏览器 localStorage，**只在服务端参与比对，任何响应里都不会返回**
- 响应里的 `mine` 表示这条是否属于当前浏览器
- 响应里的 `author` 是 client_id 的短哈希，仅用于前端去重
- 删除必须同时提供 `id` 和 `client_id`（相当于删除口令），删不到行会返回 404

| 接口 | 方法 | 说明 |
|---|---|---|
| `/api/messages` | GET | 最新 300 条，倒序 |
| `/api/messages` | POST | 发布留言，5 秒冷却，每客户端每小时 30 条 |
| `/api/messages` | DELETE | 删除自己的留言 |
| `/api/photo-comments?gallery=&photo=` | GET | 某张照片的评论，最多 50 条 |
| `/api/photo-comments` | POST | 发布评论，5 秒冷却；记录 IP/地区/UA |
| `/api/photo-comments` | DELETE | 删除自己的评论 |
| `/api/gallery` | GET | 相册动态清单（D1 + KV） |
| `/api/quotes` | GET | 黄氏语录动态清单（D1） |
| `/api/photo-image/gallery/...` | GET | 从 KV 读取照片 |
| `/api/visit` | POST | 访问统计上报（5 个站点来源）；写入 IP、UA、地区、经纬度、ASN |

新留言/评论会记录 `ip`、`country`、`city`、`region`、`user_agent`，仅用于管理后台审核。旧数据没有这些字段，显示为未记录。

## 改内容时的注意事项

**改文案后字体可能缺字。** 正文字体是 Noto Serif SC 的 GB2312 子集（覆盖 6763 个常用汉字），手写体只包含当前页面用到的字。如果新增了生僻字：

1. 下载 [Noto Serif SC](https://fonts.google.com/noto/specimen/Noto+Serif+SC) 与 [Ma Shan Zheng](https://fonts.google.com/specimen/Ma+Shan+Zheng) 的 TTF
2. `pip install fonttools brotli`
3. `python tools/make-fonts.py --noto NotoSerifSC-VF.ttf --mashan MaShanZheng-Regular.ttf`
4. 把 `index.html` 里 `@font-face` 的 `?v=1` 改成 `?v=2`，避免老访客拿到旧缓存

**换图片时**，如果文件名不变，最多要等 1 天缓存过期（见 `_headers`）；想立刻生效就改名或加 `?v=N`。

**歌词文件**统一用英文名：`media/zhenhui.lrc`、`media/zaijian.lrc`、`media/memory.lrc`。

## 已验证的行为

- 留言发出后，"我的留言"立即出现，且不会重复
- 删除留言失败时会把条目放回列表并提示，不会假装删掉
- 留言内包含 `& < >` 等字符时原样显示
- 时间统一按北京时间显示（服务端存 UTC，前端按本地时区格式化）
- 深色/浅色无关；`prefers-reduced-motion` 下动画全部关闭
