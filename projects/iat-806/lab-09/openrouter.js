// chat(prompt) on OpenRouter's computers.
// Placeholder with the same chat() as the class starter: replace this file with the starter's openrouter.js.
// The key comes from the key box on the page, never from the code.
const MODEL = "meta-llama/llama-3.3-8b-instruct:free";

async function chat(prompt) {
  const key = document.getElementById("key").value.trim();
  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({ model: MODEL, messages: [{ role: "user", content: prompt }] }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ? data.error.message : "HTTP " + response.status);
  return data.choices[0].message.content;
}
