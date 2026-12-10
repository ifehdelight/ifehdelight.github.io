const statusElement = document.getElementById("runtime-status");
const runButton = document.getElementById("run-button");
const stopButton = document.getElementById("stop-button");
const codeEditor = document.getElementById("code-editor");
const output = document.getElementById("output");
const clearButton = document.getElementById("clear-output");

let pythonWorker;
let isRunning = false;

function createPythonWorker() {
    pythonWorker = new Worker("./python-worker.js", {
        type: "module"
    });

    statusElement.textContent = "Loading Python...";
    runButton.disabled = true;
    stopButton.disabled = true;

    pythonWorker.onmessage = (event) => {
        const data = event.data;

        if (data.type === "ready") {
            statusElement.textContent = "Python ready";
            runButton.disabled = false;
        }

        if (data.type === "output") {
            output.textContent += data.text;
        }

        if (data.type === "complete") {
            if (!output.textContent.trim()) {
                output.textContent =
                    "Code executed successfully (no output).";
            }

            finishExecution();
        }

        if (data.type === "error") {
            output.textContent += data.text;
            finishExecution();
        }
    };

    pythonWorker.onerror = (error) => {
        output.textContent += "Worker error: " + error.message;
        finishExecution();
    };
}

function finishExecution() {
    isRunning = false;
    runButton.disabled = false;
    stopButton.disabled = true;
    statusElement.textContent = "Python ready";
}

runButton.addEventListener("click", () => {
    if (isRunning || !pythonWorker) return;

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

createPythonWorker();