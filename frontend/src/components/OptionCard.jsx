const OptionCard = ({ option, isSelected, onSelect, disabled = false, multiSelect = false }) => {
    const classes = [
        "w-full text-left rounded-xl border px-4 py-3 transition",
        "border-slate-600/60 bg-slate-900/60 hover:border-brand hover:bg-slate-900",
        isSelected ? "border-brand bg-brand/20 text-white" : "text-slate-200",
        disabled ? "cursor-not-allowed opacity-60" : "",
    ]
        .filter(Boolean)
        .join(" ");

    const indicator = multiSelect ? (isSelected ? "☑" : "☐") : isSelected ? "◉" : "◯";

    return (
        <button
            type="button"
            onClick={() => onSelect(option.id)}
            className={classes}
            disabled={disabled}
        >
            <span className="flex items-center gap-3">
                <span className="text-xl">{indicator}</span>
                <span className="font-medium">{option.text}</span>
            </span>
        </button>
    );
};

export default OptionCard;
