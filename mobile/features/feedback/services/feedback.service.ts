import { api } from "@/services/api";
import {
  SubmitFeedbackRequestDto,
  SubmitFeedbackResponseDto,
} from "../dto/feedback.dto";

class FeedbackService {
  async submitFeedback(message: string): Promise<SubmitFeedbackResponseDto> {
    const payload: SubmitFeedbackRequestDto = { message };
    const { data } = await api.post<SubmitFeedbackResponseDto>(
      "/feedback",
      payload,
    );
    return data;
  }
}

export default new FeedbackService();
