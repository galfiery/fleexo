import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly transporter: nodemailer.Transporter;

  constructor(configService: ConfigService) {
    this.transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: configService.getOrThrow<string>('MAIL_USER'),
        pass: configService.getOrThrow<string>('MAIL_PASSWORD'),
      },
    });
  }

  async sendPasswordResetEmail(
    email: string,
    firstName: string,
    resetLink: string,
  ) {
    await this.transporter.sendMail({
      from: `"Fleexo Team" <developerunrealfarm@gmail.com>`,
      to: email,
      subject: 'Reset Your Password – Fleexo',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
          <h2 style="color: #1a1a1a;">Password Reset Request</h2>
          <p>Hi ${firstName},</p>
          <p>We received a request to reset the password associated with your Fleexo account. If you made this request, click the button below to proceed.</p>
          <div style="text-align: center; margin: 32px 0;">
            <a href="${resetLink}"
              style="background-color: #0066ff; color: #ffffff; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
              Reset My Password
            </a>
          </div>
          <p style="color: #666; font-size: 14px;">⚠️ This link will expire in <strong>15 minutes</strong>. If you did not request a password reset, you can safely ignore this email — your account will remain secure.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 32px 0;" />
          <p style="color: #999; font-size: 12px; text-align: center;">
            The Fleexo Team<br/>
            Need help? Contact us at <a href="mailto:developerunrealfarm@gmail.com" style="color: #0066ff;">developerunrealfarm@gmail.com</a> or <a href="mailto:developerunrealfarm@gmail.com" style="color: #0066ff;">developerunrealfarm@gmail.com</a>
          </p>
        </div>
      `,
    });
    return true;
  }

  async sendPasswordChangedNotification(email: string, firstName: string) {
    await this.transporter.sendMail({
      from: `"Fleexo Team" <developerunrealfarm@gmail.com>`,
      to: email,
      subject: 'Your Password Has Been Changed – Fleexo',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
          <h2 style="color: #1a1a1a;">Password Successfully Changed</h2>
          <p>Hi ${firstName},</p>
          <p>This is a confirmation that the password for your Fleexo account has been successfully updated.</p>
          <p style="background-color: #fff4e5; border-left: 4px solid #ff9900; padding: 12px 16px; border-radius: 4px; color: #664d00;">
            ⚠️ <strong>Wasn't you?</strong> If you did not make this change, please contact our support team immediately to secure your account.
          </p>
          <div style="text-align: center; margin: 32px 0;">
            <a href="mailto:developerunrealfarm@gmail.com"
              style="background-color: #0066ff; color: #ffffff; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
              Contact Support
            </a>
          </div>
          <hr style="border: none; border-top: 1px solid #eee; margin: 32px 0;" />
          <p style="color: #999; font-size: 12px; text-align: center;">
            The Fleexo Team<br/>
            Need help? Contact us at <a href="mailto:developerunrealfarm@gmail.com" style="color: #0066ff;">developerunrealfarm@gmail.com</a>
          </p>
        </div>
      `,
    });
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  async sendFeedbackEmail(
    userId: string,
    userEmail: string,
    message: string,
  ): Promise<boolean> {
    const safeMessage = this.escapeHtml(message).replace(/\n/g, '<br/>');
    const submittedAt = new Date().toISOString();

    await this.transporter.sendMail({
      from: `"Fleexo Team" <developerunrealfarm@gmail.com>`,
      to: 'developerunrealfarm@gmail.com',
      subject: 'Fleexo — New User Feedback',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
          <h2 style="color: #1a1a1a;">New feedback received from Fleexo</h2>
          <p style="color: #666; font-size: 14px;">
            <strong>User ID:</strong> ${this.escapeHtml(userId)}<br/>
            <strong>User email:</strong> ${this.escapeHtml(userEmail)}<br/>
            <strong>Submitted at:</strong> ${submittedAt}
          </p>
          <div style="background-color: #f4f4f4; border-radius: 8px; padding: 16px; margin-top: 16px; white-space: pre-wrap;">
            ${safeMessage}
          </div>
        </div>
      `,
    });
    return true;
  }

  async sendVerificationEmail(email: string, token: string) {
    await this.transporter.sendMail({
      from: `"Fleexo Team" <developerunrealfarm@gmail.com>`,
      to: email,
      subject: 'Verify Your Email – Fleexo',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
          <h2 style="color: #1a1a1a;">Confirm Your Email Address</h2>
          <p>Welcome to Fleexo! 🎉</p>
          <p>To complete your registration, enter the verification code below in the app:</p>
          <div style="text-align: center; margin: 32px 0;">
            <div style="display: inline-block; background-color: #f4f4f4; border-radius: 12px; padding: 20px 40px;">
              <span style="font-size: 36px; font-weight: bold; letter-spacing: 10px; color: #0066ff;">${token}</span>
            </div>
          </div>
          <p style="color: #666; font-size: 14px;">⚠️ This code will expire in <strong>15 minutes</strong>. If you did not create a Fleexo account, you can safely ignore this email.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 32px 0;" />
          <p style="color: #999; font-size: 12px; text-align: center;">
            The Fleexo Team<br/>
            Need help? Contact us at <a href="mailto:developerunrealfarm@gmail.com" style="color: #0066ff;">developerunrealfarm@gmail.com</a>
          </p>
        </div>
      `,
    });
    return true;
  }
}
