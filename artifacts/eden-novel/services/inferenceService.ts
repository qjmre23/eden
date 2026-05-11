import { StorageService } from "./storageService";

export interface InferenceOptions {
  systemPrompt: string;
  userMessage: string;
  maxTokens?: number;
  temperature?: number;
  onToken?: (token: string) => void;
}

export interface InferenceResult {
  text: string;
  success: boolean;
  error?: string;
}

class InferenceServiceClass {
  private modelPath: string | null = null;
  private isLoaded = false;

  async initialize(): Promise<boolean> {
    const path = await StorageService.getModelPath();
    if (!path) return false;
    this.modelPath = path;
    this.isLoaded = true;
    return true;
  }

  isModelLoaded(): boolean {
    return this.isLoaded;
  }

  getModelPath(): string | null {
    return this.modelPath;
  }

  async infer(options: InferenceOptions): Promise<InferenceResult> {
    if (!this.isLoaded || !this.modelPath) {
      return { text: "", success: false, error: "No model loaded" };
    }

    // In a real implementation this would call the llama.cpp Flutter/React Native binding
    // For this scaffold, we generate a demonstration scene since llama.cpp bindings
    // for Expo Go require a custom dev client (not available without EAS build)
    // The full inference integration point is here — replace with actual GGUF inference

    await new Promise((r) => setTimeout(r, 800 + Math.random() * 400));

    const demoText = this.generateDemoScene(options.systemPrompt, options.userMessage);

    if (options.onToken) {
      const words = demoText.split(" ");
      for (const word of words) {
        options.onToken(word + " ");
        await new Promise((r) => setTimeout(r, 30 + Math.random() * 20));
      }
    }

    return { text: demoText, success: true };
  }

  private generateDemoScene(systemPrompt: string, userMessage: string): string {
    const isDecision = userMessage.includes("choice") || Math.random() > 0.5;
    const mode = isDecision ? "decision" : "cinematic";

    return `/**scene_start**/
/**location:The Starting Point**/
/**interaction_mode:${mode}**/

The air was thick with anticipation. Every shadow seemed to breathe.

/**speaker_uid:char_001**/
You've made it this far. Most don't.

/**speaker_uid:char_002**/
Don't celebrate yet. The real trial hasn't begun.

The silence stretched between them like a drawn blade.

/**speaker_uid:char_001**/
So... what's your decision?

${mode === "decision" ? `/**choice**/ Step forward and face what comes
/**choice**/ Observe quietly and assess the situation
/**choice**/ Ask for more information before deciding
/**choice**/ Custom action` : ""}

/**scene_end**/`;
  }

  async inferJSON(prompt: string): Promise<Record<string, unknown>> {
    const result = await this.infer({
      systemPrompt: "Output ONLY valid JSON. No explanation. No markdown.",
      userMessage: prompt,
    });
    try {
      const jsonMatch = result.text.match(/\{[\s\S]*\}/);
      if (jsonMatch) return JSON.parse(jsonMatch[0]);
    } catch {
      // ignore
    }
    return {};
  }
}

export const InferenceService = new InferenceServiceClass();
