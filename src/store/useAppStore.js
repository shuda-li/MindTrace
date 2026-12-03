import { create } from 'zustand';

const initialState = {
    drawing: {
        strokes: [],
        dominant_color: '',
        canvas_width: 800,
        canvas_height: 600,
    },
    character: {
        id: '',
        name: '',
    },
    weather: {
        id: '',
        name: '',
    },
    dressUpData: null,
    result: {
        emotion_summary: '',
        emotion_tags: [],
        story: '',
        comfort_level: '',
        route: '',
    },
    session_id: '',
};

export const useAppStore = create((set) => ({
    ...initialState,

    setDrawing: (drawing) => set({ drawing }),
    setCharacter: (character) => set({ character }),
    setWeather: (weather) => set({ weather }),
    setDressUpData: (dressUpData) => set({ dressUpData }),
    setResult: (result) => set({ result }),
    updateStory: (story) =>
        set((state) => ({
            result: { ...state.result, story },
        })),
    setSessionId: (session_id) => set({ session_id }),
    reset: () => set(initialState),
}));