const statusElement = document.getElementById("runtime-status");
const runButton = document.getElementById("run-button");
const stopButton = document.getElementById("stop-button");
const codeEditor = document.getElementById("code-editor");
const output = document.getElementById("output");
const clearButton = document.getElementById("clear-output");
const exampleSelect = document.getElementById("example-select");
const loadExampleButton = document.getElementById("load-example");
const exampleSource = document.getElementById("example-source");
const exampleStatus = document.getElementById("example-status");
const programInput = document.getElementById("program-input");
const editorContainer = document.querySelector(".editor-container");
const editorTitle = document.getElementById("editor-title");
const modeScriptBtn = document.getElementById("mode-script");
const modeInteractiveBtn = document.getElementById("mode-interactive");
const modeHint = document.getElementById("mode-hint");
const replInputRow = document.getElementById("repl-input-row");
const replPromptEl = document.getElementById("repl-prompt");
const replInput = document.getElementById("repl-input");
const repoRawBase = "https://raw.githubusercontent.com/ifehdelight/ifehdelight-python-playground/main/";
const repoBlobBase = "https://github.com/ifehdelight/ifehdelight-python-playground/blob/main/";

let pythonWorker;
let isRunning = false;
let pythonReady = false;
let mode = "script";
let replBusy = false;
let replAwaitingAnswer = false;
let replContinuation = false;
let replPromptProgram = "";
let replBannerShown = false;

function appendOutputText(text, isStderr = false) {
    if (!text) return;
    if (isStderr) {
        const span = document.createElement("span");
        span.className = "stderr-text";
        span.textContent = text;
        output.appendChild(span);
    } else {
        output.appendChild(document.createTextNode(text));
    }
    output.scrollTop = output.scrollHeight;
}

function setReplPrompt() {
    replPromptEl.textContent = replAwaitingAnswer
        ? replPromptProgram
        : (replContinuation ? "..." : ">>>");
    replInput.placeholder = replAwaitingAnswer
        ? "Type your answer and press Enter"
        : (replContinuation ? "Continue the block (blank line finishes it)" : "Type Python, press Enter");
}

function finishReplExecution() {
    replBusy = false;
    isRunning = false;
    replInput.disabled = !pythonReady;
    stopButton.disabled = true;
    statusElement.textContent = pythonReady ? "Python ready" : "Failed to load Python";
    if (mode === "interactive") replInput.focus();
}

function createPythonWorker() {
    pythonReady = false;
    pythonWorker = new Worker("./python-worker.js?v=pyodide-0.27.8-fix5", { type: "module" });

    statusElement.textContent = "Loading Python...";
    runButton.disabled = true;
    stopButton.disabled = true;
    replInput.disabled = true;

    pythonWorker.onmessage = (event) => {
        const data = event.data;

        if (data.type === "ready") {
            pythonReady = true;
            statusElement.textContent = "Python ready";
            runButton.disabled = false;
            replInput.disabled = false;
            if (mode === "interactive") replInput.focus();
        }

        if (data.type === "output") {
            output.appendChild(document.createTextNode(data.text));
        }

        if (data.type === "stderr") {
            const stderrSpan = document.createElement("span");
            stderrSpan.className = "stderr-text";
            stderrSpan.textContent = data.text;
            output.appendChild(stderrSpan);
        }

        if (data.type === "stdin") {
            output.appendChild(document.createTextNode(data.text + "\n"));
        }

        if (data.type === "eof") {
            output.appendChild(document.createTextNode(
                `\nProgram stopped: it called input() but only ${data.provided} line(s) of input were provided. Add one line per input() call in the INPUT box, then run again.\n`
            ));
            finishExecution();
        }

        if (data.type === "repl-need-input") {
            replAwaitingAnswer = true;
            replPromptProgram = data.prompt || "";
            appendOutputText(replPromptProgram);
            setReplPrompt();
            replInput.disabled = false;
            replInput.focus();
            stopButton.disabled = false;
            statusElement.textContent = "Waiting for your input...";
        }

        if (data.type === "repl-result") {
            replAwaitingAnswer = false;
            replPromptProgram = "";
            replContinuation = data.status === "incomplete";
            appendOutputText(data.out || "");
            appendOutputText(data.err || "", true);
            if (data.status === "error" && data.error) {
                appendOutputText(data.error.endsWith("\n") ? data.error : data.error + "\n", true);
            }
            if (data.status === "ok" && data.result !== undefined && data.result !== null) {
                appendOutputText(data.result.endsWith("\n") ? data.result : data.result + "\n");
            }
            finishReplExecution();
            setReplPrompt();
        }

        if (data.type === "complete") {
            if (!output.textContent.trim()) {
                output.textContent = "Code executed successfully (no output).";
            }
            finishExecution();
        }

        if (data.type === "error") {
            const errorText = data.text ?? "Unknown error";
            output.appendChild(document.createTextNode(errorText.endsWith("\n") ? errorText : errorText + "\n"));

            if (data.fatal) {
                pythonReady = false;
                isRunning = false;
                replBusy = false;
                replAwaitingAnswer = false;
                runButton.disabled = true;
                stopButton.disabled = true;
                replInput.disabled = true;
                statusElement.textContent = "Failed to load Python — reload to retry";
            } else {
                finishExecution();
            }
        }
    };

    pythonWorker.onmessageerror = () => {
        output.appendChild(document.createTextNode("Could not read a response from the Python worker.\n"));
        pythonReady = false;
        isRunning = false;
        replBusy = false;
        replAwaitingAnswer = false;
        runButton.disabled = true;
        stopButton.disabled = true;
        replInput.disabled = true;
        statusElement.textContent = "Python worker stopped — reload to retry";
    };

    pythonWorker.onerror = (error) => {
        output.appendChild(document.createTextNode("Worker error: " + error.message + "\n"));
        pythonReady = false;
        isRunning = false;
        replBusy = false;
        replAwaitingAnswer = false;
        runButton.disabled = true;
        stopButton.disabled = true;
        replInput.disabled = true;
        statusElement.textContent = "Failed to load Python — reload to retry";
    };
}

function finishExecution() {
    isRunning = false;
    runButton.disabled = !pythonReady;
    stopButton.disabled = true;
    replInput.disabled = !pythonReady;
    statusElement.textContent = pythonReady ? "Python ready" : "Failed to load Python";
}

programInput.addEventListener("input", () => {
    programInput.closest(".program-input-wrap")?.classList.remove("is-missing");
});

runButton.addEventListener("click", () => {
    if (isRunning || !pythonWorker || !pythonReady) return;

    output.textContent = "";
    const inputCalls = (codeEditor.value.match(/\binput\s*\(/g) || []).length;
    const providedLines = programInput.value ? programInput.value.split(/\r?\n/) : [];
    const inputWrap = programInput.closest(".program-input-wrap");
    if (inputCalls > 0 && providedLines.length < inputCalls) {
        inputWrap?.classList.add("is-missing");
        output.appendChild(document.createTextNode(
            `Note: this code calls input() ${inputCalls} time(s) but the INPUT box has ${providedLines.length} line(s). ` +
            `If the program asks for more, add one line per input() call there and run again (calls inside loops may need extra lines).\n\n`
        ));
        programInput.focus();
    } else {
        inputWrap?.classList.remove("is-missing");
    }
    isRunning = true;
    runButton.disabled = true;
    stopButton.disabled = false;
    statusElement.textContent = "Running...";

    pythonWorker.postMessage({
        type: "run",
        code: codeEditor.value,
        stdinLines: programInput.value ? programInput.value.split(/\r?\n/) : []
    });
});

stopButton.addEventListener("click", () => {
    if (!isRunning) return;
    pythonWorker.terminate();
    output.appendChild(document.createTextNode("\nExecution stopped."));
    isRunning = false;
    replBusy = false;
    replAwaitingAnswer = false;
    replContinuation = false;
    replPromptProgram = "";
    setReplPrompt();
    createPythonWorker();
    if (mode === "interactive") {
        appendOutputText("Python restarted. Previous variables are gone.\n");
    }
});

function submitReplLine() {
    if (!pythonWorker || !pythonReady) return;
    if (replBusy && !replAwaitingAnswer) return;
    const text = replInput.value;
    replInput.value = "";

    if (replAwaitingAnswer) {
        appendOutputText(text + "\n");
        replAwaitingAnswer = false;
        replPromptProgram = "";
        replInput.disabled = true;
        setReplPrompt();
        pythonWorker.postMessage({ type: "repl-answer", text });
        return;
    }

    appendOutputText(`${replContinuation ? "..." : ">>>"} ${text}\n`);
    replBusy = true;
    isRunning = true;
    replInput.disabled = true;
    stopButton.disabled = false;
    statusElement.textContent = "Running...";
    pythonWorker.postMessage({ type: "repl-push", line: text });
}

replInput.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    submitReplLine();
});

output.addEventListener("click", () => {
    if (mode === "interactive" && !replInput.disabled) replInput.focus();
});

function setMode(next) {
    if (next === mode) return;
    if (isRunning || replBusy) return;
    mode = next;
    const interactive = mode === "interactive";
    modeScriptBtn.classList.toggle("is-active", !interactive);
    modeInteractiveBtn.classList.toggle("is-active", interactive);
    modeScriptBtn.setAttribute("aria-pressed", String(!interactive));
    modeInteractiveBtn.setAttribute("aria-pressed", String(interactive));
    editorContainer.classList.toggle("mode-interactive-active", interactive);
    editorTitle.textContent = interactive ? "Interactive console" : "main.py";
    modeHint.textContent = interactive
        ? "Type Python and press Enter. Blank line finishes a block. Variables persist until Stop."
        : "Write a program, add any input() answers below, then Run.";
    replInputRow.hidden = !interactive;
    appendOutputText(interactive ? "\n--- Interactive mode ---\n" : "\n--- Script mode ---\n");
    if (interactive && !replBannerShown) {
        replBannerShown = true;
        appendOutputText("Tip: when a program calls input(), it will ask you here — type the answer and press Enter.\n");
    }
    setReplPrompt();
    if (interactive) replInput.focus();
}

modeScriptBtn.addEventListener("click", () => setMode("script"));
modeInteractiveBtn.addEventListener("click", () => setMode("interactive"));

clearButton.addEventListener("click", () => {
    output.textContent = "";
});

codeEditor.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;
    event.preventDefault();
    codeEditor.setRangeText("    ", codeEditor.selectionStart, codeEditor.selectionEnd, "end");
});

async function loadSelectedExample() {
    if (!exampleSelect || !loadExampleButton) return;
    const path = exampleSelect.value;
    const option = exampleSelect.selectedOptions[0];
    const title = option?.dataset.title || option?.textContent || "Python example";
    exampleStatus.textContent = `Loading ${title} from GitHub…`;
    loadExampleButton.disabled = true;
    if (exampleSource) exampleSource.href = repoBlobBase + path;

    try {
        const response = await fetch(repoRawBase + path);
        if (!response.ok) throw new Error(`GitHub returned HTTP ${response.status}`);
        codeEditor.value = await response.text();
        programInput.value = option?.dataset.stdin || "";
        output.textContent = "Example loaded. Add any required input, then run it.";
        exampleStatus.textContent = `${title} loaded from ifehdelight-python-playground.`;
        if (path === "contact-book/contact.py") {
            exampleStatus.textContent += " Contact data stays in this browser runtime and resets when you stop Python or reload the page.";
        }
    } catch (error) {
        exampleStatus.textContent = `Could not load the example: ${error.message}`;
    } finally {
        loadExampleButton.disabled = false;
    }
}

if (exampleSelect && loadExampleButton) {
    exampleSelect.addEventListener("change", () => {
        if (exampleSource) exampleSource.href = repoBlobBase + exampleSelect.value;
    });
    loadExampleButton.addEventListener("click", loadSelectedExample);
    loadSelectedExample();
}

if (new URLSearchParams(window.location.search).has("embed")) {
    document.body.classList.add("is-embedded");
}

createPythonWorker();
