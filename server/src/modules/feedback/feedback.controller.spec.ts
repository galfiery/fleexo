import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createControllerApp } from '../../testing/create-controller-app';
import { FeedbackController } from './feedback.controller';
import { FeedbackService } from './feedback.service';

describe('FeedbackController bodies', () => {
  let app: INestApplication;
  const service = { submitFeedback: jest.fn() };

  beforeAll(async () => {
    app = await createControllerApp(FeedbackController, {
      service: { provide: FeedbackService, mock: service },
      user: { id: 'user-1', email: 'mario@example.com' },
    });
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    service.submitFeedback.mockReset().mockResolvedValue({ success: true });
  });

  const http = () => request(app.getHttpServer());

  it('sends the trimmed message as the signed-in user', async () => {
    await http()
      .post('/feedback')
      .send({ message: ' Great app ', email: 'someone@else.it' })
      .expect(201);
    expect(service.submitFeedback).toHaveBeenCalledWith(
      'user-1',
      'mario@example.com',
      'Great app',
    );
  });

  it.each([{}, { message: '  ' }, { message: 'x'.repeat(2001) }])(
    'rejects %p',
    async (body) => {
      await http().post('/feedback').send(body).expect(400);
      expect(service.submitFeedback).not.toHaveBeenCalled();
    },
  );
});
