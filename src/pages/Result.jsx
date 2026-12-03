import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import { analyze, updateStory, generateSessionId } from '../api/mindtrace';
import HealingBackground from '../components/HealingBackground'; // ← 新增：治愈背景
import styles from './Result.module.css';

export default function Result() {
    const navigate = useNavigate();

    // 从 store 拿三步数据
    const drawing = useAppStore((s) => s.drawing);
    const character = useAppStore((s) => s.character);
    const weather = useAppStore((s) => s.weather);
    const dressUpData = useAppStore((s) => s.dressUpData);
    const result = useAppStore((s) => s.result);
    const sessionId = useAppStore((s) => s.session_id);
    const setResult = useAppStore((s) => s.setResult);
    const setSessionId = useAppStore((s) => s.setSessionId);
    const updateStoryInStore = useAppStore((s) => s.updateStory);
    const reset = useAppStore((s) => s.reset);

    // 本地状态
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isEditing, setIsEditing] = useState(false);
    const [draftStory, setDraftStory] = useState('');
    const [displayedStory, setDisplayedStory] = useState(''); // 打字机效果用
    const [isTyping, setIsTyping] = useState(false);
    const [toast, setToast] = useState('');

    // 防止 React 18 严格模式下 useEffect 跑两次重复请求
    const fetchedRef = useRef(false);

    // ===== 进入页面：调用 analyze 拿故事 =====
    useEffect(() => {
        if (fetchedRef.current) return;
        fetchedRef.current = true;
        fetchStory();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const fetchStory = async () => {
        // 如果前两步没选，回退
        if (!character.id || !weather.id) {
            navigate('/step/character');
            return;
        }

        setLoading(true);
        setError(null);

        try {
            // 首次生成用新 ID，重新生成时复用旧 ID（后端会覆盖旧记录）
            const sid = sessionId || generateSessionId();
            if (!sessionId) setSessionId(sid);

            const payload = {
                session_id: sid,
                user_id: 'demo-user', // 暂时写死，后续接入用户系统
                drawing,
                character,
                weather,
                dressUp: dressUpData || null,
            };

            const data = await analyze(payload);

            setResult({
                emotion_summary: data.emotion_summary,
                emotion_tags: data.emotion_tags,
                story: data.story,
                comfort_level: data.comfort_level,
                route: data.route,
            });

            setLoading(false);
            startTyping(data.story);
        } catch (e) {
            console.error(e);
            setError('故事生成失败，请稍后再试');
            setLoading(false);
        }
    };

    // ===== 打字机效果 =====
    const startTyping = (fullText) => {
        setIsTyping(true);
        setDisplayedStory('');
        let i = 0;
        const interval = setInterval(() => {
            i += 1;
            setDisplayedStory(fullText.slice(0, i));
            if (i >= fullText.length) {
                clearInterval(interval);
                setIsTyping(false);
            }
        }, 40); // 每 40ms 出一个字
    };

    // ===== 进入编辑模式 =====
    const handleStartEdit = () => {
        if (isTyping) {
            // 如果还在打字中，先把全文显示完
            setDisplayedStory(result.story);
            setIsTyping(false);
        }
        setDraftStory(result.story);
        setIsEditing(true);
    };

    const handleCancelEdit = () => {
        setIsEditing(false);
        setDraftStory('');
    };

    const handleSaveEdit = async () => {
        if (!draftStory.trim()) {
            setToast('故事不能为空');
            setTimeout(() => setToast(''), 2000);
            return;
        }
        try {
            await updateStory(sessionId, draftStory);
            updateStoryInStore(draftStory);
            setDisplayedStory(draftStory);
            setIsEditing(false);
            setToast('已保存你的修改 ✓');
            setTimeout(() => setToast(''), 2000);
        } catch (e) {
            console.error(e);
            setToast('保存失败，请重试');
            setTimeout(() => setToast(''), 2000);
        }
    };

    // ===== 重新生成 =====
    const handleRegenerate = () => {
        setIsEditing(false);
        fetchedRef.current = false;
        fetchStory();
    };

    // ===== 完成，回首页 =====
    const handleFinish = () => {
        reset();
        navigate('/');
    };

    // ===== 渲染 =====
    if (loading) {
        return (
            <div className={styles.container}>
                <HealingBackground />
                <div className={styles.loading}>
                    <div className={styles.loadingDots}>
                        <div className={styles.dot} />
                        <div className={styles.dot} />
                        <div className={styles.dot} />
                    </div>
                    <div className={styles.loadingText}>正在为你编织故事...</div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className={styles.container}>
                <HealingBackground />
                <div className={styles.errorBox}>
                    <p>{error}</p>
                    <button className="btn-primary" onClick={fetchStory}>
                        重新尝试
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            {/* 治愈背景层（铺满，故事内容浮在上面） */}
            <HealingBackground />

            {/* 内容层：用 contentLayer 抬高 z-index，确保浮在背景之上 */}
            <div className={styles.contentLayer}>
                {/* 顶部摘要 */}
                <div className={styles.header}>
                    <div className={styles.summary}>"{result.emotion_summary}"</div>
                    <div className={styles.tags}>
                        {result.emotion_tags.map((t) => (
                            <span key={t} className={styles.tag}>
                                {t}
                            </span>
                        ))}
                    </div>
                </div>

                {/* 故事卡片 */}
                <div className={styles.storyCard}>
                    <div className={styles.storyLabel}>—— 你的故事 ——</div>

                    {isEditing ? (
                        <>
                            <textarea
                                className={styles.storyEditor}
                                value={draftStory}
                                onChange={(e) => setDraftStory(e.target.value)}
                                autoFocus
                            />
                            <div className={styles.editorActions}>
                                <button
                                    className={`${styles.btnSmall} ${styles.btnCancel}`}
                                    onClick={handleCancelEdit}
                                >
                                    取消
                                </button>
                                <button
                                    className={`${styles.btnSmall} ${styles.btnSave}`}
                                    onClick={handleSaveEdit}
                                >
                                    保存
                                </button>
                            </div>
                        </>
                    ) : (
                        <>
                            <div
                                className={styles.storyText}
                                onClick={handleStartEdit}
                                title="点击修改"
                            >
                                {displayedStory}
                                {isTyping && <span style={{ opacity: 0.4 }}>|</span>}
                            </div>
                            {!isTyping && (
                                <div className={styles.editHint}>
                                    ✎ 点击故事任意位置可以修改
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* 底部按钮 */}
                {!isEditing && (
                    <div className={styles.actions}>
                        <button className="btn-secondary" onClick={handleRegenerate}>
                            重新生成
                        </button>
                        <button className="btn-secondary" onClick={() => navigate('/history')}>
                            查看历史
                        </button>
                        <button className="btn-primary" onClick={handleFinish}>
                            记完了
                        </button>
                    </div>
                )}

                {/* 提示 toast */}
                {toast && <div className={styles.toast}>{toast}</div>}
            </div>
        </div>
    );
}