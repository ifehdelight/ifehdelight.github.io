const statusElement = document.getElementById("runtime-status");
const runButton = document.getElementById("run-button");
const stopButton = document.getElementById("stop-button");
const codeEditor = document.getElementById("code-editor");
const output = document.getElementById("output");
const clearButton = document.getElementById("clear-output");

let pythonWorker;
let isRunning = false;
let pythonReady = false;

function createPythonWorker() {
    pythonReady = false;
    pythonWorker = new Worker("./python-worker.js", {
        type: "module"
    });

    statusElement.textContent = "Loading Python...";
    runButton.disabled = true;
    stopButton.disabled = true;

    pythonWorker.onmessage = (event) => {
        const data = event.data;

        if (data.type === "ready") {
            pythonReady = true;
            statusElement.textContent = "Python ready";
            runButton.disabled = false;
        }

        if (data.type === "output") {
            output.textContent += data.text;
        }

        if (data.type === "stderr") {
            const stderrSpan = document.createElement("span");
            stderrSpan.className = "stderr-text";
            stderrSpan.textContent = data.text;
            output.appendChild(stderrSpan);
        }

        if (data.type === "complete") {
            if (!output.textContent.trim()) {
                output.textContent =
                    "Code executed successfully (no output).";
            }

            finishExecution();
        }

        if (data.type === "error") {
            const errorText = data.text ?? "Unknown error";
            output.textContent += errorText.endsWith("\n") ? errorText : errorText + "\n";

            if (data.fatal) {
                pythonReady = false;
                isRunning = false;
                runButton.disabled = true;
                stopButton.disabled = true;
                statusElement.textContent = "Failed to load Python — reload to retry";
            } else {
                finishExecution();
            }
        }
    };

    pythonWorker.onerror = (error) => {
        output.textContent += "Worker error: " + error.message + "\n";
        pythonReady = false;
        isRunning = false;
        runButton.disabled = true;
        stopButton.disabled = true;
        statusElement.textContent = "Failed to load Python — reload to retry";
    };
}

function finishExecution() {
    isRunning = false;
    runButton.disabled = !pythonReady;
    stopButton.disabled = true;
    statusElement.textContent = pythonReady ? "Python ready" : "Failed to load Python";
}

runButton.addEventListener("click", () => {
    if (isRunning || !pythonWorker || !pythonReady) return;

    output.textContent = "";
    isRunning = true;

    runButton.disabled = true;
    stopButton.disabled = false;
    statusElement.textContent = "Running...";

    pythonWorker.postMessage({
        type: "run",
        code: codeEditor.value
    });
});

stopButton.addEventListener("click", () => {
    if (!isRunning) return;

    pythonWorker.terminate();

    output.textContent += "\nExecution stopped.";
    isRunning = false;

    createPythonWorker();
});

clearButton.addEventListener("click", () => {
    output.textContent = "";
});

codeEditor.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;

    event.preventDefault();
    codeEditor.setRangeText("    ", codeEditor.selectionStart, codeEditor.selectionEnd, "end");
});

createPythonWorker();