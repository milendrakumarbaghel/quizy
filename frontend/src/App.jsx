import { Navigate, Route, Routes } from "react-router-dom";

import ProtectedRoute from "./routes/ProtectedRoute.jsx";
import StartPage from "./pages/StartPage.jsx";
import QuizPage from "./pages/QuizPage.jsx";
import ResultsPage from "./pages/ResultsPage.jsx";
import ManageQuizPage from "./pages/ManageQuizPage.jsx";

const App = () => (
    <Routes>
        <Route path="/" element={<StartPage />} />
        <Route
            path="/quiz"
            element={
                <ProtectedRoute>
                    <QuizPage />
                </ProtectedRoute>
            }
        />
        <Route
            path="/results"
            element={
                <ProtectedRoute requireResult>
                    <ResultsPage />
                </ProtectedRoute>
            }
        />
        <Route path="/manage" element={<ManageQuizPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
);

export default App;
