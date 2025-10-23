
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { Language, Metadata, ProgressStep, SummaryData, AudioData, PdfData } from '../types';

if (!process.env.API_KEY) {
    console.warn("API_KEY environment variable not set. Using a placeholder. This will fail unless configured externally.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

const safeJsonParse = <T,>(text: string, fallback: T): T => {
    try {
        // Find the JSON block, even with markdown backticks
        const match = text.match(/```json\n([\s\S]*?)\n```/);
        const jsonString = match ? match[1] : text;
        return JSON.parse(jsonString);
    } catch (e) {
        console.error("JSON parsing error:", e);
        return fallback;
    }
};

const generateContentWithRetry = async (params: any, retries = 3) => {
    let lastError: Error | null = null;
    for (let i = 0; i < retries; i++) {
        try {
            const response = await ai.models.generateContent(params);
            return response;
        } catch (error) {
            lastError = error as Error;
            console.error(`Attempt ${i + 1} failed:`, error);
            if (i < retries - 1) {
                await new Promise(res => setTimeout(res, 1000 * (i + 1))); // Exponential backoff
            }
        }
    }
    throw lastError || new Error("API call failed after multiple retries.");
}


export async function generateSummary(
    pdfData: PdfData,
    language: Language,
    onStepStart: (step: ProgressStep) => void,
    onStepComplete: (step: ProgressStep) => void
): Promise<SummaryData> {

    const pdfPart = {
      inlineData: {
        mimeType: pdfData.mimeType,
        data: pdfData.base64,
      },
    };

    // Step 1: Metadata Extraction
    onStepStart('metadata');
    const metadataResponse = await generateContentWithRetry({
        model: 'gemini-2.5-flash',
        contents: [
            { text: `Extract metadata from the provided academic paper. Respond in ${language.name}. Your entire response must be only the JSON object, with no other text or markdown formatting.` },
            pdfPart
        ],
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    title: { type: Type.STRING, description: "The full title of the paper." },
                    authors: { type: Type.STRING, description: "Comma-separated list of authors." },
                    field: { type: Type.STRING, description: "The academic field or classification (e.g., Computer Science, Biology)." },
                    year: { type: Type.STRING, description: "The publication year." }
                },
                required: ["title", "authors", "field", "year"]
            }
        }
    });
    const metadata = safeJsonParse<Metadata>(metadataResponse.text, { title: 'N/A', authors: 'N/A', field: 'N/A', year: 'N/A' });
    onStepComplete('metadata');

    // Step 2: Paper Outline
    onStepStart('outline');
    const outlineResponse = await generateContentWithRetry({
        model: 'gemini-2.5-flash',
        contents: [
            { text: `Generate a hierarchical markdown outline of the main sections and structure of the provided academic paper. Focus on the flow and methodology. Respond in ${language.name}. Your entire response must be only the markdown outline.` },
            pdfPart
        ]
    });
    const outline = outlineResponse.text;
    onStepComplete('outline');

    // Step 3: Key Elements Extraction
    onStepStart('elements');
    const elementsResponse = await generateContentWithRetry({
        model: 'gemini-2.5-flash',
        contents: [
            { text: `Extract the key elements from the provided academic paper as markdown bullet points. Your response must be only the markdown bullet points.
            Include:
            - Research questions or hypotheses
            - Main contributions or findings
            - Novel methods or approaches
            - Key results or conclusions
            - Limitations acknowledged by authors
            Respond in ${language.name}.`},
            pdfPart
        ]
    });
    const keyElements = elementsResponse.text;
    onStepComplete('elements');

    // Step 4: Synthesis
    onStepStart('synthesis');
    const synthesisResponse = await generateContentWithRetry({
        model: 'gemini-2.5-pro', // Use a more powerful model for synthesis
        contents: `You are an expert academic discussant providing a critical and fair analysis of a research paper for a peer audience. Your task is to synthesize the provided information into a formal, academic summary.

**Instructions:**
1.  **Audience:** Write for an academic peer. Use precise, formal language. Around 1000 words.
2.  **Directness:** Your entire response must be ONLY the final summary text in markdown format. Do not include any introductory or concluding phrases like "Here is the summary...".
3.  **Critical Stance:** Adopt a neutral, analytical perspective. Do not simply repeat the authors' self-assessment (e.g., claims of "revolutionary" or "novel" methods). Instead, describe the method's characteristics and its placement within the existing literature. Frame the findings objectively.
4.  **Structure:** Organize the summary into the following markdown sections: Introduction, Main Contributions, Methodology, Findings, and Conclusions.
5.  **Language:** The entire output must be in ${language.name}.

**Source Information:**
- **Metadata:** ${JSON.stringify(metadata)}
- **Paper Outline:** ${outline}
- **Key Extracted Elements:** ${keyElements}

Begin the summary now.`
    });
    const finalSummary = synthesisResponse.text;
    onStepComplete('synthesis');

    return { metadata, outline, keyElements, finalSummary };
}

export async function generateAudio(summary: string, language: Language, voice: string): Promise<AudioData> {
    
    // Create an audio-friendly script
    const scriptResponse = await generateContentWithRetry({
        model: 'gemini-2.5-flash',
        contents: `Your task is to convert an academic summary into a clear, natural-sounding audio script. Remove markdown, citations, and visual formatting. Add smooth, verbal transitions. The entire output must be only the script text, written in ${language.name}. Do not add any introductory phrases. Here is the summary: """${summary}"""`
    });
    const audioScript = scriptResponse.text;
    
    // Generate audio using TTS
    const audioResponse = await generateContentWithRetry({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: `Generate natural speech in ${language.name}: ${audioScript}` }] }],
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
                voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: voice },
                },
            },
        },
    });

    const audioBase64 = audioResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!audioBase64) {
        throw new Error("Audio data not found in API response.");
    }

    return { audioBase64, script: audioScript };
}