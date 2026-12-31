# 日常维护指南

## 发表杂谈：只新增一个文件

复制 templates/post.md 到 _posts/2026-10-20-example.md，修改标题、介绍、日期和正文。文件名日期与正文日期一致。Markdown 支持标题、段落、列表和图片。文章自动显示在首页和杂谈列表，不需要额外登记。图片放 assets/images/posts/<文章名>/，引用 /assets/images/posts/<文章名>/图片名.jpg。未来日期文章按 Jekyll 默认行为到日期后下次构建才会出现；草稿放 _drafts/。

## 新增小游戏或小工具：一个目录和一张介绍卡

1. 把完整文件夹放到 apps/<英文短名>/，入口命名 index.html。图片、脚本等保持在文件夹内，引用使用相对路径。
2. 复制 templates/project.md 到 _projects/<英文短名>.md。
3. 填写 title、description、date、link 和 kind。kind 可取 "game" 或 "tool"，link 可填 "/apps/example/"。order 为排列顺序，card_title 和 card_label 为卡片的大小标题。可选的 art 对应 _includes/shelf-cards.html 中的插画，省略时显示标题首字。
4. 给作品入口加入返回网站的链接。栏目卡片自动生成，不要逐页修改菜单。

涉及 API 密钥、服务器或打包流程的项目，应先让 Codex 检查兼容性。不要把密钥写进网页。

## 生活记录：一处数据，多处展示

- _data/books.json 保存 title、author、date、cover、review、color。按原顺序追加，保留短评中的换行和十六进制主题色。
- _data/movies.json 保存 title、english、director、date、url、minutes、poster、durationSource、color。minutes 为正整数，可选 edition 和 posterSource。筛选默认折叠，统计始终可见。不要添加评价。
- _data/games.json 保存 id、name、platform、duration、date，可选 engName 和 url。时长按小时记录。
- 以上日期使用 YYYY-MM-DD。BookLife 和 MovieLife 保留独立设计和原网址，无需手工编辑 HTML。
- _data/xbox.json 单独记录购买清单。purchaseDate 沿用 YYYY年M月D日。保留平台及版本信息。商品 ID 对应 liferecords/Lifenotes/Gamelist/posters/ 内的 JPG，data.js 构建时自动生成。

## 新图片

首次运行 npm install --no-save --no-package-lock sharp playwright@1.56.1。书封和海报可放在 assets/images/books/ 和 assets/images/movies/，在 JSON 中填写以 / 开头的 JPG 或 PNG 站内路径。运行 node scripts/optimize-images.cjs 生成 WebP 并更新路径，同时补齐缺少的 Xbox 缩略图。替换已有 Xbox 封面后加 --refresh-xbox。保留已有公开原图路径。

五个主页面共用 _layouts/corner.html 和 assets/css/corner.css。四个栏目另共用 sections.css。各页差异放在 corner-栏目名.css。

## 栏目与旧链接

顶部导航来自 _data/navigation.json。网站当前栏目：首页、生活记录、小游戏、小工具、杂谈。生活记录只包含 GameLife、BookLife、MovieLife 三个入口，宽屏一行三列，窄屏一列。原随记页转到杂谈；数字拼图在小游戏页；游戏购买清单、Xbox 50、作家作品目录统一收录于杂谈，原页面及 URL 保留。现有独立文字页面在 _projects 中使用 kind: note，与 _posts 文章按日期合并显示；新的杂谈仍优先使用 _posts。

旧年度页面和生涯全成就 URL 都保留跳转。旧年度游戏页默认转到全记录，可通过 /records/games/?year=2026 筛选。不要直接删除别人可能收藏的 URL。

## 检查与发布

运行 node scripts/check-source.cjs。安装 Ruby/Bundler 后运行 bundle install、bundle exec jekyll build、node scripts/check-links.cjs。GitHub PR 自动执行相同构建和链接检查。

让 Codex 在分支提交改动、创建 PR。确认预览和检查后再合并，沿用仓库原有 GitHub Pages 发布。不要用浏览器直接打开源 HTML 判断 Jekyll 页面是否正常，应先构建。

## 布局回归测试

构建后在仓库根目录执行 python -m http.server 4173 --bind 127.0.0.1 --directory _site。另开终端执行 node scripts/test-layout.cjs。Windows 默认使用 Edge，其他环境先运行 npx playwright install chromium。自动检查包含 375 像素深色和 1366 像素浅色布局。
