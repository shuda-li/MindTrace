import { useEffect, useRef } from 'react';

/**
 * 心迹 · 表达页黄昏创作背景
 * 固定铺满视口，作为 DrawStep 画布+穿搭页的底层背景。
 * 纯 CSS/JS 动画：黄昏渐变、漂浮色块（颜料斑点）、纸飞机、柔和笔触痕迹、远山。
 *
 * 与 WelcomeBackground（晨光）、HealingBackground（白昼治愈）、
 * HistoryBackground（星空夜晚）形成 晨→创作→昼→夜 四段式对照。
 *
 * 用法：在 DrawStep 组件最外层放 <ExpressBackground />
 */
export default function ExpressBackground() {
    const sceneRef = useRef(null);

    useEffect(() => {
        const scene = sceneRef.current;
        if (!scene) return;
        const created = [];

        // 漂浮颜料斑点：柔和半透明，模拟画布上飞溅的色点
        const splatterColors = [
            'rgba(196,181,217,0.18)',   // lavender
            'rgba(232,180,184,0.18)',   // rose
            'rgba(255,217,141,0.15)',   // warm gold
            'rgba(181,201,168,0.15)',   // sage green
            'rgba(168,198,232,0.15)',   // soft blue
        ];
        for (let i = 0; i < 18; i++) {
            const dot = document.createElement('span');
            dot.className = 'eb-splatter';
            dot.style.left = Math.random() * 95 + '%';
            dot.style.top = 5 + Math.random() * 90 + '%';
            dot.style.width = 8 + Math.random() * 32 + 'px';
            dot.style.height = dot.style.width;
            dot.style.background = splatterColors[i % splatterColors.length];
            dot.style.animationDuration = 14 + Math.random() * 18 + 's';
            dot.style.animationDelay = -Math.random() * 20 + 's';
            dot.style.borderRadius = Math.random() > 0.5 ? '50%' : '30% 70% 50% 50% / 40% 60% 40% 60%';
            scene.appendChild(dot);
            created.push(dot);
        }

        // 纸飞机：承载情绪的轻符号
        for (let i = 0; i < 5; i++) {
            const plane = document.createElement('span');
            plane.className = 'eb-plane';
            plane.textContent = '✈';
            plane.style.left = -40 - Math.random() * 100 + 'px';
            plane.style.top = 8 + Math.random() * 55 + '%';
            plane.style.fontSize = 22 + Math.random() * 18 + 'px';
            plane.style.opacity = 0.12 + Math.random() * 0.12;
            plane.style.animationDuration = 28 + Math.random() * 24 + 's';
            plane.style.animationDelay = -Math.random() * 30 + 's';
            plane.style.filter = `hue-rotate(${Math.random() * 60 - 30}deg)`;
            scene.appendChild(plane);
            created.push(plane);
        }

        // 柔和笔触线条：极淡的水平或斜向色带，模拟画布上的笔触
        for (let i = 0; i < 4; i++) {
            const stroke = document.createElement('span');
            stroke.className = 'eb-brushstroke';
            stroke.style.left = Math.random() * 60 + '%';
            stroke.style.top = 10 + Math.random() * 75 + '%';
            stroke.style.width = 80 + Math.random() * 200 + 'px';
            stroke.style.transform = `rotate(${-15 + Math.random() * 30}deg)`;
            stroke.style.opacity = 0.06 + Math.random() * 0.08;
            stroke.style.animationDuration = 20 + Math.random() * 16 + 's';
            stroke.style.animationDelay = -Math.random() * 18 + 's';
            scene.appendChild(stroke);
            created.push(stroke);
        }

        return () => created.forEach((el) => el.remove());
    }, []);

    return (
        <>
            <div className="eb-scene" ref={sceneRef}>
                {/* 薄暮云层 */}
                <div className="eb-cloud eb-c1" />
                <div className="eb-cloud eb-c2" />
                <div className="eb-cloud eb-c3" />

                {/* 远山剪影（薰衣草+玫瑰调，融入项目主色系） */}
                <svg
                    className="eb-hills"
                    viewBox="0 0 1440 260"
                    preserveAspectRatio="none"
                >
                    <path
                        d="M0 140 Q 200 90 440 130 T 880 105 T 1300 125 T 1440 100 L1440 260 L0 260 Z"
                        fill="#D8CEE4"
                        opacity="0.28"
                    />
                    <path
                        d="M0 180 Q 280 140 520 170 T 960 150 T 1340 175 T 1440 155 L1440 260 L0 260 Z"
                        fill="#C4B5D9"
                        opacity="0.38"
                    />
                    <path
                        d="M0 220 Q 320 185 600 215 T 1080 195 T 1440 210 L1440 260 L0 260 Z"
                        fill="#B098A8"
                        opacity="0.42"
                    />
                </svg>

                {/* 地面草丛点缀 */}
                <span className="eb-grass" style={{ left: '8%', bottom: '3%' }}>🌾</span>
                <span className="eb-grass" style={{ left: '28%', bottom: '2%', animationDelay: '.5s' }}>🌿</span>
                <span className="eb-grass" style={{ left: '55%', bottom: '4%', animationDelay: '1s' }}>🌾</span>
                <span className="eb-grass" style={{ left: '78%', bottom: '3%', animationDelay: '.3s' }}>🌿</span>
                <span className="eb-grass" style={{ left: '92%', bottom: '2%', animationDelay: '.8s' }}>🌾</span>
            </div>

            <style>{`
                /* ===== 全屏场景：黄昏渐变 ===== */
                .eb-scene {
                    position: fixed;
                    inset: 0;
                    z-index: 0;
                    overflow: hidden;
                    background: linear-gradient(
                        175deg,
                        #FDF4E3 0%,
                        #FBE8D0 16%,
                        #F5DCC2 30%,
                        #ECD5C4 44%,
                        #E2CDD0 58%,
                        #D9C8DD 72%,
                        #D0C3E4 86%,
                        #C4B5D9 100%
                    );
                }

                /* ===== 落日：柔和的暖橙色光球 ===== */
                .eb-sun {
                    position: absolute;
                    bottom: 18%;
                    left: 50%;
                    transform: translateX(-50%);
                    width: 140px;
                    height: 140px;
                    border-radius: 50%;
                    background: radial-gradient(
                        circle at 45% 40%,
                        #FFF3D6,
                        #FFE0A3 35%,
                        #F5C882 70%,
                        #E0A860
                    );
                    box-shadow:
                        0 0 60px 20px rgba(255, 210, 130, 0.28),
                        0 0 140px 40px rgba(240, 180, 120, 0.14);
                    z-index: 1;
                    animation: ebSunBreathe 6s ease-in-out infinite;
                }
                @keyframes ebSunBreathe {
                    0%, 100% { transform: translateX(-50%) scale(1); opacity: 0.92; }
                    50% { transform: translateX(-50%) scale(1.06); opacity: 1; }
                }

                /* ===== 薄暮云层：细长半透明条带 ===== */
                .eb-cloud {
                    position: absolute;
                    height: 20px;
                    border-radius: 999px;
                    filter: blur(14px);
                    animation: ebCloudDrift linear infinite;
                    z-index: 1;
                    pointer-events: none;
                }
                .eb-c1 {
                    top: 22%;
                    width: 200px;
                    left: -220px;
                    background: rgba(255, 240, 220, 0.35);
                    animation-duration: 48s;
                }
                .eb-c2 {
                    top: 38%;
                    width: 300px;
                    left: -320px;
                    background: rgba(232, 180, 184, 0.2);
                    animation-duration: 56s;
                    animation-delay: -16s;
                }
                .eb-c3 {
                    top: 50%;
                    width: 260px;
                    left: -280px;
                    background: rgba(196, 181, 217, 0.22);
                    animation-duration: 62s;
                    animation-delay: -28s;
                }
                @keyframes ebCloudDrift {
                    from { transform: translateX(0); }
                    to { transform: translateX(calc(100vw + 600px)); }
                }

                /* ===== 漂浮颜料斑点 ===== */
                .eb-splatter {
                    position: absolute;
                    filter: blur(6px);
                    animation: ebSplatterFloat ease-in-out infinite;
                    z-index: 1;
                    pointer-events: none;
                }
                @keyframes ebSplatterFloat {
                    0% {
                        transform: translateY(0) translateX(0) scale(1);
                    }
                    25% {
                        transform: translateY(-18px) translateX(12px) scale(1.15);
                    }
                    50% {
                        transform: translateY(-8px) translateX(-8px) scale(0.9);
                    }
                    75% {
                        transform: translateY(-22px) translateX(-14px) scale(1.08);
                    }
                    100% {
                        transform: translateY(0) translateX(0) scale(1);
                    }
                }

                /* ===== 纸飞机：慢速横穿 ===== */
                .eb-plane {
                    position: absolute;
                    animation: ebPlaneGlide linear infinite;
                    z-index: 2;
                    pointer-events: none;
                }
                @keyframes ebPlaneGlide {
                    0% {
                        transform: translateX(0) translateY(0) rotate(2deg);
                    }
                    40% {
                        transform: translateX(55vw) translateY(-25px) rotate(-4deg);
                    }
                    70% {
                        transform: translateX(85vw) translateY(-8px) rotate(1deg);
                    }
                    100% {
                        transform: translateX(110vw) translateY(-15px) rotate(-2deg);
                    }
                }

                /* ===== 柔和笔触痕迹 ===== */
                .eb-brushstroke {
                    position: absolute;
                    height: 3px;
                    border-radius: 999px;
                    background: linear-gradient(
                        90deg,
                        transparent,
                        rgba(196, 181, 217, 0.5),
                        rgba(232, 180, 184, 0.4),
                        transparent
                    );
                    filter: blur(3px);
                    animation: ebStrokePulse ease-in-out infinite;
                    z-index: 1;
                    pointer-events: none;
                }
                @keyframes ebStrokePulse {
                    0%, 100% { opacity: 0.4; transform: rotate(var(--r, 0deg)) scaleX(1); }
                    50% { opacity: 0.7; transform: rotate(var(--r, 0deg)) scaleX(1.2); }
                }

                /* ===== 远山 ===== */
                .eb-hills {
                    position: absolute;
                    bottom: 0;
                    left: 0;
                    width: 100%;
                    height: 220px;
                    z-index: 1;
                    pointer-events: none;
                }

                /* ===== 草地 ===== */
                .eb-grass {
                    position: absolute;
                    font-size: 26px;
                    z-index: 2;
                    animation: ebSway 4s ease-in-out infinite;
                    pointer-events: none;
                }
                @keyframes ebSway {
                    0%, 100% { transform: rotate(-6deg); }
                    50% { transform: rotate(6deg); }
                }

                /* ===== 减弱动画偏好 ===== */
                @media (prefers-reduced-motion: reduce) {
                    .eb-sun,
                    .eb-cloud,
                    .eb-splatter,
                    .eb-plane,
                    .eb-brushstroke,
                    .eb-grass {
                        animation: none !important;
                    }
                }
            `}</style>
        </>
    );
}
