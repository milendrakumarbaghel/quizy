import { useState } from "react";
import { useNavigate } from "react-router-dom";

import Button from "../components/Button.jsx";
import { useQuiz } from "../context/QuizContext.jsx";

const StartPage = () => {
    const navigate = useNavigate();
    const { startQuiz, status, resetQuiz, quiz, result } = useQuiz();
    const [errorMessage, setErrorMessage] = useState(null);

    const handleStart = async () => {
        try {
            if (quiz || result) {
                resetQuiz();
            }

            await startQuiz();
            navigate("/quiz");
        } catch (error) {
            setErrorMessage(error.message ?? "Unable to start quiz");
        }
    };

    return (
        <main className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 text-slate-100">
            <div className="mx-auto flex w-full max-w-xl flex-col gap-6 rounded-3xl border border-slate-800 bg-slate-900/60 p-10 shadow-2xl">
                <header className="flex flex-col gap-4 text-center">
                    <p className="text-sm uppercase tracking-[0.4em] text-slate-400">Quizy</p>
                    <h1 className="text-4xl font-bold text-white md:text-5xl">Ready for a quick quiz?</h1>
                    <p className="text-lg text-slate-300">
                        Tackle five curated questions and see how your knowledge stacks up. You&apos;ll have a limited
                        time, so think fast!
                    </p>
                </header>
                {errorMessage && (
                    <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                        {errorMessage}
                    </div>
                )}
                <Button
                    onClick={handleStart}
                    disabled={status === "loading"}
                    className="w-full text-lg"
                >
                    {status === "loading" ? "Loading questions..." : "Start the quiz"}
                </Button>
            </div>
        </main>
    );
};

export default StartPage;
