import { useEffect, useRef } from 'react';

/**
 * 心迹 · 回望页静谧星空背景
 * 固定铺满视口，作为历史记录页的底层背景。
 * 纯 CSS/JS 动画：星空、弯月、远山剪影、萤火虫光点、缓慢薄云。
 * 所有样式带 hy- 前缀，避免和 History.module.css 冲突。
 *
 * 与 Result 页 HealingBackground（白天治愈）形成昼夜对照。
 *
 * 用法：在 History 组件最外层放 <HistoryBackground />
 */
export default function HistoryBackground() {
    const sceneRef = useRef(null);

    useEffect(() => {
        const scene = sceneRef.current;
        if (!scene) return;

        const created = [];

        // 星星：散布在画面上半部
        for (let i = 0; i < 40; i++) {
            const star = document.createElement('span');
            star.className = 'hy-star';
            star.style.left = Math.random() * 100 + '%';
            star.style.top = Math.random() * 55 + '%';
            star.style.width = 1.5 + Math.random() * 2.5 + 'px';
            star.style.height = star.style.width;
            star.style.animationDuration = 2 + Math.random() * 4 + 's';
            star.style.animationDelay = -Math.random() * 5 + 's';
            scene.appendChild(star);
            created.push(star);
        }

        // 萤火虫光点：散布全屏，极慢飘浮（记忆碎片）
        for (let i = 0; i < 12; i++) {
            const dot = document.createElement('span');
            dot.className = 'hy-firefly';
            dot.style.left = Math.random() * 100 + '%';
            dot.style.top = 35 + Math.random() * 60 + '%';
            dot.style.animationDuration = 14 + Math.random() * 16 + 's';
            dot.style.animationDelay = -Math.random() * 20 + 's';
            dot.style.width = 3 + Math.random() * 5 + 'px';
            dot.style.height = dot.style.width;
            scene.appendChild(dot);
            created.push(dot);
        }

        return () => created.forEach((el) => el.remove());
    }, []);

    return (
        <>
            <div className="hy-scene" ref={sceneRef}>
                {/* 弯月 */}
                <div className="hy-moon" />

                {/* 薄云 */}
                <div className="hy-cloud hy-c1" />
                <div className="hy-cloud hy-c2" />
                <div className="hy-cloud hy-c3" />

                {/* 远山多层剪影 */}
                <svg
                    className="hy-hills"
                    viewBox="0 0 1440 320"
                    preserveAspectRatio="none"
                >
                    {/* 最远层：浅紫灰 */}
                    <path
                        d="M0 160 Q 180 100 380 140 T 760 120 T 1100 145 T 1440 110 L1440 320 L0 320 Z"
                        fill="#8E7FB5"
                        opacity="0.55"
                    />
                    {/* 中层：深紫灰 */}
                    <path
                        d="M0 210 Q 220 160 480 195 T 900 170 T 1300 200 T 1440 175 L1440 320 L0 320 Z"
                        fill="#6B5A8E"
                        opacity="0.7"
                    />
                    {/* 最近层：深紫 */}
                    <path
                        d="M0 255 Q 300 215 560 245 T 1050 220 T 1440 240 L1440 320 L0 320 Z"
                        fill="#4A3B68"
                        opacity="0.85"
                    />
                </svg>
            </div>

            <style>{`
                /* ===== 全屏场景 ===== */
                .hy-scene {
                    position: fixed;
                    inset: 0;
                    z-index: 0;
                    overflow: hidden;
                    background: linear-gradient(
                        180deg,
                        #1a1a2e 0%,
                        #2d2450 22%,
                        #3d2e5c 40%,
                        #5a4678 58%,
                        #8E7FB5 78%,
                        #C4B5D9 100%
                    );
                }

                /* ===== 弯月 ===== */
                .hy-moon {
                    position: absolute;
                    top: 8%;
                    right: 12%;
                    width: 80px;
                    height: 80px;
                    border-radius: 50%;
                    background: radial-gradient(
                        circle at 40% 40%,
                        #FFF8E7,
                        #F5E6C8 60%,
                        #E0C99A
                    );
                    box-shadow:
                        0 0 40px 12px rgba(255, 248, 220, 0.25),
                        0 0 100px 30px rgba(255, 240, 200, 0.12);
                    z-index: 1;
                    animation: hyMoonFloat 18s ease-in-out infinite;
                }

                /* 月牙缺口（用阴影遮罩模拟） */
                .hy-moon::after {
                    content: '';
                    position: absolute;
                    top: -8px;
                    right: -14px;
                    width: 64px;
                    height: 64px;
                    border-radius: 50%;
                    background: #2d2450;
                }

                @keyframes hyMoonFloat {
                    0%, 100% {
                        transform: translateY(0) rotate(0deg);
                    }
                    50% {
                        transform: translateY(-12px) rotate(2deg);
                    }
                }

                /* ===== 星星 ===== */
                .hy-star {
                    position: absolute;
                    border-radius: 50%;
                    background: #FFFAF0;
                    box-shadow: 0 0 4px 1px rgba(255, 250, 240, 0.5);
                    animation: hyTwinkle ease-in-out infinite;
                    z-index: 1;
                    pointer-events: none;
                }
                @keyframes hyTwinkle {
                    0%, 100% { opacity: 0.3; }
                    50% { opacity: 0.9; }
                }

                /* ===== 萤火虫光点（记忆碎片） ===== */
                .hy-firefly {
                    position: absolute;
                    border-radius: 50%;
                    background: radial-gradient(
                        circle,
                        rgba(255, 240, 200, 0.9),
                        rgba(196, 181, 217, 0.4) 60%,
                        transparent
                    );
                    box-shadow:
                        0 0 8px 3px rgba(255, 230, 170, 0.5),
                        0 0 20px 6px rgba(196, 181, 217, 0.25);
                    animation: hyFloat ease-in-out infinite;
                    z-index: 2;
                    pointer-events: none;
                }
                @keyframes hyFloat {
                    0% {
                        opacity: 0.15;
                        transform: translateY(0) translateX(0);
                    }
                    25% {
                        opacity: 0.75;
                        transform: translateY(-30px) translateX(15px);
                    }
                    50% {
                        opacity: 0.3;
                        transform: translateY(-55px) translateX(-10px);
                    }
                    75% {
                        opacity: 0.7;
                        transform: translateY(-20px) translateX(-20px);
                    }
                    100% {
                        opacity: 0.15;
                        transform: translateY(0) translateX(0);
                    }
                }

                /* ===== 薄云（极慢飘移） ===== */
                .hy-cloud {
                    position: absolute;
                    height: 28px;
                    border-radius: 999px;
                    background: rgba(255, 255, 255, 0.08);
                    filter: blur(16px);
                    animation: hyDrift linear infinite;
                    z-index: 1;
                    pointer-events: none;
                }
                .hy-c1 {
                    top: 22%;
                    width: 260px;
                    left: -280px;
                    animation-duration: 52s;
                }
                .hy-c2 {
                    top: 34%;
                    width: 180px;
                    left: -200px;
                    animation-duration: 64s;
                    animation-delay: -18s;
                    background: rgba(255, 255, 255, 0.06);
                }
                .hy-c3 {
                    top: 45%;
                    width: 320px;
                    left: -340px;
                    animation-duration: 58s;
                    animation-delay: -32s;
                    background: rgba(255, 255, 255, 0.05);
                }
                @keyframes hyDrift {
                    from { transform: translateX(0); }
                    to { transform: translateX(calc(100vw + 600px)); }
                }

                /* ===== 远山层 ===== */
                .hy-hills {
                    position: absolute;
                    bottom: 0;
                    left: 0;
                    width: 100%;
                    height: 260px;
                    z-index: 1;
                    pointer-events: none;
                }

                /* ===== 减弱动画偏好 ===== */
                @media (prefers-reduced-motion: reduce) {
                    .hy-moon,
                    .hy-star,
                    .hy-firefly,
                    .hy-cloud {
                        animation: none !important;
                    }
                }
            `}</style>
        </>
    );
}
