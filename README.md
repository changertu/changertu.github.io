# 长耳兔跟读 LongEars Shadow Reading（原名影子中文）

帮助海外华人儿童（8–12 岁，能听会说、不认字）学习认读、朗读、阅读的手机 app 与课程体系。
目标：学完全部课程，达到中国小学三年级阅读水平（统编版 1–3 年级累计约 1900 字）。

## 目录

| 路径 | 内容 |
|---|---|
| `docs/` | 网页 App（GitHub Pages 发布这个文件夹） |
| `docs/data/course.json` | 由脚本生成的课程数据，不要手改 |
| `docs/vendor/sherpaw/` | 开源语音识别运行库（sherpa-onnx 的 WebAssembly 版，Apache-2.0） |
| `docs/vendor/hanzi-writer/` | 笔顺演示与描写库 Hanzi Writer 3.7.3（MIT） |
| `docs/data/strokes/` | 课程用字的笔顺数据（hanzi-writer-data，Arphic Public License；`scripts/strokes.py` 生成） |
| `docs/model/` | 中文语音识别模型 `model.int8.onnx` + `tokens.txt`（sherpa-onnx streaming zipformer small CTC zh int8） |
| `course/plan.json` | 课程计划：全部 614 课的字、词、课文、题目、插图（唯一源头） |
| `course/BACKLOG.md` | 待办清单（唯一的一份） |
| `course/self_read.json` | “自己读”短文（试读中） |
| `course/DESIGN.md` | 课程与产品设计决定 |
| `course/topics.json` | 主题课（春节等），和系列课分开；`scripts/topics_check.py` 检查 |
| `scripts/` | 字表生成、课程数据生成、评分测试 |

## 改动以后

```bash
python3 scripts/build_course.py      # 课程数据：检查超纲字、拼音数，生成 course.json
python3 scripts/stamp.py             # 改了 docs/ 必须跑：换版本号
gh workflow run rebuild.yml --ref main   # 有新文字时补录音
```

## 本地预览

```bash
cd docs && python3 -m http.server 8000
```

麦克风只在 `https://` 或 `localhost` 下可用。
