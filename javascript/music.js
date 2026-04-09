const MUSIC_KEY = "typing_game_hub_music";

let audioContext = null;
let musicInterval = null;
let musicStarted = false;

const musicPattern = [
    { notes: [261.63, 329.63], length: 0.42 },
    { notes: [293.66, 349.23], length: 0.42 },
    { notes: [329.63, 392.0], length: 0.42 },
    { notes: [392.0, 493.88], length: 0.55 },
    { notes: [349.23, 440.0], length: 0.42 },
    { notes: [329.63, 392.0], length: 0.42 },
    { notes: [293.66, 349.23], length: 0.42 },
    { notes: [261.63, 329.63], length: 0.55 }
];

function musicEnabled() {
    return localStorage.getItem(MUSIC_KEY) === "on";
}

function setMusicPreference(enabled) {
    localStorage.setItem(MUSIC_KEY, enabled ? "on" : "off");
}

function updateMusicButton() {
    const button = document.getElementById("musicToggle");
    if (!button) {
        return;
    }

    button.innerText = musicEnabled() ? "Music On" : "Music Off";
}

function ensureAudioContext() {
    if (!audioContext) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) {
            return null;
        }

        audioContext = new AudioContextClass();
    }

    return audioContext;
}

function playTone(frequency, startTime, duration, volume = 0.03) {
    const context = ensureAudioContext();
    if (!context) {
        return;
    }

    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = "triangle";
    oscillator.frequency.value = frequency;

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    oscillator.connect(gain);
    gain.connect(context.destination);

    oscillator.start(startTime);
    oscillator.stop(startTime + duration + 0.04);
}

function scheduleMusicBar() {
    const context = ensureAudioContext();
    if (!context) {
        return;
    }

    let offset = 0;

    musicPattern.forEach((step, index) => {
        const startTime = context.currentTime + offset;
        const lead = step.notes[0];
        const harmony = step.notes[1];

        playTone(lead, startTime, step.length, 0.028);

        if (index % 2 === 0) {
            playTone(harmony, startTime + 0.04, step.length * 0.8, 0.018);
        }

        offset += step.length;
    });
}

function stopMusic() {
    clearInterval(musicInterval);
    musicInterval = null;

    if (audioContext && audioContext.state !== "closed") {
        audioContext.suspend();
    }
}

async function startMusic() {
    const context = ensureAudioContext();
    if (!context) {
        return;
    }

    if (context.state === "suspended") {
        await context.resume();
    }

    clearInterval(musicInterval);
    scheduleMusicBar();
    musicInterval = setInterval(scheduleMusicBar, 3600);
    musicStarted = true;
}

async function syncMusicState() {
    updateMusicButton();

    if (!musicEnabled()) {
        stopMusic();
        return;
    }

    await startMusic();
}

function armMusicAutoplay() {
    if (!musicEnabled() || musicStarted) {
        return;
    }

    const unlock = async () => {
        await syncMusicState();
        window.removeEventListener("pointerdown", unlock);
        window.removeEventListener("keydown", unlock);
    };

    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
}

document.addEventListener("DOMContentLoaded", () => {
    updateMusicButton();

    const button = document.getElementById("musicToggle");
    if (button) {
        button.addEventListener("click", async () => {
            const nextEnabled = !musicEnabled();
            setMusicPreference(nextEnabled);
            await syncMusicState();
            armMusicAutoplay();
        });
    }

    armMusicAutoplay();
});
