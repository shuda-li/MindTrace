// src/components/PetAvatar.jsx
import { characters } from '../data/characters';

// 从 characters 数组构建映射
const characterEmojiMap = {};
const characterNameMap = {};
characters.forEach(char => {
    characterEmojiMap[char.id] = char.emoji;
    characterNameMap[char.id] = char.name;
});

// 穿搭 Emoji 映射
const hairEmoji = {
    messy: '🌀', tied: '🎀', loose: '💇', hat: '🧢', headphones: '🎧',
};

const topEmoji = {
    tshirt: '👕', hoodie: '👚', sweater: '🧥', jacket: '🧥', none_top: '❌',
};

const bottomEmoji = {
    pants: '👖', shorts: '🩳', skirt: '👗', none_bottom: '❌',
};

const shoesEmoji = {
    sneakers: '👟', slippers: '🩴', boots: '👢', barefoot: '🦶',
};

const accessoryEmoji = {
    none: '', scarf: '🧣', glasses: '👓', necklace: '📿', bag: '👜', headphones: '🎧',
};

// 天气 Emoji 映射
const weatherEmoji = {
    sunny: '☀️', rainbow: '🌈', drizzle: '🌧️', heavy_storm: '⛈️',
    heavy_fog: '🌫️', cloud: '☁️', wind: '💨', snow: '❄️', sandstorm: '🏜️',
};

export default function PetAvatar({ character, dressUp, weather, isFed, size = 'medium' }) {
    const fontSize = { small: '40px', medium: '60px', large: '80px' };
    const smallFont = { small: '20px', medium: '28px', large: '36px' };
    
    // 获取角色信息
    let characterId = null;
    let characterName = '小动物';
    if (character) {
        if (typeof character === 'string') {
            characterId = character;
            characterName = character;
        } else {
            characterId = character.id;
            characterName = character.name || character.id || '小动物';
        }
    }
    
    const weatherId = weather?.id || 'cloud';
    const characterEmoji = characterEmojiMap[characterId] || '🐻';
    const displayName = characterNameMap[characterId] || characterName;
    const weatherIcon = weatherEmoji[weatherId] || '☀️';
    
    // 获取穿搭数据（安全处理）
    const dress = dressUp && typeof dressUp === 'object' ? dressUp : {};
    const hair = dress.hair || '';
    const top = dress.top || '';
    const bottom = dress.bottom || '';
    const shoes = dress.shoes || '';
    const accessory = dress.accessory || '';
    
    return (
        <div style={{ textAlign: 'center', display: 'inline-block', padding: '8px', minWidth: '80px' }}>
            {/* 天气 */}
            <div style={{ fontSize: smallFont[size], marginBottom: '-10px' }}>{weatherIcon}</div>
            
            <div style={{ position: 'relative' }}>
                {/* 发型 */}
                {hair && hairEmoji[hair] && (
                    <div style={{ fontSize: fontSize[size], marginBottom: '-25px', position: 'relative', zIndex: 2 }}>
                        {hairEmoji[hair]}
                    </div>
                )}
                
                {/* 角色 */}
                <div style={{ fontSize: fontSize[size], lineHeight: 1, position: 'relative', zIndex: 1 }}>
                    {characterEmoji}
                    {isFed && (
                        <div style={{ position: 'absolute', top: '-20px', left: '50%', transform: 'translateX(-50%)', fontSize: '24px' }}>💕</div>
                    )}
                </div>
                
                {/* 上衣 */}
                {top && topEmoji[top] && (
                    <div style={{ fontSize: smallFont[size], marginTop: '-20px' }}>{topEmoji[top]}</div>
                )}
                
                {/* 下装 + 鞋子 + 配饰 */}
                {(bottom || shoes || (accessory && accessory !== 'none')) && (
                    <div style={{ fontSize: smallFont.small, marginTop: '-5px', display: 'flex', gap: '4px', justifyContent: 'center' }}>
                        {bottom && bottomEmoji[bottom]}
                        {shoes && shoesEmoji[shoes]}
                        {accessory && accessory !== 'none' && accessoryEmoji[accessory]}
                    </div>
                )}
            </div>
            
            {/* 角色名 */}
            <div style={{ fontSize: '11px', color: '#888', marginTop: '4px' }}>{displayName}</div>
            
            {/* 喂食标记 */}
            {isFed && <div style={{ fontSize: '10px', color: '#6BCB77' }}>已吃饱饱 ✨</div>}
        </div>
    );
}