// One place where all sound is mixed: the music and every effect. A phone only allows a few of these, and once they are used up, further sounds are simply not heard.
let one = null;
export const context = () => one && one.state !== 'closed' ? one : one = new (globalThis.AudioContext || globalThis.webkitAudioContext)();
export const drop = () => { one?.close?.().catch(() => {}); one = null; };
