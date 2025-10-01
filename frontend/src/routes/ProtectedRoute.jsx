import { Navigate } from "react-router-dom";

import { useQuiz } from "../context/QuizContext.jsx";

const ProtectedRoute = ({ children, requireResult = false }) => {
    const { quiz, result, status } = useQuiz();

    if (requireResult) {
        if (!result) {
            return <Navigate to="/" replace />;
        }

        return children;
    }

    if (!quiz) {
        if (status === "loading") {
            return (
                <div className="flex h-screen items-center justify-center bg-slate-950 text-slate-200">
                    Loading quiz...
                </div>
            );
        }

        return <Navigate to="/" replace />;
    }

    return children;
};

export default ProtectedRoute;
