import { useEffect, useMemo, useRef, useState, type JSX } from "react";

export type MentorContactType = "voice" | "video" | "chat";

export type MentorHistoryItem = {
  id: string;
  createdAtIso: string;
  type: MentorContactType;
  summary: string;
};

function clsx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

function iconPhone(): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
      <path
        d="M7 3h3l2 5-2 1c1 3 3 5 6 6l1-2 5 2v3c0 1-1 2-2 2C10 20 4 14 4 6c0-1 1-3 3-3Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function iconVideo(): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
      <path
        d="M4 7c0-1.1.9-2 2-2h9c1.1 0 2 .9 2 2v10c0 1.1-.9 2-2 2H6c-1.1 0-2-.9-2-2V7Z"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path
        d="M17 10l4-2v8l-4-2v-4Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function formatTime(ts: string): string {
  const parsed = Date.parse(ts);
  if (Number.isNaN(parsed)) return ts;
  return new Date(parsed).toLocaleString();
}

function randomMentor(): { name: string; years: number } {
  const mentors = [
    { name: "Asha Nair", years: 9 },
    { name: "Daniel Kim", years: 12 },
    { name: "Priya Shah", years: 7 },
    { name: "Miguel Alvarez", years: 11 },
    { name: "Sanjana Rao", years: 10 },
  ];
  return mentors[Math.floor(Math.random() * mentors.length)] ?? mentors[0];
}

type AssignmentState =
  | { phase: "idle" }
  | { phase: "progress"; step: 0 | 1 | 2; mode: "voice" | "video" }
  | { phase: "assigned"; mode: "voice" | "video"; room: string; mentor: { name: string; years: number } };

export default function MentorAssistance({
  logKey,
  className,
  variant = "full",
}: {
  logKey: string;
  className?: string;
  variant?: "full" | "helpOnly" | "historyOnly";
}): JSX.Element {
  const [history, setHistory] = useState<MentorHistoryItem[]>([]);
  const [assignmentOpen, setAssignmentOpen] = useState(false);
  const [assignment, setAssignment] = useState<AssignmentState>({ phase: "idle" });
  const [lastCallType, setLastCallType] = useState<"voice" | "video" | null>(null);

  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<Array<{ from: "user" | "mentor"; text: string; ts: string }>>([]);

  const timersRef = useRef<number[]>([]);

  const [isSpeaking, setIsSpeaking] = useState(false);
  const synth = useRef(window.speechSynthesis);

  const historySorted = useMemo(() => {
    return [...history].sort((a, b) => (a.createdAtIso < b.createdAtIso ? 1 : -1));
  }, [history]);

  useEffect(() => {
    return () => {
      synth.current.cancel();
    }
  }, []);

  function speak(text: string) {
    if (synth.current.speaking) {
      synth.current.cancel();
    }
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = synth.current.getVoices();
    const preferred = voices.find(v => v.name.includes("Google US English")) || voices.find(v => v.name.includes("Female")) || voices[0];
    if (preferred) utterance.voice = preferred;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    synth.current.speak(utterance);
  }

  function addHistory(type: MentorContactType, summary: string) {
    setHistory((prev) => [
      {
        id: `${Date.now()}_${Math.random().toString(16).slice(2)}`,
        createdAtIso: new Date().toISOString(),
        type,
        summary,
      },
      ...prev,
    ]);
  }

  function startAssignment(mode: "voice" | "video") {
    setLastCallType(mode);
    setAssignmentOpen(true);
    setAssignment({ phase: "progress", step: 0, mode });

    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];

    const t1 = window.setTimeout(() => {
      setAssignment({ phase: "progress", step: 1, mode });
    }, 900);
    const t2 = window.setTimeout(() => {
      setAssignment({ phase: "progress", step: 2, mode });
    }, 1800);
    const t3 = window.setTimeout(() => {
      const mentor = randomMentor();
      const room = `sita-${mode}-${Math.random().toString(36).slice(2, 10)}`;
      setAssignment({ phase: "assigned", mode, room, mentor });

      if (mode === "voice") {
        speak(`Hi, I'm ${mentor.name}. I'm reviewing the incident context now. Click Join Call when you are ready.`);
      }
    }, 2700);

    timersRef.current.push(t1, t2, t3);

    addHistory(mode, mode === "voice" ? "Requested a voice call with a mentor." : "Requested a video call with a mentor.");
  }

  function cancelAssignment() {
    setAssignmentOpen(false);
    setAssignment({ phase: "idle" });
    synth.current.cancel();
    addHistory(lastCallType ?? "voice", "Cancelled mentor request.");
  }

  function joinAssignment() {
    if (assignment.phase !== "assigned") return;
    addHistory(assignment.mode, `Joined ${assignment.mode} session room: ${assignment.room}`);
    setAssignmentOpen(false);
    setChatOpen(true);

    const greeting = `Hello! I've joined the session. I see you're looking at a ${logKey} related incident. What would you like to know?`;
    setChatMessages(prev => [...prev, { from: "mentor", text: greeting, ts: new Date().toISOString() }]);
    speak(greeting);
  }

  async function sendChat() {
    const text = chatInput.trim();
    if (!text) return;
    const now = new Date().toISOString();

    setChatMessages((prev) => [...prev, { from: "user", text, ts: now }]);
    setChatInput("");

    try {
      const backendUrl = import.meta.env.VITE_BACKEND_URL || "http://localhost:8080";
      const response = await fetch(`${backendUrl}/mentor/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: text,
          context: { logKey },
          history: chatMessages.map(m => ({
            role: m.from === "user" ? "user" : "model",
            content: m.text
          }))
        })
      });

      if (!response.ok) throw new Error("Backend request failed");

      const data = await response.json();
      const reply = data.response || "I'm having trouble connecting to my knowledge base right now.";

      setChatMessages((prev) => [...prev, { from: "mentor", text: reply, ts: new Date().toISOString() }]);
      speak(reply);

    } catch (e) {
      console.error("Mentor chat error", e);
      const fallback = "I'm having trouble connecting to the server. Please try again later.";
      setChatMessages((prev) => [...prev, { from: "mentor", text: fallback, ts: new Date().toISOString() }]);
      speak(fallback);
    }
  }

  return (
    <div className={clsx("space-y-3", className)}>
      {variant !== "historyOnly" && (
        <div className="rounded-2xl border border-white/10 bg-[rgba(3,6,18,0.78)] p-4 shadow-soft-glass backdrop-blur-2xl">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-softWhite/70">
                👉 Need extra help understanding this log?
              </div>
              <p className="mt-2 text-[12px] leading-relaxed text-softWhite/75">
                If this log still feels unclear, you can talk to a SITA Mentor — a human expert who will assist you in real time.
              </p>
            </div>
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => startAssignment("voice")}
              className="group inline-flex items-center justify-center gap-2 rounded-full border border-cyberAqua/40 bg-[radial-gradient(circle_at_0%_0%,rgba(45,226,230,0.22)_0,transparent_60%),rgba(5,10,25,0.65)] px-4 py-2 text-[12px] font-semibold text-softWhite shadow-[0_0_24px_rgba(45,226,230,0.25)] transition hover:shadow-[0_0_34px_rgba(45,226,230,0.45)]"
            >
              <span className="text-cyberAqua group-hover:drop-shadow-[0_0_10px_rgba(45,226,230,0.9)]">{iconPhone()}</span>
              Request Voice Call with Mentor
            </button>

            <button
              type="button"
              onClick={() => startAssignment("video")}
              className="group inline-flex items-center justify-center gap-2 rounded-full border border-galaxyPink/40 bg-[radial-gradient(circle_at_100%_0%,rgba(255,90,241,0.2)_0,transparent_60%),rgba(5,10,25,0.65)] px-4 py-2 text-[12px] font-semibold text-softWhite shadow-[0_0_24px_rgba(255,90,241,0.22)] transition hover:shadow-[0_0_34px_rgba(255,90,241,0.42)]"
            >
              <span className="text-galaxyPink group-hover:drop-shadow-[0_0_10px_rgba(255,90,241,0.9)]">{iconVideo()}</span>
              Request Video Call with Mentor
            </button>
          </div>

          <div className="mt-3 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setChatOpen((v) => !v)}
              className="text-[12px] font-semibold text-cyberAqua/90 hover:text-cyberAqua"
            >
              Chat with a Mentor Instead
            </button>

            <div className="text-[11px] text-softWhite/55">UI-only preview · no backend required</div>
          </div>

          {chatOpen && (
            <div className="mt-3 rounded-2xl border border-white/10 bg-[rgba(2,6,23,0.88)] p-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-softWhite/70">
                    Mentor Chat
                  </div>
                  {lastCallType === "video" && <span className="rounded bg-galaxyPink/20 px-1.5 py-0.5 text-[9px] font-bold text-galaxyPink">LIVE VIDEO</span>}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (synth.current.speaking) {
                        synth.current.cancel();
                        setIsSpeaking(false);
                      }
                    }}
                    className={clsx(
                      "rounded-full border border-white/10 px-2 py-1 text-[10px] hover:bg-white/10",
                      isSpeaking ? "text-cyberAqua animate-pulse" : "text-softWhite/50"
                    )}
                  >
                    {isSpeaking ? "Speaking... (Click to Stop)" : "Voice Idle"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setChatOpen(false);
                      synth.current.cancel();
                      setIsSpeaking(false);
                    }}
                    className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] text-softWhite/75 hover:bg-white/10"
                  >
                    Close
                  </button>
                </div>
              </div>

              {lastCallType === "video" && (
                <div className="relative mt-2 overflow-hidden rounded-xl border border-galaxyPink/30 bg-black/60 shadow-[0_0_15px_rgba(255,90,241,0.15)]">
                  <div className="aspect-video w-full bg-[radial-gradient(circle_at_50%_50%,rgba(20,20,35,0.8),rgba(0,0,0,1))] flex items-center justify-center">
                    <div className="text-center">
                      <div className="mx-auto h-12 w-12 rounded-full border-2 border-galaxyPink/50 bg-galaxyPink/10 flex items-center justify-center mb-2">
                        <span className="text-2xl">👩‍💻</span>
                      </div>
                      <div className="text-[10px] text-softWhite/60">Mentor Video Feed (Simulated)</div>
                    </div>
                  </div>
                  <div className="absolute bottom-2 right-2 flex gap-1">
                    <div className="h-2 w-2 rounded-full bg-red-500 animate-pulse"></div>
                    <span className="text-[9px] font-bold text-red-400">REC</span>
                  </div>
                </div>
              )}

              <div className="mt-2 max-h-40 overflow-auto space-y-2 pr-1">
                {chatMessages.length === 0 ? (
                  <div className="text-[11px] text-softWhite/50">Ask a question and a mentor reply will be simulated.</div>
                ) : (
                  chatMessages.map((m) => (
                    <div
                      key={`${m.ts}_${m.from}`}
                      className={clsx(
                        "rounded-2xl border px-3 py-2 text-[12px]",
                        m.from === "user"
                          ? "ml-6 border-cyberAqua/20 bg-cyberAqua/10 text-softWhite/90"
                          : "mr-6 border-white/10 bg-white/5 text-softWhite/80",
                      )}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="text-[10px] uppercase tracking-[0.18em] text-softWhite/55">
                          {m.from === "user" ? "You" : "SITA Mentor"}
                        </div>
                        <div className="text-[10px] text-softWhite/40">{formatTime(m.ts)}</div>
                      </div>
                      <div className="mt-1 leading-relaxed">{m.text}</div>
                    </div>
                  ))
                )}
              </div>

              <div className="mt-3 flex items-center gap-2">
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Type your question…"
                  className="h-9 flex-1 rounded-full border border-white/10 bg-white/5 px-3 text-[12px] text-softWhite placeholder:text-softWhite/35 focus:outline-none focus:ring-1 focus:ring-cyberAqua/80"
                />
                <button
                  type="button"
                  onClick={sendChat}
                  className="rounded-full bg-[conic-gradient(from_160deg_at_0%_0%,#2DE2E6,#FF5AF1,#7A4FFF,#2DE2E6)] px-4 py-2 text-[12px] font-semibold text-softWhite shadow-cosmic transition hover:brightness-110"
                >
                  Send
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {variant !== "helpOnly" && (
        <div className="rounded-2xl border border-white/10 bg-[rgba(3,6,18,0.72)] p-4">
          <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-softWhite/70">Mentor Assistance History</div>
          {historySorted.length === 0 ? (
            <div className="mt-2 text-[11px] text-softWhite/50">No mentor assistance has been requested for this log yet.</div>
          ) : (
            <ul className="mt-2 space-y-2">
              {historySorted.slice(0, 10).map((h) => (
                <li key={h.id} className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-softWhite/60">{formatTime(h.createdAtIso)}</span>
                    <span
                      className={clsx(
                        "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em]",
                        h.type === "voice"
                          ? "bg-cyberAqua/15 text-cyberAqua"
                          : h.type === "video"
                            ? "bg-galaxyPink/15 text-galaxyPink"
                            : "bg-nebulaPurple/18 text-softWhite/90",
                      )}
                    >
                      {h.type}
                    </span>
                  </div>
                  <div className="mt-1 text-[12px] text-softWhite/80">{h.summary}</div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {variant !== "historyOnly" && assignmentOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <button
            type="button"
            aria-label="Close mentor modal"
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setAssignmentOpen(false)}
          />
          <div className="relative w-full max-w-xl rounded-3xl border border-white/10 bg-[rgba(5,10,25,0.98)] p-6 shadow-soft-glass">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-space text-sm font-semibold tracking-[0.18em] text-softWhite/90">MENTOR ASSISTANCE</div>
                <div className="mt-1 text-[11px] text-softWhite/55">
                  {assignment.phase === "assigned"
                    ? assignment.mode === "voice"
                      ? "Mentor assigned — ready to join voice call"
                      : "Mentor assigned — ready to join video call"
                    : assignment.phase === "progress"
                      ? assignment.mode === "voice"
                        ? "Connecting you with a security mentor…"
                        : "Opening video session with a security mentor…"
                      : ""}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAssignmentOpen(false)}
                className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] text-softWhite/75 hover:bg-white/10"
              >
                Close
              </button>
            </div>

            {assignment.phase === "progress" && (
              <div className="mt-4 space-y-3">
                <ProgressStep active={assignment.step >= 0} done={assignment.step > 0} text="Finding available mentor…" />
                <ProgressStep active={assignment.step >= 1} done={assignment.step > 1} text="Matching expertise with your log pattern…" />
                <ProgressStep active={assignment.step >= 2} done={false} text="Mentor assigned" />
              </div>
            )}

            {assignment.phase === "assigned" && (
              <div className="mt-4 space-y-4">
                <div className="rounded-3xl border border-white/10 bg-white/5 p-4">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-full border border-white/10 bg-[radial-gradient(circle_at_30%_0%,rgba(45,226,230,0.45)_0,transparent_60%),radial-gradient(circle_at_80%_90%,rgba(255,90,241,0.38)_0,transparent_60%),rgba(3,6,18,0.9)]" />
                    <div className="min-w-0">
                      <div className="text-[12px] font-semibold text-softWhite/90">{assignment.mentor.name}</div>
                      <div className="text-[11px] text-softWhite/60">Role: Incident Response Mentor</div>
                      <div className="text-[11px] text-softWhite/60">Experience: {assignment.mentor.years} years</div>
                    </div>
                  </div>

                  <div className="mt-3 rounded-2xl border border-white/10 bg-[rgba(2,6,23,0.85)] p-3 text-[11px] text-softWhite/70">
                    Session room: <span className="font-code text-softWhite/85">{assignment.room}</span>
                  </div>

                  {assignment.mode === "video" && (
                    <div className="mt-3 rounded-2xl border border-white/10 bg-[rgba(2,6,23,0.85)] p-3">
                      <div className="text-[11px] uppercase tracking-[0.18em] text-softWhite/60">Video window</div>
                      <div className="mt-2 h-32 rounded-2xl border border-dashed border-white/15 bg-[rgba(5,10,25,0.6)]" />
                      <div className="mt-2 text-[11px] text-softWhite/50">Embed your video provider here (UI-only).</div>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={joinAssignment}
                    className="rounded-full bg-[conic-gradient(from_160deg_at_0%_0%,#2DE2E6,#FF5AF1,#7A4FFF,#2DE2E6)] px-4 py-2 text-[12px] font-semibold text-softWhite shadow-cosmic transition hover:brightness-110"
                  >
                    Join Call
                  </button>
                  <button
                    type="button"
                    onClick={cancelAssignment}
                    className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-[12px] font-semibold text-softWhite/85 transition hover:bg-white/10"
                  >
                    Cancel Request
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ProgressStep({ active, done, text }: { active: boolean; done: boolean; text: string }): JSX.Element {
  return (
    <div className="flex items-center gap-3">
      <span
        className={clsx(
          "h-2.5 w-2.5 rounded-full",
          done ? "bg-emerald-400" : active ? "bg-cyberAqua animate-pulse" : "bg-softWhite/30",
        )}
      />
      <div className={clsx("text-[12px]", done ? "text-softWhite/85" : active ? "text-softWhite/75" : "text-softWhite/50")}>
        {text}
      </div>
    </div>
  );
}
