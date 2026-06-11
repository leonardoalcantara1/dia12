function getTargetDateFromString(dateString) {
    return new Date(dateString);
}

function format(n) {
    return String(n).padStart(2, "0");
}

function calculateDiff(targetDate) {
    const now = new Date();
    return targetDate - now;
}

function render(element, text) {
    element.innerText = text;
}

export function startCountdown({ deadline, selector = "#countdown", onEnd }) {
    const el = document.querySelector(selector);
    if (!el) return;

    const targetDate = getTargetDateFromString(deadline);

    const timer = setInterval(() => {
        const diff = calculateDiff(targetDate);

        if (diff <= 0) {
            clearInterval(timer);
            if (onEnd) onEnd();
            return;
        }

        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff / (1000 * 60)) % 60);
        const seconds = Math.floor((diff / 1000) % 60);

        render(
            el,
            `${format(hours)}:${format(minutes)}:${format(seconds)}`
        );
    }, 1000);

    const diff = calculateDiff(targetDate);
    if (diff > 0) {
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff / (1000 * 60)) % 60);
        const seconds = Math.floor((diff / 1000) % 60);

        render(el, `${format(hours)}:${format(minutes)}:${format(seconds)}`);
    }

    return timer;
}