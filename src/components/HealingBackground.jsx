import { useEffect, useRef } from 'react';

/**
 * 心迹 · 结果页治愈背景
 * 固定铺满整个视口，作为结果页内容的底层背景。
 * 纯 CSS/SVG 动画：太阳、柔和彩虹、飘云、热气球、飘落花瓣、草坪。
 * 不含动物。所有样式带 hb- 前缀，避免和 Result.module.css 冲突。
 *
 * 用法：在 Result 组件最外层（容器内第一个子元素）放 <HealingBackground />
 */
export default function HealingBackground() {
    const sceneRef = useRef(null);

    // 太阳光线 + 飘落花瓣：用 JS 生成（避免写死一长串 DOM）
    useEffect(() => {
        const scene = sceneRef.current;
        if (!scene) return;

        // 花瓣
        const petals = ['🌸', '🌷', '🍃', '🌼'];
        const created = [];
        for (let i = 0; i < 14; i++) {
            const p = document.createElement('span');
            p.className = 'hb-petal';
            p.textContent = petals[i % petals.length];
            p.style.left = Math.random() * 100 + '%';
            p.style.animationDuration = 9 + Math.random() * 8 + 's';
            p.style.animationDelay = -Math.random() * 12 + 's';
            p.style.fontSize = 15 + Math.random() * 12 + 'px';
            scene.appendChild(p);
            created.push(p);
        }
        return () => created.forEach((el) => el.remove());
    }, []);

    // 太阳光线（12 条）
    const rays = Array.from({ length: 12 }).map((_, i) => (
        <span key={i} style={{ transform: `rotate(${i * 30}deg)` }} />
    ));

    return (
        <>
            <div className="hb-scene" ref={sceneRef}>
                <div className="hb-sun-rays">{rays}</div>
                <div className="hb-sun" />

                {/* 柔和彩虹（半透明 + 底部渐隐） */}
                <svg className="hb-rainbow" viewBox="0 0 600 330">
                    <defs>
                        <linearGradient id="hbRbFade" x1="0" y1="1" x2="0" y2="0">
                            <stop offset="0%" stopColor="#fff" stopOpacity="0" />
                            <stop offset="30%" stopColor="#fff" stopOpacity="1" />
                        </linearGradient>
                        <mask id="hbRbMask">
                            <rect width="600" height="330" fill="url(#hbRbFade)" />
                        </mask>
                    </defs>
                    <g mask="url(#hbRbMask)" strokeLinecap="round" fill="none">
                        <path d="M 50 330 A 250 250 0 0 1 550 330" stroke="#ff9a9a" strokeWidth="15" />
                        <path d="M 65 330 A 235 235 0 0 1 535 330" stroke="#ffc56b" strokeWidth="15" />
                        <path d="M 80 330 A 220 220 0 0 1 520 330" stroke="#ffe98a" strokeWidth="15" />
                        <path d="M 95 330 A 205 205 0 0 1 505 330" stroke="#a7d7a0" strokeWidth="15" />
                        <path d="M 110 330 A 190 190 0 0 1 490 330" stroke="#8fc8e8" strokeWidth="15" />
                        <path d="M 125 330 A 175 175 0 0 1 475 330" stroke="#c4a6dd" strokeWidth="15" />
                    </g>
                </svg>

                <div className="hb-cloud hb-c1">☁️</div>
                <div className="hb-cloud hb-c2" style={{ left: '36%' }}>☁️</div>

                {/* 热气球 */}
                <div className="hb-balloon" style={{ left: '72%', top: '16%' }}>🎈</div>
                <div className="hb-balloon hb-b2" style={{ left: '24%', top: '30%' }}>🎈</div>

                {/* 草坪 */}
                <svg className="hb-hill" viewBox="0 0 1440 240" preserveAspectRatio="none" height="220">
                    <path d="M0 110 Q 360 50 720 95 T 1440 85 L1440 240 L0 240 Z" fill="#9AD17E" />
                    <path d="M0 155 Q 400 110 800 145 T 1440 135 L1440 240 L0 240 Z" fill="#7FBE63" />
                </svg>
                <span className="hb-flower" style={{ left: '6%', bottom: '5%' }}>🌼</span>
                <span className="hb-flower" style={{ left: '30%', bottom: '3%', animationDelay: '.6s' }}>🌷</span>
                <span className="hb-flower" style={{ left: '62%', bottom: '5%', animationDelay: '1s' }}>🌸</span>
                <span className="hb-flower" style={{ left: '90%', bottom: '4%', animationDelay: '.3s' }}>🌼</span>
            </div>

            <style>{`
                .hb-scene{position:fixed;inset:0;z-index:0;overflow:hidden;
                    background:linear-gradient(180deg,#AEE0F5 0%,#CFEFF8 38%,#E8F7E4 55%,#BBE4A0 70%,#A4D98A 100%);}
                .hb-sun{position:absolute;top:6%;left:9%;width:130px;height:130px;border-radius:50%;
                    background:radial-gradient(circle,#FFF3C4,#FFD86B);box-shadow:0 0 80px 24px #FFE08A88;
                    animation:hbSunPulse 4s ease-in-out infinite;z-index:1;}
                @keyframes hbSunPulse{0%,100%{transform:scale(1);opacity:.95}50%{transform:scale(1.07);opacity:1}}
                .hb-sun-rays{position:absolute;top:6%;left:9%;width:130px;height:130px;animation:hbSpin 44s linear infinite;}
                .hb-sun-rays span{position:absolute;top:50%;left:50%;width:6px;height:92px;margin:-46px 0 0 -3px;
                    background:linear-gradient(#FFE08Abb,transparent);transform-origin:center;border-radius:5px;}
                @keyframes hbSpin{to{transform:rotate(360deg)}}

                .hb-rainbow{position:absolute;top:-4%;right:-4%;width:600px;height:330px;opacity:.62;
                    filter:blur(.4px);animation:hbRbFloat 7s ease-in-out infinite;}
                @keyframes hbRbFloat{0%,100%{opacity:.5}50%{opacity:.72}}

                .hb-cloud{position:absolute;font-size:88px;opacity:.92;animation:hbDrift 32s linear infinite;}
                .hb-c1{top:13%;animation-duration:36s;}
                .hb-c2{top:27%;font-size:60px;animation-duration:46s;animation-delay:-14s;}
                @keyframes hbDrift{from{transform:translateX(-180px)}to{transform:translateX(110vw)}}

                .hb-balloon{position:absolute;font-size:62px;z-index:1;animation:hbFloatUp 22s ease-in-out infinite;}
                .hb-b2{font-size:44px;animation-duration:30s;animation-delay:-8s;}
                @keyframes hbFloatUp{0%{transform:translateY(20px) translateX(0)}
                    50%{transform:translateY(-30px) translateX(30px)}100%{transform:translateY(20px) translateX(0)}}

                .hb-hill{position:absolute;bottom:0;left:0;width:100%;z-index:1;}
                .hb-flower{position:absolute;font-size:30px;animation:hbSway 3s ease-in-out infinite;z-index:2;}
                @keyframes hbSway{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(8deg)}}

                .hb-petal{position:absolute;top:-30px;font-size:20px;animation:hbFall linear infinite;z-index:2;pointer-events:none;}
                @keyframes hbFall{0%{opacity:0;transform:translateY(0) translateX(0) rotate(0)}
                    10%{opacity:.9}90%{opacity:.9}
                    100%{opacity:0;transform:translateY(105vh) translateX(80px) rotate(420deg)}}

                @media (prefers-reduced-motion: reduce){
                    .hb-sun,.hb-sun-rays,.hb-rainbow,.hb-cloud,.hb-balloon,.hb-flower,.hb-petal{animation:none!important;}
                }
            `}</style>
        </>
    );
}
