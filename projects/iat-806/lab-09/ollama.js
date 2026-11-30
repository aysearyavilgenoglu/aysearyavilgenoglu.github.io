// chat(prompt) on your own computer, in the Ollama app.
// Placeholder with the same chat() as the class starter: replace this file with the starter's ollama.js.
// Before: install Ollama, then in a terminal: ollama pull gemma3:1b
const MODEL = "gemma3:1b";

async function chat(prompt) {
  const response = await fetch("http://localhost:11434/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: MODEL, messages: [{ role: "user", content: prompt }], stream: false }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "HTTP " + response.status);
  return data.message.content;
}
