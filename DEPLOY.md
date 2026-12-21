# 冬日奇境 · 给部署助手

请先识别文件结构。只发布经所有者确认的仓库和分支，避免覆盖现有内容。完成后返回正式 HTTPS 地址、提交版本、验证记录与未完成项。涉及对外宣传、支付或小程序提审时另行确认。

## 方案一，预构建包 Winter-Web.zip

解压后根目录有 index.html、assets、detective、classic.html、wasm 和 .nojekyll。将解压后的内容保持相对路径提交到独立的发布分支，GitHub Pages 从该分支根目录发布。不要把压缩包本身当作网站上传。不要使用 SPA 重写覆盖静态资源。无需 Node。可直接发布到其他静态网站托管平台。Windows 离线打开请完整解压后双击 index.html，文件模式会转入同目录 Winter-Reverie.html，公网模式按需加载。

## 方案二，源码包 Winter-GitHub.zip

此包用于开发与自动构建。解压至项目根目录，保留隐藏目录 .github，使用 Git 提交到 main。Pages 发布源选 GitHub Actions。工作流使用 Node 24，依次 npm ci、npm run pages 并部署 pages 目录。先收到发布许可再推送。请勿把根目录源码直接当静态站点。开发使用 npm run dev，联机逻辑检查 npm test。未包含本地数据库和密钥。

## 验证与后续

检查正式 HTTPS 地址及仓库子路径。用无痕浏览器分别打开 ?scene=book、?scene=park、?scene=ride、?scene=gift、?scene=globe、?scene=game。检查图片、字体、WebGL、触控、音频解锁、刷新、下载和手机真机。不能把 localhost 或局域网地址交作公网链接。

静态版只提供本地单人功能。多人版需要独立部署 Node、Socket.IO 和持久化 SQLite，建议由同域反向代理提供 dist 和 Socket.IO。公开前复核图片授权、隐私、限流与访问控制。勿将用户上传内容放进公开仓库。

小程序阶段需先确定平台及账号主体，核对平台允许的网页容器与域名条件，再接入正式 HTTPS 站点。重点测试 WebGL、音频、相机权限、相册保存与分享。不能直接把网页 ZIP 当作原生小程序上传。不支持网页容器的目标需另做移植。
