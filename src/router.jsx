import { createBrowserRouter } from 'react-router-dom';
import Welcome from './pages/Welcome';
import DrawStep from './pages/DrawStep';
import CharacterStep from './pages/CharacterStep';
import WeatherStep from './pages/WeatherStep';
import Result from './pages/Result';
import History from './pages/History';

export const router = createBrowserRouter([
    { path: '/', element: <Welcome /> },
    { path: '/step/draw', element: <DrawStep /> },
    { path: '/step/character', element: <CharacterStep /> },
    { path: '/step/weather', element: <WeatherStep /> },
    { path: '/result', element: <Result /> },
    { path: '/history', element: <History /> },
]);