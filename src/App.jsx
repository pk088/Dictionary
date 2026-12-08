import { useEffect, useState } from "react";

function App() {
  const [word, setWord] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dark, setDark] = useState(true);

  // Load history during initialization so it isn't overwritten
  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("history")) || [];
    } catch {
      return [];
    }
  });

  // Search the last word on page load
  useEffect(() => {
    const lastWord = localStorage.getItem("lastWord");
    if (lastWord) searchWord(lastWord);
  }, []);

  // Save history
  useEffect(() => {
    localStorage.setItem("history", JSON.stringify(history));
  }, [history]);

  const searchWord = async (searchTerm) => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return;

    try {
      setLoading(true);
      setError("");
      setData(null);

      const res = await fetch(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(term)}`
      );

      if (res.status === 404) throw new Error("Word not found.");
      if (!res.ok) throw new Error("Request failed");

      const result = await res.json();

      // Combine phonetics and meanings from all entries
      setData({
        ...result[0],
        phonetics: result.flatMap((entry) => entry.phonetics || []),
        meanings: result.flatMap((entry) => entry.meanings || []),
      });

      setHistory((prev) => (prev.includes(term) ? prev : [term, ...prev]));
      localStorage.setItem("lastWord", term);
    } catch (err) {
      setError(
        err.message === "Word not found."
          ? err.message
          : "Something went wrong. Try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    searchWord(word);
  };

  // Browser's built-in speech, used when no recording plays
  const speakWord = () => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(data.word);
    utterance.lang = "en-US";
    window.speechSynthesis.speak(utterance);
  };

  const playAudio = async () => {
    if (!data) return;

    const sources = (data.phonetics || []).map((p) => p.audio).filter(Boolean);

    for (const src of sources) {
      try {
        await new Audio(src).play();
        return; // it worked
      } catch (err) {
        console.warn("Audio failed:", src, err);
      }
    }

    speakWord(); // fallback
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem("lastWord");
  };

  return (
    <div
      className={`min-h-screen transition-all duration-500 ${
        dark ? "bg-black text-white" : "bg-gray-100 text-black"
      } flex flex-col items-center p-6`}
    >
      {/* Header */}
      <div className="flex justify-between w-full max-w-3xl mb-8">
        <h1 className="text-3xl font-bold">📖 Dictionary Pro</h1>
        <button
          onClick={() => setDark(!dark)}
          className="px-4 py-1 rounded-full border"
        >
          {dark ? "☀ Light" : "🌙 Dark"}
        </button>
      </div>

      {/* Search */}
      <form onSubmit={handleSubmit} className="flex w-full max-w-xl">
        <input
          type="text"
          placeholder="Search word..."
          className={`flex-1 p-3 rounded-l-full outline-none ${
            dark
              ? "bg-zinc-900 border border-zinc-700"
              : "bg-white border border-gray-300"
          }`}
          value={word}
          onChange={(e) => setWord(e.target.value)}
        />
        <button
          type="submit"
          disabled={loading}
          className="px-6 bg-purple-600 hover:bg-purple-700 text-white rounded-r-full disabled:opacity-60"
        >
          Search
        </button>
      </form>

      {/* Loading */}
      {loading && (
        <div className="mt-6 animate-spin rounded-full h-10 w-10 border-b-2 border-purple-500"></div>
      )}

      {/* Error */}
      {error && <div className="mt-6 text-red-500">{error}</div>}

      {/* Result */}
      {data && !loading && (
        <div
          className={`mt-8 w-full max-w-2xl p-6 rounded-2xl shadow-xl ${
            dark
              ? "bg-zinc-900/70 border border-zinc-700"
              : "bg-white border border-gray-300"
          }`}
        >
          <div className="flex justify-between items-center">
            <h2 className="text-3xl font-bold text-purple-500">{data.word}</h2>
            <button
              onClick={playAudio}
              title="Play pronunciation"
              className="text-xl hover:scale-110 transition"
            >
              🔊
            </button>
          </div>

          {data.phonetic && (
            <p className="italic mt-2 opacity-70">{data.phonetic}</p>
          )}

          {data.meanings.map((meaning, index) => (
            <div key={index} className="mt-4">
              <h3 className="font-semibold capitalize">
                {meaning.partOfSpeech}
              </h3>

              {meaning.definitions.slice(0, 2).map((def, i) => (
                <div key={i} className="ml-4 mt-2">
                  <p>• {def.definition}</p>
                  {def.example && (
                    <p className="italic text-sm opacity-70">
                      Example: {def.example}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
{!data && !loading && !error && (
  <div className="mt-10 w-full max-w-3xl text-center">
    <h2 className="text-2xl font-bold">Find the meaning of any English word</h2>
    <p className="mt-2 opacity-70">
      Definitions, examples and pronunciation in one place.
    </p>

    <div className="mt-6 grid gap-4 sm:grid-cols-3">
      {[
        ["📚", "Definitions", "Meanings grouped by part of speech"],
        ["🔊", "Pronunciation", "Hear how a word is spoken"],
        ["🕘", "History", "Revisit your recent searches"],
      ].map(([icon, title, text]) => (
        <div
          key={title}
          className="p-4 rounded-2xl border border-purple-500/30 bg-purple-500/5"
        >
          <div className="text-2xl">{icon}</div>
          <h3 className="mt-2 font-semibold">{title}</h3>
          <p className="mt-1 text-sm opacity-70">{text}</p>
        </div>
      ))}
    </div>

    <p className="mt-6 text-sm opacity-70">Try one:</p>
    <div className="mt-2 flex justify-center flex-wrap gap-2">
      {["serendipity", "resilient", "eloquent"].map((item) => (
        <button
          key={item}
          onClick={() => searchWord(item)}
          className="px-3 py-1 rounded-full border border-purple-500 text-sm hover:bg-purple-600 hover:text-white transition"
        >
          {item}
        </button>
      ))}
    </div>
  </div>
)}
      {/* History */}
      {history.length > 0 && (
        <div className="mt-10 w-full max-w-xl">
          <div className="flex justify-between mb-2">
            <h3 className="font-semibold">Recent Searches</h3>
            <button onClick={clearHistory} className="text-sm text-red-500">
              Clear
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {history.map((item) => (
              <button
                key={item}
                onClick={() => searchWord(item)}
                className="px-3 py-1 bg-purple-600 text-white rounded-full text-sm hover:bg-purple-700 transition"
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;