import { useEffect, useRef } from 'react';

/**
 * 心迹 · 欢迎页晨光背景
 * 固定铺满视口，作为首页的底层背景。
 * 纯 CSS/JS 动画：晨光渐变、柔和光晕、缓慢漂浮的半透明光球、极淡雾霭。
 * 所有样式带 wb- 前缀，避免和全局样式冲突。
 *
 * 与 HistoryBackground（夜晚回忆）、HealingBackground（白天治愈）形成
 * 晨 → 昼 → 夜 三段式对照。
 *
 * 用法：在 Welcome 组件最外层放 <WelcomeBackground />
 */
export default function WelcomeBackground() {
    const sceneRef = useRef(null);

    useEffect(() => {
        const scene = sceneRef.current;
        if (!scene) return;
        const created = [];

        // 漂浮光球：柔和半透明，模拟晨光中浮动的微尘/光点
        for (let i = 0; i < 10; i++) {
            const orb = document.createElement('span');
            orb.className = 'wb-orb';
            orb.style.left = Math.random() * 90 + '%';
            orb.style.top = 10 + Math.random() * 80 + '%';
            orb.style.width = 40 + Math.random() * 80 + 'px';
            orb.style.height = orb.style.width;
            orb.style.animationDuration = 16 + Math.random() * 20 + 's';
            orb.style.animationDelay = -Math.random() * 24 + 's';
            orb.style.opacity = 0.08 + Math.random() * 0.1;
            scene.appendChild(orb);
            created.push(orb);
        }

        return () => created.forEach((el) => el.remove());
    }, []);

    return (
        <>
            <div className="wb-scene" ref={sceneRef}>
                {/* 远处极淡的山脉轮廓 */}
                <svg
                    className="wb-hills"
                    viewBox="0 0 1440 200"
                    preserveAspectRatio="none"
                >
                    <path
                        d="M0 130 Q 300 80 600 110 T 1200 90 T 1440 105 L1440 200 L0 200 Z"
                        fill="#D4CEC6"
                        opacity="0.18"
                    />
                    <path
                        d="M0 160 Q 350 120 700 145 T 1440 135 L1440 200 L0 200 Z"
                        fill="#C4B5D9"
                        opacity="0.14"
                    />
                </svg>
            </div>

            <style>{`
                /* ===== 全屏场景 ===== */
                .wb-scene {
                    position: fixed;
                    inset: 0;
                    z-index: 0;
                    overflow: hidden;
                    background: linear-gradient(
                        160deg,
                        #FDF6F0 0%,
                        #F9EDE4 18%,
                        #F4E8E0 35%,
                        #EDE0E8 55%,
                        #E8DEEE 72%,
                        #E0D6EC 100%
                    );
                }

                /* ===== 漂浮光球 ===== */
                .wb-orb {
                    position: absolute;
                    border-radius: 50%;
                    background: radial-gradient(
                        circle at 35% 35%,
                        rgba(255, 255, 255, 0.6),
                        rgba(220, 210, 230, 0.15) 70%,
                        transparent
                    );
                    filter: blur(12px);
                    z-index: 1;
                    pointer-events: none;
                    animation: wbOrbFloat ease-in-out infinite;
                }
                @keyframes wbOrbFloat {
                    0% {
                        transform: translateY(0) translateX(0);
                    }
                    33% {
                        transform: translateY(-25px) translateX(18px);
                    }
                    66% {
                        transform: translateY(-8px) translateX(-12px);
                    }
                    100% {
                        transform: translateY(0) translateX(0);
                    }
                }

                /* ===== 远山轮廓 ===== */
                .wb-hills {
                    position: absolute;
                    bottom: 0;
                    left: 0;
                    width: 100%;
                    height: 180px;
                    z-index: 1;
                    pointer-events: none;
                }

                /* ===== 减弱动画 ===== */
                @media (prefers-reduced-motion: reduce) {
                    .wb-orb {
                        animation: none !important;
                    }
                }
            `}</style>
        </>
    );
}
