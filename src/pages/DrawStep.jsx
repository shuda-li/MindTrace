import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import DressUp from '../components/DressUp';
import ExpressBackground from '../components/ExpressBackground';

export default function DrawStep() {
  const navigate = useNavigate();
  const setDrawing = useAppStore((state) => state.setDrawing);
  const setDressUpData = useAppStore((state) => state.setDressUpData);

  // ========== 画布相关 ==========
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [strokes, setStrokes] = useState([]);
  const [currentStroke, setCurrentStroke] = useState([]);
  const [color, setColor] = useState('#3D3935');
  const [brushSize, setBrushSize] = useState(4);
  const [mode, setMode] = useState('pen');
  const [dressUp, setDressUp] = useState(null);

  const eraserColor = '#FAF8F5';

  // 初始化画布
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FAF8F5';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }, []);

  // 获取画布坐标（考虑缩放）
  const getCanvasCoord = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    let clientX, clientY;
    if (e.touches) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
      t: Date.now()
    };
  };

  // 开始绘画
  const startDrawing = (e) => {
    e.preventDefault();
    setIsDrawing(true);
    const point = getCanvasCoord(e);
    setCurrentStroke([point]);
  };

  // 绘画中
  const draw = (e) => {
    if (!isDrawing) return;
    e.preventDefault();
    const point = getCanvasCoord(e);
    setCurrentStroke(prev => [...prev, point]);

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const lastPoint = currentStroke[currentStroke.length - 1];
    if (lastPoint) {
      ctx.beginPath();
      ctx.moveTo(lastPoint.x, lastPoint.y);
      ctx.lineTo(point.x, point.y);
      ctx.strokeStyle = mode === 'pen' ? color : eraserColor;
      ctx.lineWidth = brushSize;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  };

  // 结束绘画
  const endDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    if (currentStroke.length > 0) {
      setStrokes(prev => [...prev, currentStroke]);
    }
    setCurrentStroke([]);
  };

  // 清空画布
  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FAF8F5';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setStrokes([]);
    setCurrentStroke([]);
  };

  // 穿搭变化回调
  const handleDressUpChange = (newDressUp) => {
    setDressUp(newDressUp);
  };

  // 继续按钮：保存数据并跳转
  const handleContinue = () => {
    // 保存画布数据
    const dominantColor = strokes.length > 0 ? color : '#3D3935';
    const drawingData = {
      strokes: strokes,
      dominant_color: dominantColor,
      canvas_width: canvasRef.current?.width || 800,
      canvas_height: canvasRef.current?.height || 600,
      has_drawn: strokes.length > 0
    };
    setDrawing(drawingData);

    // 保存穿搭数据
    if (dressUp) {
      setDressUpData(dressUp);
    }

    navigate('/step/character');
  };

  return (
    <div style={{ position: 'relative', minHeight: '100vh' }}>
      <ExpressBackground />
      <div style={{ position: 'relative', zIndex: 2, padding: '24px 20px 40px', maxWidth: '1200px', margin: '0 auto' }}>
        {/* 标题区 */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <h2 style={{ margin: '0 0 6px 0', color: '#3D3935', fontSize: '24px', fontWeight: 700 }}>
            🎨 表达此刻的你
          </h2>
          <p style={{ color: '#A593C4', fontSize: '14px', margin: 0 }}>
            可以画画发泄，也可以给角色穿衣服
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          {/* ========== 左侧：画布发泄区 ========== */}
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            background: 'rgba(255,255,255,0.7)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            borderRadius: '20px',
            padding: '20px',
            boxShadow: '0 4px 24px rgba(139, 120, 165, 0.10)',
            border: '1px solid rgba(196,181,217,0.25)',
          }}>
            <div style={{ marginBottom: '14px', display: 'flex', alignItems: 'baseline', gap: '8px' }}>
              <span style={{ fontSize: '16px', fontWeight: 600, color: '#3D3935' }}>🎨 发泄区</span>
              <span style={{ fontSize: '12px', color: '#A8A29E' }}>随便画，不用画得好</span>
            </div>

            {/* 画板工具栏 */}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px', alignItems: 'center' }}>
              <button
                onClick={() => setMode('pen')}
                style={{
                  background: mode === 'pen' ? '#C4B5D9' : '#E8E4DF',
                  border: 'none',
                  padding: '6px 14px',
                  borderRadius: '20px',
                  cursor: 'pointer',
                  fontSize: '13px',
                  color: '#3D3935',
                }}
              >
                ✏️ 画笔
              </button>
              <button
                onClick={() => setMode('eraser')}
                style={{
                  background: mode === 'eraser' ? '#C4B5D9' : '#E8E4DF',
                  border: 'none',
                  padding: '6px 14px',
                  borderRadius: '20px',
                  cursor: 'pointer',
                  fontSize: '13px',
                  color: '#3D3935',
                }}
              >
                🧽 橡皮
              </button>
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                style={{ width: '32px', height: '32px', border: 'none', borderRadius: '16px', cursor: 'pointer' }}
              />
              <input
                type="range"
                min="2"
                max="20"
                value={brushSize}
                onChange={(e) => setBrushSize(parseInt(e.target.value))}
                style={{ width: '80px' }}
              />
              <span style={{ fontSize: '12px' }}>笔刷</span>
              <button
                onClick={clearCanvas}
                style={{ background: '#E8E4DF', border: 'none', padding: '6px 14px', borderRadius: '20px', cursor: 'pointer', fontSize: '13px', color: '#3D3935' }}
              >
                🗑️ 清空
              </button>
            </div>

            {/* 画布：flex-grow 撑满卡片剩余空间 */}
            <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
              <canvas
                ref={canvasRef}
                width={500}
                height={400}
                style={{
                  border: '1px solid rgba(196,181,217,0.2)',
                  borderRadius: '12px',
                  background: '#FAF8F5',
                  cursor: 'crosshair',
                  width: '100%',
                  height: '100%',
                  boxShadow: 'inset 0 1px 4px rgba(139,120,165,0.06)',
                }}
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={endDrawing}
                onMouseLeave={endDrawing}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={endDrawing}
                onTouchCancel={endDrawing}
              />
            </div>
          </div>

          {/* ========== 右侧：穿搭区 ========== */}
          <div>
            <DressUp onDressUpChange={handleDressUpChange} />
          </div>
        </div>

        {/* 底部按钮 */}
        <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'space-between' }}>
          <button
            onClick={() => navigate('/')}
            style={{
              background: 'rgba(232,228,223,0.65)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(196,181,217,0.2)',
              padding: '11px 28px',
              borderRadius: '30px',
              cursor: 'pointer',
              fontSize: '14px',
              color: '#7A7470',
              fontWeight: 500,
            }}
          >
            ← 返回
          </button>
          <button
            onClick={handleContinue}
            style={{
              background: 'linear-gradient(135deg, #C4B5D9, #B8A5CC)',
              border: 'none',
              padding: '11px 30px',
              borderRadius: '30px',
              cursor: 'pointer',
              fontSize: '14px',
              color: '#FFFFFF',
              fontWeight: 600,
              boxShadow: '0 4px 14px rgba(165,147,196,0.3)',
            }}
          >
            继续 →
          </button>
        </div>
      </div>
    </div>
  );
}
