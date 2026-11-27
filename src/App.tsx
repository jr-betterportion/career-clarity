import { BrowserRouter, Route, Routes } from 'react-router';
import { ToastProvider } from './ui/components/Toast';
import { About } from './ui/screens/About';
import { Clues } from './ui/screens/Clues';
import { Compare } from './ui/screens/Compare';
import { Explore } from './ui/screens/Explore';
import { Library } from './ui/screens/Library';
import { NextStep } from './ui/screens/NextStep';
import { NotFound } from './ui/screens/NotFound';
import { Questions } from './ui/screens/Questions';
import { Reflection } from './ui/screens/Reflection';
import { Scenarios } from './ui/screens/Scenarios';
import { Settings } from './ui/screens/Settings';
import { StoryPage } from './ui/screens/Story';
import { Taster } from './ui/screens/Taster';
import { Shell } from './ui/shell/Shell';

/** Every route from docs/BUILD_PLAN.md. Routes carry public ids only; nothing private goes in a URL. */
export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <Shell>
          <Routes>
            <Route path="/" element={<Explore />} />
            <Route path="/story/:id" element={<StoryPage />} />
            <Route path="/library" element={<Library />} />
            <Route path="/questions" element={<Questions />} />
            <Route path="/scenarios" element={<Scenarios />} />
            <Route path="/clues" element={<Clues />} />
            <Route path="/compare" element={<Compare />} />
            <Route path="/reflection" element={<Reflection />} />
            <Route path="/next" element={<NextStep />} />
            <Route path="/taster/:experimentId/:roleId" element={<Taster />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/about" element={<About />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Shell>
      </ToastProvider>
    </BrowserRouter>
  );
}
