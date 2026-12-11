let sharedAudioCtx = null;

function getAudioContext() {
    if (!sharedAudioCtx && typeof window !== "undefined") {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
            sharedAudioCtx = new AudioCtx();
        }
    }
    if (sharedAudioCtx && sharedAudioCtx.state === "suspended") {
        sharedAudioCtx.resume().catch(() => { });
    }
    return sharedAudioCtx;
}

export function playLoudOrderBell() {
    try {
        const ctx = getAudioContext();
        if (!ctx) return;

        // Master compressor + gain boost so phone/tablet speakers ring loudly
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-12, ctx.currentTime);
        compressor.knee.setValueAtTime(10, ctx.currentTime);
        compressor.ratio.setValueAtTime(8, ctx.currentTime);
        compressor.attack.setValueAtTime(0.003, ctx.currentTime);
        compressor.release.setValueAtTime(0.25, ctx.currentTime);

        const masterGain = ctx.createGain();
        masterGain.gain.setValueAtTime(0.95, ctx.currentTime);

        compressor.connect(masterGain);
        masterGain.connect(ctx.destination);

        const now = ctx.currentTime;
        // Double café bell strike: Ding-Dong-Ding!
        const strikes = [
            { time: 0, freqs: [1046.5, 2093.0], dur: 0.55 },     // C6 + C7
            { time: 0.22, freqs: [1318.5, 2637.0], dur: 0.65 },  // E6 + E7
            { time: 0.48, freqs: [1567.98, 3135.96], dur: 0.9 }  // G6 + G7
        ];

        strikes.forEach((s) => {
            s.freqs.forEach((freq, idx) => {
                const osc = ctx.createOscillator();
                const env = ctx.createGain();

                osc.type = idx === 0 ? "triangle" : "sine";
                osc.frequency.setValueAtTime(freq, now + s.time);

                const peak = idx === 0 ? 0.75 : 0.35;
                env.gain.setValueAtTime(0.001, now + s.time);
                env.gain.exponentialRampToValueAtTime(peak, now + s.time + 0.015);
                env.gain.exponentialRampToValueAtTime(0.0001, now + s.time + s.dur);

                osc.connect(env);
                env.connect(compressor);

                osc.start(now + s.time);
                osc.stop(now + s.time + s.dur + 0.05);
            });
        });
    } catch (err) {
        console.warn("Bell sound error:", err);
    }
}