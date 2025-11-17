import React, { useState, useEffect, useRef } from "react";

// --- PDF Generation Libraries ---
function loadScript(src) {
  return new Promise((resolve, reject) => {
    // Check if the script is already on the page
    if (document.querySelector(`script[src="${src}"]`)) {
      return resolve();
    }
    const script = document.createElement("script");
    script.src = src;
    script.onload = () => resolve();
    // Fix: Removed unused 'err' parameter and added braces
    script.onerror = () => {
      reject(new Error(`Failed to load script: ${src}`));
    };
    document.body.appendChild(script);
  });
}

// --- Configuration ---
const GEMINI_API_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=";
const API_KEY = "AIzaSyAK0pD61Dfxzr-eu-XIxVsmpXvth03TFYE"; // Handled by the environment, leave as empty string

// --- Template Types ---
const TemplateType = {
  Minimalist: "Minimalist",
  Professional: "Professional"
};

// --- Initial Resume Data ---
const initialResumeData = {
  personalDetails: {
    name: "Your Name",
    title: "Your Job Title",
    email: "your.email@example.com",
    phone: "(123) 456-7890",
    location: "Your Location",
    linkedin: "linkedin.com/in/yourprofile",
    github: "github.com/yourusername"
  },
  summary:
    "A brief, compelling summary of your career and skills will appear here. Start chatting to fill it in!",
  workExperience: [
    {
      company: "Example Inc.",
      role: "Sample Role",
      startDate: "Jan 2020",
      endDate: "Present",
      description: [
        "Your first bullet point will show up here.",
        "Chat with the assistant to add your experience.",
      ],
    },
  ],
  education: [
    {
      institution: "University of Example",
      degree: "B.S. in Sample Studies",
      startDate: "Sep 2015",
      endDate: "May 2019",
    },
  ],
  skills: ["React", "JavaScript", "Gemini API", "CSS", "Your Skills Here"],
};

// --- Resume Data Structure Schema (for the API) ---
const resumeSchema = {
  type: "OBJECT",
  properties: {
    personalDetails: {
      type: "OBJECT",
      properties: {
        name: { type: "STRING" },
        title: { type: "STRING" },
        email: { type: "STRING" },
        phone: { type: "STRING" },
        location: { type: "STRING" },
        linkedin: { type: "STRING" },
        github: { type: "STRING" },
      },
    },
    summary: { type: "STRING" },
    workExperience: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          company: { type: "STRING" },
          role: { type: "STRING" },
          startDate: { type: "STRING" },
          endDate: { type: "STRING" },
          description: { type: "ARRAY", items: { type: "STRING" } },
        },
      },
    },
    education: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          institution: { type: "STRING" },
          degree: { type: "STRING" },
          startDate: { type: "STRING" },
          endDate: { type: "STRING" },
        },
      },
    },
    skills: { type: "ARRAY", items: { type: "STRING" } },
  },
};

// --- Icons Component ---
const MailIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
    <path d="M1.5 8.67v8.58a3 3 0 0 0 3 3h15a3 3 0 0 0 3-3V8.67l-8.928 5.493a3 3 0 0 1-3.144 0L1.5 8.67Z" />
    <path d="M22.5 6.908V6.75a3 3 0 0 0-3-3h-15a3 3 0 0 0-3 3v.158l9.714 5.978a1.5 1.5 0 0 0 1.572 0L22.5 6.908Z" />
  </svg>
);

const PhoneIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
    <path fillRule="evenodd" d="M1.5 4.5a3 3 0 0 1 3-3h1.372c.86 0 1.61.586 1.819 1.42l1.105 4.423a1.875 1.875 0 0 1-.694 1.955l-1.293.97c-.135.101-.164.249-.126.352a11.285 11.285 0 0 0 6.697 6.697c.103.038.25.009.352-.126l.97-1.293a1.875 1.875 0 0 1 1.955-.694l4.423 1.105c.834.209 1.42.959 1.42 1.82V19.5a3 3 0 0 1-3 3h-2.25C8.552 22.5 1.5 15.448 1.5 6.75V4.5Z" clipRule="evenodd" />
  </svg>
);

const LocationIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
    <path fillRule="evenodd" d="m11.54 22.351.07.04.028.016a.76.76 0 0 0 .723 0l.028-.015.071-.041a16.975 16.975 0 0 0 1.144-.742 19.58 19.58 0 0 0 2.683-2.282c1.944-1.99 3.963-4.98 3.963-8.827a8.25 8.25 0 0 0-16.5 0c0 3.846 2.02 6.837 3.963 8.827a19.58 19.58 0 0 0 2.682 2.282 16.975 16.975 0 0 0 1.145.742ZM12 13.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" clipRule="evenodd" />
  </svg>
);

const LinkedInIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
    <path d="M20.5 2h-17A1.5 1.5 0 002 3.5v17A1.5 1.5 0 003.5 22h17a1.5 1.5 0 001.5-1.5v-17A1.5 1.5 0 0020.5 2zM8 19H5v-9h3zM6.5 8.25A1.75 1.75 0 118.3 6.5a1.78 1.78 0 01-1.8 1.75zM19 19h-3v-4.74c0-1.42-.6-1.93-1.38-1.93A1.74 1.74 0 0013 14.19a.66.66 0 000 .14V19h-3v-9h2.9v1.3a3.11 3.11 0 012.7-1.4c1.55 0 3.36.86 3.36 3.66z"></path>
  </svg>
);

const GitHubIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
    <path d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.79-.22 1.65-.33 2.5-.33.85 0 1.71.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2z"></path>
  </svg>
);

//=========================================
// --- Custom Hook: useGemini ---
//=========================================
function useGemini() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const callGemini = async (chatHistory, systemInstruction, data) => {
    setIsLoading(true);
    setError(null);

    const contents = chatHistory.map((msg) => ({
      role: msg.role === "assistant" ? "model" : "user",
      parts: [{ text: msg.text }],
    }));

    const payload = {
      contents,
      systemInstruction: {
        parts: [{ text: systemInstruction }],
      },
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            conversationalResponse: { type: "STRING" },
            resumeData: resumeSchema,
          },
        },
        temperature: 0.5,
        topK: 1,
        topP: 1,
      },
    };

    // --- Helper function for safe merging ---
    const isObject = (item) => {
      return item && typeof item === "object" && !Array.isArray(item);
    };

    const mergeSafely = (target, source) => {
      let output = Array.isArray(target) ? [...target] : { ...target };
      if (isObject(target) && isObject(source)) {
        Object.keys(source).forEach((key) => {
          const sourceValue = source[key];
          if (sourceValue === null) {
            return;
          }
          if (isObject(sourceValue)) {
            output[key] =
              key in target && isObject(target[key])
                ? mergeSafely(target[key], sourceValue)
                : sourceValue;
          } else if (Array.isArray(sourceValue)) {
            output[key] = sourceValue;
          } else {
            output[key] = sourceValue;
          }
        });
      } else if (Array.isArray(source)) {
        return source;
      }
      return output;
    };
    // --- End of helper functions ---

    let retries = 3;
    while (retries > 0) {
      try {
        const response = await fetch(`${GEMINI_API_URL}${API_KEY}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          throw new Error(`API Error: ${response.status}`);
        }

        const apiResponseData = await response.json();
        const jsonText =
          apiResponseData.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!jsonText) {
          throw new Error("Received an empty response from the AI.");
        }

        const parsedJson = JSON.parse(jsonText);

        const oldData = data;
        const newAiData = parsedJson.resumeData;

        const safeData = mergeSafely(oldData, newAiData);

        setIsLoading(false);
        return {
          text:
            parsedJson.conversationalResponse || "Got it. Check the preview!",
          data: safeData,
        };
      } catch (e) {
        retries--;
        if (retries === 0) {
          console.error("Gemini API Error:", e);
          setError(e.message);
          setIsLoading(false);
          return { error: e.message };
        }
        await new Promise((res) => setTimeout(res, 1000 * (4 - retries)));
      }
    }
  };

  return { callGemini, isLoading, error };
}

//=========================================
// --- Component: ChatBubble ---
//=========================================
function ChatBubble({ message }) {
  const { role, text } = message;
  const isAssistant = role === "assistant";

  // Basic markdown-to-HTML
  const formatText = (txt) => {
    if (!txt) return ""; // Handle potential null/undefined text
    return txt
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.*?)\*/g, "<em>$1</em>")
      .replace(/\n/g, "<br />");
  };

  return (
    <div
      className={`chat-bubble ${
        isAssistant ? "chat-bubble-assistant" : "chat-bubble-user"
      }`}
    >
      <p dangerouslySetInnerHTML={{ __html: formatText(text) }} />
    </div>
  );
}

//=========================================
// --- Component: TemplateSelector ---
//=========================================
function TemplateSelector({ selectedTemplate, setSelectedTemplate, onPhotoUpload }) {
  const buttonBaseClasses = "px-4 py-2 rounded-lg transition-colors text-sm font-medium";
  const activeClasses = "bg-blue-600 text-white shadow";
  const inactiveClasses = "bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600";

  return (
    <div className="mb-6 p-4 bg-gray-100 dark:bg-gray-700/50 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-4">
      <div className="flex items-center gap-2">
        <span className="font-semibold mr-2">Template:</span>
        <button
          onClick={() => setSelectedTemplate(TemplateType.Professional)}
          className={`${buttonBaseClasses} ${selectedTemplate === TemplateType.Professional ? activeClasses : inactiveClasses}`}
        >
          Professional
        </button>
        <button
          onClick={() => setSelectedTemplate(TemplateType.Minimalist)}
          className={`${buttonBaseClasses} ${selectedTemplate === TemplateType.Minimalist ? activeClasses : inactiveClasses}`}
        >
          Minimalist
        </button>
      </div>
      
      {selectedTemplate === TemplateType.Professional && (
        <div className="flex items-center">
            <label htmlFor="photo-upload" className="cursor-pointer text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline">
                Upload Photo
            </label>
            <input 
                id="photo-upload" 
                type="file" 
                accept="image/*" 
                onChange={onPhotoUpload} 
                className="hidden"
            />
        </div>
      )}
    </div>
  );
}

//=========================================
// --- Component: ResumePreview ---
//=========================================
function ResumePreview({ resumeData, selectedTemplate, onDownloadClick, isDownloading, photoUrl }) {
  // Add defensive checks for resumeData
  const {
    personalDetails: p = {},
    summary = "",
    workExperience = [],
    education = [],
    skills = [],
  } = resumeData || {};

  // --- Template: Minimalist ---
  const MinimalistTemplate = () => (
    <div className="p-8 bg-white text-gray-800 font-serif">
        <header className="text-center mb-8 border-b pb-4">
            <h1 className="text-4xl font-bold tracking-wider">{p.name}</h1>
            <p className="text-lg text-blue-700 font-light mt-1">{p.title}</p>
        </header>

        <div className="flex justify-center space-x-6 text-sm text-gray-600 mb-8">
            <span>{p.email}</span>
            <span>{p.phone}</span>
            <span>{p.location}</span>
        </div>

        <section className="mb-8">
            <h2 className="text-2xl font-semibold border-b-2 border-gray-300 pb-2 mb-4">Summary</h2>
            <p className="text-base leading-relaxed">{summary}</p>
        </section>

        <section className="mb-8">
            <h2 className="text-2xl font-semibold border-b-2 border-gray-300 pb-2 mb-4">Experience</h2>
            {workExperience.map((job, index) => (
                <div key={index} className="mb-6">
                    <h3 className="text-xl font-bold">{job.role}</h3>
                    <div className="flex justify-between text-sm text-gray-600 italic mb-1">
                        <span>{job.company}</span>
                        <span>{job.startDate} - {job.endDate}</span>
                    </div>
                    <ul className="list-disc list-inside text-base space-y-1">
                        {job.description.map((desc, i) => <li key={i}>{desc}</li>)}
                    </ul>
                </div>
            ))}
        </section>

        <section className="mb-8">
            <h2 className="text-2xl font-semibold border-b-2 border-gray-300 pb-2 mb-4">Education</h2>
            {education.map((edu, index) => (
                <div key={index} className="mb-4">
                    <h3 className="text-xl font-bold">{edu.institution}</h3>
                    <div className="flex justify-between text-sm text-gray-600 italic">
                        <span>{edu.degree}</span>
                        <span>{edu.startDate} - {edu.endDate}</span>
                    </div>
                </div>
            ))}
        </section>

        <section>
            <h2 className="text-2xl font-semibold border-b-2 border-gray-300 pb-2 mb-4">Skills</h2>
            <div className="flex flex-wrap gap-2">
                {skills.map((skill, index) => (
                    <span key={index} className="bg-gray-200 text-gray-800 text-sm font-medium px-3 py-1 rounded-full">{skill}</span>
                ))}
            </div>
        </section>
    </div>
  );

  // --- Template: Professional ---
  const ProfessionalTemplate = () => (
    <div className="bg-white text-gray-800 font-sans grid grid-cols-3 gap-8 p-8">
        <aside className="col-span-1 bg-gray-100 p-6 rounded-lg">
            {photoUrl ? (
                <img src={photoUrl} alt="User" className="w-32 h-32 rounded-full mx-auto mb-6 object-cover" />
            ) : (
                <div className="w-32 h-32 rounded-full mx-auto mb-6 bg-gray-300 flex items-center justify-center text-gray-500">
                    <span className="text-xs text-center">Your Photo</span>
                </div>
            )}
            <div className="text-center mb-8">
                <h1 className="text-2xl font-bold text-gray-900">{p.name}</h1>
                <p className="text-md text-blue-600">{p.title}</p>
            </div>
            <div>
                <h3 className="text-lg font-semibold uppercase tracking-wider mb-3 border-b-2 border-blue-500 pb-1">Contact</h3>
                <ul className="space-y-3 text-sm">
                    <li className="flex items-center gap-2"><MailIcon /> <span>{p.email}</span></li>
                    <li className="flex items-center gap-2"><PhoneIcon /> <span>{p.phone}</span></li>
                    <li className="flex items-center gap-2"><LocationIcon /> <span>{p.location}</span></li>
                    <li className="flex items-center gap-2"><LinkedInIcon /> <span>{p.linkedin}</span></li>
                    <li className="flex items-center gap-2"><GitHubIcon /> <span>{p.github}</span></li>
                </ul>
            </div>
             <div className="mt-8">
                <h3 className="text-lg font-semibold uppercase tracking-wider mb-3 border-b-2 border-blue-500 pb-1">Skills</h3>
                <div className="flex flex-wrap gap-2">
                    {skills.map((skill, index) => (
                        <span key={index} className="bg-blue-200 text-blue-800 text-xs font-semibold px-2.5 py-1 rounded-full">{skill}</span>
                    ))}
                </div>
            </div>
        </aside>

        <main className="col-span-2">
            <section className="mb-8">
                <h2 className="text-xl font-bold uppercase text-blue-600 border-b-2 border-gray-200 pb-2 mb-4">Summary</h2>
                <p className="text-sm leading-relaxed">{summary}</p>
            </section>
            <section className="mb-8">
                <h2 className="text-xl font-bold uppercase text-blue-600 border-b-2 border-gray-200 pb-2 mb-4">Experience</h2>
                {workExperience.map((job, index) => (
                    <div key={index} className="mb-6">
                        <h3 className="text-lg font-semibold">{job.role}</h3>
                        <div className="flex justify-between text-sm text-gray-500 mb-1">
                            <span className="font-medium text-gray-700">{job.company}</span>
                            <span className="italic">{job.startDate} - {job.endDate}</span>
                        </div>
                        <ul className="list-disc list-inside text-sm space-y-1 pl-2">
                            {job.description.map((desc, i) => <li key={i}>{desc}</li>)}
                        </ul>
                    </div>
                ))}
            </section>
            <section>
                <h2 className="text-xl font-bold uppercase text-blue-600 border-b-2 border-gray-200 pb-2 mb-4">Education</h2>
                {education.map((edu, index) => (
                    <div key={index} className="mb-4">
                        <h3 className="text-lg font-semibold">{edu.institution}</h3>
                        <div className="flex justify-between text-sm text-gray-500">
                            <span>{edu.degree}</span>
                            <span className="italic">{edu.startDate} - {edu.endDate}</span>
                        </div>
                    </div>
                ))}
            </section>
        </main>
    </div>
  );

  const renderTemplate = () => {
    switch (selectedTemplate) {
      case TemplateType.Minimalist:
        return <MinimalistTemplate />;
      case TemplateType.Professional:
        return <ProfessionalTemplate />;
      default:
        return <ProfessionalTemplate />;
    }
  };

  return (
    <div className="preview-panel">
      <div className="preview-container">
        <div className="preview-header">
          <h2>Live Resume Preview</h2>
          <button
            className="download-btn"
            onClick={onDownloadClick}
            disabled={isDownloading}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M12 2.25a.75.75 0 0 1 .75.75v11.69l3.415-3.415a.75.75 0 0 1 1.06 1.06l-4.5 4.5a.75.75 0 0 1-1.06 0l-4.5-4.5a.75.75 0 1 1 1.06-1.06l3.415 3.415V3a.75.75 0 0 1 .75-.75ZM9 19.5a.75.75 0 0 0-1.5 0v2.25a.75.75 0 0 0 1.5 0V19.5Zm4.5 0a.75.75 0 0 0-1.5 0v2.25a.75.75 0 0 0 1.5 0V19.5Zm4.5 0a.75.75 0 0 0-1.5 0v2.25a.75.75 0 0 0 1.5 0V19.5Z"
                clipRule="evenodd"
              />
            </svg>
            <span>{isDownloading ? "Downloading..." : "Download PDF"}</span>
          </button>
        </div>

        {/* Resume Content Area */}
        <div id="resume-to-print">
          {renderTemplate()}
        </div>
      </div>
    </div>
  );
}

//=========================================
// --- Main App Component ---
//=========================================
export default function App() {
  // --- State ---
  const [selectedTemplate, setSelectedTemplate] = useState(TemplateType.Minimalist);
  const [resumeData, setResumeData] = useState(initialResumeData);
  const [chatHistory, setChatHistory] = useState([
    {
      role: "assistant",
      text: "Hello! I'm your AI Resume Assistant. Let's start building your resume. What is your **full name** and **current job title**?",
    },
  ]);
  const [userInput, setUserInput] = useState("");
  const { callGemini, isLoading, error: apiError } = useGemini();
  const [isDownloading, setIsDownloading] = useState(false);
  const [photoUrl, setPhotoUrl] = useState(null);
  const chatEndRef = useRef(null);

  // --- Effects ---

  // Scroll to the bottom of the chat when new messages appear
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory]);

  // Show API errors in chat
  useEffect(() => {
    if (apiError) {
      setChatHistory((prev) => [
        ...prev,
        { role: "assistant", text: `Sorry, I ran into an error: ${apiError}` },
      ]);
    }
  }, [apiError]);

  // --- Handlers ---

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setPhotoUrl(url);
      setChatHistory((prev) => [
        ...prev,
        { role: "assistant", text: "Photo uploaded successfully!" },
      ]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const text = userInput.trim();
    if (!text || isLoading) return;

    // 1. Add user message to state
    const newUserMessage = { role: "user", text };
    const updatedChatHistory = [...chatHistory, newUserMessage];
    setChatHistory(updatedChatHistory);
    setUserInput("");

    // 2. Define the AI's role for this conversation
    const systemInstruction = `You are an expert AI Resume Assistant. Your goal is to guide the user to fill out their resume, and you MUST return a valid JSON object.
    
    1. **Task:** The user just provided this input: "${text}".
    2. **Current Data:** Here is the user's current resume data (in JSON format):
       ${JSON.stringify(resumeData)}
    3. **Your Job:**
       a. Analyze the user's input...
       b. **Update the JSON data**...
       c. **IMPORTANT:** ...tailored to the user's selected **${selectedTemplate}** style.
    4. **Response:**
       a. Generate a brief, friendly **conversationalResponse**...
       b. Return the **complete, updated resumeData** object...
       
    You MUST return a JSON object with "conversationalResponse" and "resumeData" keys.
    `;

    // 3. Call the Gemini API
    const {
      text: aiResponse,
      data: updatedResumeData,
      error,
    } = await callGemini(updatedChatHistory, systemInstruction, resumeData);

    // 4. Add AI response and update resume data
    if (aiResponse && updatedResumeData) {
      setChatHistory((prev) => [
        ...prev,
        { role: "assistant", text: aiResponse },
      ]);
      setResumeData(updatedResumeData); // THIS IS THE KEY! Update the resume state.
    } else if (error) {
      // Error is handled by the useEffect hook
      console.error("Failed to get a valid response from AI.");
    }
  };

  // --- PDF Download Handler (STEP 3) ---
  const handleDownloadPdf = async () => {
    setIsDownloading(true);
    setChatHistory((prev) => [
      ...prev,
      { role: "assistant", text: "Generating your PDF, please wait..." },
    ]);

    try {
      // Load the libraries from CDN
      await Promise.all([
        loadScript(
          "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"
        ),
        loadScript(
          "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"
        ),
      ]);

      // Check if libraries are loaded
      if (!window.html2canvas || !window.jspdf) {
        throw new Error("PDF libraries could not be loaded.");
      }

      const { jsPDF } = window.jspdf;
      const input = document.getElementById("resume-to-print");

      // Use html2canvas to render the div as an image
      const canvas = await window.html2canvas(input, {
        scale: 2, // Improves text quality
        useCORS: true,
      });

      const imgData = canvas.toDataURL("image/png");

      // Define PDF dimensions (A4 size)
      const pdfWidth = 210; // mm
      const pdfHeight = 297; // mm

      // Calculate image dimensions to fit A4
      const canvasRatio = canvas.height / canvas.width;
      let imgWidth = pdfWidth;
      let imgHeight = imgWidth * canvasRatio;

      const doc = new jsPDF("p", "mm", "a4");
      let position = 0;

      // Handle extra-long resumes that need multiple pages
      if (imgHeight > pdfHeight) {
        let remainingHeight = imgHeight;
        while (remainingHeight > 0) {
          doc.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
          remainingHeight -= pdfHeight;
          if (remainingHeight > 0) {
            doc.addPage();
            position = -pdfHeight; // Nudge the image up on the next page
          }
        }
      } else {
        doc.addImage(imgData, "PNG", 0, 0, imgWidth, imgHeight);
      }

      // Format filename
      const fileName = `resume_${
        resumeData.personalDetails.name.replace(/\s+/g, "_") || "preview"
      }.pdf`;

      doc.save(fileName);

      setChatHistory((prev) => [
        ...prev,
        {
          role: "assistant",
          text: `Your PDF (${fileName}) has been downloaded!`,
        },
      ]);
    } catch (err) {
      console.error("PDF Download Error:", err);
      setChatHistory((prev) => [
        ...prev,
        {
          role: "assistant",
          text: `Sorry, there was an error generating the PDF: ${err.message}`,
        },
      ]);
    } finally {
      setIsDownloading(false);
    }
  };

  // --- Render ---
  return (
    <div className="app-container">
      {/* === Left Panel: Chat & Controls === */}
      <div className="chat-panel">
        <header className="chat-header">
          <h1>AI Resume Assistant</h1>
          <p>
            Chat to build your professional resume. Choose a template and start
            entering your details (Name, Job Title, Experience, etc.).
          </p>
        </header>

        <TemplateSelector
          selectedTemplate={selectedTemplate}
          setSelectedTemplate={setSelectedTemplate}
          onPhotoUpload={handlePhotoUpload}
        />

        {/* Chat Display Container */}
        <div className="chat-display">
          {chatHistory.map((msg, index) => (
            <ChatBubble key={index} message={msg} />
          ))}
          {isLoading && (
            <div className="chat-bubble chat-bubble-loading">
              <div></div>
              <div></div>
              <div></div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Chat Input Form */}
        <form onSubmit={handleSubmit} className="chat-form">
          <input
            type="text"
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            placeholder="Type your response..."
            disabled={isLoading}
          />
          <button type="submit" disabled={isLoading || !userInput.trim()}>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M3.478 2.405a.75.75 0 0 0-.926.94l2.432 7.905H13.5a.75.75 0 0 1 0 1.5H4.984l-2.432 7.905a.75.75 0 0 0 .926.94 60.519 60.519 0 0 0 18.445-8.986.75.75 0 0 0 0-1.218A60.517 60.517 0 0 0 3.478 2.405Z" />
            </svg>
          </button>
        </form>
      </div>

      {/* === Right Panel: Resume Preview === */}
      <ResumePreview
        resumeData={resumeData}
        selectedTemplate={selectedTemplate}
        onDownloadClick={handleDownloadPdf}
        isDownloading={isDownloading}
        photoUrl={photoUrl}
      />
    </div>
  );
}