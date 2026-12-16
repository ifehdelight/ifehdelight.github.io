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

const REPL_SETUP = `
_repl_state = {"answers": [], "cursor": 0, "prompts": []}
_repl_out = []
_repl_err = []

def _repl_input(prompt=""):
    _repl_state["prompts"].append(str(prompt))
    if _repl_state["cursor"] >= len(_repl_state["answers"]):
        raise EOFError("EOF when reading a line")
    ans = _repl_state["answers"][_repl_state["cursor"]]
    _repl_state["cursor"] += 1
    return ans

from pyodide.console import PyodideConsole
_repl_console = PyodideConsole(
    stdin_callback=lambda n: "",
    stdout_callback=_repl_out.append,
    stderr_callback=_repl_err.append,
)
_repl_console.globals["input"] = _repl_input

async def _push_line(line, answer=None):
    if answer is not None:
        _repl_state["answers"].append(answer)
    _repl_state["prompts"] = []
    _repl_state["cursor"] = 0
    _repl_out.clear()
    _repl_err.clear()
    fut = _repl_console.push(line)
    sc = fut.syntax_check
    if sc == "incomplete":
        return {"status": "incomplete"}
    try:
        result = await fut
    except EOFError:
        prompt = _repl_state["prompts"][-1] if _repl_state["prompts"] else ""
        return {"status": "need_input", "prompt": prompt}
    except BaseException as e:
        del _repl_state["answers"][:_repl_state["cursor"]]
        err_text = getattr(fut, "formatted_error", None) or (type(e).__name__ + ": " + str(e))
        return {"status": "error", "syntax": sc, "error": err_text, "out": "".join(_repl_out), "err": "".join(_repl_err)}
    del _repl_state["answers"][:_repl_state["cursor"]]
    return {"status": "ok", "syntax": sc, "result": (None if result is None else repr(result)), "out": "".join(_repl_out), "err": "".join(_repl_err)}
`;

let replAnswerResolver = null;
let replBusy = false;
let replBuffer = [];
let replFedCount = 0;

async function replPushOnce(line, answer) {
    pyodide.globals.set("_repl_line", line);
    pyodide.globals.set("_repl_answer", answer);
    const proxy = await pyodide.runPythonAsync("await _push_line(_repl_line, _repl_answer)");
    return proxy.toJs({ dict_converter: Object.fromEntries });
}

async function feedReplBuffer(startIndex, firstLineAnswer) {
    let result = null;
    for (let i = startIndex; i < replBuffer.length; i++) {
        result = await replPushOnce(replBuffer[i], i === startIndex ? firstLineAnswer : null);
        if (result.status !== "incomplete") return result;
        replFedCount = i + 1;
    }
    return result;
}

async function handleReplPush(line) {
    if (replBusy || !pyodide) return;
    replBusy = true;
    replBuffer.push(line);
    try {
        let answer = null;
        let startIndex = replFedCount;
        for (let attempt = 0; attempt < 100; attempt++) {
            const result = await feedReplBuffer(startIndex, answer);
            if (result.status !== "need_input") {
                if (result.status !== "incomplete") {
                    replBuffer = [];
                    replFedCount = 0;
                }
                self.postMessage({ type: "repl-result", ...result });
                return;
            }
            replFedCount = 0;
            startIndex = 0;
            self.postMessage({ type: "repl-need-input", prompt: result.prompt });
            answer = await new Promise((resolve) => { replAnswerResolver = resolve; });
        }
        self.postMessage({
            type: "repl-result",
            status: "error",
            error: "Too many input() calls in one statement.\n",
            out: "",
            err: ""
        });
    } catch (error) {
        self.postMessage({
            type: "repl-result",
            status: "error",
            error: String(error?.message || error),
            out: "",
            err: ""
        });
    } finally {
        replBusy = false;
        replAnswerResolver = null;
    }
}

async function initialize() {
    try {
        pyodide = await loadPyodide();

        stdoutFlusher = createStreamFlusher("output");
        stderrFlusher = createStreamFlusher("stderr");
        pyodide.setStdout({ raw: (byte) => stdoutFlusher.write(byte) });
        pyodide.setStderr({ raw: (byte) => stderrFlusher.write(byte) });

        try {
            await pyodide.runPythonAsync(REPL_SETUP);
        } catch (setupError) {
            // Script mode must keep working even if REPL setup fails;
            // repl-push calls will surface the underlying error.
        }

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
    if (event.data.type === "repl-push") {
        handleReplPush(event.data.line);
        return;
    }
    if (event.data.type === "repl-answer") {
        replAnswerResolver?.(event.data.text);
        replAnswerResolver = null;
        return;
    }
    if (event.data.type !== "run") return;
    if (replBusy) return;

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