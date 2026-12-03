import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import WelcomeBackground from '../components/WelcomeBackground';

export default function Welcome() {
    const navigate = useNavigate();
    const reset = useAppStore((s) => s.reset);

    const handleStart = () => {
        reset();
        navigate('/step/draw');
    };

    return (
        <div
            className="page-container"
            style={{
                position: 'relative',
                zIndex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                minHeight: '100vh',
                background: 'transparent',
            }}
        >
            <WelcomeBackground />

            <h1
                style={{
                    fontSize: '48px',
                    marginBottom: '8px',
                    fontWeight: 300,
                    fontFamily: 'var(--font-serif)',
                    color: 'var(--color-text)',
                    letterSpacing: '0.08em',
                    position: 'relative',
                    zIndex: 2,
                }}
            >
                心迹
            </h1>

            <p
                style={{
                    color: 'var(--color-text-muted)',
                    marginBottom: '6px',
                    letterSpacing: '0.14em',
                    fontSize: '14px',
                    position: 'relative',
                    zIndex: 2,
                }}
            >
                MindTrace
            </p>

            <p
                style={{
                    color: 'var(--color-text-soft)',
                    marginBottom: '48px',
                    maxWidth: '420px',
                    lineHeight: 1.8,
                    fontSize: '15px',
                    letterSpacing: '0.04em',
                    position: 'relative',
                    zIndex: 2,
                }}
            >
                释放情绪，随心涂鸦——
                <br />
                再选一个像你的角色和天气
            </p>

            <button
                className="btn-primary"
                onClick={handleStart}
                style={{ position: 'relative', zIndex: 2 }}
            >
                开始今天的记录
            </button>

            <button
                className="btn-secondary"
                style={{ marginTop: '16px', position: 'relative', zIndex: 2 }}
                onClick={() => navigate('/history')}
            >
                看看过去的心迹
            </button>
        </div>
    );
}
