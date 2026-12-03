import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getHistory, feedPet, deleteRecord, clearAllRecords } from '../api/mindtrace';
import HistoryBackground from '../components/HistoryBackground';
import PetAvatar from '../components/PetAvatar';
import styles from './History.module.css';

export default function History() {
    const navigate = useNavigate();
    const [records, setRecords] = useState([]);
    const [loading, setLoading] = useState(true);
    const [dominantEmotion, setDominantEmotion] = useState('—');
    const [expandedIndex, setExpandedIndex] = useState(null);
    const [feedingRecordId, setFeedingRecordId] = useState(null);
    const [showFeedModal, setShowFeedModal] = useState(false);
    const [toastMsg, setFeedMessage] = useState(null);
    const [deleteConfirmId, setDeleteConfirmId] = useState(null);
    const [showClearConfirm, setShowClearConfirm] = useState(false);

    useEffect(() => {
        fetchHistory();
    }, []);

    const fetchHistory = async () => {
        setLoading(true);
        try {
            const data = await getHistory('demo-user');
            // 使用后端计算好的主导情绪（近7天 + 平局处理）
            setDominantEmotion(data.dominant_emotion || '—');
            const fixedRecords = (data.records || []).map((rec, idx) => {
                // 处理 emotion_tags
                let emotionTagsArray = [];
                const rawTags = rec.emotion_tags;
                if (rawTags) {
                    if (Array.isArray(rawTags)) emotionTagsArray = rawTags;
                    else if (typeof rawTags === 'object') emotionTagsArray = Object.values(rawTags);
                    else if (typeof rawTags === 'string') emotionTagsArray = [rawTags];
                }
                
                return {
                    ...rec,
                    id: rec.id || `record-${idx}`,
                    emotion_tags: emotionTagsArray,
                    energy: rec.energy || 0,
                    feedCount: rec.feedCount || 0,
                    story: typeof rec.story === 'string' ? rec.story : String(rec.story || '')
                };
            });
            setRecords(fixedRecords);
        } catch (e) {
            console.error(e);
            setRecords([]);
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return '';
        const d = new Date(dateStr);
        return `${d.getMonth() + 1}月${d.getDate()}日`;
    };

    const toggleExpand = (idx) => setExpandedIndex(expandedIndex === idx ? null : idx);
    const handleStartNew = () => navigate('/');

    const foods = [
        { id: 'grain', name: '🌾 普通粮', energy: 15, message: '谢谢你陪我 🌾' },
        { id: 'star_candy', name: '🌟 星星糖', energy: 25, message: '今天真开心！🌟' },
        { id: 'comfort_water', name: '💧 安慰水', energy: 10, message: '你总是这么温柔 💧' },
        { id: 'courage_fruit', name: '🔥 勇气果', energy: 30, message: '我会勇敢的！🔥' }
    ];

    const handleFeed = (recordId) => {
        setFeedingRecordId(recordId);
        setShowFeedModal(true);
    };

    const handleFeedConfirm = async (food) => {
        try {
            const result = await feedPet(feedingRecordId, food.id);
            setFeedMessage(result.message);

            if (result.success) {
                setRecords(prev => prev.map(rec =>
                    rec.id === feedingRecordId
                        ? { ...rec, energy: result.new_energy, feedCount: result.new_feed_count }
                        : rec
                ));
            }
        } catch (e) {
            console.error('喂食失败:', e);
            setFeedMessage('喂食失败，请稍后再试');
        }

        setTimeout(() => {
            setFeedMessage(null);
        }, 2000);
    };

    const closeModal = () => {
        setShowFeedModal(false);
        setFeedingRecordId(null);
    };

    const handleDeleteRecord = async (recordId) => {
        try {
            await deleteRecord('demo-user', recordId);
            setRecords(prev => prev.filter(r => r.id !== recordId));
            setFeedMessage('记录已删除');
        } catch (e) {
            console.error('删除失败:', e);
            setFeedMessage('删除失败，请稍后再试');
        }
        setDeleteConfirmId(null);
        setTimeout(() => setFeedMessage(null), 1500);
    };

    const handleClearAll = async () => {
        try {
            await clearAllRecords('demo-user');
            setRecords([]);
            setDominantEmotion('—');
            setFeedMessage('全部记录已清空');
        } catch (e) {
            console.error('清空失败:', e);
            setFeedMessage('清空失败，请稍后再试');
        }
        setShowClearConfirm(false);
        setTimeout(() => setFeedMessage(null), 1500);
    };

    if (loading) {
        return (
            <div className={styles.container}>
                <HistoryBackground />
                <div className={styles.topbar}>
                    <button className={styles.backBtn} onClick={() => navigate('/')}>← 回首页</button>
                    <div className={styles.pageTitle}>心迹回望</div>
                    <div className={styles.spacer} />
                </div>
                <div className={styles.loading}>读取中...</div>
            </div>
        );
    }

    if (records.length === 0) {
        return (
            <div className={styles.container}>
                <HistoryBackground />
                <div className={styles.topbar}>
                    <button className={styles.backBtn} onClick={() => navigate('/')}>← 回首页</button>
                    <div className={styles.pageTitle}>心迹回望</div>
                    <div className={styles.spacer} />
                </div>
                <div className={styles.empty}>
                    <div className={styles.emptyIcon}>🌱</div>
                    <div className={styles.emptyTitle}>这里还是一片空白</div>
                    <div className={styles.emptyDesc}>记录下今天的第一笔心迹吧</div>
                    <button className="btn-primary" onClick={handleStartNew}>开始记录</button>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <HistoryBackground />
            <div className={styles.topbar}>
                <button className={styles.backBtn} onClick={() => navigate('/')}>← 回首页</button>
                <div className={styles.pageTitle}>心迹回望</div>
                <button className={styles.clearAllBtn} onClick={() => setShowClearConfirm(true)}>🗑 清空全部</button>
            </div>

            <div className={styles.statsRow}>
                <div className={styles.statCard}>
                    <div className={styles.statValue}>{records.length}</div>
                    <div className={styles.statLabel}>已记录的心迹</div>
                </div>
                <div className={styles.statCard}>
                    <div className={styles.statValue}>{dominantEmotion}</div>
                    <div className={styles.statLabel}>最近一周最常出现的情绪</div>
                </div>
            </div>

            {toastMsg && (
                <div style={{
                    position: 'fixed', top: '24px', left: '50%', transform: 'translateX(-50%)',
                    background: 'rgba(142,127,181,0.88)',
                    backdropFilter: 'blur(14px)',
                    WebkitBackdropFilter: 'blur(14px)',
                    color: '#FAF8F5',
                    padding: '12px 28px',
                    borderRadius: '40px',
                    zIndex: 1001,
                    fontSize: '14px',
                    fontWeight: 500,
                    boxShadow: '0 4px 20px rgba(90,70,120,0.3)',
                    border: '1px solid rgba(196,181,217,0.35)',
                }}>
                    {toastMsg}
                </div>
            )}

            {showFeedModal && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(20,15,40,0.55)',
                    backdropFilter: 'blur(8px)',
                    WebkitBackdropFilter: 'blur(8px)',
                    display: 'flex', alignItems: 'center',
                    justifyContent: 'center', zIndex: 1000,
                }}>
                    <div style={{
                        background: 'rgba(62,46,92,0.92)',
                        backdropFilter: 'blur(20px)',
                        WebkitBackdropFilter: 'blur(20px)',
                        borderRadius: '24px',
                        padding: '28px 24px',
                        maxWidth: '320px',
                        width: '90%',
                        textAlign: 'center',
                        boxShadow: '0 8px 40px rgba(20,15,40,0.35)',
                        border: '1px solid rgba(196,181,217,0.2)',
                    }}>
                        <div style={{ fontSize: '36px', marginBottom: '8px' }}>🍎</div>
                        <h3 style={{ margin: '0 0 4px', color: 'rgba(255,255,255,0.9)', fontSize: '18px', fontWeight: 600 }}>
                            喂食小宠物
                        </h3>
                        <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.5)', marginBottom: '22px' }}>
                            你想喂它什么？
                        </p>
                        {foods.map(food => (
                            <button key={food.id} onClick={() => handleFeedConfirm(food)} style={{
                                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                width: '100%', marginBottom: '8px',
                                padding: '13px 18px',
                                background: 'rgba(196,181,217,0.12)',
                                border: '1px solid rgba(196,181,217,0.18)',
                                borderRadius: '16px',
                                cursor: 'pointer',
                                fontSize: '14px',
                                color: 'rgba(255,255,255,0.85)',
                                transition: 'all 0.2s ease',
                            }}
                                onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(196,181,217,0.24)'; e.currentTarget.style.borderColor = 'rgba(196,181,217,0.35)'; }}
                                onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(196,181,217,0.12)'; e.currentTarget.style.borderColor = 'rgba(196,181,217,0.18)'; }}
                            >
                                <span>{food.name}</span>
                                <span style={{
                                    fontSize: '11px',
                                    color: '#D8CEE4',
                                    background: 'rgba(196,181,217,0.2)',
                                    padding: '2px 10px',
                                    borderRadius: '20px',
                                }}>+{food.energy} 能量</span>
                            </button>
                        ))}
                        <button onClick={closeModal} style={{
                            marginTop: '12px',
                            padding: '10px 28px',
                            background: 'rgba(255,255,255,0.08)',
                            border: '1px solid rgba(196,181,217,0.2)',
                            borderRadius: '30px',
                            cursor: 'pointer',
                            fontSize: '13px',
                            color: 'rgba(255,255,255,0.55)',
                            fontWeight: 500,
                            transition: 'all 0.2s ease',
                        }}>
                            取消
                        </button>
                    </div>
                </div>
            )}

            {/* 清空全部确认弹窗 */}
            {showClearConfirm && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(6px)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
                }} onClick={() => setShowClearConfirm(false)}>
                    <div style={{
                        background: 'rgba(50, 42, 85, 0.92)', borderRadius: '20px', padding: '32px 28px',
                        maxWidth: '340px', width: '90%', textAlign: 'center',
                        border: '1px solid rgba(196, 181, 217, 0.25)',
                        boxShadow: '0 8px 40px rgba(0,0,0,0.4)',
                    }} onClick={(e) => e.stopPropagation()}>
                        <div style={{ fontSize: '44px', marginBottom: '14px' }}>⚠️</div>
                        <h3 style={{ margin: '0 0 8px', color: 'rgba(255,255,255,0.9)', fontWeight: 400, fontFamily: 'var(--font-serif)' }}>确认清空全部记录？</h3>
                        <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.45)', marginBottom: '24px' }}>此操作不可恢复</p>
                        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                            <button onClick={() => setShowClearConfirm(false)} style={{
                                padding: '9px 28px', background: 'rgba(255,255,255,0.08)',
                                border: '1px solid rgba(255,255,255,0.15)', borderRadius: '30px',
                                cursor: 'pointer', fontSize: '13px', color: 'rgba(255,255,255,0.6)',
                            }}>取消</button>
                            <button onClick={handleClearAll} style={{
                                padding: '9px 28px', background: 'rgba(231, 76, 60, 0.7)',
                                color: 'white', border: 'none', borderRadius: '30px',
                                cursor: 'pointer', fontSize: '13px',
                            }}>确认清空</button>
                        </div>
                    </div>
                </div>
            )}

            {/* 单条删除确认弹窗 */}
            {deleteConfirmId && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(6px)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
                }} onClick={() => setDeleteConfirmId(null)}>
                    <div style={{
                        background: 'rgba(50, 42, 85, 0.92)', borderRadius: '20px', padding: '32px 28px',
                        maxWidth: '340px', width: '90%', textAlign: 'center',
                        border: '1px solid rgba(196, 181, 217, 0.25)',
                        boxShadow: '0 8px 40px rgba(0,0,0,0.4)',
                    }} onClick={(e) => e.stopPropagation()}>
                        <div style={{ fontSize: '44px', marginBottom: '14px' }}>🗑️</div>
                        <h3 style={{ margin: '0 0 8px', color: 'rgba(255,255,255,0.9)', fontWeight: 400, fontFamily: 'var(--font-serif)' }}>删除这条记录？</h3>
                        <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.45)', marginBottom: '24px' }}>删除后无法恢复</p>
                        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                            <button onClick={() => setDeleteConfirmId(null)} style={{
                                padding: '9px 28px', background: 'rgba(255,255,255,0.08)',
                                border: '1px solid rgba(255,255,255,0.15)', borderRadius: '30px',
                                cursor: 'pointer', fontSize: '13px', color: 'rgba(255,255,255,0.6)',
                            }}>取消</button>
                            <button onClick={() => handleDeleteRecord(deleteConfirmId)} style={{
                                padding: '9px 28px', background: 'rgba(231, 76, 60, 0.7)',
                                color: 'white', border: 'none', borderRadius: '30px',
                                cursor: 'pointer', fontSize: '13px',
                            }}>确认删除</button>
                        </div>
                    </div>
                </div>
            )}

            <div className={styles.timeline}>
                {records.map((rec, idx) => {
                    const isExpanded = expandedIndex === idx;
                    const energy = rec.energy || 0;
                    const isFullEnergy = energy >= 100;
                    
                    // 更可靠的角色对象构建
                    let characterId = null;
                    let characterName = '小动物';
                    
                    if (rec.character) {
                        if (typeof rec.character === 'string') {
                            characterId = rec.character;
                            characterName = rec.character;
                        } else {
                            characterId = rec.character.id;
                            characterName = rec.character.name || rec.character.id || '小动物';
                        }
                    }
                    if (!characterId && rec.character_id) {
                        characterId = rec.character_id;
                        if (!characterName || characterName === '小动物') {
                            characterName = rec.character_id;
                        }
                    }
                    
                    const characterObj = { id: characterId, name: characterName };
                    const weatherObj = { 
                        id: rec.weather?.id || rec.weather_id, 
                        name: rec.weather?.name || rec.weather || '阴天' 
                    };
                    
                    const isLeft = idx % 2 === 0;
                    return (
                        <div key={rec.id || idx} className={`${styles.entry} ${isLeft ? styles.entryLeft : styles.entryRight}`}>
                            <div className={styles.dot} />
                            <div className={styles.card} onClick={() => toggleExpand(idx)} style={{ cursor: 'pointer' }}>
                                <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
                                    <PetAvatar 
                                        character={characterObj}
                                        weather={weatherObj}
                                        isFed={energy > 0}
                                        size="medium"
                                    />
                                    <div style={{ flex: 1 }}>
                                        <div className={styles.cardHeader}>
                                            <span className={styles.cardDate}>{formatDate(rec.date)}</span>
                                            <span className={styles.weatherBadge}>{weatherObj.name}</span>
                                        </div>
                                        <div className={styles.cardCharacter}>那天的我，是「{characterObj.name}」</div>
                                        <div className={styles.cardTags}>
                                            {(rec.emotion_tags || []).slice(0, 3).map((t, i) => <span key={i} className={styles.miniTag}>{t}</span>)}
                                        </div>
                                        
                                        <div style={{ margin: '12px 0 8px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <span style={{ fontSize: '11px', color: '#888' }}>❤️ 能量</span>
                                                <div style={{ flex: 1, height: '6px', background: '#E8E4DF', borderRadius: '3px' }}>
                                                    <div style={{ width: `${energy}%`, height: '100%', background: isFullEnergy ? '#FFD93D' : '#6BCB77', borderRadius: '3px' }} />
                                                </div>
                                                <span style={{ fontSize: '11px', color: '#888' }}>{energy}%</span>
                                            </div>
                                        </div>
                                        
                                        {isExpanded ? (
                                            <div className={styles.cardStoryFull}>{rec.story}</div>
                                        ) : (
                                            <>
                                                <div className={styles.cardStory}>{rec.story?.slice(0, 100)}...</div>
                                                <div className={styles.expandHint}>点击查看完整 ↓</div>
                                            </>
                                        )}
                                        
                                        <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <button onClick={(e) => { e.stopPropagation(); handleFeed(rec.id); }} style={{
                                                background: isFullEnergy ? '#E8E4DF' : '#C4B5D9',
                                                border: 'none', padding: '6px 16px', borderRadius: '20px',
                                                fontSize: '12px', opacity: isFullEnergy ? 0.6 : 1
                                            }} disabled={isFullEnergy}>
                                                🍎 喂食
                                            </button>
                                            <button onClick={(e) => { e.stopPropagation(); setDeleteConfirmId(rec.id); }} style={{
                                                background: 'transparent',
                                                border: '1px solid rgba(255,255,255,0.2)',
                                                padding: '4px 10px', borderRadius: '20px',
                                                fontSize: '12px', color: 'rgba(255,255,255,0.5)',
                                                cursor: 'pointer'
                                            }} title="删除此记录">✕</button>
                                            {rec.feedCount > 0 && <span style={{ fontSize: '11px', color: '#6BCB77' }}>已喂食 {rec.feedCount} 次</span>}
                                            {isFullEnergy && <span style={{ fontSize: '11px', color: '#FFD93D' }}>✨ 能量满格！✨</span>}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}