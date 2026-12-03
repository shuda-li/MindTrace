import { useState } from 'react';

const HAIR_STYLES = [
  { id: 'messy', name: '乱糟糟', emoji: '🌀' },
  { id: 'tied', name: '扎起来', emoji: '🎀' },
  { id: 'loose', name: '披着', emoji: '💇' },
  { id: 'hat', name: '戴帽子', emoji: '🧢' },
  { id: 'headphones', name: '戴耳机', emoji: '🎧' },
];

const TOPS = [
  { id: 'tshirt', name: 'T恤', emoji: '👕' },
  { id: 'hoodie', name: '卫衣', emoji: '👚' },
  { id: 'sweater', name: '毛衣', emoji: '🧥' },
  { id: 'jacket', name: '外套', emoji: '🧥' },
  { id: 'none_top', name: '什么都不穿', emoji: '❌' },
];

const BOTTOMS = [
  { id: 'pants', name: '长裤', emoji: '👖' },
  { id: 'shorts', name: '短裤', emoji: '🩳' },
  { id: 'skirt', name: '裙子', emoji: '👗' },
  { id: 'none_bottom', name: '什么都不穿', emoji: '❌' },
];

const SHOES = [
  { id: 'sneakers', name: '运动鞋', emoji: '👟' },
  { id: 'slippers', name: '拖鞋', emoji: '🩴' },
  { id: 'boots', name: '靴子', emoji: '👢' },
  { id: 'barefoot', name: '光脚', emoji: '🦶' },
];

const ACCESSORIES = [
  { id: 'none', name: '无', emoji: '❌' },
  { id: 'scarf', name: '围巾', emoji: '🧣' },
  { id: 'glasses', name: '眼镜', emoji: '👓' },
  { id: 'necklace', name: '项链', emoji: '📿' },
  { id: 'bag', name: '包包', emoji: '👜' },
];

const COLORS = [
  { name: '红色', value: '#FF6B6B', emotion: '生气/热情' },
  { name: '橙色', value: '#FF9F4A', emotion: '活力/焦躁' },
  { name: '黄色', value: '#FFD93D', emotion: '开心/明亮' },
  { name: '绿色', value: '#6BCB77', emotion: '平静/安稳' },
  { name: '蓝色', value: '#4D96FF', emotion: '忧郁/冷静' },
  { name: '紫色', value: '#9B59B6', emotion: '神秘/敏感' },
  { name: '黑色', value: '#2D3436', emotion: '压抑/想躲藏' },
  { name: '白色', value: '#F5F5F5', emotion: '空白/无力' },
  { name: '粉色', value: '#FFB8C6', emotion: '温柔/依恋' },
];

export default function DressUp({ onDressUpChange }) {
  const [dressUp, setDressUp] = useState({
    hair: 'messy',
    top: 'hoodie',
    bottom: 'pants',
    shoes: 'slippers',
    accessory: 'headphones',
    color: '#2D3436',
  });

  const updateDressUp = (key, value) => {
    const newDressUp = { ...dressUp, [key]: value };
    setDressUp(newDressUp);
    if (onDressUpChange) onDressUpChange(newDressUp);
  };

  return (
    <div style={{
      background: 'rgba(255,255,255,0.65)',
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      borderRadius: '20px',
      padding: '20px',
      boxShadow: '0 4px 24px rgba(139, 120, 165, 0.10)',
      border: '1px solid rgba(196,181,217,0.25)',
    }}>
      <h4 style={{
        margin: '0 0 4px 0',
        color: '#3D3935',
        fontSize: '16px',
        fontWeight: 600,
      }}>
        🎀 选择你想要的穿搭
      </h4>
      <p style={{
        fontSize: '13px',
        color: '#A593C4',
        marginBottom: '18px',
      }}>
        选一选，让角色看起来更像此刻的你
      </p>

      {/* 发型 */}
      <div style={{ marginBottom: '16px' }}>
        <div style={{
          fontSize: '12px',
          fontWeight: 600,
          color: '#7A7470',
          marginBottom: '8px',
          letterSpacing: '0.5px',
        }}>
          发型
        </div>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {HAIR_STYLES.map(h => (
            <button
              key={h.id}
              onClick={() => updateDressUp('hair', h.id)}
              style={{
                background: dressUp.hair === h.id
                  ? 'linear-gradient(135deg, #C4B5D9, #D8CEE4)'
                  : 'rgba(232,228,223,0.6)',
                border: dressUp.hair === h.id
                  ? '1px solid rgba(165,147,196,0.3)'
                  : '1px solid transparent',
                padding: '7px 14px',
                borderRadius: '40px',
                cursor: 'pointer',
                fontSize: '13px',
                color: dressUp.hair === h.id ? '#3D3935' : '#7A7470',
                fontWeight: dressUp.hair === h.id ? 600 : 400,
                transition: 'all 0.2s ease',
                boxShadow: dressUp.hair === h.id
                  ? '0 2px 8px rgba(165,147,196,0.2)'
                  : 'none',
              }}
            >
              {h.emoji} {h.name}
            </button>
          ))}
        </div>
      </div>

      {/* 上衣 + 下装 + 鞋子 三列 */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr 1fr',
        gap: '10px',
        marginBottom: '16px',
      }}>
        {[{ label: '上衣', items: TOPS, key: 'top' },
          { label: '下装', items: BOTTOMS, key: 'bottom' },
          { label: '鞋子', items: SHOES, key: 'shoes' },
        ].map(col => (
          <div key={col.key}>
            <div style={{
              fontSize: '12px',
              fontWeight: 600,
              color: '#7A7470',
              marginBottom: '6px',
              letterSpacing: '0.5px',
            }}>
              {col.label}
            </div>
            {col.items.map(item => (
              <button
                key={item.id}
                onClick={() => updateDressUp(col.key, item.id)}
                style={{
                  display: 'block',
                  width: '100%',
                  marginBottom: '5px',
                  background: dressUp[col.key] === item.id
                    ? 'linear-gradient(135deg, #C4B5D9, #D8CEE4)'
                    : 'rgba(232,228,223,0.5)',
                  border: dressUp[col.key] === item.id
                    ? '1px solid rgba(165,147,196,0.3)'
                    : '1px solid transparent',
                  padding: '6px 8px',
                  borderRadius: '20px',
                  cursor: 'pointer',
                  fontSize: '12px',
                  color: dressUp[col.key] === item.id ? '#3D3935' : '#7A7470',
                  fontWeight: dressUp[col.key] === item.id ? 600 : 400,
                  textAlign: 'center',
                  transition: 'all 0.2s ease',
                  boxShadow: dressUp[col.key] === item.id
                    ? '0 2px 6px rgba(165,147,196,0.18)'
                    : 'none',
                }}
              >
                {item.emoji} {item.name}
              </button>
            ))}
          </div>
        ))}
      </div>

      {/* 配饰 + 颜色 */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '10px',
        marginBottom: '16px',
      }}>
        <div>
          <div style={{
            fontSize: '12px',
            fontWeight: 600,
            color: '#7A7470',
            marginBottom: '6px',
            letterSpacing: '0.5px',
          }}>
            配饰
          </div>
          {ACCESSORIES.map(a => (
            <button
              key={a.id}
              onClick={() => updateDressUp('accessory', a.id)}
              style={{
                display: 'block',
                width: '100%',
                marginBottom: '5px',
                background: dressUp.accessory === a.id
                  ? 'linear-gradient(135deg, #C4B5D9, #D8CEE4)'
                  : 'rgba(232,228,223,0.5)',
                border: dressUp.accessory === a.id
                  ? '1px solid rgba(165,147,196,0.3)'
                  : '1px solid transparent',
                padding: '6px 8px',
                borderRadius: '20px',
                cursor: 'pointer',
                fontSize: '12px',
                color: dressUp.accessory === a.id ? '#3D3935' : '#7A7470',
                fontWeight: dressUp.accessory === a.id ? 600 : 400,
                textAlign: 'center',
                transition: 'all 0.2s ease',
              }}
            >
              {a.emoji} {a.name}
            </button>
          ))}
        </div>
        <div>
          <div style={{
            fontSize: '12px',
            fontWeight: 600,
            color: '#7A7470',
            marginBottom: '6px',
            letterSpacing: '0.5px',
          }}>
            主题色
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {COLORS.map(c => (
              <button
                key={c.name}
                onClick={() => updateDressUp('color', c.value)}
                style={{
                  width: '30px',
                  height: '30px',
                  background: c.value,
                  border: dressUp.color === c.value
                    ? '2.5px solid #C4B5D9'
                    : '1.5px solid rgba(196,181,217,0.3)',
                  borderRadius: '50%',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  transform: dressUp.color === c.value ? 'scale(1.15)' : 'scale(1)',
                  boxShadow: dressUp.color === c.value
                    ? '0 2px 10px rgba(165,147,196,0.35)'
                    : 'none',
                }}
                title={`${c.name} — ${c.emotion}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* 当前穿搭预览 */}
      <div style={{
        padding: '12px 16px',
        background: 'rgba(196,181,217,0.15)',
        borderRadius: '14px',
        textAlign: 'center',
        border: '1px solid rgba(196,181,217,0.2)',
      }}>
        <span style={{ fontSize: '10px', color: '#A8A29E', letterSpacing: '1px' }}>
          当前穿搭
        </span>
        <div style={{ fontSize: '13px', color: '#5D4E7A', marginTop: '4px' }}>
          {HAIR_STYLES.find(h => h.id === dressUp.hair)?.emoji}{' '}
          {HAIR_STYLES.find(h => h.id === dressUp.hair)?.name} ·{' '}
          {TOPS.find(t => t.id === dressUp.top)?.emoji}{' '}
          {TOPS.find(t => t.id === dressUp.top)?.name} ·{' '}
          {BOTTOMS.find(b => b.id === dressUp.bottom)?.emoji}{' '}
          {BOTTOMS.find(b => b.id === dressUp.bottom)?.name} ·{' '}
          {SHOES.find(s => s.id === dressUp.shoes)?.emoji}{' '}
          {SHOES.find(s => s.id === dressUp.shoes)?.name}
          {dressUp.accessory !== 'none'
            ? ` · ${ACCESSORIES.find(a => a.id === dressUp.accessory)?.emoji} ${ACCESSORIES.find(a => a.id === dressUp.accessory)?.name}`
            : ''
          }
        </div>
      </div>
    </div>
  );
}
