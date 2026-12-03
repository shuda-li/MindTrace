import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import { weathers } from '../data/weathers';
import StepProgress from '../components/StepProgress';
import WeatherScene from '../components/WeatherScene';
import styles from './WeatherStep.module.css';

export default function WeatherStep() {
    const navigate = useNavigate();
    const weather = useAppStore((s) => s.weather);
    const setWeather = useAppStore((s) => s.setWeather);

    const selected = weathers.find((w) => w.id === weather.id);

    // 选中后页面背景跟随渐变（加在全屏背景层上，不再受容器宽度限制）
    const bgStyle = {
        background: selected ? selected.pageBackground : 'var(--color-bg)',
    };

    const handleSelect = (w) => {
        setWeather({ id: w.id, name: w.name });
    };

    const handleNext = () => {
        if (!selected) return;
        navigate('/result');
    };

    const handleBack = () => {
        navigate('/step/character');
    };

    return (
        <div className={styles.container}>
            {/* 全屏背景层：色温铺满整个视口 */}
            <div className={styles.bgLayer} style={bgStyle} />

            <StepProgress current={3} />

            <div className={styles.header}>
                <h2 className={styles.title}>你内心此刻的天气是？</h2>
                <p className={styles.subtitle}>选一个最贴近的场景</p>
            </div>

            <div className={styles.grid}>
                {weathers.map((w) => {
                    const isSelected = weather.id === w.id;
                    return (
                        <div
                            key={w.id}
                            className={`${styles.card} ${isSelected ? styles.cardSelected : ''}`}
                            onClick={() => handleSelect(w)}
                        >
                            <WeatherScene weatherId={w.id} cssClass={w.cssClass} />
                            <div className={styles.cardInfo}>
                                <div className={styles.cardName}>{w.name}</div>
                                <div className={styles.cardDesc}>{w.desc}</div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {selected && (
                <div className={styles.metaphorBox} key={selected.id}>
                    <div className={styles.metaphorLabel}>—— 此刻的你 ——</div>
                    <div className={styles.metaphorText}>"{selected.metaphor}"</div>
                </div>
            )}

            <div className={styles.actions}>
                <button className="btn-secondary" onClick={handleBack}>
                    上一步
                </button>
                <button
                    className={`btn-primary ${!selected ? styles.btnDisabled : ''}`}
                    onClick={handleNext}
                    disabled={!selected}
                >
                    生成我的故事
                </button>
            </div>
        </div>
    );
}