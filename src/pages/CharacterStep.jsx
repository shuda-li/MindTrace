import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import { characters } from '../data/characters';
import StepProgress from '../components/StepProgress';
import styles from './CharacterStep.module.css';

export default function CharacterStep() {
    const navigate = useNavigate();
    const character = useAppStore((s) => s.character);
    const setCharacter = useAppStore((s) => s.setCharacter);

    // 当前选中的角色对象（如果有）
    const selected = characters.find((c) => c.id === character.id);

    // 选中后页面背景跟随角色情绪渐变（现在加在全屏背景层上，不再受容器宽度限制）
    const bgStyle = {
        background: selected ? selected.gradient : 'var(--color-bg)',
    };

    const handleSelect = (char) => {
        setCharacter({ id: char.id, name: char.name });
    };

    const handleNext = () => {
        if (!selected) return;
        navigate('/step/weather');
    };

    const handleBack = () => {
        navigate('/step/draw');
    };

    return (
        <div className={styles.container}>
            {/* 全屏背景层：颜色铺满整个视口 */}
            <div className={styles.bgLayer} style={bgStyle} />

            <StepProgress current={2} />

            <div className={styles.header}>
                <h2 className={styles.title}>现在的你，更像哪一个？</h2>
                <p className={styles.subtitle}>选一个最贴近此刻心情的小角色</p>
            </div>

            <div className={styles.grid}>
                {characters.map((char) => {
                    const isSelected = character.id === char.id;
                    return (
                        <div
                            key={char.id}
                            className={`${styles.card} ${isSelected ? styles.cardSelected : ''}`}
                            onClick={() => handleSelect(char)}
                        >
                            <div
                                className={styles.avatar}
                                style={{ background: char.gradient }}
                            >
                                {char.emoji}
                            </div>
                            <div className={styles.cardName}>{char.name}</div>
                            <div className={styles.cardDesc}>{char.desc}</div>
                        </div>
                    );
                })}
            </div>

            {selected && (
                <div className={styles.comfortBox} key={selected.id}>
                    <div className={styles.comfortLabel}>—— 想对你说 ——</div>
                    <div className={styles.comfortText}>"{selected.comfort}"</div>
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
                    下一步
                </button>
            </div>
        </div>
    );
}