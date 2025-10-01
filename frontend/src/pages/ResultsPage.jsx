import Button from "../components/Button.jsx";
import { useQuiz } from "../context/QuizContext.jsx";
import { useNavigate } from "react-router-dom";

const ResultsPage = () => {
    const navigate = useNavigate();
    const { result, quiz, resetQuiz, startQuiz } = useQuiz();

    if (!result || !quiz) {
        return null;
    }

    const handleRetry = async () => {
        resetQuiz();
        await startQuiz();
        navigate("/quiz", { replace: true });
    };

    const handleBackHome = () => {
        resetQuiz();
        navigate("/", { replace: true });
    };

    const accuracy = Math.round((result.score / result.total) * 100);

    return (
        <main className="flex min-h-screen flex-col bg-slate-950 px-4 pb-16 text-slate-100">
            <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 pt-8">
                <header className="flex flex-col gap-3 rounded-3xl border border-slate-800 bg-slate-900/60 p-6 text-center shadow-2xl">
                    <p className="text-sm uppercase tracking-[0.3em] text-slate-400">Quiz Complete</p>
                    <h2 className="text-4xl font-black text-white md:text-5xl">Your score: {result.score}</h2>
                    <p className="text-lg text-slate-300">
                        You answered {result.score} out of {result.total} questions correctly ({accuracy}% accuracy).
                    </p>
                </header>

                <section className="space-y-4">
                    <h3 className="text-xl font-semibold text-white">Breakdown</h3>
                    <div className="space-y-4">
                        {result.breakdown.map((item, index) => {
                            const isCorrect = item.isCorrect;

                            return (
                                <article
                                    key={item.questionId}
                                    className={`rounded-3xl border px-5 py-4 shadow-sm transition ${isCorrect
                                            ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-100"
                                            : "border-red-500/40 bg-red-500/10 text-red-100"
                                        }`}
                                >
                                    <div className="mb-2 flex items-center justify-between">
                                        <span className="text-sm uppercase tracking-widest text-white/80">
                                            Question {index + 1}
                                        </span>
                                        <span className="text-xs font-semibold text-white/70">
                                            {isCorrect ? "Correct" : "Incorrect"}
                                        </span>
                                    </div>
                                    <p className="text-lg font-semibold text-white">{item.questionText}</p>
                                    <div className="mt-3 space-y-1 text-sm">
                                        <p className="text-white/80">
                                            Your answer: {item.selectedOptionText ?? "No answer"}
                                        </p>
                                        <p className="text-white/70">Correct answer: {item.correctOptionText}</p>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                </section>

                <footer className="mt-auto flex flex-col gap-3 rounded-3xl border border-slate-800 bg-slate-900/60 p-6 shadow-xl md:flex-row md:justify-center">
                    <Button onClick={handleRetry} className="w-full md:w-auto">
                        Try again
                    </Button>
                    <Button variant="secondary" onClick={handleBackHome} className="w-full md:w-auto">
                        Back to start
                    </Button>
                </footer>
            </div>
        </main>
    );
};

export default ResultsPage;
