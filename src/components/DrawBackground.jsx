import { useEffect, useRef } from 'react';

/**
 * 心迹 · 涂鸦画布背景
 * 固定铺满视口，作为画布页的底层背景。
 * 极简克制——缓慢流动的水彩色块，不分散涂鸦注意力。
 * 所有样式带 db- 前缀，避免冲突。
 *
 * 用法：在 DrawStep 组件最外层放 <DrawBackground />
 */
export default function DrawBackground() {
    const sceneRef = useRef(null);

    useEffect(() => {
        const scene = sceneRef.current;
        if (!scene) return;
        const created = [];

        // 水彩色块：大尺寸、极淡、极慢流动
        for (let i = 0; i < 5; i++) {
            const blob = document.createElement('span');
            blob.className = 'db-blob';
            blob.style.left = Math.random() * 80 + '%';
            blob.style.top = Math.random() * 70 + '%';
            blob.style.width = 160 + Math.random() * 220 + 'px';
            blob.style.height = blob.style.width;
            blob.style.animationDuration = 22 + Math.random() * 18 + 's';
            blob.style.animationDelay = -Math.random() * 25 + 's';
            blob.style.opacity = 0.06 + Math.random() * 0.07;
            scene.appendChild(blob);
            created.push(blob);
        }

        return () => created.forEach((el) => el.remove());
    }, []);

    return (
        <>
            <div className="db-scene" ref={sceneRef} />

            <style>{`
                .db-scene {
                    position: fixed;
                    inset: 0;
                    z-index: 0;
                    overflow: hidden;
                    background: linear-gradient(
                        170deg,
                        #FBF9F7 0%,
                        #F6F1EC 30%,
                        #F3EDEC 55%,
                        #EFE8F0 78%,
                        #EBE2F0 100%
                    );
                }

                /* 水彩色块 */
                .db-blob {
                    position: absolute;
                    border-radius: 50%;
                    background: radial-gradient(
                        circle at 40% 40%,
                        var(--color-lavender),
                        var(--color-lavender-light) 50%,
                        transparent 100%
                    );
                    filter: blur(60px);
                    z-index: 1;
                    pointer-events: none;
                    animation: dbFlow ease-in-out infinite;
                }
                @keyframes dbFlow {
                    0% {
                        transform: translateY(0) translateX(0) scale(1);
                    }
                    25% {
                        transform: translateY(-35px) translateX(25px) scale(1.12);
                    }
                    50% {
                        transform: translateY(-15px) translateX(-18px) scale(0.95);
                    }
                    75% {
                        transform: translateY(-40px) translateX(-8px) scale(1.08);
                    }
                    100% {
                        transform: translateY(0) translateX(0) scale(1);
                    }
                }

                @media (prefers-reduced-motion: reduce) {
                    .db-blob {
                        animation: none !important;
                    }
                }
            `}</style>
        </>
    );
}
