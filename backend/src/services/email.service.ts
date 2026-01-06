import nodemailer from "nodemailer";
import { ENV } from "../config/constants";
import { logger } from "../utils/logger";

type TemplateName = "email-verification" | "password-reset";

type EmailTemplateData = {
  username?: string;
  link: string;
};

const transporter = nodemailer.createTransport({
  host: ENV.EMAIL_HOST,
  port: ENV.EMAIL_PORT,
  secure: ENV.EMAIL_PORT === 465,
  auth: {
    user: ENV.EMAIL_USER,
    pass: ENV.EMAIL_PASSWORD
  }
});

function renderTemplate(template: TemplateName, data: EmailTemplateData) {
  const baseStyles = `
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
    background: #f6f8fa;
    padding: 24px;
  `;

  const cardStyles = `
    max-width: 560px;
    margin: 0 auto;
    background: #ffffff;
    border: 1px solid #d0d7de;
    border-radius: 12px;
    padding: 24px;
  `;

  const buttonStyles = `
    display: inline-block;
    background: #0969da;
    color: #ffffff !important;
    text-decoration: none;
    padding: 12px 16px;
    border-radius: 8px;
    font-weight: 600;
  `;

  if (template === "email-verification") {
    return {
      subject: "Verify your email",
      html: `
        <div style="${baseStyles}">
          <div style="${cardStyles}">
            <h2 style="margin: 0 0 12px 0;">Welcome${data.username ? `, ${data.username}` : ""}!</h2>
            <p style="margin: 0 0 16px 0; color: #24292f;">Please verify your email to activate your account.</p>
            <p style="margin: 0 0 20px 0;"><a href="${data.link}" style="${buttonStyles}">Verify Email</a></p>
            <p style="margin: 0; color: #57606a; font-size: 12px;">If you did not create this account, you can ignore this email.</p>
          </div>
        </div>
      `.trim()
    };
  }

  return {
    subject: "Reset your password",
    html: `
      <div style="${baseStyles}">
        <div style="${cardStyles}">
          <h2 style="margin: 0 0 12px 0;">Password reset</h2>
          <p style="margin: 0 0 16px 0; color: #24292f;">Use the link below to reset your password. This link expires in 1 hour.</p>
          <p style="margin: 0 0 20px 0;"><a href="${data.link}" style="${buttonStyles}">Reset Password</a></p>
          <p style="margin: 0; color: #57606a; font-size: 12px;">If you did not request a password reset, you can ignore this email.</p>
        </div>
      </div>
    `.trim()
  };
}

export async function sendEmail(to: string, subject: string, template: TemplateName, data: EmailTemplateData) {
  try {
    const rendered = renderTemplate(template, data);
    await transporter.sendMail({
      from: ENV.EMAIL_USER,
      to,
      subject: subject || rendered.subject,
      html: rendered.html
    });
  } catch (err) {
    logger.error("Failed to send email", { err, to, template });
    throw err;
  }
}
