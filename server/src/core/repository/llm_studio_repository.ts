import { Result } from "../helpers/result";
import { HttpRepository } from "./http_repository";
export interface LLMStudioChat {
    model_instance_id: string;
    output: {
        type: string;
        content: string;
    }[];
    stats: {
        input_tokens: number;
        total_output_tokens: number;
        reasoning_output_tokens: number;
        tokens_per_second: number;
        time_to_first_token_seconds: number;
    };
    response_id: string;
}

export class LLMStudioRepository {
    httpRepository: HttpRepository;
    constructor() {
        this.httpRepository = new HttpRepository(process.env.LLM_SERVER)
    }
    sendMessage = async (model: string, systemPrompt: string, input: string): Promise<Result<void, string>> => {
        return (await this.httpRepository.query<LLMStudioChat>('/api/v1/chat', {
            model: model, 'system_prompt': systemPrompt, input,

            temperature: 0.3,       // меньше — короче и точнее


        })).map((el) => el).map((el) => el.output.map((el) => el.content).join('\n'))
    }

}

