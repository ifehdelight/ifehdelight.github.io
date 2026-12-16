import { loadPyodide } from "https://cdn.jsdelivr.net/pyodide/v0.27.8/full/pyodide.mjs";

let pyodide;
let stdoutFlusher;
let stderrFlusher;

function createStreamFlusher(type) {
    const decoder = new TextDecoder();
    let bytes = [];
    return {
        write(byte) {
            bytes.push(byte);
            if (bytes.length >= 8192) this.flush();
        },
        flush() {
            if (!bytes.length) return;
            const text = decoder.decode(new Uint8Array(bytes), { stream: true });
            bytes = [];
            if (text) self.postMessage({ type, text });
        }
    };
}

function flushStreams() {
    stdoutFlusher?.flush();
    stderrFlusher?.flush();
}

async function initialize() {
    try {
        pyodide = await loadPyodide();

        stdoutFlusher = createStreamFlusher("output");
        stderrFlusher = createStreamFlusher("stderr");
        pyodide.setStdout({ raw: (byte) => stdoutFlusher.write(byte) });
        pyodide.setStderr({ raw: (byte) => stderrFlusher.write(byte) });

        self.postMessage({ type: "ready" });

    } catch (error) {
        self.postMessage({
            type: "error",
            text: error.message,
            fatal: true
        });
    }
}

self.addEventListener("message", async (event) => {
    if (event.data.type !== "run") return;

    if (!pyodide) {
        self.postMessage({
            type: "error",
            text: "Python is not ready yet. Please wait for it to finish loading."
        });
        return;
    }

    let inputLines = [];
    try {
        const code = event.data.code;
        let inputIndex = 0;
        inputLines = event.data.stdinLines || [];
        pyodide.setStdin({
            stdin: () => {
                if (inputIndex >= inputLines.length) return null;
                flushStreams();
                const line = inputLines[inputIndex++];
                self.postMessage({ type: "stdin", text: line });
                return line;
            }
        });

        await pyodide.loadPackagesFromImports(code);
        await pyodide.runPythonAsync(code);

        flushStreams();
        self.postMessage({ type: "complete" });

    } catch (error) {
        flushStreams();
        if (String(error.message).includes("EOFError")) {
            self.postMessage({ type: "eof", provided: inputLines.length });
            return;
        }
        self.postMessage({
            type: "error",
            text: error.message
        });
    }
});

initialize();