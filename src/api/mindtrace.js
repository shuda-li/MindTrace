import { v4 as uuidv4 } from 'uuid';

const BASE_URL = 'http://localhost:8000';
const USE_MOCK = false;

// ============ Mock 数据 ============
const mockResponses = [
    {
        emotion_summary: '今天的你像一场还没停歇的雨',
        emotion_tags: ['疲惫', '防御', '迷茫'],
        story:
            '小刺猬蜷在树洞最深处，身上的刺一根根紧绷着。外面的风又开始了，吹得叶子哗啦啦响，它把头埋得更低。\n\n它知道自己今天不太好。早上的事还卡在心口，像一颗咽不下去的石头。它不想出去，也不想被任何人看见。\n\n但树洞里其实是温暖的。它偷偷想：也许明天，也许后天，再出去看看。今天就这样，蜷着也没关系。',
        comfort_level: 'high',
        route: 'gentle',
    },
];

const mockHistory = [
    {
        id: '1',
        date: '2026-06-02',
        weather: { id: 'heavy_storm', name: '暴风雨' },
        character: { id: 'cat_angry', name: '炸毛的猫咪' },
        dressUp: {
            hair: 'messy',
            top: 'hoodie',
            bottom: 'pants',
            shoes: 'slippers',
            accessory: 'headphones',
            color: '#2D3436'
        },
        action: 'curl_up',
        story: '我是一只炸毛的猫咪，蜷缩在暴雨中的树洞里。闪电劈开天空，雷声震得我耳朵发疼...',
        emotion_tags: ['愤怒', '烦躁', '无助'],
    },
    {
        id: '2',
        date: '2026-05-30',
        weather: { id: 'sunny', name: '晴空万里' },
        character: { id: 'cat_happy', name: '晒太阳的猫咪' },
        dressUp: {
            hair: 'loose',
            top: 'tshirt',
            bottom: 'shorts',
            shoes: 'barefoot',
            accessory: 'none',
            color: '#FFD93D'
        },
        action: 'sunbathe',
        story: '猫咪躺在阳光里，眯着眼睛，觉得今天还不错。',
        emotion_tags: ['平静', '满足'],
    },
];

function mockAnalyze(payload) {
    return new Promise((resolve) => {
        setTimeout(() => {
            const data = mockResponses[0];
            resolve({ session_id: payload.session_id, ...data });
        }, 1500);
    });
}

function mockUpdateStory() {
    return new Promise((resolve) => {
        setTimeout(() => resolve({ ok: true }), 600);
    });
}

function mockGetHistory() {
    return new Promise((resolve) => {
        setTimeout(() => resolve({ records: mockHistory }), 800);
    });
}

// ============ 真实 API ============
async function realAnalyze(payload) {
    const res = await fetch(`${BASE_URL}/api/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('analyze failed');
    return res.json();
}

async function realUpdateStory(sessionId, story) {
    const res = await fetch(`${BASE_URL}/api/story/${sessionId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ story }),
    });
    if (!res.ok) throw new Error('update failed');
    return res.json();
}

async function realGetHistory(userId) {
    const res = await fetch(`${BASE_URL}/api/history/${userId}`);
    if (!res.ok) throw new Error('history fetch failed');
    return res.json();
}

async function realFeedPet(recordId, foodType) {
    const res = await fetch(`${BASE_URL}/api/feed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ record_id: recordId, food_type: foodType }),
    });
    if (!res.ok) throw new Error('feed failed');
    return res.json();
}

async function realDeleteRecord(userId, recordId) {
    const res = await fetch(`${BASE_URL}/api/history/${userId}/${recordId}`, {
        method: 'DELETE',
    });
    if (!res.ok) throw new Error('delete failed');
    return res.json();
}

async function realClearAllRecords(userId) {
    const res = await fetch(`${BASE_URL}/api/history/${userId}/clear-all`, {
        method: 'POST',
    });
    if (!res.ok) throw new Error('clear all failed');
    return res.json();
}

function mockFeedPet(recordId, foodType) {
    const energyMap = { grain: 15, star_candy: 25, comfort_water: 10, courage_fruit: 30 };
    const msgMap = {
        grain: '谢谢你陪我 🌾',
        star_candy: '今天真开心！🌟',
        comfort_water: '你总是这么温柔 💧',
        courage_fruit: '我会勇敢的！🔥',
    };
    return new Promise((resolve) => {
        setTimeout(() => resolve({
            success: true,
            new_energy: Math.min(100, energyMap[foodType] || 10),
            new_feed_count: 1,
            message: msgMap[foodType] || '谢谢你 ❤️',
        }), 300);
    });
}

function mockDeleteRecord(userId, recordId) {
    return new Promise((resolve) => {
        setTimeout(() => resolve({ ok: true, deleted_id: recordId }), 300);
    });
}

function mockClearAllRecords(userId) {
    return new Promise((resolve) => {
        setTimeout(() => resolve({ ok: true, deleted_count: 'all' }), 300);
    });
}

// ============ 对外暴露 ============
export function generateSessionId() {
    return uuidv4();
}

export async function analyze(payload) {
    return USE_MOCK ? mockAnalyze(payload) : realAnalyze(payload);
}

export async function updateStory(sessionId, story) {
    return USE_MOCK ? mockUpdateStory(sessionId, story) : realUpdateStory(sessionId, story);
}

export async function getHistory(userId) {
    return USE_MOCK ? mockGetHistory(userId) : realGetHistory(userId);
}

export async function feedPet(recordId, foodType) {
    return USE_MOCK ? mockFeedPet(recordId, foodType) : realFeedPet(recordId, foodType);
}

export async function deleteRecord(userId, recordId) {
    return USE_MOCK ? mockDeleteRecord(userId, recordId) : realDeleteRecord(userId, recordId);
}

export async function clearAllRecords(userId) {
    return USE_MOCK ? mockClearAllRecords(userId) : realClearAllRecords(userId);
}