// chat(prompt) inside the browser tab, with WebLLM (Chrome or Edge).
// Placeholder with the same chat() as the class starter: replace this file with the starter's webllm.js.
// The first call downloads the model (about 1 GB); after that it is cached.
import * as webllm from "https://esm.run/@mlc-ai/web-llm";

const MODEL = "Llama-3.2-1B-Instruct-q4f16_1-MLC";
let engine = null;

window.chat = async function (prompt) {
  if (!engine) {
    engine = await webllm.CreateMLCEngine(MODEL, {
      initProgressCallback: (p) => {
        const s = document.getElementById("status");
        if (s) s.textContent = p.text;
      },
    });
  }
  const reply = await engine.chat.completions.create({ messages: [{ role: "user", content: prompt }] });
  return reply.choices[0].message.content;
};
