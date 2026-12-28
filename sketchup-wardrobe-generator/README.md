# 圆弧衣柜生成器

改动柜宽、柜高、进深、转角半径和门扇数，就能同时看到正立面与平面轮廓。Python 生成预览图和几何数据，SketchUp Ruby 脚本负责把各个部件建成独立群组。

![四门衣柜示例，左侧圆弧端柜带双层开放格，下方为俯视轮廓](preview.svg)

想先看模型，可以直接用本目录的 [wardrobe.json](wardrobe.json) 试导入。它对应上图的默认尺寸，共 19 个部件。调整尺寸时再使用 Python 生成新文件。

## 试做两套方案

使用 Python 3.9 或更高版本，仅依赖标准库。在项目目录中执行以下命令。

```bash
python wardrobe.py
python wardrobe.py --width 2100 --height 2250 --depth 550 --radius 180 --doors 3 --out compact
```

分别打开 `output/preview.svg` 和 `compact/preview.svg` 对比。每个目录还包含一份 `wardrobe.json`，适合导入下方的 SketchUp 脚本。重复使用相同输出目录会覆盖这两份文件。

| 参数 | 默认值 | 可选范围 |
| --- | ---: | ---: |
| `--width` 柜宽 | 2400 mm | 1200–4200 |
| `--height` 柜高 | 2480 mm | 1800–3000 |
| `--depth` 柜深，拉手额外突出 20 mm | 600 mm | 450–800 |
| `--radius` 外圆弧半径 | 200 mm | 90–350 |
| `--doors` 直面门扇数 | 4 | 2–8 |

端柜宽度取 420 mm 和「半径 + 100 mm」中的较大值。其余空间由直面柜门平分，每扇占宽限制在 260–720 mm，门板左右各缩进 2 mm。以默认示例计算，每扇占宽 495 mm，门板净宽 491 mm。

## 导入 SketchUp 桌面版

1. 在空白模型中打开 Ruby 控制台，执行以下两行。选择本项目的 `import_wardrobe.rb`。

   ```ruby
   path = UI.openpanel('选择导入脚本', nil, '*.rb')
   load path if path
   ```

2. 从扩展程序菜单选择「导入圆弧衣柜…」，选择生成的 `wardrobe.json`。
3. 查看原点附近的「圆弧衣柜」群组。每次导入都新增一组，比较多个方案时先移开上一组。一次撤销可以移除当次导入。

导入器按毫米读取平面多边形和拉伸高度。弧面按 24 段近似，开放格、门板和拉手分别成组。柜体内部以简化实体表示，未计算五金安装、开门碰撞或拆单尺寸。示例使用虚拟尺寸，仅供方案比较。

## 验证

```bash
python -m unittest -v
```

测试覆盖三套尺寸、零件轮廓方向、模型边界、门缝、非法参数和 SVG 解析。Ruby 导入器尚未在 SketchUp 桌面版实测。
