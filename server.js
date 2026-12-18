import express from 'express';
import cors from 'cors';
import multer from 'multer';
import nodemailer from 'nodemailer';
import { google } from 'googleapis';
import crypto from 'crypto';
import fs from 'fs';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import QRCode from 'qrcode';
import {
  getQuestions,
  addQuestion,
  deleteQuestion,
  addResponse,
  getResponses
} from './thoughts-store.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from wealthspaze directory
dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS & Body Parsers
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend files (if built)
app.use(express.static(path.join(__dirname, 'dist')));
app.use(express.static(__dirname));

// Multer memory storage (5MB file limit)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB
  }
});

/**
 * Format HTML table email with all partner details, credentials, and multiple ARNs
 */
function buildSignupEmailHtml(data, hasAttachment) {
  const tableStyle = 'width: 100%; border-collapse: collapse; margin-bottom: 24px; font-family: "Segoe UI", Arial, sans-serif;';
  const headerThStyle = 'background: #00234B; color: #FFFFFF; text-align: left; padding: 10px 14px; font-size: 14px; font-weight: 600;';
  const subHeaderThStyle = 'background: #0D3B75; color: #FDB813; text-align: left; padding: 8px 14px; font-size: 13px; font-weight: 600;';
  const labelTdStyle = 'width: 32%; background: #F8FAFC; color: #475569; font-weight: 600; padding: 9px 14px; border-bottom: 1px solid #E2E8F0; font-size: 13px;';
  const valTdStyle = 'background: #FFFFFF; color: #0F172A; padding: 9px 14px; border-bottom: 1px solid #E2E8F0; font-size: 13px;';

  const renderRow = (label, val) => `
    <tr>
      <td style="${labelTdStyle}">${label}</td>
      <td style="${valTdStyle}">${val ? String(val) : '<span style="color:#94a3b8;">N/A</span>'}</td>
    </tr>
  `;

  // Parse additional ARNs if present
  let additionalArns = [];
  if (data.additional_arns_json) {
    try {
      additionalArns = typeof data.additional_arns_json === 'string'
        ? JSON.parse(data.additional_arns_json)
        : data.additional_arns_json;
    } catch (e) {
      console.warn('Could not parse additional_arns_json:', e.message);
    }
  }

  return `
  <!DOCTYPE html>
  <html>
  <head><meta charset="utf-8" /></head>
  <body style="margin: 0; padding: 20px; background-color: #F1F5F9; font-family: 'Segoe UI', Arial, sans-serif;">
    <div style="max-width: 720px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 18px rgba(0, 35, 75, 0.08); border: 1px solid #E2E8F0;">
      
      <!-- Header -->
      <div style="background: linear-gradient(135deg, #00234B 0%, #003B7A 100%); padding: 26px 30px; color: #FFFFFF;">
        <h1 style="margin: 0; font-size: 22px; font-weight: 700; letter-spacing: 0.5px;">Wealth Spaze — New Partner Sign-Up Registration</h1>
        <p style="margin: 6px 0 0 0; font-size: 13px; color: #FDB813; font-weight: 500;">
          A new partner onboarding registration has been submitted from Wealth Spaze.
        </p>
      </div>

      <div style="padding: 26px 30px;">

        <!-- 1. Personal & Contact Details -->
        <table style="${tableStyle}">
          <thead>
            <tr><th colspan="2" style="${headerThStyle}">1. Personal Details</th></tr>
          </thead>
          <tbody>
            ${renderRow('Name / Customer Name', data.name)}
            ${renderRow('Date of Birth', data.dob)}
            ${renderRow('Mobile No', data.mobile_no)}
            ${renderRow('Tel Nos (Landline)', data.tel_nos)}
            ${renderRow('Email ID', `<a href="mailto:${data.email_id}" style="color:#2563EB; text-decoration:none;">${data.email_id}</a>`)}
            ${renderRow('PAN No', data.pan_no)}
            ${renderRow('RM Name', data.service_rm)}
            ${renderRow('Contact Person', data.contact_person)}
          </tbody>
        </table>

        <!-- 2. Entity & Portal Details -->
        <table style="${tableStyle}">
          <thead>
            <tr><th colspan="2" style="${headerThStyle}">2. Entity &amp; Portal Details</th></tr>
          </thead>
          <tbody>
            ${renderRow('Invoice in Name of', data.invoice_name)}
            ${renderRow('Display Name on Portal', data.display_name_portal)}
            ${renderRow('Date of Enrollment / Establishment (DOE)', data.doe)}
            ${renderRow('Mailback Access Person', data.mailback_access_person)}
            ${renderRow('Address (Portfolio Reports)', data.report_address)}
          </tbody>
        </table>

        <!-- 3. Logo & Sub Domain -->
        <table style="${tableStyle}">
          <thead>
            <tr><th colspan="2" style="${headerThStyle}">3. Logo &amp; Sub Domain</th></tr>
          </thead>
          <tbody>
            ${renderRow('Sub Domain', data.sub_domain)}
            ${renderRow('Logo Attachment', hasAttachment ? '<span style="color:#16A34A; font-weight:bold;">Attached to this email</span>' : '<span style="color:#94a3b8;">No file uploaded</span>')}
          </tbody>
        </table>

        <!-- 4. Billing Details -->
        <table style="${tableStyle}">
          <thead>
            <tr><th colspan="2" style="${headerThStyle}">4. Billing Details</th></tr>
          </thead>
          <tbody>
            ${renderRow('Billing Name', data.billing_name)}
            ${renderRow('GST Number', data.gst_number)}
            ${renderRow('Date of GST Registration', data.gst_date)}
            ${renderRow('Address 1', data.address_1)}
            ${renderRow('Address 2', data.address_2)}
            ${renderRow('Address 3', data.address_3)}
            ${renderRow('State', data.state)}
            ${renderRow('City', data.city)}
            ${renderRow('Pin Code', data.pin)}
          </tbody>
        </table>

        <!-- 5. Bank Details -->
        <table style="${tableStyle}">
          <thead>
            <tr><th colspan="2" style="${headerThStyle}">5. Bank Details</th></tr>
          </thead>
          <tbody>
            ${renderRow('Bank Name', data.bank_name)}
            ${renderRow('Account Number', data.account_number)}
            ${renderRow('IFSC Code', data.ifsc)}
            ${renderRow('Account Type', data.account_type)}
            ${renderRow('MICR No', data.micr_no)}
          </tbody>
        </table>

        <!-- 6. Primary ARN Details & Platform Credentials -->
        <table style="${tableStyle}">
          <thead>
            <tr><th colspan="2" style="${headerThStyle}">6. Primary ARN Details &amp; Platform Credentials</th></tr>
          </thead>
          <tbody>
            ${renderRow('ARN No', data.arn_no)}
            ${renderRow('EUIN (Preferred)', data.euin)}
            ${renderRow('Company Name', data.company_name)}
            ${renderRow('From Date', data.from_date)}
            ${renderRow('To Date', data.to_date)}

            <tr><th colspan="2" style="${subHeaderThStyle}">NSE API Credentials</th></tr>
            ${renderRow('Login User ID', data.nse_login_user_id)}
            ${renderRow('Member Code', data.nse_member_code)}
            ${renderRow('API Secret', data.nse_api_secret)}
            ${renderRow('Member License Key', data.nse_member_license_key)}

            <tr><th colspan="2" style="${subHeaderThStyle}">BSE MFD API Credentials</th></tr>
            ${renderRow('BSE MFD API Username', data.bse_mfd_username)}
            ${renderRow('BSE MFD MemberID', data.bse_mfd_member_id)}
            ${renderRow('BSE MFD API Password', data.bse_mfd_password)}

            <tr><th colspan="2" style="${subHeaderThStyle}">CAMS (FundsNet) Credentials</th></tr>
            ${renderRow('FundsNet Login ID', data.fundsnet_login_id)}
            ${renderRow('FundsNet Password', data.fundsnet_password)}
            ${renderRow('FundsNet Security Answer', data.fundsnet_security_answer)}

            <tr><th colspan="2" style="${subHeaderThStyle}">CAMS (Edge360) Credentials</th></tr>
            ${renderRow('Edge360 Login ID', data.edge360_login_id)}
            ${renderRow('Edge360 Password', data.edge360_password)}
            ${renderRow('Edge360 Security Answer', data.edge360_security_answer)}
          </tbody>
        </table>

        <!-- Additional ARNs if any added via modal -->
        ${additionalArns.length > 0 ? additionalArns.map((arn, idx) => `
          <table style="${tableStyle}">
            <thead>
              <tr><th colspan="2" style="${headerThStyle}">Additional ARN #${idx + 2} (${arn.arn_no || 'ARN'})</th></tr>
            </thead>
            <tbody>
              ${renderRow('ARN No', arn.arn_no)}
              ${renderRow('EUIN', arn.euin)}
              ${renderRow('Company Name', arn.company_name)}
              ${renderRow('From Date', arn.from_date)}
              ${renderRow('To Date', arn.to_date)}
              <tr><th colspan="2" style="${subHeaderThStyle}">Exchange &amp; Platform Credentials</th></tr>
              ${renderRow('NSE Login User ID', arn.nse_login_user_id)}
              ${renderRow('NSE Member Code', arn.nse_member_code)}
              ${renderRow('NSE API Secret', arn.nse_api_secret)}
              ${renderRow('NSE Member License Key', arn.nse_member_license_key)}
              ${renderRow('BSE Username', arn.bse_mfd_username)}
              ${renderRow('BSE MemberID', arn.bse_mfd_member_id)}
              ${renderRow('BSE Password', arn.bse_mfd_password)}
              ${renderRow('FundsNet Login ID', arn.fundsnet_login_id)}
              ${renderRow('FundsNet Password', arn.fundsnet_password)}
              ${renderRow('Edge360 Login ID', arn.edge360_login_id)}
              ${renderRow('Edge360 Password', arn.edge360_password)}
            </tbody>
          </table>
        `).join('') : ''}

        <!-- 7. RTA Mailback Details -->
        <table style="${tableStyle}">
          <thead>
            <tr><th colspan="2" style="${headerThStyle}">7. RTA Mailback Details</th></tr>
          </thead>
          <tbody>
            <tr><th colspan="2" style="${subHeaderThStyle}">CAMS Mailback</th></tr>
            ${renderRow('CAMS Mailback Email', data.cams_mailback_email)}

            <tr><th colspan="2" style="${subHeaderThStyle}">Karvy (KFintech) Mailback</th></tr>
            ${renderRow('Karvy Mailback Email', data.karvy_mailback_email)}
            ${renderRow('Karvy User ID', data.karvy_mailback_userid)}
            ${renderRow('Karvy Password', data.karvy_mailback_password)}
          </tbody>
        </table>

        <div style="font-size: 11px; color: #94A3B8; border-top: 1px solid #E2E8F0; padding-top: 14px; text-align: right;">
          Submitted at: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST
        </div>
      </div>
    </div>
  </body>
  </html>
  `;
}

/**
 * Sign-Up Handler Endpoint
 * POST /api/signup
 */
app.post('/api/signup', upload.single('logo'), async (req, res) => {
  try {
    const body = req.body || {};
    const file = req.file || null;

    // Validate mandatory fields (RM name is optional!)
    const requiredFields = [
      { field: 'name', label: 'Name / Customer Name' },
      { field: 'dob', label: 'Date of Birth' },
      { field: 'mobile_no', label: 'Mobile No' },
      { field: 'email_id', label: 'Email ID' },
      { field: 'pan_no', label: 'PAN No' },
      { field: 'arn_no', label: 'ARN No' },
      { field: 'euin', label: 'EUIN' },
      { field: 'company_name', label: 'Company Name' },
      { field: 'from_date', label: 'From date' },
      { field: 'to_date', label: 'To date' }
    ];

    const missing = [];
    for (const item of requiredFields) {
      if (!body[item.field] || String(body[item.field]).trim() === '') {
        missing.push(item.label);
      }
    }

    if (missing.length > 0) {
      return res.status(400).json({
        status: 0,
        message: `Please fill all required fields: ${missing.join(', ')}`
      });
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(body.email_id.trim())) {
      return res.status(400).json({
        status: 0,
        message: 'Please provide a valid email address.'
      });
    }

    // File validation if provided
    if (file) {
      const allowedMime = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];
      if (!allowedMime.includes(file.mimetype)) {
        return res.status(400).json({
          status: 0,
          message: 'Only image files (PNG, JPG, JPEG, WEBP, SVG) are allowed for the logo.'
        });
      }
    }

    // SMTP Configuration check & Transporter
    const { smtpUser, recipientEmail, transporter } = getSmtpTransporter();
    if (!transporter) {
      console.warn('[WealthSpaze] SMTP_USER or SMTP_PASSWORD not set in wealthspaze/.env');
      return res.status(500).json({
        status: 0,
        message: 'SMTP credentials are not configured in wealthspaze/.env. Please configure SMTP_USER and SMTP_PASSWORD.'
      });
    }

    // Prepare attachments
    const attachments = [];
    if (file) {
      attachments.push({
        filename: file.originalname || 'logo.png',
        content: file.buffer,
        contentType: file.mimetype || 'image/png'
      });
    }

    const mailOptions = {
      from: `"${process.env.SMTP_SENDER_NAME || 'Wealth Spaze'}" <${process.env.SMTP_SENDER_EMAIL || smtpUser}>`,
      to: recipientEmail,
      subject: `[Wealth Spaze] New Partner Registration - ${body.name.trim()} (${body.arn_no.trim()})`,
      html: buildSignupEmailHtml(body, attachments.length > 0),
      attachments: attachments
    };

    await transporter.sendMail(mailOptions);
    console.log(`[WealthSpaze] Email successfully dispatched to ${recipientEmail}`);

    return res.status(200).json({
      status: 1,
      message: 'Sign-up details submitted successfully! Details and attachment have been dispatched to your email.'
    });

  } catch (err) {
    console.error('[WealthSpaze] Error processing sign-up:', err);
    return res.status(500).json({
      status: 0,
      message: 'Failed to send sign-up email: ' + err.message
    });
  }
});

/**
 * Shared Nodemailer SMTP transporter factory using wealthspaze/.env
 */
function getSmtpTransporter() {
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASSWORD;
  const recipientEmail = process.env.SIGNUP_NOTIFICATION_EMAIL || smtpUser;

  if (!smtpUser || !smtpPass) {
    return { smtpUser, recipientEmail, transporter: null };
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_SERVER || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT, 10) || 465,
    secure: process.env.SMTP_SECURE !== 'false',
    auth: {
      user: smtpUser,
      pass: smtpPass
    }
  });

  return { smtpUser, recipientEmail, transporter };
}

/* ================= DEMO BOOKING & GOOGLE CALENDAR (DYNAMIC MEET LINK) ================= */
const DEMO_TIMEZONE = 'Asia/Kolkata';
const DEMO_DURATION_MINUTES = 30;
const DEMO_SLOTS = [
  { time: '10:00', label: '10:00 AM' },
  { time: '11:00', label: '11:00 AM' },
  { time: '12:00', label: '12:00 PM' },
  { time: '14:00', label: '02:00 PM' },
  { time: '15:00', label: '03:00 PM' },
  { time: '16:00', label: '04:00 PM' },
  { time: '17:00', label: '05:00 PM' }
];

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isValidDateStr(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function getIstDateParts(date = new Date()) {
  const istStr = date.toLocaleString('en-CA', { timeZone: DEMO_TIMEZONE, hour12: false });
  // Format from en-CA: "YYYY-MM-DD, HH:MM:SS"
  const [datePart, timePart] = istStr.split(', ');
  const [hour, minute] = timePart.split(':').map(Number);
  return { datePart, minutesSinceMidnight: hour * 60 + minute };
}

function getDayOfWeekIst(dateStr) {
  return new Date(`${dateStr}T12:00:00+05:30`).getUTCDay();
}

function buildSlotWindow(dateStr, timeStr) {
  const start = new Date(`${dateStr}T${timeStr}:00+05:30`);
  const end = new Date(start.getTime() + DEMO_DURATION_MINUTES * 60 * 1000);
  return { start, end };
}

function getGoogleCalendarClient() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI || 'https://developers.google.com/oauthplayground';
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) {
    return null;
  }

  const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, redirectUri);
  oauth2Client.setCredentials({ refresh_token: refreshToken });
  return google.calendar({ version: 'v3', auth: oauth2Client });
}

async function getBusyWindowsForDate(calendar, dateStr) {
  const calendarId = process.env.GOOGLE_CALENDAR_ID || 'primary';
  const dayStart = new Date(`${dateStr}T00:00:00+05:30`).toISOString();
  const dayEnd = new Date(`${dateStr}T23:59:59+05:30`).toISOString();

  const fbRes = await calendar.freebusy.query({
    requestBody: {
      timeMin: dayStart,
      timeMax: dayEnd,
      timeZone: DEMO_TIMEZONE,
      items: [{ id: calendarId }]
    }
  });

  const busyList = fbRes.data.calendars?.[calendarId]?.busy || [];
  return busyList.map((b) => ({
    start: new Date(b.start).getTime(),
    end: new Date(b.end).getTime()
  }));
}

function formatReadableDate(dateStr) {
  return new Date(`${dateStr}T00:00:00+05:30`).toLocaleDateString('en-IN', {
    timeZone: DEMO_TIMEZONE,
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

function buildDemoClientEmailHtml({ name, dateLabel, timeLabel, meetLink }) {
  const safeName = escapeHtml(name);
  const safeDate = escapeHtml(dateLabel);
  const safeTime = escapeHtml(timeLabel);
  const safeMeet = escapeHtml(meetLink);

  return `
  <!DOCTYPE html>
  <html>
  <head><meta charset="utf-8" /></head>
  <body style="margin:0; padding:20px; background:#F1F5F9; font-family:'Segoe UI', Arial, sans-serif;">
    <div style="max-width:600px; margin:0 auto; background:#FFFFFF; border-radius:12px; overflow:hidden; border:1px solid #E2E8F0; box-shadow:0 4px 18px rgba(0,35,75,0.08);">
      <div style="background:linear-gradient(135deg,#00234B 0%,#003B7A 100%); padding:24px 28px; color:#FFFFFF;">
        <h1 style="margin:0; font-size:20px; font-weight:700;">Wealth Spaze — Demo Confirmed</h1>
        <p style="margin:6px 0 0; font-size:13px; color:#FDB813;">Your live platform walkthrough is scheduled.</p>
      </div>
      <div style="padding:26px 28px; color:#0F172A; font-size:14px; line-height:1.6;">
        <p style="margin-top:0;">Hi <strong>${safeName}</strong>,</p>
        <p>Thank you for booking a demo with <strong>Wealth Spaze</strong> (Aarixa Innovix Pvt. Ltd.). Here are your meeting details:</p>
        <div style="background:#F8FAFC; border:1px solid #E2E8F0; border-radius:8px; padding:16px 18px; margin:18px 0;">
          <p style="margin:0 0 8px;"><strong>Date:</strong> ${safeDate}</p>
          <p style="margin:0 0 8px;"><strong>Time:</strong> ${safeTime} IST (${DEMO_DURATION_MINUTES} mins)</p>
          <p style="margin:0;"><strong>Google Meet Link:</strong> <a href="${safeMeet}" style="color:#2563EB; word-break:break-all;">${safeMeet}</a></p>
        </div>
        <div style="text-align:center; margin:24px 0;">
          <a href="${safeMeet}" style="display:inline-block; background:#FDB813; color:#00234B; font-weight:700; text-decoration:none; padding:12px 26px; border-radius:8px; font-size:14px;">Join Google Meet</a>
        </div>
        <p style="font-size:12px; color:#64748B; margin-bottom:0;">Need to reschedule? Reply to this email or contact us at <a href="mailto:sales@wealthspaze.com" style="color:#2563EB;">sales@wealthspaze.com</a>.</p>
      </div>
    </div>
  </body>
  </html>`;
}

function buildDemoTeamEmailHtml({ name, email, phone, role, notes, dateLabel, timeLabel, meetLink }) {
  return `
  <!DOCTYPE html>
  <html>
  <head><meta charset="utf-8" /></head>
  <body style="margin:0; padding:20px; background:#F1F5F9; font-family:'Segoe UI', Arial, sans-serif;">
    <div style="max-width:620px; margin:0 auto; background:#FFFFFF; border-radius:12px; overflow:hidden; border:1px solid #E2E8F0;">
      <div style="background:#00234B; padding:20px 26px; color:#FFFFFF;">
        <h1 style="margin:0; font-size:19px;">New Demo Booking — Wealth Spaze</h1>
        <p style="margin:4px 0 0; font-size:13px; color:#FDB813;">${escapeHtml(dateLabel)} at ${escapeHtml(timeLabel)} IST</p>
      </div>
      <div style="padding:22px 26px; font-size:14px; color:#0F172A;">
        <table style="width:100%; border-collapse:collapse;">
          <tr><td style="padding:8px 12px; background:#F8FAFC; font-weight:600; width:34%; border-bottom:1px solid #E2E8F0;">Client Name</td><td style="padding:8px 12px; border-bottom:1px solid #E2E8F0;">${escapeHtml(name)}</td></tr>
          <tr><td style="padding:8px 12px; background:#F8FAFC; font-weight:600; border-bottom:1px solid #E2E8F0;">Email</td><td style="padding:8px 12px; border-bottom:1px solid #E2E8F0;"><a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a></td></tr>
          <tr><td style="padding:8px 12px; background:#F8FAFC; font-weight:600; border-bottom:1px solid #E2E8F0;">Phone / WhatsApp</td><td style="padding:8px 12px; border-bottom:1px solid #E2E8F0;">${escapeHtml(phone)}</td></tr>
          <tr><td style="padding:8px 12px; background:#F8FAFC; font-weight:600; border-bottom:1px solid #E2E8F0;">Category</td><td style="padding:8px 12px; border-bottom:1px solid #E2E8F0;">${escapeHtml(role || 'Not specified')}</td></tr>
          <tr><td style="padding:8px 12px; background:#F8FAFC; font-weight:600; border-bottom:1px solid #E2E8F0;">Date &amp; Time</td><td style="padding:8px 12px; border-bottom:1px solid #E2E8F0;">${escapeHtml(dateLabel)} • ${escapeHtml(timeLabel)} IST</td></tr>
          <tr><td style="padding:8px 12px; background:#F8FAFC; font-weight:600; border-bottom:1px solid #E2E8F0;">Google Meet</td><td style="padding:8px 12px; border-bottom:1px solid #E2E8F0;"><a href="${escapeHtml(meetLink)}">${escapeHtml(meetLink)}</a></td></tr>
          <tr><td style="padding:8px 12px; background:#F8FAFC; font-weight:600;">Notes</td><td style="padding:8px 12px;">${escapeHtml(notes || 'None')}</td></tr>
        </table>
      </div>
    </div>
  </body>
  </html>`;
}

/**
 * Available Demo Slots Endpoint
 * GET /api/demo-slots?date=YYYY-MM-DD
 */
app.get('/api/demo-slots', async (req, res) => {
  try {
    const dateStr = String(req.query.date || '').trim();
    if (!isValidDateStr(dateStr)) {
      return res.status(400).json({ status: 0, message: 'Invalid date format. Use YYYY-MM-DD.' });
    }

    const istNow = getIstDateParts();
    if (dateStr < istNow.datePart) {
      return res.status(400).json({ status: 0, message: 'Cannot book a demo in the past.' });
    }

    // Sunday (0) closed
    if (getDayOfWeekIst(dateStr) === 0) {
      return res.status(200).json({ status: 1, date: dateStr, slots: [], message: 'Demos are available Monday to Saturday.' });
    }

    let busyWindows = [];
    let calendarConfigured = false;
    const calendar = getGoogleCalendarClient();
    if (calendar) {
      calendarConfigured = true;
      try {
        busyWindows = await getBusyWindowsForDate(calendar, dateStr);
      } catch (calErr) {
        console.warn('[WealthSpaze] Google Calendar freebusy check failed:', calErr.message);
      }
    }

    const slots = DEMO_SLOTS.map((slot) => {
      const [h, m] = slot.time.split(':').map(Number);
      const slotMinutes = h * 60 + m;
      const isPastToday = dateStr === istNow.datePart && slotMinutes <= istNow.minutesSinceMidnight + 30;
      const { start, end } = buildSlotWindow(dateStr, slot.time);
      const isBusy = busyWindows.some((b) => start.getTime() < b.end && end.getTime() > b.start);

      return {
        time: slot.time,
        label: slot.label,
        available: !isPastToday && !isBusy
      };
    });

    return res.status(200).json({ status: 1, date: dateStr, calendarConfigured, slots });
  } catch (err) {
    console.error('[WealthSpaze] Error fetching demo slots:', err);
    return res.status(500).json({ status: 0, message: 'Failed to load available time slots.' });
  }
});

/**
 * Book Demo Endpoint (Google Calendar + Dynamic Meet Link + SMTP Email)
 * POST /api/book-demo
 */
app.post('/api/book-demo', async (req, res) => {
  try {
    const { name, email, phone, role, notes, date, time } = req.body || {};

    if (!name || !email || !phone || !date || !time) {
      return res.status(400).json({
        status: 0,
        message: 'Please provide name, email, phone, date, and time.'
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(String(email).trim())) {
      return res.status(400).json({ status: 0, message: 'Please provide a valid email address.' });
    }

    const dateStr = String(date).trim();
    const timeStr = String(time).trim();
    const slotObj = DEMO_SLOTS.find((s) => s.time === timeStr);

    if (!isValidDateStr(dateStr) || !slotObj) {
      return res.status(400).json({ status: 0, message: 'Invalid demo date or time slot.' });
    }

    const istNow = getIstDateParts();
    const [h, m] = timeStr.split(':').map(Number);
    if (dateStr < istNow.datePart || getDayOfWeekIst(dateStr) === 0 || (dateStr === istNow.datePart && h * 60 + m <= istNow.minutesSinceMidnight + 30)) {
      return res.status(400).json({ status: 0, message: 'Selected date or time slot is no longer available.' });
    }

    const calendar = getGoogleCalendarClient();
    if (!calendar) {
      return res.status(500).json({
        status: 0,
        message: 'Google Calendar API credentials (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN) are not configured in wealthspaze/.env.'
      });
    }

    const { smtpUser, recipientEmail, transporter } = getSmtpTransporter();
    if (!transporter) {
      return res.status(500).json({
        status: 0,
        message: 'SMTP credentials are not configured in wealthspaze/.env.'
      });
    }

    const { start, end } = buildSlotWindow(dateStr, timeStr);
    const busyWindows = await getBusyWindowsForDate(calendar, dateStr);
    const conflict = busyWindows.some((b) => start.getTime() < b.end && end.getTime() > b.start);
    if (conflict) {
      return res.status(409).json({
        status: 0,
        message: 'That time slot was just booked. Please select another time.'
      });
    }

    const calendarId = process.env.GOOGLE_CALENDAR_ID || 'primary';
    const eventRes = await calendar.events.insert({
      calendarId,
      conferenceDataVersion: 1,
      sendUpdates: 'none',
      requestBody: {
        summary: `Wealth Spaze Demo — ${String(name).trim()}`,
        description: [
          `Client: ${String(name).trim()}`,
          `Email: ${String(email).trim()}`,
          `Phone: ${String(phone).trim()}`,
          role ? `Category: ${String(role).trim()}` : null,
          notes ? `Notes: ${String(notes).trim()}` : null
        ].filter(Boolean).join('\n'),
        start: { dateTime: start.toISOString(), timeZone: DEMO_TIMEZONE },
        end: { dateTime: end.toISOString(), timeZone: DEMO_TIMEZONE },
        attendees: [{ email: String(email).trim(), displayName: String(name).trim() }],
        conferenceData: {
          createRequest: {
            requestId: crypto.randomUUID(),
            conferenceSolutionKey: { type: 'hangoutsMeet' }
          }
        }
      }
    });

    const meetLink =
      eventRes.data.hangoutLink ||
      eventRes.data.conferenceData?.entryPoints?.find((ep) => ep.entryPointType === 'video')?.uri ||
      '';

    if (!meetLink) {
      return res.status(500).json({
        status: 0,
        message: 'Calendar event was created, but Google Meet link could not be generated. Check Google Calendar account permissions.'
      });
    }

    const dateLabel = formatReadableDate(dateStr);
    const timeLabel = slotObj.label;
    const sender = `"${process.env.SMTP_SENDER_NAME || 'Wealth Spaze'}" <${process.env.SMTP_SENDER_EMAIL || smtpUser}>`;

    await Promise.all([
      transporter.sendMail({
        from: sender,
        to: String(email).trim(),
        subject: `Wealth Spaze Demo Confirmed — ${dateLabel} at ${timeLabel} IST`,
        html: buildDemoClientEmailHtml({ name: name.trim(), dateLabel, timeLabel, meetLink })
      }),
      transporter.sendMail({
        from: sender,
        to: recipientEmail,
        subject: `[Wealth Spaze] New Demo Booked — ${name.trim()} (${dateStr} ${timeLabel})`,
        html: buildDemoTeamEmailHtml({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          role,
          notes,
          dateLabel,
          timeLabel,
          meetLink
        })
      })
    ]);

    return res.status(200).json({
      status: 1,
      message: `Demo booked for ${dateLabel} at ${timeLabel} IST! Confirmation and Google Meet link sent to ${email.trim()}.`,
      meetLink,
      dateLabel,
      timeLabel
    });
  } catch (err) {
    console.error('[WealthSpaze] Error booking demo:', err);
    return res.status(500).json({
      status: 0,
      message: 'Failed to book demo: ' + err.message
    });
  }
});

// ================= HIDDEN PAGES: THOUGHTS FORM, QR CODE & ADMIN PORTAL =================

function resolvePagePath(filename) {
  const distFile = path.join(__dirname, 'dist', filename);
  return fs.existsSync(distFile) ? distFile : path.join(__dirname, filename);
}

app.get(['/thoughts', '/thoughts.html'], (_req, res) => {
  res.sendFile(resolvePagePath('thoughts.html'));
});

app.get(['/thoughts-qr', '/thoughts-qr.html'], (_req, res) => {
  res.sendFile(resolvePagePath('thoughts-qr.html'));
});

app.get(['/ws-admin', '/ws-admin.html'], (_req, res) => {
  res.sendFile(resolvePagePath('ws-admin.html'));
});

// Admin Auth Helpers
const RUNTIME_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret() {
  return process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD || RUNTIME_FALLBACK_SECRET;
}

function safeEqualText(a, b) {
  const hashA = crypto.createHash('sha256').update(String(a)).digest();
  const hashB = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function signAdminToken(username) {
  const payload = Buffer.from(
    JSON.stringify({
      sub: username,
      exp: Date.now() + 12 * 60 * 60 * 1000
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
  if (!safeEqualText(sig, expectedSig)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!decoded.exp || decoded.exp < Date.now()) return null;
    return decoded;
  } catch {
    return null;
  }
}

function requireAdminAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const session = verifyAdminToken(token);
  if (!session) {
    return res.status(401).json({ status: 0, message: 'Unauthorized. Please log in.' });
  }
  req.adminUser = session.sub;
  next();
}

// Public: Fetch active dynamic questions for /thoughts
app.get('/api/thoughts/questions', (_req, res) => {
  try {
    const questions = getQuestions();
    return res.status(200).json({ status: 1, questions });
  } catch (err) {
    console.error('[WealthSpaze] Error reading thoughts questions:', err);
    return res.status(500).json({ status: 0, message: 'Unable to load questions.' });
  }
});

// Public: Submit response on /thoughts
app.post('/api/thoughts/submit', (req, res) => {
  try {
    const { eventName, date, name, phone, email, answers } = req.body || {};

    if (!eventName?.trim() || !date?.trim() || !name?.trim() || !phone?.trim() || !email?.trim()) {
      return res.status(400).json({
        status: 0,
        message: 'Event Name, Date, Name, Phone Number, and Email are all mandatory.'
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ status: 0, message: 'Please enter a valid email address.' });
    }

    const activeQuestions = getQuestions();
    const answerMap = new Map();
    if (Array.isArray(answers)) {
      for (const item of answers) {
        if (item && item.questionId) {
          answerMap.set(String(item.questionId), String(item.answer || '').trim());
        }
      }
    }

    const normalizedAnswers = [];
    for (const q of activeQuestions) {
      const val = answerMap.get(q.id) || '';
      if (q.required && !val) {
        return res.status(400).json({
          status: 0,
          message: `Please answer the required question: "${q.text}"`
        });
      }
      normalizedAnswers.push({
        questionId: q.id,
        questionText: q.text,
        answer: val
      });
    }

    const saved = addResponse({
      eventName,
      date,
      name,
      phone,
      email,
      answers: normalizedAnswers
    });

    return res.status(200).json({
      status: 1,
      message: 'Thank you for sharing your thoughts about Wealth Spaze!',
      id: saved.id
    });
  } catch (err) {
    console.error('[WealthSpaze] Error saving thoughts response:', err);
    return res.status(500).json({ status: 0, message: 'Failed to submit response.' });
  }
});

// Public: Generate QR Code pointing to /thoughts
app.get('/api/thoughts/qr', async (req, res) => {
  try {
    const forwardedProto = req.headers['x-forwarded-proto'];
    const protocol = forwardedProto ? String(forwardedProto).split(',')[0].trim() : req.protocol;
    const host = req.get('host');
    const targetUrl = `${protocol}://${host}/thoughts`;

    const qrDataUrl = await QRCode.toDataURL(targetUrl, {
      width: 360,
      margin: 2,
      color: {
        dark: '#00234B',
        light: '#FFFFFF'
      }
    });

    return res.status(200).json({ status: 1, qrDataUrl, targetUrl });
  } catch (err) {
    console.error('[WealthSpaze] Error generating QR code:', err);
    return res.status(500).json({ status: 0, message: 'Failed to generate QR code.' });
  }
});

// Admin: Login
app.post('/api/ws-admin/login', (req, res) => {
  const configuredUser = process.env.ADMIN_USERNAME;
  const configuredPass = process.env.ADMIN_PASSWORD;

  if (!configuredUser || !configuredPass) {
    return res.status(503).json({
      status: 0,
      message: 'Admin credentials are not configured in .env (set ADMIN_USERNAME and ADMIN_PASSWORD).'
    });
  }

  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ status: 0, message: 'Username and password are required.' });
  }

  if (!safeEqualText(username.trim(), configuredUser) || !safeEqualText(password, configuredPass)) {
    return res.status(401).json({ status: 0, message: 'Invalid username or password.' });
  }

  const token = signAdminToken(configuredUser);
  return res.status(200).json({ status: 1, token, username: configuredUser });
});

// Admin: Overview (questions + responses + stats)
app.get('/api/ws-admin/overview', requireAdminAuth, (_req, res) => {
  try {
    const questions = getQuestions();
    const responses = getResponses();
    const uniqueEvents = new Set(responses.map((r) => r.eventName.toLowerCase())).size;

    return res.status(200).json({
      status: 1,
      questions,
      responses,
      stats: {
        totalResponses: responses.length,
        uniqueEvents,
        activeQuestions: questions.length,
        latestSubmittedAt: responses[0]?.submittedAt || null
      }
    });
  } catch (err) {
    console.error('[WealthSpaze] Error loading admin overview:', err);
    return res.status(500).json({ status: 0, message: 'Failed to load dashboard data.' });
  }
});

// Admin: Add question
app.post('/api/ws-admin/questions', requireAdminAuth, (req, res) => {
  try {
    const { text, placeholder, required } = req.body || {};
    if (!text || !String(text).trim()) {
      return res.status(400).json({ status: 0, message: 'Question text is required.' });
    }
    const question = addQuestion({ text, placeholder, required: required !== false });
    return res.status(201).json({ status: 1, question });
  } catch (err) {
    console.error('[WealthSpaze] Error adding question:', err);
    return res.status(500).json({ status: 0, message: 'Failed to add question.' });
  }
});

// Admin: Delete question
app.delete('/api/ws-admin/questions/:id', requireAdminAuth, (req, res) => {
  try {
    const deleted = deleteQuestion(req.params.id);
    if (!deleted) {
      return res.status(404).json({ status: 0, message: 'Question not found.' });
    }
    return res.status(200).json({ status: 1, message: 'Question removed.' });
  } catch (err) {
    console.error('[WealthSpaze] Error deleting question:', err);
    return res.status(500).json({ status: 0, message: 'Failed to remove question.' });
  }
});

app.listen(PORT, () => {
  console.log(`Wealth Spaze server is running on http://localhost:${PORT}`);
});
