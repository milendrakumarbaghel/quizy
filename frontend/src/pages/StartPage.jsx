import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import Button from "../components/Button.jsx";
import { useQuiz } from "../context/QuizContext.jsx";

const StartPage = () => {
    const navigate = useNavigate();
    const {
        startQuiz,
        status,
        resetQuiz,
        quiz,
        result,
        quizzes,
        quizzesStatus,
        loadQuizzes,
        activeQuizId,
        setActiveQuizId,
    } = useQuiz();
    const [errorMessage, setErrorMessage] = useState(null);
    const [listError, setListError] = useState(null);

    useEffect(() => {
        if (quizzesStatus === "idle") {
            setListError(null);
            loadQuizzes().catch((error) => {
                setListError(error.message ?? "Unable to load quizzes");
            });
        }
    }, [quizzesStatus, loadQuizzes]);

    const selectedQuizId = activeQuizId;

    const selectedQuiz = useMemo(() => quizzes.find((item) => item.id === selectedQuizId), [quizzes, selectedQuizId]);

    const handleStart = async () => {
        try {
            if (quiz || result) {
                resetQuiz();
            }

            await startQuiz(selectedQuizId);
            navigate("/quiz");
        } catch (error) {
            setErrorMessage(error.message ?? "Unable to start quiz");
        }
    };

    return (
        <main className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 text-slate-100">
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 rounded-3xl border border-slate-800 bg-slate-900/60 p-10 shadow-2xl">
                <header className="flex flex-col gap-4 text-center">
                    <p className="text-sm uppercase tracking-[0.4em] text-slate-400">Quizy</p>
                    <h1 className="text-4xl font-bold text-white md:text-5xl">Ready for a quick quiz?</h1>
                    <p className="text-lg text-slate-300">
                        Tackle five curated questions and see how your knowledge stacks up. You&apos;ll have a limited
                        time, so think fast!
                    </p>
                </header>
                <section className="space-y-3">
                    <div className="flex items-center justify-between">
                        <h2 className="text-left text-lg font-semibold text-white">Select a quiz</h2>
                        <Link
                            to="/manage"
                            className="text-sm font-semibold text-brand hover:text-brand-dark"
                        >
                            Manage quizzes
                        </Link>
                    </div>
                    {listError && (
                        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                            {listError}
                        </div>
                    )}
                    {quizzesStatus === "loading" && (
                        <div className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-slate-300">
                            Loading quizzes...
                        </div>
                    )}
                    {quizzesStatus === "success" && quizzes.length === 0 && (
                        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
                            No quizzes yet. Create one from the manage view.
                        </div>
                    )}
                    <div className="grid gap-3 md:grid-cols-2">
                        {quizzes.map((quizItem) => {
                            const isSelected = quizItem.id === selectedQuizId;

                            return (
                                <button
                                    key={quizItem.id}
                                    type="button"
                                    onClick={() => setActiveQuizId(quizItem.id)}
                                    className={`rounded-2xl border px-4 py-4 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${isSelected
                                            ? "border-brand bg-brand/20 text-white"
                                            : "border-slate-700 bg-slate-900 text-slate-200 hover:border-brand/60 hover:bg-slate-900/80"
                                        }`}
                                >
                                    <p className="text-sm uppercase tracking-[0.2em] text-slate-400">
                                        {quizItem.questionCount} question{quizItem.questionCount === 1 ? "" : "s"}
                                    </p>
                                    <h3 className="mt-2 text-xl font-semibold text-white">{quizItem.title}</h3>
                                    {quizItem.description && (
                                        <p className="mt-1 text-sm text-slate-300 line-clamp-3">{quizItem.description}</p>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </section>
                {errorMessage && (
                    <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                        {errorMessage}
                    </div>
                )}
                <Button
                    onClick={handleStart}
                    disabled={status === "loading" || !selectedQuiz}
                    className="w-full text-lg"
                >
                    {status === "loading" ? "Loading questions..." : "Start the quiz"}
                </Button>
            </div>
        </main>
    );
};

export default StartPage;
