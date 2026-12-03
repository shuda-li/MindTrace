"""
涂鸦笔迹分析模块 —— 从笔画坐标和时间戳中提取情绪特征

输入: strokes (list of list of {x, y, t}), dominant_color (hex), canvas_size
输出: {
    "color_analysis": {...},
    "stroke_dynamics": {...},
    "spatial_analysis": {...},
    "line_quality": {...},
    "overall_assessment": "...",  # 自然语言摘要，直接喂给 LLM prompt
}
"""

import math

# ============================================================
# 颜色心理学映射
# ============================================================

# 将 hex 颜色归入色相类别
def _hex_to_hsl(hex_color: str):
    """hex → (h, s, l)，h: 0-360, s/l: 0-1"""
    hex_color = hex_color.lstrip("#")
    if len(hex_color) != 6:
        return (0, 0, 0)
    r, g, b = int(hex_color[0:2], 16) / 255, int(hex_color[2:4], 16) / 255, int(hex_color[4:6], 16) / 255
    cmax, cmin = max(r, g, b), min(r, g, b)
    delta = cmax - cmin
    l = (cmax + cmin) / 2

    if delta == 0:
        h = 0
    elif cmax == r:
        h = 60 * (((g - b) / delta) % 6)
    elif cmax == g:
        h = 60 * ((b - r) / delta + 2)
    else:
        h = 60 * ((r - g) / delta + 4)

    if delta == 0:
        s = 0
    else:
        s = delta / (1 - abs(2 * l - 1))
    return (round(h), round(s, 2), round(l, 2))


COLOR_EMOTION_MAP = {
    # (色相范围, 饱和度条件, 亮度条件) → 情绪解读
    "warm_red": {
        "hue_range": (0, 15), "category": "暖红",
        "emotions": ["愤怒", "激动", "火热", "热烈"],
        "interpretation": "你选择了热烈的红色调，这是一种充满力量的颜色。红色往往意味着强烈的情绪能量——可能是愤怒需要宣泄，也可能是内心有一团火在燃烧。你在用颜色大声说话。",
    },
    "deep_red": {
        "hue_range": (340, 360), "category": "深红",
        "emotions": ["压抑的愤怒", "深刻的痛", "激烈", "沉重"],
        "interpretation": "你选了一种偏紫的深红色，像淤血的颜色。红色中带着暗沉，像是在说：有些痛埋在很深的地方，不太容易说出口，但你今天愿意让它流出来一点。",
    },
    "orange": {
        "hue_range": (16, 40), "category": "橙黄",
        "emotions": ["不安", "焦躁", "渴望", "活力"],
        "interpretation": "橙黄色调带有一种不安分的能量。你可能处于某种摇摆的状态——既想冲出去做点什么，又有些犹豫。像黄昏时分，既不是白天也不是黑夜。",
    },
    "yellow": {
        "hue_range": (41, 65), "category": "明黄",
        "emotions": ["期待", "希望", "警示", "紧张"],
        "interpretation": "黄色是最引人注目的颜色，你用它也许是想被看见、被注意。也可能在向自己传递一种信号——请注意这里，这里有重要的事。",
    },
    "green": {
        "hue_range": (66, 160), "category": "绿色",
        "emotions": ["平静", "矛盾", "成长", "不安"],
        "interpretation": "绿色在情绪语言里很微妙——它既代表平静和成长，也可能暗示某种矛盾。像春天的嫩芽，在努力生长的同时，也在和泥土搏斗。",
    },
    "cyan": {
        "hue_range": (161, 200), "category": "青色",
        "emotions": ["冷静", "疏离", "清醒", "克制"],
        "interpretation": "青色调带有一种理性的冷静。你今天的情绪可能不是那么外放，而是藏在心里某个安静的角落。不吵不闹，但真实存在。",
    },
    "blue": {
        "hue_range": (201, 260), "category": "蓝色",
        "emotions": ["低落", "忧郁", "沉静", "思考"],
        "interpretation": "蓝色是典型的情绪色。你用蓝色作画，像是在说：今天我有点低落，但不是崩溃——只是像阴天的海面，浪不大，但天色是灰的。",
    },
    "purple": {
        "hue_range": (261, 300), "category": "紫色",
        "emotions": ["迷茫", "复杂", "内省", "孤独"],
        "interpretation": "紫色混合了红色的热烈和蓝色的忧郁，是一种复杂而矛盾的颜色。你今天的情绪可能不止一种，它们在打架，或者在融合成你还没搞懂的某种东西。",
    },
    "magenta": {
        "hue_range": (301, 339), "category": "品红",
        "emotions": ["敏感", "被忽视", "渴望关注", "脆弱"],
        "interpretation": "品红是一种敏感的颜色。它不像正红那么直接，也不像粉色那么柔软——更像是一种带着刺痛感的情绪，想说又不太敢说。",
    },
    "dark": {
        "hue_range": None, "condition": lambda h, s, l: l < 0.2,
        "category": "深暗",
        "emotions": ["压抑", "沉重", "隐藏", "保护"],
        "interpretation": "你选的颜色很暗很沉。也许今天有很重的东西压在心里，没有力气用鲜艳的颜色。暗色也是一种保护色——像是给自己蒙上一层布，暂时不想被看穿。",
    },
    "light": {
        "hue_range": None, "condition": lambda h, s, l: l > 0.85 and s < 0.15,
        "category": "浅淡",
        "emotions": ["脆弱", "空洞", "轻盈", "释然"],
        "interpretation": "颜色很淡，几乎透明。这可能是情绪消耗之后的倦怠——不是不痛，而是已经没有力气浓墨重彩了。也可能是一种轻盈的释然，像风过的湖面。",
    },
    "gray": {
        "hue_range": None, "condition": lambda h, s, l: s < 0.15 and 0.2 <= l <= 0.8,
        "category": "灰色",
        "emotions": ["麻木", "平淡", "疲惫", "无感"],
        "interpretation": "你选择了几乎没有色彩的颜色。灰色地带是一种不太舒服的状态——不黑不白，不痛不痒。也许今天你的情绪自己也说不太清楚，但这本身就是一种信号。",
    },
    "black": {
        "hue_range": None, "condition": lambda h, s, l: l < 0.1,
        "category": "黑色",
        "emotions": ["绝望", "封闭", "沉重", "保护"],
        "interpretation": "深黑——最极端的颜色。你今天可能经历了很难受的事，或者把情绪锁得很紧。但黑色也是最有力量的保护色，它在说：我需要一个堡垒，暂时不让任何人进来。这不是软弱，是生存。",
    },
}


def analyze_color(hex_color: str) -> dict:
    """分析颜色，返回情绪解读"""
    h, s, l = _hex_to_hsl(hex_color)

    # 优先按条件匹配
    for key, info in COLOR_EMOTION_MAP.items():
        cond = info.get("condition")
        if cond and cond(h, s, l):
            return {
                "hex": hex_color,
                "hue": h, "saturation": s, "lightness": l,
                "category": info["category"],
                "emotions": info["emotions"],
                "interpretation": info["interpretation"],
            }

    # 按色相匹配
    for key, info in COLOR_EMOTION_MAP.items():
        hr = info.get("hue_range")
        if hr and hr[0] <= h <= hr[1]:
            return {
                "hex": hex_color,
                "hue": h, "saturation": s, "lightness": l,
                "category": info["category"],
                "emotions": info["emotions"],
                "interpretation": info["interpretation"],
            }

    # 兜底
    return {
        "hex": hex_color,
        "hue": h, "saturation": s, "lightness": l,
        "category": "中性色",
        "emotions": ["中性"],
        "interpretation": f"你选择了 {hex_color} 这个颜色。每一种颜色选择都值得被认真对待，它是你今天情绪的独特印记。",
    }


# ============================================================
# 笔画动态分析（速度/加速度）
# ============================================================

def analyze_stroke_dynamics(strokes: list, canvas_width: int, canvas_height: int) -> dict:
    """
    分析所有笔画的动态特征。
    输入 strokes: [ [{x,y,t}, ...], [{x,y,t}, ...], ... ]
    """
    if not strokes:
        return {
            "total_strokes": 0,
            "total_points": 0,
            "total_path_length": 0,
            "avg_speed": 0,
            "max_speed": 0,
            "speed_variance": 0,
            "avg_acceleration": 0,
            "total_duration_ms": 0,
            "has_drawn": False,
            "interpretation": "你没有在画布上留下笔迹。这也许就是你今天的感受——不知道从何说起，或者不想说。留白也是一种表达。",
        }

    all_speeds = []
    all_accelerations = []
    total_length = 0
    total_points = 0
    total_duration = 0

    for stroke in strokes:
        if len(stroke) < 2:
            total_points += len(stroke)
            continue

        points = stroke
        total_points += len(points)

        for i in range(len(points) - 1):
            p1, p2 = points[i], points[i + 1]
            dx = p2.get("x", 0) - p1.get("x", 0)
            dy = p2.get("y", 0) - p1.get("y", 0)
            dt = p2.get("t", 0) - p1.get("t", 0)

            dist = math.sqrt(dx * dx + dy * dy)
            total_length += dist

            if dt > 0:
                speed = dist / dt  # px/ms
                all_speeds.append(speed)
                total_duration += dt

        # 加速度（相邻速度差）
        for i in range(len(all_speeds) - 1):
            all_accelerations.append(abs(all_speeds[i + 1] - all_speeds[i]))

    if not all_speeds:
        return {
            "total_strokes": len(strokes),
            "total_points": total_points,
            "total_path_length": round(total_length, 1),
            "avg_speed": 0,
            "max_speed": 0,
            "speed_variance": 0,
            "avg_acceleration": 0,
            "total_duration_ms": total_duration,
            "has_drawn": True,
            "interpretation": "你的笔触很少，像是在试探。也许今天不太确定该怎么表达自己的情绪。",
        }

    avg_speed = sum(all_speeds) / len(all_speeds)
    max_speed = max(all_speeds)
    speed_var = sum((s - avg_speed) ** 2 for s in all_speeds) / len(all_speeds)
    avg_accel = sum(all_accelerations) / len(all_accelerations) if all_accelerations else 0

    # 解读
    canvas_diag = math.sqrt(canvas_width ** 2 + canvas_height ** 2)
    # 按每秒像素数来衡量（avg_speed 是 px/ms → 转为 px/s）
    speed_px_per_s = avg_speed * 1000
    relative_speed = speed_px_per_s / canvas_diag  # 相对于画布对角线的速度

    speed_words = []
    if relative_speed > 0.15:
        speed_words.append("笔触非常急促")
        if speed_var / (avg_speed + 0.001) > 1.0:
            speed_words.append("速度忽快忽慢、节奏不稳定")
        speed_words.append("透露出明显的焦躁、不安或愤怒情绪")
    elif relative_speed > 0.06:
        speed_words.append("笔触速度适中")
        if speed_var / (avg_speed + 0.001) > 0.8:
            speed_words.append("但速度变化较大，情绪可能有波动")
        speed_words.append("你似乎在有控制地表达一些东西")
    else:
        speed_words.append("笔触缓慢")
        speed_words.append("像是每画一笔都要思考一下")
        speed_words.append("可能反映了犹豫、沉重或深思的状态")

    speed_interpretation = "，".join(speed_words) + "。"

    return {
        "total_strokes": len(strokes),
        "total_points": total_points,
        "total_path_length": round(total_length, 1),
        "avg_speed": round(avg_speed, 5),
        "max_speed": round(max_speed, 5),
        "speed_variance": round(speed_var, 5),
        "avg_acceleration": round(avg_accel, 5),
        "total_duration_ms": total_duration,
        "has_drawn": True,
        "relative_speed": round(relative_speed, 4),
        "interpretation": speed_interpretation,
    }


# ============================================================
# 空间分布分析
# ============================================================

def analyze_spatial(strokes: list, canvas_width: int, canvas_height: int) -> dict:
    """分析笔画在画布上的空间分布"""
    if not strokes:
        return {
            "coverage_ratio": 0,
            "center_x": canvas_width / 2,
            "center_y": canvas_height / 2,
            "spread_score": 0,
            "quadrant": "无",
            "interpretation": "",
        }

    # 收集所有点
    all_points = []
    for stroke in strokes:
        for p in stroke:
            all_points.append((p.get("x", 0), p.get("y", 0)))

    if not all_points:
        return {"coverage_ratio": 0, "center_x": 0, "center_y": 0, "spread_score": 0, "quadrant": "无", "interpretation": ""}

    # 中心
    cx = sum(p[0] for p in all_points) / len(all_points)
    cy = sum(p[1] for p in all_points) / len(all_points)

    # 包围盒
    min_x = min(p[0] for p in all_points)
    max_x = max(p[0] for p in all_points)
    min_y = min(p[1] for p in all_points)
    max_y = max(p[1] for p in all_points)

    bbox_area = (max_x - min_x) * (max_y - min_y)
    canvas_area = canvas_width * canvas_height
    coverage_ratio = min(bbox_area / canvas_area, 1.0) if canvas_area > 0 else 0

    # 离散度（所有点到中心的平均距离 / 对角线一半）
    max_dist = math.sqrt(canvas_width ** 2 + canvas_height ** 2) / 2
    avg_dist = sum(math.sqrt((p[0] - cx) ** 2 + (p[1] - cy) ** 2) for p in all_points) / len(all_points)
    spread_score = min(avg_dist / max_dist, 1.0) if max_dist > 0 else 0

    # 象限判断
    h_third = canvas_width / 3
    v_third = canvas_height / 3
    if cx < h_third:
        h_pos = "左"
    elif cx > 2 * h_third:
        h_pos = "右"
    else:
        h_pos = "中"
    if cy < v_third:
        v_pos = "上"
    elif cy > 2 * v_third:
        v_pos = "下"
    else:
        v_pos = "中"
    quadrant = f"{v_pos}{h_pos}" if h_pos != "中" or v_pos != "中" else "中央"

    # 解读
    parts = []
    if coverage_ratio < 0.1:
        parts.append(f"画面只占用了画布的很小一部分（{coverage_ratio:.0%}），笔触非常紧缩。你似乎在收着自己，不想占据太多空间——这可能反映了内心的退缩、不安或缺乏安全感")
    elif coverage_ratio < 0.35:
        parts.append(f"画面覆盖了画布的{coverage_ratio:.0%}，空间利用适中")
    else:
        parts.append(f"画面铺满了画布的{coverage_ratio:.0%}，你用笔很大胆，敢于占据空间")

    quadrant_map = {
        "左上": "画面偏向左上角。左上通常与过去和理性相关——你可能在回忆什么，或者在用头脑分析自己的情绪",
        "中上": "画面集中在顶部，像是飘在空中。你可能有很多想法在脑海里盘旋，但还不太落地",
        "右上": "画面偏向右上角。右上通常和未来与期望相关——你的情绪可能指向某个还没到来的方向",
        "左中": "画面偏左边。左边通常和内心、过去、内向的体验有关——你在转向自己的内在世界",
        "中央": "画面集中在中心。你在试图把情绪好好地放在自己面前——直视它、面对它",
        "右中": "画面偏右边。右边通常联系着未来和外部——你的情绪可能在向外寻求什么",
        "左下": "画面沉在左下角。左下是最'低'的位置——可能反映了低落的情绪、疲惫或某种被压住的感觉",
        "中下": "画面沉在底部，像石头落在河底。有种往下坠的感觉，可能反映了沉重的心情或者疲惫",
        "右下": "画面偏向右下角。你在看向前面的路，但情绪上还带着一些重量",
    }
    parts.append(quadrant_map.get(quadrant, f"画面集中在{quadrant}区域"))

    return {
        "coverage_ratio": round(coverage_ratio, 3),
        "center_x": round(cx, 1),
        "center_y": round(cy, 1),
        "spread_score": round(spread_score, 3),
        "quadrant": quadrant,
        "interpretation": "。".join(parts) + "。",
    }


# ============================================================
# 线条质量分析
# ============================================================

def analyze_line_quality(strokes: list) -> dict:
    """分析线条的平滑度/锯齿度"""
    if not strokes:
        return {"smoothness": 0, "jaggedness": 0, "repeated_overlap": False, "interpretation": ""}

    all_angles = []
    total_segments = 0

    for stroke in strokes:
        if len(stroke) < 3:
            continue
        for i in range(1, len(stroke) - 1):
            p0, p1, p2 = stroke[i - 1], stroke[i], stroke[i + 1]
            dx1 = p1.get("x", 0) - p0.get("x", 0)
            dy1 = p1.get("y", 0) - p0.get("y", 0)
            dx2 = p2.get("x", 0) - p1.get("x", 0)
            dy2 = p2.get("y", 0) - p1.get("y", 0)

            len1 = math.sqrt(dx1 * dx1 + dy1 * dy1)
            len2 = math.sqrt(dx2 * dx2 + dy2 * dy2)

            if len1 > 0 and len2 > 0:
                dot = dx1 * dx2 + dy1 * dy2
                cos_angle = max(-1, min(1, dot / (len1 * len2)))
                angle = math.acos(cos_angle)  # 0 = straight, π = sharp turn
                all_angles.append(angle)
                total_segments += 1

    if not all_angles:
        return {
            "smoothness": 1.0,
            "jaggedness": 0,
            "repeated_overlap": False,
            "avg_turn_angle_deg": 0,
            "interpretation": "线条很少，无法判断笔迹风格。",
        }

    avg_angle = sum(all_angles) / len(all_angles)
    avg_angle_deg = math.degrees(avg_angle)
    # 锯齿度 = 平均转角 / π（0 = 完全平滑，1 = 极其锯齿）
    jaggedness = min(avg_angle / math.pi, 1.0)
    smoothness = 1 - jaggedness

    # 检查是否在同一区域反复涂画
    # 简单判断：如果有超过 3 个笔画的包围盒高度重叠
    stroke_bboxes = []
    for stroke in strokes:
        if len(stroke) < 2:
            continue
        xs = [p.get("x", 0) for p in stroke]
        ys = [p.get("y", 0) for p in stroke]
        stroke_bboxes.append((min(xs), max(xs), min(ys), max(ys)))

    overlap_count = 0
    for i in range(len(stroke_bboxes)):
        for j in range(i + 1, len(stroke_bboxes)):
            bi, bj = stroke_bboxes[i], stroke_bboxes[j]
            # 计算重叠面积
            ox = max(0, min(bi[1], bj[1]) - max(bi[0], bj[0]))
            oy = max(0, min(bi[3], bj[3]) - max(bi[2], bj[2]))
            if ox * oy > 0:
                overlap_count += 1

    repeated_overlap = overlap_count >= 3 and len(strokes) >= 4

    # 解读
    parts = []
    if jaggedness > 0.4:
        parts.append("线条有明显的锯齿感，转折尖锐。你的手可能带着一些紧张和躁动，每一笔都带着力")
    elif jaggedness > 0.2:
        parts.append("线条介于平滑和锯齿之间，有一些自然的抖动——也许情绪上有一些不安，但没有失控")
    else:
        parts.append("线条流畅平滑，说明你今天的情绪比较稳定、受控，或是处于一种安静的专注中")

    if repeated_overlap:
        parts.append("你反复在同一个区域描画，像是在强化什么——可能是某个卡在心口的念头，需要反复确认才能放手")

    return {
        "smoothness": round(smoothness, 3),
        "jaggedness": round(jaggedness, 3),
        "repeated_overlap": repeated_overlap,
        "avg_turn_angle_deg": round(avg_angle_deg, 1),
        "total_segments": total_segments,
        "interpretation": "。".join(parts) + "。",
    }


# ============================================================
# 穿搭分析
# ============================================================

DRESS_UP_MAP = {
    "hair": {
        "messy":    {"emoji": "🌀", "name": "乱糟糟", "interpretation": "你给角色选了乱糟糟的发型。没有力气打理自己——这本身就是一种信号：今天可能需要被照顾，或者只想放下所有体面，真实地乱一会儿。"},
        "tied":     {"emoji": "🎀", "name": "扎起来", "interpretation": "头发扎起来了。这可能是一种'我要撑住'的姿态——即便今天不容易，也在试图保持整洁和秩序。"},
        "loose":    {"emoji": "💇", "name": "披着", "interpretation": "头发自然地披着，不做约束。你今天可能想放松一点，让一切自然流动，不去刻意控制什么。"},
        "hat":      {"emoji": "🧢", "name": "戴帽子", "interpretation": "给角色戴了帽子。帽子可以遮住一部分脸——你也许今天不想被完全看穿，需要一层温和的遮挡。"},
        "headphones": {"emoji": "🎧", "name": "戴耳机", "interpretation": "角色戴着耳机。这是一种经典的防御姿态——'外面的世界先安静一下，我需要和自己待一会儿'。"},
    },
    "top": {
        "tshirt":   {"emoji": "👕", "name": "T恤", "interpretation": "简单的T恤——你今天的状态可能是'本来面目'，不伪装，不费力。"},
        "hoodie":   {"emoji": "👚", "name": "卫衣", "interpretation": "套上卫衣，把自己裹进柔软的面料里。这是需要安全感的信号——像被一个温暖的拥抱包裹着。"},
        "sweater":  {"emoji": "🧥", "name": "毛衣", "interpretation": "毛衣给人温暖和舒适的感觉。你今天可能需要一些温柔的安抚，像小时候被妈妈裹在毛毯里。"},
        "jacket":   {"emoji": "🧥", "name": "外套", "interpretation": "穿外套意味着准备出门、准备面对外面的世界。但也可能是在给自己加一层盔甲——'我要出去战斗了'。"},
        "none_top": {"emoji": "❌", "name": "什么都不穿", "interpretation": "不想穿任何东西——这可能是一种彻底的卸防。你什么都不想藏，或者什么都不想面对。极简到极点。"},
    },
    "bottom": {
        "pants":      {"emoji": "👖", "name": "长裤", "interpretation": "长裤——实用、稳重。你今天的心态可能是'正常过日子'，不需要特别的装饰。"},
        "shorts":     {"emoji": "🩳", "name": "短裤", "interpretation": "短裤更自由、更随意。你可能希望今天轻松一点，或者渴望某种不被束缚的自由。"},
        "skirt":      {"emoji": "👗", "name": "裙子", "interpretation": "裙子带有一种柔和的气质。你今天可能想要温柔地对待自己，或者允许自己有点脆弱。"},
        "none_bottom": {"emoji": "❌", "name": "什么都不穿", "interpretation": "不去选择也是一种选择——底线被放得很低，也可能意味着今天有点脱力。"},
    },
    "shoes": {
        "sneakers": {"emoji": "👟", "name": "运动鞋", "interpretation": "穿着运动鞋，随时可以出发。你今天的心态可能是'我可以走'——即使不知道去哪。"},
        "slippers": {"emoji": "🩴", "name": "拖鞋", "interpretation": "拖鞋——今天不想出门。在家，在自己的安全区。这是一种'我需要休息'的温和声明。"},
        "boots":    {"emoji": "👢", "name": "靴子", "interpretation": "靴子踏在地上很稳、很响。你可能需要一种'踩得住'的感觉——今天需要一些力量和底气。"},
        "barefoot": {"emoji": "🦶", "name": "光脚", "interpretation": "光着脚。赤裸的脚底触及地面，是最原始、最真实的连接。你可能渴望回归本真，或者想要某种自由的、不被束缚的感觉。"},
    },
    "accessory": {
        "none":     {"emoji": "❌", "name": "无", "interpretation": "没有加任何配饰——简单就好。今天不需要额外的东西来定义自己。"},
        "scarf":    {"emoji": "🧣", "name": "围巾", "interpretation": "围巾围住了脖子——一个需要保护的位置。它既是装饰也是防御，像在说：有些脆弱的地方需要温柔地护着。"},
        "glasses":  {"emoji": "👓", "name": "眼镜", "interpretation": "给角色戴上了眼镜。你想要看得更清楚一点吗？还是在给自己加一层知性的保护——'我需要一点距离来观察这个世界'。"},
        "necklace": {"emoji": "📿", "name": "项链", "interpretation": "项链靠近心脏的位置，是一种自我珍视的象征。你今天可能在想：我也值得一些美好的东西。"},
        "bag":      {"emoji": "👜", "name": "包包", "interpretation": "带着包，装着东西，准备出发或回家。这是一种'我随时可以走'的状态——也许你在渴望某种变化或离开。"},
    },
}


def analyze_dressup(dress_up: dict) -> dict:
    """分析穿搭选择，返回情绪解读"""
    if not dress_up:
        return {"interpretation": "", "choices": {}}

    interpreted = {}
    parts = []

    for category in ["hair", "top", "bottom", "shoes", "accessory"]:
        choice_id = dress_up.get(category, "")
        if choice_id and choice_id in DRESS_UP_MAP.get(category, {}):
            info = DRESS_UP_MAP[category][choice_id]
            interpreted[category] = {"id": choice_id, "name": info["name"], "emoji": info["emoji"]}
            parts.append(info["interpretation"])

    # 颜色
    dress_color = dress_up.get("color", "")
    if dress_color:
        color_info = analyze_color(dress_color)
        interpreted["color"] = {"hex": dress_color, "category": color_info["category"]}
        parts.append(f"穿搭主色是{dress_color}（{color_info['category']}），" + color_info["interpretation"][:80])

    overall = "\n".join(parts) if parts else ""

    return {
        "interpretation": overall,
        "choices": interpreted,
        "summary": "；".join(f"{v['emoji']}{v['name']}" for v in interpreted.values() if isinstance(v, dict) and "emoji" in v),
    }


# ============================================================
# 综合分析入口
# ============================================================

def analyze_drawing(drawing, canvas_width: int = 500, canvas_height: int = 400) -> dict:
    """
    综合分析涂鸦数据，返回结构化特征 + LLM 可用的自然语言摘要。

    Args:
        drawing: AnalyzeRequest.drawing 对象（Pydantic 模型或 dict）
        canvas_width / canvas_height: 画布尺寸

    Returns:
        {
            "color_analysis": {...},
            "stroke_dynamics": {...},
            "spatial_analysis": {...},
            "line_quality": {...},
            "overall_assessment": "...",  # 喂给 LLM 的自然语言
        }
    """
    # 兼容 Pydantic model 和 plain dict
    if hasattr(drawing, 'strokes'):
        strokes = drawing.strokes
        dominant_color = drawing.dominant_color
    else:
        strokes = drawing.get("strokes", [])
        dominant_color = drawing.get("dominant_color", "")

    if hasattr(drawing, 'canvas_width'):
        canvas_width = drawing.canvas_width or canvas_width
        canvas_height = drawing.canvas_height or canvas_height
    else:
        canvas_width = drawing.get("canvas_width", canvas_width)
        canvas_height = drawing.get("canvas_height", canvas_height)

    # 确保 strokes 是 list[list[dict]]
    if not isinstance(strokes, list):
        strokes = []

    color = analyze_color(dominant_color) if dominant_color else {"interpretation": "未选择颜色。", "category": "无", "emotions": []}
    dynamics = analyze_stroke_dynamics(strokes, canvas_width, canvas_height)
    spatial = analyze_spatial(strokes, canvas_width, canvas_height)
    quality = analyze_line_quality(strokes)

    # 组装整体评估
    parts = []
    if color.get("interpretation"):
        parts.append(color["interpretation"])
    if dynamics.get("interpretation"):
        parts.append(dynamics["interpretation"])
    if spatial.get("interpretation"):
        parts.append(spatial["interpretation"])
    if quality.get("interpretation"):
        parts.append(quality["interpretation"])

    overall = "\n\n".join(parts) if parts else "未检测到有效的涂鸦数据。"

    # LLM prompt 用的精简版（减少 token 消耗）
    llm_summary_parts = []
    if color.get("category") and color["category"] != "无":
        llm_summary_parts.append(f"颜色：{color['category']}（{dominant_color}），暗示情绪：{'、'.join(color.get('emotions', []))}")
    if dynamics.get("has_drawn"):
        llm_summary_parts.append(
            f"笔触：共{dynamics['total_strokes']}笔，"
            f"速度{'快' if dynamics.get('relative_speed', 0) > 0.1 else '中' if dynamics.get('relative_speed', 0) > 0.04 else '慢'}"
            f"（相对画布{dynamics.get('relative_speed', 0):.1%}）"
        )
    if spatial.get("coverage_ratio", 0) > 0:
        llm_summary_parts.append(
            f"空间：覆盖率{spatial['coverage_ratio']:.0%}，"
            f"集中在{spatial.get('quadrant', '未知')}区域"
        )
    if quality.get("total_segments", 0) > 0:
        llm_summary_parts.append(
            f"线条：{'锯齿明显' if quality.get('jaggedness', 0) > 0.35 else '较平滑'}"
            f"{'，反复涂画同一区域' if quality.get('repeated_overlap') else ''}"
        )

    return {
        "color_analysis": {
            "hex": dominant_color,
            "category": color.get("category", ""),
            "emotions": color.get("emotions", []),
            "interpretation": color.get("interpretation", ""),
            "hsl": {"h": color.get("hue", 0), "s": color.get("saturation", 0), "l": color.get("lightness", 0)},
        },
        "stroke_dynamics": dynamics,
        "spatial_analysis": spatial,
        "line_quality": quality,
        "overall_assessment": overall,
        "llm_summary": "；".join(llm_summary_parts) if llm_summary_parts else "未检测到有效涂鸦数据。",
    }
