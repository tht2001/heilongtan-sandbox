# 《桥上，雪又落了》源码练习

先读[完整教程](../../教程_沙盘叙事短片与字幕.md)。本目录当前为“大雪夜景”修订版：前9秒回忆/白昼/起风，9秒后进入夜景，16—40秒保持大雪和积雪。本目录提供实际影片的源码；音乐、依赖库、生成页面与成片不在Git中。不要直接把这个目录当作已完成的视频网页发布。

## 文件

- `prepare.cjs`：读取仓库根目录沙盘，创建本地影片页面和场景副本。
- `film.js`：女孩、伞、人物姿态、七段镜头、风、昼夜、雪与脚印；结尾保留雪中空桥，不使用后来取消的全园远景；入口为 `renderFilm(t)`。
- `add-captions.cjs`：八句心声字幕的时间及文案，生成ASS、SRT和文案Markdown。

准备脚本针对本仓库当前场景结构编写，依赖 `scene-v2.js` 中的命名与初始化形式。将来场景结构改变后，要检查生成结果，不能认为字符串替换会自动适配。它只写本目录的生成文件，不修改根目录沙盘。

## 准备一次

需要Node.js、FFmpeg、FFprobe以及可用的Chromium渲染环境。以下在PowerShell中执行，从仓库根目录进入：

```powershell
Set-Location examples/snowy-bridge-vigil
node prepare.cjs

curl.exe -fL https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js -o assets/three.min.js
curl.exe -fL https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/controls/OrbitControls.js -o assets/OrbitControls.js
curl.exe -fL https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/objects/Reflector.js -o assets/Reflector.js
curl.exe -fL https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js -o assets/gsap.min.js
```

下载失败时先修复依赖，不要继续导出空白画面。这些文件一经准备，渲染画面时就不依赖CDN临时请求。依赖本身的授权与署名要求仍适用。

自行将可使用的约40秒音乐复制为 `assets/snowy-bridge-vigil.mp3`。先用FFprobe检查长度；示例音轨声明39.7335秒。换曲后同时检查生成页面中的音轨时长和40秒故事是否匹配。未提供音乐的公开示例不能重现原片音效。

## 检查、预览、导出

以下是固定版本的CLI写法；若在AI技能环境中操作，应优先遵守已安装技能要求的启动器规则。本次本机实际使用已安装启动器运行同一0.10.33版本。首次执行可能需要下载CLI及浏览器。

```powershell
npx --yes hyperframes@0.10.33 doctor --json
npx --yes hyperframes@0.10.33 check --json
npx --yes hyperframes@0.10.33 snapshot --at 2,8,14,20,26.5,33,37 --output snapshots
npx --yes hyperframes@0.10.33 preview --background
```

查看命令打印的本地预览链接和截图。确认所有镜头后，再执行：

```powershell
npx --yes hyperframes@0.10.33 render --quality delivery --fps 30 --workers 1 --browser-gpu --output '桥上，雪又落了.mp4'
ffprobe -v error -show_entries format=duration:stream=codec_type,codec_name,width,height,pix_fmt -of json '桥上，雪又落了.mp4'
```

`--browser-gpu`适用于本次实际设备；其他电脑先看doctor与渲染日志，GPU不可用时调整，不要硬套。本次使用单个worker，避免同时启动多个大型三维页面。

## 添加或修改字幕

```powershell
node add-captions.cjs
ffmpeg -i '桥上，雪又落了.mp4' -vf 'ass=captions.ass' -c:v libx264 -preset fast -crf 18 -pix_fmt yuv420p -c:a copy -movflags +faststart '桥上，雪又落了_心声字幕版.mp4'
```

本次在Windows宋体存在的环境下渲染，其他设备须确认字体或修改ASS字体名。脚本采用本片0—40秒的时间格式；制作一分钟以上的新片时应扩展SRT时间格式，不能直接沿用。

修改 `add-captions.cjs` 中的 `lines` 后，重新生成字幕并输出新文件名即可，无需重渲染沙盘。已有同名文件时，先另存或确认覆盖。本目录默认不提交任何生成文件和个人媒体。
