// A steady heartbeat for the timer. The browser slows down timers of a window you can't see, but not those of a worker,
// so a session also ends on time (with its music) while Steady is behind your other windows.
setInterval(() => postMessage(0), 1000);
