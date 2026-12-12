import { loadPyodide } from "https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.mjs";

let pyodide;

async function initialize() {
    try {
        pyodide = await loadPyodide();

        pyodide.setStdout({
            batched: (text) => {
                self.postMessage({ type: "output", text: text + "\n" });
            }
        });

        pyodide.setStderr({
            batched: (text) => {
                self.postMessage({ type: "output", text: text + "\n" });
            }
        });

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

    try {
        const code = event.data.code;

        await pyodide.loadPackagesFromImports(code);
        await pyodide.runPythonAsync(code);

        self.postMessage({ type: "complete" });

    } catch (error) {
        self.postMessage({
            type: "error",
            text: error.message
        });
    }
});

initialize();