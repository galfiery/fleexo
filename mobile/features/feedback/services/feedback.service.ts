import { api } from "@/services/api";
import type { FeedbackRequest } from "@fleexo/shared";
import { SubmitFeedbackResponseDto } from "../dto/feedback.dto";

class FeedbackService {
  async submitFeedback(message: string): Promise<SubmitFeedbackResponseDto> {
    const payload: FeedbackRequest = { message };
    const { data } = await api.post<SubmitFeedbackResponseDto>(
      "/feedback",
      payload,
    );
    return data;
  }
}

export default new FeedbackService();
