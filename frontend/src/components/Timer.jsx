const formatTime = (seconds) => {
    if (seconds === null || typeof seconds === "undefined") {
        return "--:--";
    }

    const minutes = Math.floor(seconds / 60)
        .toString()
        .padStart(2, "0");
    const secs = Math.floor(seconds % 60)
        .toString()
        .padStart(2, "0");

    return `${minutes}:${secs}`;
};

const Timer = ({ seconds, duration }) => {
    const progress =
        duration && duration > 0 ? Math.max(0, Math.min(100, (seconds / duration) * 100)) : 0;

    return (
        <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Time Left</span>
            <div className="flex items-center gap-3">
                <div className="relative h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <span
                        className="absolute inset-y-0 left-0 rounded-full bg-brand transition-all"
                        style={{ width: `${progress}%` }}
                    />
                </div>
                <span className="text-lg font-mono font-semibold text-white">{formatTime(seconds)}</span>
            </div>
        </div>
    );
};

export default Timer;
